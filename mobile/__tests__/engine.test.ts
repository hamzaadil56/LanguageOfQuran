import { describeEngineError, EngineApiError } from '../src/shared/api/client';
import {
  clearEngineLearnerToken,
  ensureEngineLearnerToken,
  fetchCoursePath,
  submitLessonAttempt,
} from '../src/shared/api/engineApi';
import { describeReveal } from '../src/models/engine/reveal';
import { pickLocalized } from '../src/models/engine/types';

describe('engine localized helpers', () => {
  test('prefers Urdu, then English, then any locale', () => {
    expect(pickLocalized({ en: 'Hello', ur: 'سلام' })).toBe('سلام');
    expect(pickLocalized({ en: 'Hello' })).toBe('Hello');
    expect(pickLocalized({ ar: 'مرحبا' })).toBe('مرحبا');
    expect(pickLocalized('plain')).toBe('plain');
    expect(pickLocalized(null)).toBe('');
  });
});

describe('describeReveal', () => {
  test('renders MCQ correct options from the public payload', () => {
    const lines = describeReveal(
      'mcq',
      { correctOptionIds: ['b'] },
      {
        options: [
          { id: 'a', label: { ur: 'ا' }, arabic: 'ا' },
          { id: 'b', label: { ur: 'ب' }, arabic: 'ب' },
        ],
      },
    );
    expect(lines).toEqual(['ب']);
  });

  test('renders fill-blank accepted answers ordered by blank', () => {
    const lines = describeReveal(
      'fill_blank',
      { acceptedAnswers: { b1: ['بَ', 'با'], b2: ['تِ'] } },
      {
        parts: [
          { kind: 'blank', id: 'b1' },
          { kind: 'text', text: { ur: 'اور' } },
          { kind: 'blank', id: 'b2' },
        ],
      },
    );
    expect(lines).toEqual(['خالی جگہ 1: بَ / با', 'خالی جگہ 2: تِ']);
  });

  test('renders matches, ordering, classification and word selection', () => {
    expect(
      describeReveal(
        'matching',
        { correctMatches: { l1: 'r1' } },
        {
          left: [{ id: 'l1', text: { ur: 'حرف' } }],
          right: [{ id: 'r1', text: { ur: 'آواز' } }],
        },
      ),
    ).toEqual(['حرف ↔ آواز']);

    expect(
      describeReveal(
        'ordering',
        { correctOrderIds: ['i2', 'i1'] },
        { items: [{ id: 'i1', text: { ur: 'پہلا' } }, { id: 'i2', arabic: 'ا' }] },
      ),
    ).toEqual(['ا', 'پہلا']);

    expect(
      describeReveal(
        'classification',
        { correctAnswers: { i1: 'c1' } },
        {
          items: [{ id: 'i1', text: 'ا' }],
          categories: [{ id: 'c1', label: { ur: 'حروف' } }],
        },
      ),
    ).toEqual(['ا → حروف']);

    expect(
      describeReveal(
        'word_selection',
        { correctTokenIds: ['t1', 't2'] },
        {
          tokens: [
            { id: 't1', text: 'ا' },
            { id: 't2', text: 'ب' },
          ],
        },
      ),
    ).toEqual(['ا', 'ب']);
  });
});

describe('engine API client', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearEngineLearnerToken();
  });

  test('performs guest auth once and sends the learner token', async () => {
    const calls: Array<{ url: string; init: any }> = [];
    globalThis.fetch = jest.fn(async (url: any, init: any) => {
      calls.push({ url: String(url), init });
      if (String(url).endsWith('/api/v1/auth/learner/guest')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ token: 'learner-token' }),
        } as any;
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            learner: { id: 'l1', displayName: 'علی', locale: 'ur', xp: 0, level: 1 },
            course: { id: 'c1', title: { ur: 'کورس' }, subtitle: { ur: '' }, objective: { ur: '' } },
            modules: [],
            activeModuleId: null,
            nextLessonId: null,
            completedLessons: 0,
            totalLessons: 0,
          }),
      } as any;
    }) as any;

    const first = await ensureEngineLearnerToken({ displayName: 'علی' });
    const second = await ensureEngineLearnerToken();
    expect(first).toBe('learner-token');
    expect(second).toBe('learner-token');

    const path = await fetchCoursePath('arabic-foundations');
    expect(path.course.id).toBe('c1');
    expect(calls).toHaveLength(2);
    expect(calls[1].url).toContain('/api/v1/courses/arabic-foundations/path');
    expect(calls[1].init.headers.Authorization).toBe('Bearer learner-token');
  });

  test('submits attempts with the expected envelope', async () => {
    clearEngineLearnerToken();
    const bodies: any[] = [];
    globalThis.fetch = jest.fn(async (url: any, init: any) => {
      if (String(url).endsWith('/api/v1/auth/learner/guest')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ token: 't1' }),
        } as any;
      }
      bodies.push(JSON.parse(init.body));
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            attemptId: 'a1',
            itemId: 'i1',
            correct: true,
            score: 1,
            maxScore: 1,
            attemptNumber: 1,
            feedback: { kind: 'correct' },
            masteryUpdates: [],
            recommendation: null,
            sessionStatus: 'active',
            nextItem: null,
            result: null,
          }),
      } as any;
    }) as any;

    const result = await submitLessonAttempt('s1', {
      itemId: 'i1',
      response: { selectedOptionIds: ['b'] },
      responseTimeMs: 900,
    });
    expect(result.correct).toBe(true);
    expect(bodies[0]).toEqual({
      itemId: 'i1',
      response: { selectedOptionIds: ['b'] },
      responseTimeMs: 900,
    });
  });

  test('wraps API errors with code and status', async () => {
    clearEngineLearnerToken();
    globalThis.fetch = jest.fn(async (url: any) => {
      if (String(url).endsWith('/api/v1/auth/learner/guest')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ token: 't1' }),
        } as any;
      }
      return {
        ok: false,
        status: 422,
        text: async () =>
          JSON.stringify({ error: { code: 'LESSON_NOT_PUBLISHED', message: 'Not published' } }),
      } as any;
    }) as any;

    await expect(fetchCoursePath('arabic-foundations')).rejects.toMatchObject({
      name: 'EngineApiError',
      status: 422,
      code: 'LESSON_NOT_PUBLISHED',
    });
    expect(describeEngineError(new EngineApiError('x', 0, 'NETWORK_ERROR'))).toContain(
      'سرور',
    );
  });
});

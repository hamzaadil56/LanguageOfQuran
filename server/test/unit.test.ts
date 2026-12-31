import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COURSE_SETTINGS,
  DEFAULT_LESSON_SETTINGS,
  activityPayloadSchemas,
  lessonVersionDefinitionSchema,
  type ActivityType,
  type MasteryModel,
  type ReviewPolicy,
} from '@loq/contracts';
import {
  evaluateActivity,
  resolveFeedback,
  sanitizeActivityPayload,
} from '../src/modules/activities/registry';
import {
  computeGateResult,
  evaluateCondition,
  getEntryNodeId,
  resolveNextNode,
} from '../src/modules/learning/flowEngine';
import { computeMastery, type MasteryEvidenceInput } from '../src/modules/learning/mastery';
import { scheduleNextReview } from '../src/modules/learning/review';
import { decideAdaptive, type AdaptiveInput } from '../src/modules/learning/adaptive';
import { validateLessonVersionDefinition } from '../src/modules/authoring/validation';
import { buildSimulatedResponse } from '../src/modules/learning/service';
import { localized } from '@loq/contracts';

const text = (ur: string, en?: string) => localized(ur, en);

const payloads: Record<ActivityType, unknown> = {
  explanation: {
    blocks: { version: 1, blocks: [{ type: 'paragraph', text: text('وضاحت', 'Explanation') }] },
  },
  explore_collection: {
    items: [{ id: 'a', primary: 'ا', secondary: text('الف') }],
  },
  mcq: {
    options: [
      { id: 'a', label: text('ا') },
      { id: 'b', label: text('ب') },
    ],
    selectionMode: 'single',
    correctOptionIds: ['b'],
  },
  classification: {
    categories: [
      { id: 'cat1', label: text('حرف', 'Letter') },
      { id: 'cat2', label: text('حرکت', 'Haraka') },
    ],
    items: [
      { id: 'i1', text: 'ا', correctCategoryId: 'cat1' },
      { id: 'i2', text: 'بَ', correctCategoryId: 'cat2' },
    ],
  },
  matching: {
    left: [
      { id: 'l1', text: text('ا') },
      { id: 'l2', text: text('ب') },
    ],
    right: [
      { id: 'r1', text: text('الف') },
      { id: 'r2', text: text('باء') },
    ],
    correctMatches: { l1: 'r1', l2: 'r2' },
  },
  listening: {
    options: [
      { id: 'a', label: text('ا') },
      { id: 'b', label: text('ب') },
    ],
    correctOptionId: 'b',
    showTranscriptAfterSubmit: true,
  },
  speaking: { targetText: 'بَ' },
  fill_blank: {
    parts: [
      { kind: 'text', text: text('حرف') },
      { kind: 'blank', id: 'bl1', acceptedAnswers: ['بَ', 'ب'], inputMode: 'arabic' },
    ],
  },
  ordering: {
    items: [
      { id: 'i1', text: text('ا') },
      { id: 'i2', text: text('ب') },
      { id: 'i3', text: text('ت') },
    ],
    correctOrderIds: ['i1', 'i2', 'i3'],
  },
  diagram: {
    nodes: [
      { id: 'n1', label: text('حروف') },
      { id: 'n2', label: text('الف'), parentId: 'n1' },
    ],
  },
  image_question: {
    imageAssetId: 'asset-1',
    alt: text('حرف ب', 'Letter ب'),
    options: [
      { id: 'a', label: text('ا') },
      { id: 'b', label: text('ب') },
    ],
    correctOptionId: 'b',
  },
  word_selection: {
    tokens: [
      { id: 't1', text: 'ا', correct: true },
      { id: 't2', text: 'بَ', correct: false },
    ],
  },
  comparison: {
    columns: [
      { id: 'c1', label: text('حرف') },
      { id: 'c2', label: text('حرکت') },
    ],
    rows: [
      {
        id: 'r1',
        label: text('مثال'),
        cells: { c1: text('ب'), c2: text('بَ') },
      },
    ],
  },
  scenario: {
    scenario: text('ایک حرف دیکھیں', 'Look at a letter'),
    options: [
      { id: 'a', label: text('ا') },
      { id: 'b', label: text('ب') },
    ],
    correctOptionId: 'a',
  },
};

const answers: Record<ActivityType, unknown> = {
  explanation: { acknowledged: true },
  explore_collection: { acknowledged: true },
  mcq: { selectedOptionIds: ['b'] },
  classification: { answers: { i1: 'cat1', i2: 'cat2' } },
  matching: { matches: { l1: 'r1', l2: 'r2' } },
  listening: { selectedOptionId: 'b' },
  speaking: { recorded: true, selfAssessment: 'good' },
  fill_blank: { answers: { bl1: 'بَ' } },
  ordering: { order: ['i1', 'i2', 'i3'] },
  diagram: { acknowledged: true },
  image_question: { selectedOptionId: 'b' },
  word_selection: { selectedTokenIds: ['t1'] },
  comparison: { acknowledged: true },
  scenario: { selectedOptionId: 'a' },
};

describe('activity contract registry', () => {
  it('supports all 14 activity types with valid payloads', () => {
    expect(Object.keys(activityPayloadSchemas)).toHaveLength(14);
    for (const type of Object.keys(payloads) as ActivityType[]) {
      expect(activityPayloadSchemas[type].safeParse(payloads[type]).success, type).toBe(true);
      expect(evaluateActivity(type, payloads[type], answers[type]).correct, type).toBe(true);
    }
  });

  it('strips answer keys from public payloads', () => {
    const publicMcq = sanitizeActivityPayload('mcq', payloads.mcq) as Record<string, unknown>;
    expect(publicMcq).not.toHaveProperty('correctOptionIds');
    const publicMatching = sanitizeActivityPayload('matching', payloads.matching) as Record<string, unknown>;
    expect(publicMatching).not.toHaveProperty('correctMatches');
    const publicListening = sanitizeActivityPayload('listening', payloads.listening) as Record<string, unknown>;
    expect(publicListening).not.toHaveProperty('correctOptionId');
    const publicScenario = sanitizeActivityPayload('scenario', payloads.scenario) as Record<string, unknown>;
    expect(publicScenario).not.toHaveProperty('correctOptionId');
    const publicWord = sanitizeActivityPayload('word_selection', payloads.word_selection) as {
      tokens: Array<Record<string, unknown>>;
    };
    expect(publicWord.tokens.every(token => !('correct' in token))).toBe(true);
  });

  it('evaluates every type for incorrect answers', () => {
    expect(evaluateActivity('mcq', payloads.mcq, { selectedOptionIds: ['a'] }).correct).toBe(false);
    expect(
      evaluateActivity('classification', payloads.classification, {
        answers: { i1: 'cat1', i2: 'cat1' },
      }).correct,
    ).toBe(false);
    expect(evaluateActivity('matching', payloads.matching, { matches: { l1: 'r1', l2: 'r1' } }).correct).toBe(false);
    expect(evaluateActivity('listening', payloads.listening, { selectedOptionId: 'a' }).correct).toBe(false);
    expect(evaluateActivity('fill_blank', payloads.fill_blank, { answers: { bl1: 'ت' } }).correct).toBe(false);
    expect(evaluateActivity('ordering', payloads.ordering, { order: ['i1', 'i3', 'i2'] }).correct).toBe(false);
    expect(evaluateActivity('word_selection', payloads.word_selection, { selectedTokenIds: ['t1', 't2'] }).correct).toBe(false);
    expect(evaluateActivity('image_question', payloads.image_question, { selectedOptionId: 'a' }).correct).toBe(false);
    expect(evaluateActivity('scenario', payloads.scenario, { selectedOptionId: 'b' }).correct).toBe(false);
  });

  it('supports multi-select MCQ and Arabic normalisation in fill_blank', () => {
    const multi = {
      options: [
        { id: 'a', label: text('ا') },
        { id: 'b', label: text('ب') },
        { id: 'c', label: text('ت') },
      ],
      selectionMode: 'multiple',
      correctOptionIds: ['a', 'c'],
    };
    expect(evaluateActivity('mcq', multi, { selectedOptionIds: ['c', 'a'] }).correct).toBe(true);
    expect(evaluateActivity('mcq', multi, { selectedOptionIds: ['a'] }).correct).toBe(false);
    const blanks = {
      parts: [
        { kind: 'blank', id: 'b1', acceptedAnswers: ['بَ', 'ب'], inputMode: 'arabic' },
        { kind: 'blank', id: 'b2', acceptedAnswers: ['بَ'], inputMode: 'arabic' },
      ],
    };
    // Arabic blanks are not case-folded but tolerate surrounding whitespace.
    const partial = evaluateActivity('fill_blank', blanks, { answers: { b1: '  بَ ', b2: 'ب' } });
    expect(partial.correct).toBe(false);
    expect(partial.score).toBe(0.5);
  });

  it('resolves feedback messages from activity config', () => {
    const feedback = {
      correct: text('درست', 'Correct'),
      incorrect: text('غلط', 'Incorrect'),
      explanation: text('وضاحت', 'Explanation'),
    };
    const right = resolveFeedback(feedback, evaluateActivity('mcq', payloads.mcq, answers.mcq));
    expect(right.kind).toBe('correct');
    expect(right.message?.en).toBe('Correct');
    expect(right.explanation?.en).toBe('Explanation');
    const wrong = resolveFeedback(feedback, evaluateActivity('mcq', payloads.mcq, { selectedOptionIds: ['a'] }));
    expect(wrong.kind).toBe('incorrect');
    expect(wrong.message?.en).toBe('Incorrect');
    const revealed = resolveFeedback(feedback, evaluateActivity('mcq', payloads.mcq, { selectedOptionIds: ['a'] }));
    expect(revealed.correctAnswerReveal).toEqual({ correctOptionIds: ['b'] });
  });
});

describe('deterministic preview simulator', () => {
  it('builds correct and wrong responses for every type', () => {
    for (const type of Object.keys(payloads) as ActivityType[]) {
      const correct = buildSimulatedResponse(type, payloads[type], 'correct');
      expect(evaluateActivity(type, payloads[type], correct).correct, `correct ${type}`).toBe(true);
      const wrong = buildSimulatedResponse(type, payloads[type], 'wrong');
      const result = evaluateActivity(type, payloads[type], wrong);
      if (['explanation', 'explore_collection', 'diagram', 'comparison', 'speaking'].includes(type)) {
        // These types are acknowledgements or self-assessed and always complete.
        continue;
      }
      expect(result.correct, `wrong ${type}`).toBe(false);
    }
  });
});

describe('flow condition engine', () => {
  const facts = {
    attempt: { correct: false, attempts: 2, score: 0.5, hintsUsed: 1 },
    gate: { passed: false, accuracy: 0.6, weightedScore: 0.7 },
    hint: { used: 1 },
    session: { totalAnswered: 10, totalCorrect: 7 },
  };

  it('evaluates comparison and logical operators', () => {
    expect(evaluateCondition(null, facts)).toBe(true);
    expect(evaluateCondition({ fact: 'attempt.correct', op: 'eq', value: false }, facts)).toBe(true);
    expect(evaluateCondition({ fact: 'attempt.attempts', op: 'gte', value: 2 }, facts)).toBe(true);
    expect(evaluateCondition({ fact: 'attempt.attempts', op: 'gt', value: 2 }, facts)).toBe(false);
    expect(evaluateCondition({ fact: 'gate.accuracy', op: 'lt', value: 0.8 }, facts)).toBe(true);
    expect(evaluateCondition({ fact: 'attempt.hintsUsed', op: 'in', value: [0, 1] }, facts)).toBe(true);
    expect(
      evaluateCondition(
        {
          all: [
            { fact: 'gate.passed', op: 'eq', value: false },
            { any: [{ fact: 'hint.used', op: 'eq', value: 1 }, { fact: 'attempt.correct', op: 'eq', value: true }] },
          ],
        },
        facts,
      ),
    ).toBe(true);
    expect(evaluateCondition({ fact: 'missing.path', op: 'eq', value: undefined }, facts)).toBe(true);
  });

  it('selects the first matching transition by priority', () => {
    const snapshot = {
      nodes: [
        { id: 'a' },
        { id: 'b' },
        { id: 'c' },
        { id: 'd' },
      ] as never,
      transitions: [
        { id: 't1', fromNodeId: 'a', toNodeId: 'b', priority: 1, condition: null, label: null },
        { id: 't2', fromNodeId: 'a', toNodeId: 'c', priority: 0, condition: { fact: 'gate.passed', op: 'eq' as const, value: true }, label: null },
        { id: 't3', fromNodeId: 'a', toNodeId: 'd', priority: 0, condition: { fact: 'gate.passed', op: 'eq' as const, value: false }, label: null },
      ],
    };
    expect(resolveNextNode(snapshot, 'a', { gate: { passed: true } })).toBe('c');
    expect(resolveNextNode(snapshot, 'a', { gate: { passed: false } })).toBe('d');
    expect(resolveNextNode(snapshot, 'a', { gate: {} })).toBe('b');
    expect(resolveNextNode(snapshot, 'missing', {})).toBeNull();
  });

  it('computes gate results by accuracy and weight', () => {
    const snapshot = {
      activities: [
        { id: 'a1', nodeId: 'n1', position: 0, scoring: { weight: 2 } },
        { id: 'a2', nodeId: 'n1', position: 1, scoring: { weight: 1 } },
      ],
    } as never;
    const node = { id: 'n1' } as never;
    const result = computeGateResult(snapshot, node, [
      { activityId: 'a1', correct: true, score: 1 },
      { activityId: 'a2', correct: false, score: 0 },
    ]);
    expect(result.accuracy).toBe(0.5);
    expect(result.weightedScore).toBeCloseTo(2 / 3);
    expect(result.correct).toBe(1);
    expect(result.total).toBe(2);
  });

  it('picks the first node when no entry node is configured', () => {
    const snapshot = {
      entryNodeId: '',
      sections: [
        { id: 's2', position: 2 },
        { id: 's1', position: 1 },
      ],
      nodes: [
        { id: 'n-late', sectionId: 's2', position: 0 },
        { id: 'n-first', sectionId: 's1', position: 0 },
      ],
    } as never;
    expect(getEntryNodeId(snapshot)).toBe('n-first');
  });
});

describe('deterministic mastery model', () => {
  const model: MasteryModel = DEFAULT_COURSE_SETTINGS.masteryModel;
  const evidence = (overrides: Partial<MasteryEvidenceInput> = {}): MasteryEvidenceInput => ({
    score: 1,
    independent: true,
    transfer: true,
    stage: 'application',
    difficulty: 4,
    ...overrides,
  });

  it('never awards mastery from a single correct answer because of confidence scaling', () => {
    const single = computeMastery([evidence()], model);
    expect(single.evidenceCount).toBe(1);
    expect(single.confidence).toBe(0.25);
    expect(single.masteryScore).toBeLessThan(model.levels.mastered);
    expect(single.masteryLevel).not.toBe('mastered');
  });

  it('reaches mastery with repeated independent transfer evidence', () => {
    const many = computeMastery(
      Array.from({ length: 5 }, () => evidence()),
      model,
      { totalReviews: 4, successfulReviews: 4 },
    );
    expect(many.confidence).toBe(1);
    expect(many.masteryScore).toBeCloseTo(1);
    expect(many.masteryLevel).toBe('mastered');
  });

  it('discounts hints and lack of transfer evidence', () => {
    const hinted = computeMastery(
      Array.from({ length: 5 }, () => evidence({ independent: false, transfer: false, stage: 'retrieval', difficulty: 1 })),
      model,
    );
    expect(hinted.breakdown.independence).toBeLessThan(hinted.breakdown.accuracy);
    expect(hinted.breakdown.transfer).toBeCloseTo(0.6);
    expect(hinted.masteryLevel).not.toBe('mastered');
  });
});

describe('spaced repetition scheduler', () => {
  const policy: ReviewPolicy = DEFAULT_COURSE_SETTINGS.reviewPolicy;
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('grows intervals on success and caps at maxIntervalDays', () => {
    const first = scheduleNextReview(null, 'success', policy, now);
    expect(first.reviewCount).toBe(1);
    expect(first.intervalDays).toBe(1);
    expect(first.dueAt.toISOString()).toBe('2026-01-02T00:00:00.000Z');

    let state = first;
    for (let i = 0; i < 20; i += 1) {
      state = scheduleNextReview(state, 'success', policy, now);
    }
    expect(state.intervalDays).toBeLessThanOrEqual(policy.maxIntervalDays);
    expect(state.easeFactor).toBeLessThanOrEqual(3);
  });

  it('shortens the interval and resets the ladder on lapse', () => {
    let state = scheduleNextReview(null, 'success', policy, now);
    state = scheduleNextReview(state, 'success', policy, now);
    state = scheduleNextReview(state, 'success', policy, now);
    const before = state.intervalDays;
    const lapsed = scheduleNextReview(state, 'failure', policy, now);
    expect(lapsed.intervalIndex).toBe(0);
    expect(lapsed.intervalDays).toBeLessThan(before);
    expect(lapsed.dueAt.getTime()).toBeGreaterThan(now.getTime());
  });
});

describe('explainable adaptive policy', () => {
  const base: AdaptiveInput = {
    mode: 'suggest',
    correct: false,
    attemptNumber: 1,
    maxAttempts: 2,
    hintsAvailable: 2,
    hintsUsed: 0,
    activity: {
      id: 'a1',
      activityType: 'mcq',
      difficulty: 2,
      cognitiveStage: 'retrieval',
      conceptIds: ['c1'],
    },
    mastery: { c1: { masteryScore: 0.3, masteryLevel: 'emerging' } },
    alternatives: [],
    prerequisiteGaps: [],
  };

  it('does nothing when the mode is off', () => {
    expect(decideAdaptive({ ...base, mode: 'off' })).toBeNull();
  });

  it('asks for a hint-backed retry while attempts remain', () => {
    const decision = decideAdaptive(base);
    expect(decision?.action).toBe('repeat_activity');
    expect(decision?.reasonCode).toBe('RETRY_WITH_HINT_AVAILABLE');
  });

  it('routes to a configured alternative after exhausting attempts', () => {
    const decision = decideAdaptive({
      ...base,
      attemptNumber: 2,
      hintsUsed: 2,
      alternatives: [
        {
          targetActivityId: 'a-alt',
          targetNodeId: 'n-alt',
          kind: 'extra_example',
          conceptId: 'c1',
        },
      ],
    });
    expect(decision?.action).toBe('additional_example');
    expect(decision?.reasonCode).toBe('ALTERNATIVE_EXTRA_EXAMPLE');
    expect(decision?.targetNodeId).toBe('n-alt');
    expect(decision?.targetActivityId).toBe('a-alt');
  });

  it('suggests prerequisite review before repeating low mastery content', () => {
    const decision = decideAdaptive({
      ...base,
      attemptNumber: 2,
      hintsUsed: 2,
      prerequisiteGaps: [{ conceptId: 'pre1', conceptTitle: text('پیشگی') }],
    });
    expect(decision?.action).toBe('review_prerequisite');
    expect(decision?.conceptId).toBe('pre1');
  });

  it('recommends a harder alternative for mastered independent responses', () => {
    const decision = decideAdaptive({
      ...base,
      correct: true,
      hintsUsed: 0,
      activity: { ...base.activity, difficulty: 4, cognitiveStage: 'application' },
      mastery: { c1: { masteryScore: 0.95, masteryLevel: 'mastered' } },
      alternatives: [
        {
          targetActivityId: 'hard',
          targetNodeId: 'n-hard',
          kind: 'harder_activity',
          conceptId: 'c1',
        },
      ],
    });
    expect(decision?.action).toBe('increase_difficulty');
    expect(decision?.targetNodeId).toBe('n-hard');
  });

  it('is deterministic for identical inputs', () => {
    expect(decideAdaptive(base)).toEqual(decideAdaptive(base));
  });
});

describe('lesson definition validation', () => {
  const s1 = randomUUID();
  const n1 = randomUUID();
  const n2 = randomUUID();
  const a1 = randomUUID();
  const base = {
    entryNodeId: n1,
    sections: [
      { id: s1, key: 'learn', title: text('سمجھ'), icon: '◈', kind: 'lesson' as const, position: 0 },
    ],
    nodes: [
      { id: n1, sectionId: s1, key: 'practice', kind: 'activity' as const, title: text('مشق'), position: 0, config: {} },
      { id: n2, sectionId: null, key: 'result', kind: 'result' as const, title: text('نتیجہ'), position: 1, config: { title: text('مکمل') } },
    ],
    activities: [
      {
        id: a1,
        nodeId: n1,
        key: 'act-1',
        position: 0,
        activityType: 'mcq' as const,
        prompt: text('سوال', 'Question'),
        payload: payloads.mcq,
        hints: [],
        feedback: {},
        cognitiveStage: 'retrieval' as const,
        communicationModes: ['text' as const],
        difficulty: 1,
        estimatedSeconds: 20,
        scoring: { weight: 1, masteryWeight: 1 },
        conceptIds: [],
        objectiveIds: [],
        origin: 'human' as const,
      },
    ],
    transitions: [
      { id: randomUUID(), fromNodeId: n1, toNodeId: n2, priority: 0, condition: null },
    ],
    settings: DEFAULT_LESSON_SETTINGS,
  };

  it('accepts a valid lesson and does not warn about a present result node', () => {
    const parsed = lessonVersionDefinitionSchema.parse(base);
    const result = validateLessonVersionDefinition(parsed);
    expect(result.errors).toEqual([]);
    expect(result.warnings.some(w => w.code === 'NO_RESULT_NODE')).toBe(false);
  });

  it('rejects dead ends, bad payloads, and unknown references', () => {
    const broken = {
      ...base,
      activities: [
        {
          ...base.activities[0],
          payload: { ...(payloads.mcq as Record<string, unknown>), correctOptionIds: ['zzz'] },
        },
      ],
      transitions: [],
    };
    const parsed = lessonVersionDefinitionSchema.parse(broken);
    const result = validateLessonVersionDefinition(parsed);
    expect(result.errors.map(error => error.code)).toEqual(
      expect.arrayContaining(['UNKNOWN_CORRECT_OPTION', 'DEAD_END_NODE']),
    );
    const missingRef = lessonVersionDefinitionSchema.parse({
      ...base,
      transitions: [{ id: randomUUID(), fromNodeId: n1, toNodeId: randomUUID(), priority: 0, condition: null }],
    });
    expect(validateLessonVersionDefinition(missingRef).errors.some(e => e.code === 'TRANSITION_MISSING_TARGET')).toBe(true);
  });

  it('flags AI-drafted activities and optionally requires review warnings', () => {
    const ai = lessonVersionDefinitionSchema.parse({
      ...base,
      activities: [{ ...base.activities[0], origin: 'ai_draft' as const }],
    });
    const withoutFlag = validateLessonVersionDefinition(ai);
    expect(withoutFlag.warnings.some(w => w.code === 'AI_DRAFT_CONTENT')).toBe(true);
    const withFlag = validateLessonVersionDefinition(ai, { requireReviewForAi: true });
    expect(withFlag.warnings.some(w => w.code === 'AI_REVIEW_REQUIRED')).toBe(true);
  });
});

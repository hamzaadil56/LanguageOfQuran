import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  DEFAULT_LESSON_SETTINGS,
  lessonVersionDefinitionSchema,
  localized,
  type PublicActivityItem,
} from '@loq/contracts';
import { buildApp } from '../src/app';
import { closeDb, getDb } from '../src/db/client';
import { courses, modules, reviewItems } from '../src/db/schema';

const DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgres://localhost:5432/language_of_quran_test';

let app: Awaited<ReturnType<typeof buildApp>>;
let adminToken = '';
let authorToken = '';
let reviewerToken = '';
let seedLesson1Id = '';
let seedLesson2Id = '';
let seedDraftLessonId = '';
let seedDraftVersionId = '';

type ApiResponse<T = any> = { status: number; body: T };

async function api<T = any>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  token?: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  const res = await app.inject({
    method,
    url,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    ...(body !== undefined ? { payload: body as object } : {}),
  });
  let parsed: unknown = null;
  try {
    parsed = res.body ? JSON.parse(res.body) : null;
  } catch {
    parsed = res.body;
  }
  return { status: res.statusCode, body: parsed as T };
}

const en = (value: unknown) => {
  const text = value as Record<string, string>;
  return text.en ?? text.ur;
};

async function login(email: string, password: string) {
  const res = await api('POST', '/api/v1/auth/admin/login', undefined, { email, password });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

async function guest(displayName: string): Promise<{ token: string; id: string }> {
  const res = await api('POST', '/api/v1/auth/learner/guest', undefined, {
    displayName,
    locale: 'ur',
  });
  expect(res.status).toBe(200);
  return { token: res.body.token, id: res.body.user.id };
}

async function getSession(sessionId: string, token: string) {
  const res = await api('GET', `/api/v1/sessions/${sessionId}`, token);
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body;
}

function correctResponse(item: PublicActivityItem): unknown {
  const payload = item.publicPayload as Record<string, any>;
  switch (item.activityType) {
    case 'explanation':
    case 'explore_collection':
    case 'diagram':
    case 'comparison':
      return { acknowledged: true };
    case 'mcq': {
      const prompt = en(item.prompt);
      if (prompt === 'What holds the foundational place in the Arabic language?') {
        return { selectedOptionIds: ['letters'] };
      }
      if (prompt === 'Identify this letter: ب') {
        return { selectedOptionIds: ['b'] };
      }
      if (prompt === 'Select the letter with a kasra.') {
        return { selectedOptionIds: ['b'] };
      }
      if (prompt === 'Which letter has a fatha?') {
        return { selectedOptionIds: ['a'] };
      }
      if (prompt === 'What is a letter with a damma called?') {
        return { selectedOptionIds: ['c'] };
      }
      if (prompt === 'How many letters are there in Huruf al-Hijja?') {
        return { selectedOptionIds: ['b'] };
      }
      if (prompt === 'Which sequence is correct?') {
        return { selectedOptionIds: ['a'] };
      }
      throw new Error(`Unhandled MCQ prompt in test helper: ${prompt}`);
    }
    case 'classification':
      return {
        answers: {
          c1: 'huruf',
          c2: 'harakat',
          c3: 'huruf',
          c4: 'harakat',
          c5: 'huruf',
          c6: 'harakat',
        },
      };
    case 'matching':
      return { matches: { l1: 'r1', l2: 'r2', l3: 'r3' } };
    case 'ordering':
      return { order: (payload.items as Array<{ id: string }>).map(entry => entry.id) };
    case 'word_selection':
      return { selectedTokenIds: ['t1', 't3'] };
    case 'listening':
      return { selectedOptionId: 'a' };
    case 'fill_blank':
      return { answers: {} };
    case 'speaking':
      return { recorded: true, selfAssessment: 'good' };
    case 'image_question':
    case 'scenario':
      return { selectedOptionId: payload.options?.[0]?.id ?? 'a' };
    default:
      throw new Error(`Unhandled activity type ${item.activityType}`);
  }
}

function wrongResponse(item: PublicActivityItem): unknown {
  switch (item.activityType) {
    case 'mcq':
      return { selectedOptionIds: ['__definitely_wrong__'] };
    case 'classification':
      return { answers: { c1: 'harakat', c2: 'huruf', c3: 'harakat', c4: 'huruf', c5: 'harakat', c6: 'huruf' } };
    case 'matching':
      return { matches: { l1: 'r3', l2: 'r1', l3: 'r2' } };
    case 'listening':
      return { selectedOptionId: 'b' };
    default:
      return {};
  }
}

interface RunOptions {
  token: string;
  lessonId: string;
  onItem?: (item: PublicActivityItem, attemptIndex: number) => unknown | undefined;
  /** Called before submitting the first attempt for an item. */
  beforeItem?: (item: PublicActivityItem, sessionId: string) => Promise<void>;
  maxSteps?: number;
}

async function runSession(options: RunOptions) {
  const { token, lessonId } = options;
  const launch = await api('POST', `/api/v1/lessons/${lessonId}/sessions`, token, {});
  expect(launch.status, JSON.stringify(launch.body)).toBe(200);
  const sessionId = launch.body.id as string;
  let view = launch.body;
  const seenItems = new Set<string>();
  const history: Array<{ item: PublicActivityItem; result: any }> = [];
  let steps = 0;
  const maxSteps = options.maxSteps ?? 80;

  while (view.status === 'active' && steps < maxSteps) {
    const item = view.currentItem as PublicActivityItem;
    expect(item).toBeTruthy();
    if (!seenItems.has(item.itemId)) {
      seenItems.add(item.itemId);
      if (options.beforeItem) {
        await options.beforeItem(item, sessionId);
      }
    }
    const response =
      options.onItem?.(item, history.length) ?? correctResponse(item);
    const attempt = await api('POST', `/api/v1/sessions/${sessionId}/attempts`, token, {
      itemId: item.itemId,
      response,
      responseTimeMs: 1200,
    });
    expect(attempt.status, JSON.stringify(attempt.body)).toBe(200);
    history.push({ item, result: attempt.body });
    if (attempt.body.sessionStatus === 'completed') {
      return { sessionId, history, result: attempt.body.result, last: attempt.body };
    }
    expect(attempt.body.nextItem).toBeTruthy();
    view = await getSession(sessionId, token);
    steps += 1;
  }
  throw new Error(`Session did not complete within ${maxSteps} steps (status=${view.status})`);
}

beforeAll(async () => {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const db = drizzle(pool);
  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), 'drizzle'),
  });
  await pool.end();

  execSync('npm run db:seed', {
    cwd: process.cwd(),
    env: {
      ...process.env,
      DATABASE_URL,
      SEED_RESET: 'true',
      JWT_SECRET: process.env.JWT_SECRET ?? 'test-secret-that-is-long-enough',
    },
    stdio: 'pipe',
  });

  app = await buildApp();
  await app.ready();

  adminToken = await login('admin@loq.local', process.env.SEED_ADMIN_PASSWORD ?? 'admin123');
  authorToken = await login(
    process.env.SEED_AUTHOR_EMAIL ?? 'author@loq.local',
    process.env.SEED_AUTHOR_PASSWORD ?? 'author123',
  );
  reviewerToken = await login(
    process.env.SEED_REVIEWER_EMAIL ?? 'reviewer@loq.local',
    process.env.SEED_REVIEWER_PASSWORD ?? 'reviewer123',
  );

  const seedModules = await api('GET', '/api/v1/admin/modules', adminToken);
  expect(seedModules.status).toBe(200);
  expect(seedModules.body.pathway.slug).toBe('language-of-quran');
  const seedModule = seedModules.body.modules.find((m: any) => m.slug === 'first-step');
  expect(seedModule).toMatchObject({
    slug: 'first-step',
    topicsCount: 1,
    lessonsCount: 3,
    publishedLessonsCount: 2,
  });
  const structure = await api('GET', `/api/v1/admin/modules/${seedModule.id}`, adminToken);
  expect(structure.status).toBe(200);
  const seedLessons = structure.body.module.topics.flatMap((m: any) =>
    m.lessons,
  );
  seedLesson1Id = seedLessons.find((l: any) => l.slug === 'huruf-al-hijja').id;
  seedLesson2Id = seedLessons.find((l: any) => l.slug === 'huruf-order-practice').id;
  const draftLesson = seedLessons.find((l: any) => l.slug === 'harakat-draft-practice');
  seedDraftLessonId = draftLesson.id;
  seedDraftVersionId = draftLesson.draftVersionId;
  expect(seedLesson1Id && seedLesson2Id && seedDraftVersionId).toBeTruthy();
});

afterAll(async () => {
  if (app) {
    await app.close();
  }
  await closeDb();
});

describe('auth, RBAC and admin overview', () => {
  it('rejects bad credentials and unauthenticated requests', async () => {
    const bad = await api('POST', '/api/v1/auth/admin/login', undefined, {
      email: 'admin@loq.local',
      password: 'wrong-password',
    });
    expect(bad.status).toBe(401);
    const unauth = await api('GET', '/api/v1/admin/overview');
    expect(unauth.status).toBe(401);
  });

  it('returns staff identity from /auth/me and blocks learners from admin routes', async () => {
    const me = await api('GET', '/api/v1/auth/me', adminToken);
    expect(me.status).toBe(200);
    expect(me.body.user.role).toBe('admin');

    const learner = await guest('RBAC Learner');
    const learnerMe = await api('GET', '/api/v1/auth/me', learner.token);
    expect(learnerMe.status).toBe(200);
    expect(learnerMe.body.user.role).toBe('learner');

    const forbidden = await api('GET', '/api/v1/admin/overview', learner.token);
    expect(forbidden.status).toBe(403);
    const staffOverview = await api('GET', '/api/v1/admin/overview', reviewerToken);
    expect(staffOverview.status).toBe(200);
    expect(staffOverview.body.counts.modules).toBeGreaterThanOrEqual(1);
    expect(staffOverview.body.learning.sessions).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(staffOverview.body.recentAudit)).toBe(true);

    const learnerModules = await api('GET', '/api/v1/admin/modules', learner.token);
    expect(learnerModules.status).toBe(403);
  });

  it('removes legacy course endpoints and validates module lookups', async () => {
    expect((await api('GET', '/api/v1/admin/courses', adminToken)).status).toBe(404);
    expect((await api('POST', '/api/v1/admin/courses', adminToken, {
      slug: 'legacy-course', title: localized('کورس', 'Legacy Course'),
    })).status).toBe(404);
    expect((await api('GET', '/api/v1/courses/default/path', adminToken)).status).toBe(404);
    const missing = await api('GET', `/api/v1/admin/modules/${randomUUID()}`, adminToken);
    expect(missing.status).toBe(404);
    expect(missing.body.error.message).toBe('Module not found');
    expect((await api('PATCH', `/api/v1/admin/modules/${randomUUID()}`, authorToken, {
      symbol: '✎',
    })).status).toBe(404);
    expect((await api('DELETE', `/api/v1/admin/modules/${randomUUID()}`, authorToken)).status).toBe(404);
    const invalid = await api('GET', '/api/v1/admin/modules/not-a-uuid', adminToken);
    expect(invalid.status).toBe(400);
  });

  it('enforces workflow role separation', async () => {
    const versions = await api(
      'GET',
      `/api/v1/admin/lessons/${seedDraftLessonId}/versions`,
      authorToken,
    );
    const versionId = versions.body.versions.find((v: any) => v.status === 'draft').id;

    const reviewerEdit = await api(
      'PUT',
      `/api/v1/admin/versions/${versionId}/definition`,
      reviewerToken,
      { definition: {} },
    );
    expect(reviewerEdit.status).toBe(403);

    const authorReview = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/review`,
      authorToken,
      { decision: 'approve' },
    );
    expect(authorReview.status).toBe(403);

    const authorPublish = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/publish`,
      authorToken,
      {},
    );
    expect(authorPublish.status).toBe(403);
  });

  it('exposes health and OpenAPI documents', async () => {
    const health = await api('GET', '/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    const openapi = await api('GET', '/api/openapi.json');
    expect(openapi.status).toBe(200);
    expect(openapi.body.openapi).toBe('3.0.3');
    expect(openapi.body.paths['/api/v1/sessions/{sessionId}/attempts']).toBeTruthy();
  });
});

describe('learner delivery: full lesson 1 flow', () => {
  let learner: { token: string; id: string };
  let sessionId = '';
  let runResult: any;

  it('returns a locked/available pathway from backend data', async () => {
    learner = await guest('Full Flow Learner');
    const pathRes = await api('GET', '/api/v1/pathway/path', learner.token);
    expect(pathRes.status).toBe(200);
    expect(pathRes.body.pathway.title.en).toBe('Language of Quran');
    expect(pathRes.body.pathway.title.ur).toBe('زبانِ قرآن');
    const lessons = pathRes.body.modules[0].topics[0].lessons;
    expect(lessons.map((l: any) => l.slug)).toEqual([
      'huruf-al-hijja',
      'huruf-order-practice',
      // draft lesson is not published, so it is not exposed to learners
    ]);
    expect(lessons[0].status).toBe('available');
    expect(lessons[1].status).toBe('locked');
    expect(lessons[0].milestones.length).toBe(4);
    expect(lessons[0].milestones.map((m: any) => m.status)).toEqual([
      'available',
      'available',
      'available',
      'available',
    ]);
    expect(pathRes.body.nextLessonId).toBe(seedLesson1Id);

    const staffOnPath = await api('GET', '/api/v1/pathway/path', adminToken);
    expect(staffOnPath.status).toBe(400);
    expect(staffOnPath.body.error.code).toBe('LEARNER_REQUIRED');
  });

  it('blocks launching a locked lesson', async () => {
    const locked = await api('POST', `/api/v1/lessons/${seedLesson2Id}/sessions`, learner.token, {});
    expect(locked.status).toBe(403);
    expect(locked.body.error.code).toBe('LESSON_LOCKED');
  });

  it('delivers activities sequentially, supports hints, retries, idempotency, and completes with mastery', async () => {
    let hintChecked = false;
    let classifyRetried = false;
    let warmupItemId = '';

    const outcome = await runSession({
      token: learner.token,
      lessonId: seedLesson1Id,
      beforeItem: async (item, sid) => {
        if (item.activityType === 'mcq' && !hintChecked) {
          hintChecked = true;
          warmupItemId = item.itemId;
          expect(item.hintsAvailable).toBe(1);
          const hint1 = await api('POST', `/api/v1/sessions/${sid}/hint`, learner.token, {
            itemId: item.itemId,
          });
          expect(hint1.status).toBe(200);
          expect(hint1.body.hint.index).toBe(1);
          expect(hint1.body.hintsUsed).toBe(1);
          const hint2 = await api('POST', `/api/v1/sessions/${sid}/hint`, learner.token, {
            itemId: item.itemId,
          });
          expect(hint2.status).toBe(422);
          expect(hint2.body.error.code).toBe('NO_MORE_HINTS');

          const view = await getSession(sid, learner.token);
          expect(view.currentItem.hintsUsed).toBe(1);
        }
      },
      onItem: item => {
        if (item.activityType === 'classification' && !classifyRetried) {
          classifyRetried = true;
          return wrongResponse(item);
        }
        return correctResponse(item);
      },
    });
    runResult = outcome;
    sessionId = outcome.sessionId;

    expect(runResult.result.percentage).toBe(100);
    expect(runResult.result.correct).toBe(16);
    expect(runResult.result.total).toBe(16);
    expect(runResult.result.xpEarned).toBe(185);
    expect(runResult.result.title.en).toContain('Well done');
    expect(runResult.result.concepts.length).toBe(5);
    expect(runResult.result.nextLessonId).toBe(seedLesson2Id);

    // Retry stayed on the same activity, then progressed.
    const classifyAttempts = runResult.history.filter(
      (entry: any) => entry.item.activityType === 'classification',
    );
    expect(classifyAttempts).toHaveLength(2);
    expect(classifyAttempts[0].item.itemId).toBe(classifyAttempts[1].item.itemId);
    expect(classifyAttempts[0].result.correct).toBe(false);
    expect(classifyAttempts[0].result.recommendation.reasonCode).toBe('RETRY_WITH_HINT_AVAILABLE');
    expect(classifyAttempts[1].result.correct).toBe(true);
    expect(classifyAttempts[0].result.attemptNumber).toBe(1);

    // Mastery evidence was captured; warmup had a hint so independence is discounted.
    const firstAttempt = runResult.history[0];
    expect(firstAttempt.result.masteryUpdates.length).toBeGreaterThan(0);
    expect(firstAttempt.result.masteryUpdates[0].evidenceCount).toBe(1);
    expect(firstAttempt.result.masteryUpdates.some((u: any) => u.masteryLevel === 'mastered')).toBe(false);

    // Completed session returns the final result and no current item.
    const finalView = await api('GET', `/api/v1/sessions/${sessionId}`, learner.token);
    expect(finalView.body.status).toBe('completed');
    expect(finalView.body.currentItem).toBeNull();
    expect(finalView.body.result.percentage).toBe(100);

    // Other learners cannot read this session.
    const intruder = await guest('Intruder');
    const forbidden = await api('GET', `/api/v1/sessions/${sessionId}`, intruder.token);
    expect(forbidden.status).toBe(403);

    // Another attempt on a completed session is rejected.
    const late = await api('POST', `/api/v1/sessions/${sessionId}/attempts`, learner.token, {
      itemId: warmupItemId,
      response: { selectedOptionIds: ['letters'] },
    });
    expect(late.status).toBe(409);
  });

  it('handles idempotent attempt submission', async () => {
    const learner2 = await guest('Idempotency Learner');
    const launch = await api('POST', `/api/v1/lessons/${seedLesson1Id}/sessions`, learner2.token, {});
    expect(launch.status).toBe(200);
    const { id: sid, currentItem } = launch.body;
    const body = {
      itemId: currentItem.itemId,
      response: correctResponse(currentItem),
      responseTimeMs: 500,
      idempotencyKey: 'idem-key-12345678',
    };
    const first = await api('POST', `/api/v1/sessions/${sid}/attempts`, learner2.token, body);
    expect(first.status).toBe(200);
    const replay = await api('POST', `/api/v1/sessions/${sid}/attempts`, learner2.token, body);
    expect(replay.status).toBe(200);
    expect(replay.body.attemptId).toBe(first.body.attemptId);
    expect(replay.body.nextItem.itemId).toBe(first.body.nextItem.itemId);

    // Reusing the key for a different session conflicts.
    const other = await api('POST', `/api/v1/sessions/${sid}/attempts`, learner2.token, {
      ...body,
      idempotencyKey: 'another-key-123456',
    });
    expect(other.status).toBe(409);
    expect(other.body.error.code).toBe('ITEM_MISMATCH');
  });

  it('persists learner progress, XP, mastery, review items and recommendations', async () => {
    const progress = await api('GET', '/api/v1/learners/me', learner.token);
    expect(progress.status).toBe(200);
    expect(progress.body.xp).toBe(185);
    expect(progress.body.level).toBe(2);
    expect(progress.body.streak).toBe(1);
    expect(progress.body.completedLessons[0].lessonId).toBe(seedLesson1Id);
    expect(progress.body.mastery.length).toBeGreaterThan(0);
    for (const item of progress.body.mastery) {
      expect(item.masteryScore).toBeGreaterThan(0);
      expect(item.evidenceCount).toBeGreaterThan(0);
      expect(item.breakdown).toHaveProperty('accuracy');
    }

    const reviewRes = await api('GET', '/api/v1/learners/me/review-items', learner.token);
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.items.length).toBe(5);
    for (const item of reviewRes.body.items) {
      expect(new Date(item.dueAt).getTime()).toBeGreaterThan(Date.now() - 1000);
      expect(item.reviewCount).toBeGreaterThan(0);
      expect(item.lastOutcome).toBe('success');
    }

    // Make one review due and check that recommendations surface it with a target lesson.
    const db = getDb();
    const [firstReview] = await db
      .select()
      .from(reviewItems)
      .where(eq(reviewItems.learnerId, learner.id))
      .limit(1);
    await db
      .update(reviewItems)
      .set({ dueAt: new Date(Date.now() - 60_000) })
      .where(eq(reviewItems.id, firstReview.id));
    const recs = await api('GET', '/api/v1/learners/me/recommendations', learner.token);
    expect(recs.status).toBe(200);
    const dueRec = recs.body.recommendations.find((r: any) => r.reasonCode === 'SPACED_REVIEW_DUE');
    expect(dueRec).toBeTruthy();
    expect(dueRec.action).toBe('schedule_review');
    expect(dueRec.lessonId).toBe(seedLesson1Id);
    expect(dueRec.explanation.ur).toBeTruthy();

    // Unlocking: second lesson is now available.
    const pathRes = await api('GET', '/api/v1/pathway/path', learner.token);
    const lessons = pathRes.body.modules[0].topics[0].lessons;
    expect(lessons[0].status).toBe('completed');
    expect(lessons[1].status).toBe('available');
    expect(pathRes.body.nextLessonId).toBe(seedLesson2Id);
    expect(pathRes.body.completedLessons).toBe(1);
    expect(pathRes.body.learner.xp).toBe(185);
    expect(pathRes.body.activeModuleId).toBe(pathRes.body.modules[0].id);
  });

  it('records learner events idempotently and rejects foreign sessions', async () => {
    const event = {
      clientEventId: `evt-${randomUUID()}`,
      eventType: 'lesson_viewed',
      sessionId,
      payload: { source: 'integration-test' },
    };
    const first = await api('POST', '/api/v1/learners/me/events', learner.token, {
      events: [event],
    });
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ accepted: 1, received: 1 });
    const replay = await api('POST', '/api/v1/learners/me/events', learner.token, {
      events: [event],
    });
    expect(replay.body).toEqual({ accepted: 0, received: 1 });
    const foreign = await api('POST', '/api/v1/learners/me/events', learner.token, {
      events: [
        {
          clientEventId: `evt-${randomUUID()}`,
          eventType: 'lesson_viewed',
          sessionId: '00000000-0000-4000-8000-000000000000',
        },
      ],
    });
    expect(foreign.status).toBe(403);

    const viaSession = await api('POST', `/api/v1/sessions/${sessionId}/events`, learner.token, {
      events: [
        {
          clientEventId: `evt-${randomUUID()}`,
          eventType: 'hint_opened',
          payload: { itemId: 'demo' },
        },
      ],
    });
    expect(viaSession.status).toBe(200);
    expect(viaSession.body.accepted).toBe(1);
  });
});

describe('adaptive remediation with gate failure', () => {
  it('routes a failing assessment to remediation and back through the gate', async () => {
    const weak = await guest('Remediation Learner');
    let gateFailures = 0;
    let sawRemediation = false;
    let firstGateAttemptCount = 0;

    const outcome = await runSession({
      token: weak.token,
      lessonId: seedLesson1Id,
      onItem: (item, index) => {
        if (item.nodeKind === 'assessment') {
          if (!sawRemediation) {
            firstGateAttemptCount += 1;
            gateFailures += 1;
            return wrongResponse(item);
          }
          return correctResponse(item);
        }
        if (
          item.activityType === 'explanation' &&
          en(item.prompt) === 'Review: Harakat'
        ) {
          sawRemediation = true;
          return { acknowledged: true };
        }
        void index;
        return correctResponse(item);
      },
    });

    expect(firstGateAttemptCount).toBe(5);
    expect(gateFailures).toBe(5);
    expect(sawRemediation).toBe(true);
    expect(outcome.result.total).toBe(22);
    expect(outcome.result.correct).toBe(17);
    expect(outcome.result.percentage).toBe(77);
    expect(outcome.result.xpEarned).toBe(195);
    expect(outcome.result.percentage).toBeLessThan(100);

    // Adaptive decisions were persisted for the wrong gate answers.
    const analytics = await api(
      'GET',
      `/api/v1/admin/lessons/${seedLesson1Id}/analytics`,
      adminToken,
    );
    expect(analytics.status).toBe(200);
    expect(analytics.body.adaptiveDecisions.length).toBeGreaterThan(0);

    // Spaced-repetition evidence recorded the failed gate attempts even though
    // the learner later passed the gate on the retry route.
    const db = getDb();
    const weakReviews = await db
      .select()
      .from(reviewItems)
      .where(eq(reviewItems.learnerId, weak.id));
    expect(weakReviews.some(item => item.failureCount > 0)).toBe(true);
  });
});

describe('lesson analytics', () => {
  it('aggregates sessions, attempts, concepts and adaptive decisions excluding previews', async () => {
    const before = await api(
      'GET',
      `/api/v1/admin/lessons/${seedLesson1Id}/analytics`,
      authorToken,
    );
    expect(before.status).toBe(200);
    const data = before.body;
    expect(data.lessonId).toBe(seedLesson1Id);
    // Three learners: full flow, idempotency learner (abandoned/still active), remediation learner.
    expect(data.sessions.started).toBe(3);
    expect(data.sessions.completed).toBe(2);
    expect(data.sessions.completionRate).toBeCloseTo(2 / 3);
    expect(data.sessions.avgScore).toBeGreaterThan(50);
    expect(data.activities.length).toBeGreaterThanOrEqual(16);
    const warmup = data.activities.find((a: any) => en(a.prompt) === 'What holds the foundational place in the Arabic language?');
    expect(warmup.attempts).toBeGreaterThanOrEqual(3);
    expect(warmup.activityType).toBe('mcq');
    expect(warmup.learners).toBeGreaterThanOrEqual(2);
    expect(warmup.hints).toBeGreaterThanOrEqual(1);
    expect(warmup.avgResponseMs).toBeGreaterThan(0);
    expect(data.concepts.length).toBe(5);
    const huruf = data.concepts.find((c: any) => c.conceptTitle.en === 'Arabic letters (Huruf al-Hijja)');
    expect(huruf).toBeTruthy();
    expect(huruf.avgMastery).toBeGreaterThan(0);
    expect(
      data.adaptiveDecisions.some((d: any) => d.reasonCode === 'RETRY_WITH_HINT_AVAILABLE'),
    ).toBe(true);

    // Preview sessions must not change analytics counts.
    const preview = await api(
      'POST',
      `/api/v1/lessons/${seedLesson1Id}/sessions`,
      adminToken,
      { preview: true },
    );
    expect(preview.status).toBe(200);
    expect(preview.body.isPreview).toBe(true);
    let previewView = preview.body;
    let previewSteps = 0;
    while (previewView.status === 'active' && previewSteps < 30) {
      const item = previewView.currentItem;
      const auto = await api(
        'POST',
        `/api/v1/sessions/${previewView.id}/preview/auto-answer`,
        adminToken,
        { itemId: item.itemId, mode: previewSteps === 4 ? 'wrong' : 'correct' },
      );
      expect(auto.status, JSON.stringify(auto.body)).toBe(200);
      if (auto.body.sessionStatus === 'completed') {
        expect(auto.body.result.percentage).toBe(100);
        break;
      }
      previewView = await getSession(previewView.id, adminToken);
      previewSteps += 1;
    }

    const after = await api(
      'GET',
      `/api/v1/admin/lessons/${seedLesson1Id}/analytics`,
      authorToken,
    );
    expect(after.status).toBe(200);
    expect(after.body.sessions).toEqual(before.body.sessions);
    expect(after.body.activities).toEqual(before.body.activities);
    expect(after.body.adaptiveDecisions).toEqual(before.body.adaptiveDecisions);
  });

  it('aggregates course analytics and platform metrics', async () => {
    const courseAnalytics = await api(
      'GET',
      '/api/v1/admin/pathway/analytics',
      reviewerToken,
    );
    expect(courseAnalytics.status).toBe(200);
    expect(courseAnalytics.body.pathwayId).toBeTruthy();
    const lessonStat = courseAnalytics.body.lessons.find(
      (l: any) => l.lessonId === seedLesson1Id,
    );
    expect(lessonStat.sessions).toBe(3);
    expect(lessonStat.completions).toBe(2);
    expect(courseAnalytics.body.lessons.some((l: any) => l.sessions === 0)).toBe(true);
    expect(Array.isArray(courseAnalytics.body.difficultConcepts)).toBe(true);
    expect(courseAnalytics.body.adaptiveDecisions.length).toBeGreaterThan(0);

    const overview = await api('GET', '/api/v1/admin/overview', adminToken);
    expect(overview.body.learning.sessions).toBe(3);
    expect(overview.body.learning.attempts).toBeGreaterThan(0);
    expect(overview.body.learning.xpAwarded).toBe(185 + 195 + 10);
    expect(overview.body.learning.dueReviews).toBeGreaterThanOrEqual(1);

    const audit = await api('GET', '/api/v1/admin/audit-logs?limit=10', adminToken);
    expect(audit.status).toBe(200);
    expect(audit.body.logs.length).toBeGreaterThan(0);
    expect(audit.body.logs[0].action).toBeTruthy();
  });
});

describe('staff preview simulator', () => {
  it('isolates preview sessions and validates access', async () => {
    const learner = await guest('Preview Intruder');
    const launch = await api(
      'POST',
      `/api/v1/lessons/${seedLesson1Id}/sessions`,
      authorToken,
      { preview: true },
    );
    expect(launch.status).toBe(200);
    const preview = launch.body;
    expect(preview.isPreview).toBe(true);
    expect(preview.currentItem.activityType).toBe('mcq');

    const learnerRead = await api('GET', `/api/v1/sessions/${preview.id}`, learner.token);
    expect(learnerRead.status).toBe(403);
    const learnerAuto = await api(
      'POST',
      `/api/v1/sessions/${preview.id}/preview/auto-answer`,
      learner.token,
      { itemId: preview.currentItem.itemId, mode: 'correct' },
    );
    expect(learnerAuto.status).toBe(403);
    const learnerLaunch = await api(
      'POST',
      `/api/v1/lessons/${seedLesson1Id}/sessions`,
      learner.token,
      { preview: true },
    );
    expect(learnerLaunch.status).toBe(403);

    const reviewerRead = await api('GET', `/api/v1/sessions/${preview.id}`, reviewerToken);
    expect(reviewerRead.status).toBe(200);
    expect(reviewerRead.body.isPreview).toBe(true);

    const auto = await api(
      'POST',
      `/api/v1/sessions/${preview.id}/preview/auto-answer`,
      authorToken,
      { itemId: preview.currentItem.itemId, mode: 'wrong' },
    );
    expect(auto.status).toBe(200);
    expect(auto.body.correct).toBe(false);
    expect(auto.body.sessionStatus).toBe('active');
    // retry stays on same item
    expect(auto.body.nextItem.itemId).toBe(preview.currentItem.itemId);

    // Non-preview sessions reject auto-answer.
    const real = await api('POST', `/api/v1/lessons/${seedLesson1Id}/sessions`, learner.token, {});
    const nonPreviewAuto = await api(
      'POST',
      `/api/v1/sessions/${real.body.id}/preview/auto-answer`,
      adminToken,
      { itemId: real.body.currentItem.itemId, mode: 'correct' },
    );
    expect(nonPreviewAuto.status).toBe(403);
  });

  it('previews draft lessons and pins the snapshot at session launch', async () => {
    const detail = await api(
      'GET',
      `/api/v1/admin/versions/${seedDraftVersionId}`,
      adminToken,
    );
    expect(detail.status).toBe(200);
    const definition = detail.body.definition;
    const originalPrompt = definition.activities[0].prompt;
    const updated = structuredClone(definition);
    updated.activities[0].prompt = localized('پہلا سوال', 'First prompt version A');
    const saved = await api(
      'PUT',
      `/api/v1/admin/versions/${seedDraftVersionId}/definition`,
      authorToken,
      { definition: updated },
    );
    expect(saved.status).toBe(200);
    expect(saved.body.validation.errors).toEqual([]);

    const launch = await api(
      'POST',
      `/api/v1/lessons/${seedDraftLessonId}/sessions`,
      adminToken,
      { preview: true },
    );
    expect(launch.status).toBe(200);
    expect(launch.body.currentItem.prompt.en).toBe('First prompt version A');
    expect(launch.body.lessonVersionId).toBe(seedDraftVersionId);
    expect(launch.body.currentItem.publicPayload).not.toHaveProperty('correctOptionIds');

    // Edit the draft snapshot source after launch; the session keeps its pinned snapshot.
    updated.activities[0].prompt = localized('دوسرا سوال', 'First prompt version B');
    const savedAgain = await api(
      'PUT',
      `/api/v1/admin/versions/${seedDraftVersionId}/definition`,
      authorToken,
      { definition: updated },
    );
    expect(savedAgain.status).toBe(200);
    const pinned = await api('GET', `/api/v1/sessions/${launch.body.id}`, adminToken);
    expect(pinned.body.currentItem.prompt.en).toBe('First prompt version A');

    // Restore the original draft prompt for clean state.
    definition.activities[0].prompt = originalPrompt;
    await api('PUT', `/api/v1/admin/versions/${seedDraftVersionId}/definition`, authorToken, {
      definition,
    });
  });
});

describe('module editing and deletion', () => {
  it('updates and deletes a module with editor-only permissions', async () => {
    const created = await api('POST', '/api/v1/admin/modules', authorToken, {
      slug: `zzz-edit-module-${Date.now()}`,
      title: localized('ترمیم ماڈیول', 'Editable Module'),
      region: localized('علاقہ', 'Region'),
      tagline: localized('ٹیگ', 'Tagline'),
      description: localized('تفصیل', 'Description'),
      symbol: '◈',
      position: 99,
    });
    expect(created.status).toBe(200);
    const moduleId = created.body.module.id;

    expect((await api('PATCH', `/api/v1/admin/modules/${moduleId}`, reviewerToken, {
      title: localized('نہیں', 'No'),
    })).status).toBe(403);
    expect((await api('DELETE', `/api/v1/admin/modules/${moduleId}`, reviewerToken)).status).toBe(403);

    const updated = await api('PATCH', `/api/v1/admin/modules/${moduleId}`, authorToken, {
      title: localized('ترمیم شدہ', 'Edited Module'),
      symbol: '✎',
      position: 5,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.module.title.en).toBe('Edited Module');
    expect(updated.body.module.symbol).toBe('✎');
    expect(updated.body.module.position).toBe(5);

    const workspace = await api('GET', `/api/v1/admin/modules/${moduleId}`, authorToken);
    expect(workspace.status).toBe(200);
    expect(workspace.body.module.title.en).toBe('Edited Module');

    const removed = await api('DELETE', `/api/v1/admin/modules/${moduleId}`, authorToken);
    expect(removed.status).toBe(200);
    expect(removed.body.deleted).toBe(true);
    expect((await api('GET', `/api/v1/admin/modules/${moduleId}`, authorToken)).status).toBe(404);
    const list = await api('GET', '/api/v1/admin/modules', authorToken);
    expect(list.body.modules.some((m: any) => m.id === moduleId)).toBe(false);
  });

  it('orders modules by position then slug across admin and learner views', async () => {
    const suffix = Date.now();
    const firstSlug = `zzz-order-first-${suffix}`;
    const secondSlug = `bbb-order-second-${suffix}`;
    const payload = (slug: string, position: number) => ({
      slug,
      title: localized('ترتیب ماڈیول', `Order Module ${position}`),
      region: localized('علاقہ', 'Region'),
      tagline: localized('ٹیگ', 'Tagline'),
      description: localized('تفصیل', 'Description'),
      symbol: '◈',
      position,
    });

    const first = await api('POST', '/api/v1/admin/modules', authorToken, payload(firstSlug, 50));
    expect(first.status).toBe(200);
    const second = await api('POST', '/api/v1/admin/modules', authorToken, payload(secondSlug, 51));
    expect(second.status).toBe(200);
    const firstId = first.body.module.id as string;
    const secondId = second.body.module.id as string;

    const learner = await guest('Ordering Learner');
    const adminOrder = async () => {
      const list = await api('GET', '/api/v1/admin/modules', authorToken);
      expect(list.status).toBe(200);
      return (list.body.modules as Array<{ id: string }>).map(m => m.id);
    };
    const learnerOrder = async () => {
      const pathRes = await api('GET', '/api/v1/pathway/path', learner.token);
      expect(pathRes.status).toBe(200);
      return (pathRes.body.modules as Array<{ id: string }>).map(m => m.id);
    };

    const assertOrder = (ids: string[]) => {
      const firstIndex = ids.indexOf(firstId);
      const secondIndex = ids.indexOf(secondId);
      expect(firstIndex).toBeGreaterThanOrEqual(0);
      expect(secondIndex).toBeGreaterThanOrEqual(0);
      expect(firstIndex).toBeLessThan(secondIndex);
    };

    let adminIds = await adminOrder();
    let learnerIds = await learnerOrder();
    assertOrder(adminIds);
    assertOrder(learnerIds);

    const patched = await api('PATCH', `/api/v1/admin/modules/${secondId}`, authorToken, {
      slug: `aaa-order-${suffix}`,
    });
    expect(patched.status).toBe(200);

    adminIds = await adminOrder();
    learnerIds = await learnerOrder();
    assertOrder(adminIds);
    assertOrder(learnerIds);

    expect((await api('DELETE', `/api/v1/admin/modules/${firstId}`, authorToken)).status).toBe(200);
    expect((await api('DELETE', `/api/v1/admin/modules/${secondId}`, authorToken)).status).toBe(200);
  });
});

describe('authoring workflow, AI review gate, publishing and validation', () => {
  let moduleId = '';
  let topicId = '';
  let lessonId = '';
  let versionId = '';
  let publishedDefinition: any;

  const mcqDefinition = (overrides: { origin?: 'human' | 'ai_draft'; prompt?: string } = {}) => {
    const sectionId = randomUUID();
    const nodeId = randomUUID();
    const resultNodeId = randomUUID();
    const activityId = randomUUID();
    const definition = {
      entryNodeId: nodeId,
      sections: [
        {
          id: sectionId,
          key: 'practice',
          title: localized('مشق', 'Practice'),
          icon: '✦',
          kind: 'practice' as const,
          position: 0,
        },
      ],
      nodes: [
        {
          id: nodeId,
          sectionId,
          key: 'practice',
          kind: 'activity' as const,
          title: localized('مشق', 'Practice'),
          position: 0,
          config: { maxAttemptsPerItem: 2 },
        },
        {
          id: resultNodeId,
          sectionId: null,
          key: 'result',
          kind: 'result' as const,
          title: localized('مکمل', 'Complete'),
          position: 1,
          config: { title: localized('مبارک ہو', 'Congratulations') },
        },
      ],
      activities: [
        {
          id: activityId,
          nodeId,
          key: 'practice-mcq',
          position: 0,
          activityType: 'mcq' as const,
          prompt: localized('کیا عربی حروف زبان کی بنیاد ہیں؟', overrides.prompt ?? 'Are Arabic letters the foundation of the language?'),
          payload: {
            options: [
              { id: 'yes', label: localized('ہاں', 'Yes') },
              { id: 'no', label: localized('نہیں', 'No') },
            ],
            selectionMode: 'single',
            correctOptionIds: ['yes'],
          },
          hints: [{ id: 'h1', text: localized('پہلا سبق یاد کریں', 'Remember the first lesson') }],
          feedback: {
            correct: localized('درست!', 'Correct!'),
            incorrect: localized('دوبارہ کوشش کریں', 'Try again'),
            explanation: localized('حروفِ ہجاء بنیاد ہیں', 'Arabic letters are the foundation'),
          },
          cognitiveStage: 'retrieval' as const,
          communicationModes: ['text' as const],
          difficulty: 1,
          estimatedSeconds: 15,
          scoring: { weight: 1, masteryWeight: 1 },
          conceptIds: [],
          objectiveIds: [],
          origin: overrides.origin ?? 'human',
        },
      ],
      transitions: [
        {
          id: randomUUID(),
          fromNodeId: nodeId,
          toNodeId: resultNodeId,
          priority: 0,
          condition: null,
        },
      ],
      settings: DEFAULT_LESSON_SETTINGS,
    };
    return { definition, nodeId, resultNodeId, activityId };
  };

  it('rejects saving invalid definitions and blocks submission', async () => {
    const moduleRes = await api('POST', '/api/v1/admin/modules', authorToken, {
      slug: `aaa-workflow-module-${Date.now()}`,
      title: localized('ماڈیول', 'Workflow Module'),
      region: localized('علاقہ', 'Region'),
      tagline: localized('ٹیگ لائن', 'Tagline'),
      description: localized('تفصیل', 'Description'),
      symbol: '◉',
      position: 0,
    });
    expect(moduleRes.status).toBe(200);
    moduleId = moduleRes.body.module.id;

    const topicRes = await api('POST', `/api/v1/admin/modules/${moduleId}/topics`, authorToken, {
      slug: 'topic-one',
      title: localized('موضوع', 'Topic One'),
      description: localized('تفصیل', 'Description'),
      difficulty: 'beginner',
      estimatedMinutes: 10,
      keywords: ['test'],
      position: 0,
    });
    expect(topicRes.status).toBe(200);
    topicId = topicRes.body.topic.id;

    const objectiveRes = await api(
      'POST',
      `/api/v1/admin/topics/${topicId}/objectives`,
      authorToken,
      { statement: localized('مقصد', 'Objective'), cognitiveLevel: 'remember', position: 0 },
    );
    expect(objectiveRes.status).toBe(200);

    const lessonRes = await api('POST', `/api/v1/admin/topics/${topicId}/lessons`, authorToken, {
      slug: 'workflow-lesson',
      title: localized('سبق', 'Workflow Lesson'),
      summary: localized('خلاصہ', 'Summary'),
      position: 0,
    });
    expect(lessonRes.status).toBe(200);
    lessonId = lessonRes.body.lesson.id;
    versionId = lessonRes.body.version.id;
    expect(lessonRes.body.version.status).toBe('draft');

    const emptyNodeId = randomUUID();
    const invalidDefinition = {
      entryNodeId: emptyNodeId,
      sections: [],
      nodes: [
        {
          id: emptyNodeId,
          sectionId: null,
          key: 'empty',
          kind: 'activity',
          title: localized('خالی'),
          position: 0,
          config: {},
        },
      ],
      activities: [],
      transitions: [],
      settings: DEFAULT_LESSON_SETTINGS,
    };
    const saveInvalid = await api(
      'PUT',
      `/api/v1/admin/versions/${versionId}/definition`,
      authorToken,
      { definition: invalidDefinition },
    );
    expect(saveInvalid.status).toBe(200);
    expect(saveInvalid.body.validation.errors.map((e: any) => e.code)).toEqual(
      expect.arrayContaining(['NODE_WITHOUT_ACTIVITIES', 'DEAD_END_NODE']),
    );

    const validate = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/validate`,
      authorToken,
      {},
    );
    expect(validate.status).toBe(200);
    expect(validate.body.validation.errors.length).toBeGreaterThan(0);
    expect(validate.body.counts.nodes).toBe(1);

    const submitInvalid = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/submit-review`,
      authorToken,
      { note: 'try submit' },
    );
    expect(submitInvalid.status).toBe(422);
    expect(submitInvalid.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('runs draft → in_review → changes requested → approved → published for AI-drafted content', async () => {
    const built = mcqDefinition({ origin: 'ai_draft' });
    publishedDefinition = built.definition;
    const saved = await api(
      'PUT',
      `/api/v1/admin/versions/${versionId}/definition`,
      authorToken,
      { definition: publishedDefinition },
    );
    expect(saved.status).toBe(200);
    expect(saved.body.validation.errors).toEqual([]);
    expect(saved.body.validation.warnings.some((w: any) => w.code === 'AI_DRAFT_CONTENT')).toBe(true);

    const submitted = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/submit-review`,
      authorToken,
      { note: 'Please review this AI-assisted lesson.' },
    );
    expect(submitted.status).toBe(200);
    expect(submitted.body.version.status).toBe('in_review');

    // Draft is immutable while in review.
    const editInReview = await api(
      'PUT',
      `/api/v1/admin/versions/${versionId}/definition`,
      authorToken,
      { definition: publishedDefinition },
    );
    expect(editInReview.status).toBe(409);
    expect(editInReview.body.error.code).toBe('VERSION_IMMUTABLE');

    const changes = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/review`,
      reviewerToken,
      { decision: 'request_changes', note: 'Clarify the prompt.' },
    );
    expect(changes.status).toBe(200);
    expect(changes.body.version.status).toBe('draft');

    const resubmitted = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/submit-review`,
      authorToken,
      {},
    );
    expect(resubmitted.body.version.status).toBe('in_review');

    const approved = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/review`,
      reviewerToken,
      { decision: 'approve' },
    );
    expect(approved.status).toBe(200);
    expect(approved.body.version.reviewedBy).toBeTruthy();

    // AI-drafted content requires a human review note on publish.
    const publishNoNote = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/publish`,
      reviewerToken,
      {},
    );
    expect(publishNoNote.status).toBe(422);
    expect(publishNoNote.body.error.code).toBe('AI_REVIEW_NOTE_REQUIRED');

    const published = await api(
      'POST',
      `/api/v1/admin/versions/${versionId}/publish`,
      reviewerToken,
      { note: 'Human reviewer verified the AI-drafted question.' },
    );
    expect(published.status, JSON.stringify(published.body)).toBe(200);
    expect(published.body.version.status).toBe('published');

    // Published version is immutable; learner can now start the lesson.
    const editPublished = await api(
      'PUT',
      `/api/v1/admin/versions/${versionId}/definition`,
      authorToken,
      { definition: publishedDefinition },
    );
    expect(editPublished.status).toBe(409);

    const learner = await guest('New Pathway Learner');
    const pathRes = await api('GET', '/api/v1/pathway/path', learner.token);
    expect(pathRes.status).toBe(200);
    const workflowModule = pathRes.body.modules.find((m: any) => m.id === moduleId);
    expect(workflowModule).toBeTruthy();
    expect(workflowModule.topics[0].lessons[0].id).toBe(lessonId);
    expect(workflowModule.topics[0].lessons[0].status).toBe('available');

    const outcome = await runSession({
      token: learner.token,
      lessonId,
      onItem: () => ({ selectedOptionIds: ['yes'] }),
    });
    expect(outcome.result.percentage).toBe(100);
    expect(outcome.result.correct).toBe(1);
    expect(outcome.result.xpEarned).toBe(35);
    expect(outcome.result.title.en).toBe('Congratulations');
  });

  it('creates a new draft version cloned from the published version and versions it separately', async () => {
    const versions = await api(
      'GET',
      `/api/v1/admin/lessons/${lessonId}/versions`,
      adminToken,
    );
    expect(versions.status).toBe(200);
    expect(versions.body.versions[0].status).toBe('published');

    const created = await api(
      'POST',
      `/api/v1/admin/lessons/${lessonId}/versions`,
      authorToken,
      { cloneFromVersionId: versionId },
    );
    expect(created.status).toBe(200);
    expect(created.body.version.status).toBe('draft');
    expect(created.body.version.versionNumber).toBe(2);
    // IDs are regenerated for the cloned draft so edits do not mutate v1.
    const clonedNodeIds = created.body.definition.nodes.map((n: any) => n.id);
    const originalNodeIds = publishedDefinition.nodes.map((n: any) => n.id);
    expect(clonedNodeIds.some((id: string) => originalNodeIds.includes(id))).toBe(false);
    expect(created.body.definition.activities[0].origin).toBe('ai_draft');

    const analytics = await api(
      'GET',
      `/api/v1/admin/lessons/${lessonId}/analytics`,
      adminToken,
    );
    expect(analytics.status).toBe(200);
    expect(analytics.body.sessions.started).toBe(1);
    expect(analytics.body.sessions.completed).toBe(1);

    const courseAnalytics = await api(
      'GET',
      '/api/v1/admin/pathway/analytics',
      adminToken,
    );
    expect(courseAnalytics.status).toBe(200);
    const stat = courseAnalytics.body.lessons.find((l: any) => l.lessonId === lessonId);
    expect(stat.completions).toBe(1);
    expect(stat.completionRate).toBe(1);
  });

  it('persists concepts, prerequisites, content items and uploaded assets', async () => {
    const concept = await api('POST', '/api/v1/admin/concepts', authorToken, {
      slug: `test-concept-${Date.now()}`,
      title: localized('تصور', 'Test Concept'),
      description: localized('تفصیل', 'Description'),
      tags: ['test'],
    });
    expect(concept.status).toBe(200);
    const concepts = await api('GET', '/api/v1/admin/concepts', authorToken);
    expect(concepts.body.some((c: any) => c.id === concept.body.concept.id)).toBe(true);
    expect(concepts.body.find((c: any) => c.slug === 'harakat').prerequisites.length).toBe(1);

    const selfPrereq = await api(
      'POST',
      `/api/v1/admin/concepts/${concept.body.concept.id}/prerequisites`,
      authorToken,
      { prerequisiteConceptId: concept.body.concept.id, minMastery: 0.5 },
    );
    expect(selfPrereq.status).toBe(400);
    expect(selfPrereq.body.error.code).toBe('SELF_PREREQUISITE');

    const conceptA = await api('POST', '/api/v1/admin/concepts', authorToken, {
      slug: `cycle-a-${Date.now()}`,
      title: localized('ا', 'Cycle A'),
    });
    const conceptB = await api('POST', '/api/v1/admin/concepts', authorToken, {
      slug: `cycle-b-${Date.now()}`,
      title: localized('ب', 'Cycle B'),
    });
    const aId = conceptA.body.concept.id;
    const bId = conceptB.body.concept.id;
    const firstEdge = await api(
      'POST',
      `/api/v1/admin/concepts/${aId}/prerequisites`,
      authorToken,
      { prerequisiteConceptId: bId, minMastery: 0.5 },
    );
    expect(firstEdge.status).toBe(200);
    const cycle = await api(
      'POST',
      `/api/v1/admin/concepts/${bId}/prerequisites`,
      authorToken,
      { prerequisiteConceptId: aId, minMastery: 0.5 },
    );
    expect(cycle.status).toBe(422);
    expect(cycle.body.error.code).toBe('PREREQUISITE_CYCLE');

    const items = await api('GET', '/api/v1/admin/content-items', authorToken);
    expect(items.status).toBe(200);
    expect(items.body.length).toBeGreaterThanOrEqual(3);
    const newItem = await api('POST', '/api/v1/admin/content-items', authorToken, {
      slug: `test-item-${Date.now()}`,
      kind: 'definition',
      data: {
        term: localized('اصطلاح', 'Term'),
        text: localized('متن', 'Body'),
      },
    });
    expect(newItem.status).toBe(200);

    const asset = await api('POST', '/api/v1/admin/assets', authorToken, {
      filename: 'pixel.png',
      mimeType: 'image/png',
      kind: 'image',
      dataBase64: Buffer.from('fake-png-bytes').toString('base64'),
      alt: localized('تصویر', 'Image'),
    });
    expect(asset.status).toBe(200);
    expect(asset.body.asset.url).toMatch(/^http:\/\/localhost:4000\/uploads\//);
    const key = asset.body.asset.url.split('/').pop();
    const served = await app.inject({ method: 'GET', url: `/uploads/${key}` });
    expect(served.statusCode).toBe(200);
    expect(served.headers['content-type']).toContain('image/png');

    const traversal = await app.inject({ method: 'GET', url: '/uploads/..%2F..%2Fetc%2Fpasswd' });
    expect(traversal.statusCode).toBe(400);
  });
});

describe('adaptive enforcement routing and prerequisites', () => {
  it('routes to an alternative node when adaptive mode is enforce', async () => {
    const suffix = Date.now();
    const module = await api('POST', '/api/v1/admin/modules', authorToken, {
      slug: `aaa-enforce-module-${suffix}`,
      title: localized('لازمی ماڈیول', 'Enforced Adaptive Module'),
      region: localized('علاقہ', 'Region'),
      tagline: localized('ٹیگ', 'Tagline'),
      description: localized('تفصیل', 'Description'),
      symbol: '◉',
      position: 0,
    });
    expect(module.status).toBe(200);
    const topic = await api('POST', `/api/v1/admin/modules/${module.body.module.id}/topics`, authorToken, {
      slug: 't1',
      title: localized('موضوع'),
      description: localized('تفصیل'),
      difficulty: 'beginner',
      estimatedMinutes: 5,
      keywords: [],
      position: 0,
    });
    const lesson = await api('POST', `/api/v1/admin/topics/${topic.body.topic.id}/lessons`, authorToken, {
      slug: 'enforced-lesson',
      title: localized('سبق'),
      summary: localized('خلاصہ'),
      position: 0,
    });
    const lessonId = lesson.body.lesson.id;
    const versionId = lesson.body.version.id;

    const concepts = await api('GET', '/api/v1/admin/concepts', authorToken);
    const harakat = concepts.body.find((c: any) => c.slug === 'harakat');

    const s1 = randomUUID();
    const n1 = randomUUID();
    const nAlt = randomUUID();
    const nResult = randomUUID();
    const a1 = randomUUID();
    const aAlt = randomUUID();
    const definition = lessonVersionDefinitionSchema.parse({
      entryNodeId: n1,
      sections: [{ id: s1, key: 'practice', title: localized('مشق'), icon: '✦', kind: 'practice', position: 0 }],
      nodes: [
        { id: n1, sectionId: s1, key: 'n1', kind: 'activity', title: localized('سوال'), position: 0, config: { maxAttemptsPerItem: 1 } },
        { id: nAlt, sectionId: s1, key: 'n-alt', kind: 'activity', title: localized('آسان'), position: 1, config: { maxAttemptsPerItem: 1 } },
        { id: nResult, sectionId: null, key: 'result', kind: 'result', title: localized('نتیجہ'), position: 2, config: { title: localized('ختم') } },
      ],
      activities: [
        {
          id: a1,
          nodeId: n1,
          key: 'a1',
          position: 0,
          activityType: 'mcq',
          prompt: localized('سوال', 'Question'),
          payload: {
            options: [
              { id: 'a', label: localized('ا') },
              { id: 'b', label: localized('ب') },
            ],
            selectionMode: 'single',
            correctOptionIds: ['a'],
          },
          hints: [],
          feedback: {},
          cognitiveStage: 'retrieval',
          communicationModes: ['text'],
          difficulty: 2,
          estimatedSeconds: 10,
          conceptIds: [harakat.id],
          origin: 'human',
        },
        {
          id: aAlt,
          nodeId: nAlt,
          key: 'a-alt',
          position: 0,
          activityType: 'explanation',
          prompt: localized('آسان وضاحت', 'Simpler explanation'),
          payload: { blocks: { version: 1, blocks: [{ type: 'paragraph', text: localized('آسان', 'Simple') }] } },
          hints: [],
          feedback: {},
          cognitiveStage: 'comprehension',
          communicationModes: ['text'],
          difficulty: 1,
          estimatedSeconds: 10,
          conceptIds: [harakat.id],
          origin: 'human',
        },
      ],
      transitions: [
        { id: randomUUID(), fromNodeId: n1, toNodeId: nResult, priority: 1, condition: null },
        { id: randomUUID(), fromNodeId: nAlt, toNodeId: nResult, priority: 0, condition: null },
      ],
      settings: {
        feedbackPolicy: 'immediate',
        adaptivePolicy: { mode: 'enforce' },
      },
    });

    const saved = await api('PUT', `/api/v1/admin/versions/${versionId}/definition`, authorToken, { definition });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(saved.body.validation.errors).toEqual([]);

    const linked = await api(
      'POST',
      `/api/v1/admin/activities/${a1}/alternatives`,
      authorToken,
      {
        alternativeActivityId: aAlt,
        kind: 'alternative_explanation',
        conceptId: harakat.id,
      },
    );
    expect(linked.status, JSON.stringify(linked.body)).toBe(200);

    // Publish via the workflow.
    await api('POST', `/api/v1/admin/versions/${versionId}/submit-review`, authorToken, {});
    await api('POST', `/api/v1/admin/versions/${versionId}/review`, reviewerToken, {
      decision: 'approve',
      note: 'ok',
    });
    const published = await api('POST', `/api/v1/admin/versions/${versionId}/publish`, reviewerToken, {
      note: 'publish adaptive enforcement test',
    });
    expect(published.status, JSON.stringify(published.body)).toBe(200);

    const learner = await guest('Enforce Learner');
    const pathRes = await api('GET', '/api/v1/pathway/path', learner.token);
    expect(pathRes.status).toBe(200);

    const launch = await api('POST', `/api/v1/lessons/${lessonId}/sessions`, learner.token, {});
    expect(launch.status, JSON.stringify(launch.body)).toBe(200);
    expect(launch.body.currentItem.activityType).toBe('mcq');
    const first = await api(
      'POST',
      `/api/v1/sessions/${launch.body.id}/attempts`,
      learner.token,
      { itemId: launch.body.currentItem.itemId, response: { selectedOptionIds: ['b'] } },
    );
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    expect(first.body.correct).toBe(false);
    expect(first.body.recommendation.action).toBe('show_alternative_explanation');
    expect(first.body.nextItem).toBeTruthy();
    expect(first.body.nextItem.activityType).toBe('explanation');
    expect(first.body.nextItem.prompt.en).toBe('Simpler explanation');
    expect(first.body.nextItem.nodeId).toBe(nAlt);

    const second = await api(
      'POST',
      `/api/v1/sessions/${launch.body.id}/attempts`,
      learner.token,
      { itemId: first.body.nextItem.itemId, response: { acknowledged: true } },
    );
    expect(second.body.sessionStatus).toBe('completed');
    expect(second.body.result.percentage).toBe(50);
  });
});

describe('pathway upgrade backfill', () => {
  it('migrates legacy metadata and merges legacy roots on non-reset seed', async () => {
    const db = getDb();
    const [root] = await db.select().from(courses).limit(1);
    expect(root).toBeTruthy();

    await db
      .update(courses)
      .set({
        slug: 'arabic-foundations',
        title: localized('عربی زبان کی بنیادیں', 'Foundations of Arabic'),
        subtitle: localized('عربی سیکھیں', 'Learn Arabic'),
        objective: localized('عربی کی بنیادیں سمجھیں', 'Understand Arabic foundations'),
      })
      .where(eq(courses.id, root.id));

    const suffix = Date.now();
    const legacySlug = `legacy-root-${suffix}`;
    const [legacyCourse] = await db
      .insert(courses)
      .values({
        slug: legacySlug,
        title: localized('پرانا راستہ', 'Legacy Pathway'),
        subtitle: localized('پرانا', 'Legacy'),
        objective: localized('پرانا مقصد', 'Legacy objective'),
        settings: root.settings,
        createdBy: root.createdBy,
      })
      .returning();

    await db.insert(modules).values({
      courseId: legacyCourse.id,
      slug: 'first-step',
      title: localized('پرانا پہلا قدم', 'Legacy First Step'),
      region: localized('علاقہ', 'Region'),
      tagline: localized('ٹیگ', 'Tagline'),
      description: localized('تفصیل', 'Description'),
      symbol: '◈',
      position: 0,
    });
    const uniqueSlug = `legacy-unique-${suffix}`;
    await db.insert(modules).values({
      courseId: legacyCourse.id,
      slug: uniqueSlug,
      title: localized('منفرد ماڈیول', 'Legacy Unique Module'),
      region: localized('علاقہ', 'Region'),
      tagline: localized('ٹیگ', 'Tagline'),
      description: localized('تفصیل', 'Description'),
      symbol: '◈',
      position: 1,
    });

    execSync('npm run db:seed', {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL,
        JWT_SECRET: process.env.JWT_SECRET ?? 'test-secret-that-is-long-enough',
        SEED_RESET: '',
      },
      stdio: 'pipe',
    });

    const modulesRes = await api('GET', '/api/v1/admin/modules', adminToken);
    expect(modulesRes.status).toBe(200);
    expect(modulesRes.body.pathway.slug).toBe('language-of-quran');
    expect(modulesRes.body.pathway.title.en).toBe('Language of Quran');
    expect(modulesRes.body.pathway.title.ur).toBe('زبانِ قرآن');

    const courseRows = await db.select().from(courses);
    expect(courseRows).toHaveLength(1);
    expect(courseRows[0].id).toBe(root.id);

    const slugs = (modulesRes.body.modules as Array<{ slug: string }>).map(m => m.slug);
    expect(slugs).toContain(`first-step-${legacySlug}`);
    expect(slugs).toContain(uniqueSlug);
    const movedRows = await db.select().from(modules);
    expect(
      movedRows.find(module => module.slug === `first-step-${legacySlug}`)?.courseId,
    ).toBe(root.id);
    expect(movedRows.find(module => module.slug === uniqueSlug)?.courseId).toBe(root.id);

    const overview = await api('GET', '/api/v1/admin/overview', adminToken);
    expect(overview.status).toBe(200);
    expect(overview.body.counts.modules).toBe(modulesRes.body.modules.length);
  });
});


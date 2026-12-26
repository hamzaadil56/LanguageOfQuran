import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  sql,
} from 'drizzle-orm';
import {
  activityPayloadSchemas,
  attemptRequestSchema,
  learningEventBatchSchema,
  type ActivityType,
  type AttemptResult,
  type CognitiveStage,
  type CoursePathDTO,
  type LearningSessionDTO,
  type LocalizedText,
  type MasteryModel,
  type PathMilestone,
  type PublicActivityItem,
  type ReviewPolicy,
} from '@loq/contracts';
import type { Database } from '../../db/client';
import {
  achievementDefinitions,
  activityAlternatives,
  activityAttempts,
  adaptiveDecisions,
  conceptMastery,
  concepts as conceptsTable,
  courses,
  hintEvents,
  learnerAchievements,
  learners,
  learningEvents,
  learningSessions,
  lessonProgress,
  lessonVersions,
  lessons,
  masteryEvidence,
  modules,
  reviewItems,
  sessionItems,
  topics,
  xpLedger,
  type CompiledSnapshot,
  type LessonResultSnapshot,
  type SessionRuntimeState,
} from '../../db/schema';
import { AppError, badRequest, conflict, forbidden, notFound, unprocessable } from '../../lib/errors';
import {
  computeGateResult,
  getEntryNodeId,
  getNode,
  getNodeActivities,
  resolveNextNode,
} from './flowEngine';
import { evaluateActivity, resolveFeedback, sanitizeActivityPayload } from '../activities/registry';
import { collectReferencedAssetIds, compileLessonVersion } from '../authoring/repository';
import { getCourseStructure, type Actor } from '../authoring/service';
import { computeMastery, type MasteryEvidenceInput } from './mastery';
import { scheduleNextReview } from './review';
import { decideAdaptive, type AdaptiveAlternative } from './adaptive';

export type { Actor };

const DEFAULT_RESULT_TITLE: LocalizedText = {
  ur: 'شاباش! سبق مکمل ہو گیا',
  en: 'Well done! Lesson complete',
};

type SessionRow = typeof learningSessions.$inferSelect;
type SessionItemRow = typeof sessionItems.$inferSelect;

function createEmptyState(): SessionRuntimeState {
  return {
    nodeId: null,
    activityIndex: 0,
    currentSessionItemId: null,
    currentActivityId: null,
    attemptsOnCurrentItem: 0,
    hintsUsedOnCurrentItem: 0,
    gateResults: [],
    completedNodeActivityIds: [],
    totalAnswered: 0,
    totalCorrect: 0,
    visitedNodeIds: [],
    xpEarned: 0,
    conceptIds: [],
    result: null,
    sequence: 0,
    retriesByNode: {},
  };
}

export function levelForXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

async function requireSession(db: Database, sessionId: string): Promise<SessionRow> {
  const [session] = await db
    .select()
    .from(learningSessions)
    .where(eq(learningSessions.id, sessionId))
    .limit(1);
  if (!session) {
    throw notFound('Learning session not found');
  }
  return session;
}

function assertSessionAccess(session: SessionRow, actor: Actor): void {
  if (actor.role === 'learner') {
    if (session.learnerId !== actor.id) {
      throw forbidden('This learning session belongs to another learner');
    }
    return;
  }
  if (!session.isPreview) {
    throw forbidden('Staff accounts can only access preview sessions');
  }
}

async function requireItem(db: Database, sessionId: string, itemId: string): Promise<SessionItemRow> {
  const [item] = await db
    .select()
    .from(sessionItems)
    .where(eq(sessionItems.id, itemId))
    .limit(1);
  if (!item || item.sessionId !== sessionId) {
    throw notFound('Session item not found');
  }
  return item;
}

// ---------------------------------------------------------------------------
// Gamification helpers
// ---------------------------------------------------------------------------

async function awardXp(
  db: Database,
  learnerId: string,
  amount: number,
  reason: string,
  sourceType: string,
  sourceId: string,
  idempotencyKey: string,
): Promise<boolean> {
  if (amount <= 0) {
    return false;
  }
  const inserted = await db
    .insert(xpLedger)
    .values({ learnerId, amount, reason, sourceType, sourceId, idempotencyKey })
    .onConflictDoNothing()
    .returning({ id: xpLedger.id });
  return inserted.length > 0;
}

async function getXpTotal(db: Database, learnerId: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<string>`coalesce(sum(${xpLedger.amount}), 0)` })
    .from(xpLedger)
    .where(eq(xpLedger.learnerId, learnerId));
  return Number(row?.total ?? 0);
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getStreak(db: Database, learnerId: string): Promise<number> {
  const rows = await db
    .select({ createdAt: xpLedger.createdAt })
    .from(xpLedger)
    .where(eq(xpLedger.learnerId, learnerId))
    .orderBy(desc(xpLedger.createdAt))
    .limit(500);
  const days = [...new Set(rows.map(row => dateKey(row.createdAt)))].sort().reverse();
  if (days.length === 0) {
    return 0;
  }
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  let cursor: Date;
  if (days[0] === dateKey(today)) {
    cursor = today;
  } else if (days[0] === dateKey(yesterday)) {
    cursor = yesterday;
  } else {
    return 0;
  }
  let streak = 0;
  for (const day of days) {
    if (day === dateKey(cursor)) {
      streak += 1;
      cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
    } else if (day < dateKey(cursor)) {
      break;
    }
  }
  return streak;
}

async function awardAchievements(db: Database, learnerId: string): Promise<string[]> {
  const definitions = await db.select().from(achievementDefinitions);
  if (definitions.length === 0) {
    return [];
  }
  const [[lessonCount], [masteredCount]] = await Promise.all([
    db
      .select({ value: count() })
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.learnerId, learnerId),
          eq(lessonProgress.status, 'completed'),
        ),
      ),
    db
      .select({ value: count() })
      .from(conceptMastery)
      .where(
        and(
          eq(conceptMastery.learnerId, learnerId),
          eq(conceptMastery.masteryLevel, 'mastered'),
        ),
      ),
  ]);
  const xp = await getXpTotal(db, learnerId);
  const streak = await getStreak(db, learnerId);
  const awarded: string[] = [];
  for (const definition of definitions) {
    const rule = (definition.rule ?? {}) as { type?: string; count?: number };
    const needed = Number(rule.count ?? 0);
    let actual = 0;
    if (rule.type === 'lessons_completed') {
      actual = Number(lessonCount?.value ?? 0);
    } else if (rule.type === 'concepts_mastered') {
      actual = Number(masteredCount?.value ?? 0);
    } else if (rule.type === 'xp') {
      actual = xp;
    } else if (rule.type === 'streak') {
      actual = streak;
    }
    if (needed > 0 && actual >= needed) {
      const inserted = await db
        .insert(learnerAchievements)
        .values({ learnerId, achievementId: definition.id })
        .onConflictDoNothing()
        .returning({ achievementId: learnerAchievements.achievementId });
      if (inserted.length > 0) {
        awarded.push(definition.key);
      }
    }
  }
  return awarded;
}

// ---------------------------------------------------------------------------
// Mastery / review helpers
// ---------------------------------------------------------------------------

async function recomputeConceptMastery(
  db: Database,
  learnerId: string,
  conceptId: string,
  model: MasteryModel,
) {
  const evidenceRows = await db
    .select()
    .from(masteryEvidence)
    .where(
      and(
        eq(masteryEvidence.learnerId, learnerId),
        eq(masteryEvidence.conceptId, conceptId),
      ),
    )
    .orderBy(asc(masteryEvidence.occurredAt));
  const [review] = await db
    .select()
    .from(reviewItems)
    .where(
      and(eq(reviewItems.learnerId, learnerId), eq(reviewItems.conceptId, conceptId)),
    )
    .limit(1);
  const inputs: MasteryEvidenceInput[] = evidenceRows.map(row => ({
    score: row.score,
    independent: row.independent,
    transfer: row.transfer,
    stage: row.cognitiveStage as CognitiveStage,
    difficulty: row.difficulty,
  }));
  const computation = computeMastery(inputs, model, {
    totalReviews: (review?.successCount ?? 0) + (review?.failureCount ?? 0),
    successfulReviews: review?.successCount ?? 0,
  });

  await db
    .insert(conceptMastery)
    .values({
      learnerId,
      conceptId,
      masteryScore: computation.masteryScore,
      masteryLevel: computation.masteryLevel,
      confidence: computation.confidence,
      breakdown: computation.breakdown as unknown as Record<string, unknown>,
      evidenceCount: computation.evidenceCount,
    })
    .onConflictDoUpdate({
      target: [conceptMastery.learnerId, conceptMastery.conceptId],
      set: {
        masteryScore: computation.masteryScore,
        masteryLevel: computation.masteryLevel,
        confidence: computation.confidence,
        breakdown: computation.breakdown as unknown as Record<string, unknown>,
        evidenceCount: computation.evidenceCount,
        updatedAt: new Date(),
      },
    });
  return computation;
}

async function updateReviewSchedule(
  db: Database,
  learnerId: string,
  conceptId: string,
  outcome: 'success' | 'failure',
  policy: ReviewPolicy,
  now: Date,
): Promise<void> {
  const [existing] = await db
    .select()
    .from(reviewItems)
    .where(
      and(eq(reviewItems.learnerId, learnerId), eq(reviewItems.conceptId, conceptId)),
    )
    .limit(1);
  const next = scheduleNextReview(
    existing
      ? {
          intervalIndex: existing.intervalIndex,
          intervalDays: existing.intervalDays,
          easeFactor: existing.easeFactor,
          reviewCount: existing.reviewCount,
        }
      : null,
    outcome,
    policy,
    now,
  );
  const successCount = (existing?.successCount ?? 0) + (outcome === 'success' ? 1 : 0);
  const failureCount = (existing?.failureCount ?? 0) + (outcome === 'failure' ? 1 : 0);
  await db
    .insert(reviewItems)
    .values({
      learnerId,
      conceptId,
      dueAt: next.dueAt,
      intervalIndex: next.intervalIndex,
      intervalDays: next.intervalDays,
      easeFactor: next.easeFactor,
      lastReviewedAt: now,
      lastOutcome: outcome,
      reviewCount: next.reviewCount,
      successCount,
      failureCount,
      status: 'active',
    })
    .onConflictDoUpdate({
      target: [reviewItems.learnerId, reviewItems.conceptId],
      set: {
        dueAt: next.dueAt,
        intervalIndex: next.intervalIndex,
        intervalDays: next.intervalDays,
        easeFactor: next.easeFactor,
        lastReviewedAt: now,
        lastOutcome: outcome,
        reviewCount: next.reviewCount,
        successCount,
        failureCount,
        status: 'active',
      },
    });
}

async function getMasteryMap(
  db: Database,
  learnerId: string,
  conceptIds: string[],
): Promise<Record<string, { masteryScore: number; masteryLevel: string }>> {
  if (conceptIds.length === 0) {
    return {};
  }
  const rows = await db
    .select({
      conceptId: conceptMastery.conceptId,
      masteryScore: conceptMastery.masteryScore,
      masteryLevel: conceptMastery.masteryLevel,
    })
    .from(conceptMastery)
    .where(
      and(
        eq(conceptMastery.learnerId, learnerId),
        inArray(conceptMastery.conceptId, conceptIds),
      ),
    );
  const map: Record<string, { masteryScore: number; masteryLevel: string }> = {};
  for (const row of rows) {
    map[row.conceptId] = {
      masteryScore: row.masteryScore,
      masteryLevel: row.masteryLevel,
    };
  }
  return map;
}

async function loadAlternatives(
  db: Database,
  snapshot: CompiledSnapshot,
  activityId: string,
): Promise<AdaptiveAlternative[]> {
  const rows = await db
    .select({
      targetActivityId: activityAlternatives.targetActivityId,
      kind: activityAlternatives.kind,
      conceptId: activityAlternatives.conceptId,
    })
    .from(activityAlternatives)
    .where(eq(activityAlternatives.sourceActivityId, activityId));
  const mapped: AdaptiveAlternative[] = [];
  for (const row of rows) {
    const target = snapshot.activities.find(activity => activity.id === row.targetActivityId);
    if (target) {
      mapped.push({
        targetActivityId: row.targetActivityId,
        targetNodeId: target.nodeId,
        kind: row.kind,
        conceptId: row.conceptId,
      });
    }
  }
  return mapped;
}

async function findPrerequisiteGaps(
  db: Database,
  learnerId: string,
  snapshot: CompiledSnapshot,
  conceptIds: string[],
  activityId: string,
): Promise<Array<{ conceptId: string; conceptTitle?: LocalizedText }>> {
  const gaps: Array<{ conceptId: string; conceptTitle?: LocalizedText }> = [];
  const seen = new Set<string>();
  for (const conceptId of conceptIds) {
    const concept = snapshot.concepts.find(item => item.id === conceptId);
    for (const prerequisite of concept?.prerequisites ?? []) {
      if (seen.has(prerequisite.prerequisiteConceptId)) {
        continue;
      }
      const computed = await loadAlternativesForPrereq(
        db,
        learnerId,
        prerequisite.prerequisiteConceptId,
      );
      if (computed < prerequisite.minMastery) {
        seen.add(prerequisite.prerequisiteConceptId);
        const prereqConcept = snapshot.concepts.find(
          item => item.id === prerequisite.prerequisiteConceptId,
        );
        gaps.push({
          conceptId: prerequisite.prerequisiteConceptId,
          ...(prereqConcept ? { conceptTitle: prereqConcept.title } : {}),
        });
      }
    }
  }
  void activityId;
  return gaps;
}

async function loadAlternativesForPrereq(
  db: Database,
  learnerId: string,
  prerequisiteConceptId: string,
): Promise<number> {
  const [row] = await db
    .select({ masteryScore: conceptMastery.masteryScore })
    .from(conceptMastery)
    .where(
      and(
        eq(conceptMastery.learnerId, learnerId),
        eq(conceptMastery.conceptId, prerequisiteConceptId),
      ),
    )
    .limit(1);
  return row?.masteryScore ?? 0;
}

// ---------------------------------------------------------------------------
// Session view helpers
// ---------------------------------------------------------------------------

function buildPublicItem(
  snapshot: CompiledSnapshot,
  session: SessionRow,
  state: SessionRuntimeState,
  item: SessionItemRow,
  activity: CompiledSnapshot['activities'][number],
): PublicActivityItem {
  const node = snapshot.nodes.find(candidate => candidate.id === item.nodeId) ?? null;
  const section = node?.sectionId
    ? snapshot.sections.find(candidate => candidate.id === node.sectionId)
    : undefined;
  const sectionIndex = section
    ? snapshot.sections.findIndex(candidate => candidate.id === section.id) + 1
    : 0;
  const assetIds = new Set(collectReferencedAssetIds(activity.payload));
  const assetRefs = snapshot.assets
    .filter(asset => assetIds.has(asset.id))
    .map(asset => ({
      id: asset.id,
      kind: asset.kind as 'audio' | 'image' | 'diagram' | 'document',
      mimeType: asset.mimeType,
      url: asset.url,
      ...(asset.alt ? { alt: asset.alt } : {}),
      ...(asset.caption ? { caption: asset.caption } : {}),
      metadata: asset.metadata,
    }));
  const total = snapshot.activities.length;
  const current = Math.min(state.totalAnswered, total);

  return {
    itemId: item.id,
    activityId: activity.id,
    sessionId: session.id,
    lessonId: snapshot.lesson.id,
    lessonVersionId: snapshot.lesson.versionId,
    nodeId: item.nodeId,
    nodeKind: (node?.kind ?? 'activity') as PublicActivityItem['nodeKind'],
    section: section
      ? {
          id: section.id,
          title: section.title,
          icon: section.icon,
          index: sectionIndex,
          total: snapshot.sections.length,
        }
      : null,
    activityType: activity.activityType,
    schemaVersion: activity.schemaVersion,
    prompt: activity.prompt,
    ...(activity.instructions ? { instructions: activity.instructions } : {}),
    publicPayload: sanitizeActivityPayload(activity.activityType, activity.payload),
    assets: assetRefs,
    hintsAvailable: activity.hints.length,
    hintsUsed: state.hintsUsedOnCurrentItem,
    attemptNumber: item.attemptCount + 1,
    meta: {
      cognitiveStage: activity.cognitiveStage,
      communicationModes: activity.communicationModes,
      difficulty: activity.difficulty,
      estimatedSeconds: activity.estimatedSeconds,
      conceptIds: activity.conceptIds,
    },
    progress: {
      current,
      total,
      percent: total === 0 ? 0 : Math.round((current / total) * 100),
    },
  };
}

function toSessionDTO(
  session: SessionRow,
  currentItem: PublicActivityItem | null,
  result: LessonResultSnapshot | null,
): LearningSessionDTO {
  return {
    id: session.id,
    lessonId: session.lessonId,
    lessonVersionId: session.lessonVersionId,
    status: session.status,
    isPreview: session.isPreview,
    lessonTitle: session.snapshot.lesson.title,
    currentItem,
    result,
    startedAt: session.startedAt.toISOString(),
  };
}

async function createSessionItem(
  db: Database,
  sessionId: string,
  state: SessionRuntimeState,
  nodeId: string,
  activityId: string,
  source: 'flow' | 'assessment',
  now: Date,
): Promise<SessionItemRow> {
  const sequence = state.sequence;
  const [item] = await db
    .insert(sessionItems)
    .values({
      sessionId,
      nodeId,
      activityId,
      source,
      sequence,
      status: 'pending',
      attemptCount: 0,
      createdAt: now,
    })
    .returning();
  state.sequence = sequence + 1;
  state.currentSessionItemId = item.id;
  state.currentActivityId = activityId;
  state.attemptsOnCurrentItem = 0;
  state.hintsUsedOnCurrentItem = 0;
  return item;
}

async function buildConceptResultList(
  db: Database,
  snapshot: CompiledSnapshot,
  learnerId: string,
  conceptIds: string[],
): Promise<LessonResultSnapshot['concepts']> {
  const out: LessonResultSnapshot['concepts'] = [];
  for (const conceptId of [...new Set(conceptIds)]) {
    const concept = snapshot.concepts.find(item => item.id === conceptId);
    const [mastery] = await db
      .select()
      .from(conceptMastery)
      .where(
        and(
          eq(conceptMastery.learnerId, learnerId),
          eq(conceptMastery.conceptId, conceptId),
        ),
      )
      .limit(1);
    if (!concept && !mastery) {
      continue;
    }
    out.push({
      id: conceptId,
      title: concept?.title ?? { ur: conceptId, en: conceptId },
      masteryScore: mastery?.masteryScore ?? 0,
      masteryLevel: mastery?.masteryLevel ?? 'emerging',
    });
  }
  return out;
}

async function resolveNextLessonId(
  db: Database,
  snapshot: CompiledSnapshot,
): Promise<string | null> {
  const rows = await db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(topics, eq(lessons.topicId, topics.id))
    .innerJoin(modules, eq(topics.moduleId, modules.id))
    .where(
      and(
        eq(modules.courseId, snapshot.course.id),
        isNotNull(lessons.publishedVersionId),
      ),
    )
    .orderBy(
      asc(modules.position),
      asc(modules.createdAt),
      asc(topics.position),
      asc(topics.createdAt),
      asc(lessons.position),
      asc(lessons.createdAt),
    );
  const index = rows.findIndex(row => row.id === snapshot.lesson.id);
  if (index < 0) {
    return null;
  }
  const next = rows[index + 1];
  return next && next.id !== snapshot.lesson.id ? next.id : null;
}

async function buildResult(
  db: Database,
  snapshot: CompiledSnapshot,
  session: SessionRow,
  state: SessionRuntimeState,
  node: CompiledSnapshot['nodes'][number] | null,
  now: Date,
): Promise<LessonResultSnapshot> {
  const gamification = snapshot.course.settings.gamification;
  const lessonBonus = await awardXp(
    db,
    session.learnerId,
    gamification.xpPerLesson,
    'lesson_completed',
    'lesson',
    snapshot.lesson.id,
    `xp-lesson:${session.id}`,
  );
  if (lessonBonus) {
    state.xpEarned += gamification.xpPerLesson;
  }

  const title = (node?.config?.title as LocalizedText | undefined) ?? DEFAULT_RESULT_TITLE;
  const subtitle = node?.config?.subtitle as LocalizedText | undefined;
  let nextLessonId: string | null;
  if (node?.config && Object.prototype.hasOwnProperty.call(node.config, 'nextLessonId')) {
    nextLessonId = (node.config.nextLessonId as string | null) ?? null;
  } else {
    nextLessonId = await resolveNextLessonId(db, snapshot);
  }

  const total = state.totalAnswered;
  const correct = state.totalCorrect;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  const concepts = await buildConceptResultList(
    db,
    snapshot,
    session.learnerId,
    state.conceptIds,
  );

  const result: LessonResultSnapshot = {
    lessonId: snapshot.lesson.id,
    lessonVersionId: snapshot.lesson.versionId,
    title,
    ...(subtitle ? { subtitle } : {}),
    correct,
    total,
    percentage,
    xpEarned: state.xpEarned,
    concepts,
    nextLessonId,
  };

  if (!session.isPreview) {
    await db
      .insert(lessonProgress)
      .values({
        learnerId: session.learnerId,
        lessonId: snapshot.lesson.id,
        status: 'completed',
        bestScore: percentage,
        startedAt: now,
        completedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.learnerId, lessonProgress.lessonId],
        set: {
          status: 'completed',
          bestScore: sql`greatest(coalesce(${lessonProgress.bestScore}, 0), ${percentage})`,
          completedAt: now,
          updatedAt: now,
        },
      });
    await awardAchievements(db, session.learnerId);
  }
  return result;
}

async function enterNode(
  db: Database,
  snapshot: CompiledSnapshot,
  session: SessionRow,
  state: SessionRuntimeState,
  nodeId: string,
  now: Date,
  startActivityId?: string,
  hops = 0,
): Promise<'active' | 'completed'> {
  if (hops > snapshot.nodes.length * 3 + 5) {
    const result = await buildResult(db, snapshot, session, state, null, now);
    state.result = result;
    state.currentSessionItemId = null;
    state.currentActivityId = null;
    return 'completed';
  }
  const node = getNode(snapshot, nodeId);
  if (!node) {
    const result = await buildResult(db, snapshot, session, state, null, now);
    state.result = result;
    state.currentSessionItemId = null;
    state.currentActivityId = null;
    return 'completed';
  }

  state.nodeId = node.id;
  if (!state.visitedNodeIds.includes(node.id)) {
    state.visitedNodeIds.push(node.id);
  }

  if (node.kind === 'result') {
    const result = await buildResult(db, snapshot, session, state, node, now);
    state.result = result;
    state.currentSessionItemId = null;
    state.currentActivityId = null;
    return 'completed';
  }

  const nodeActivities = getNodeActivities(snapshot, node.id);
  state.gateResults = [];
  state.completedNodeActivityIds = [];
  state.attemptsOnCurrentItem = 0;
  state.hintsUsedOnCurrentItem = 0;

  if (nodeActivities.length === 0) {
    const next = resolveNextNode(snapshot, node.id, {});
    if (next && next !== node.id) {
      return enterNode(db, snapshot, session, state, next, now, undefined, hops + 1);
    }
    const result = await buildResult(db, snapshot, session, state, null, now);
    state.result = result;
    state.currentSessionItemId = null;
    state.currentActivityId = null;
    return 'completed';
  }

  let startIndex = 0;
  if (startActivityId) {
    const foundIndex = nodeActivities.findIndex(activity => activity.id === startActivityId);
    if (foundIndex >= 0) {
      startIndex = foundIndex;
    }
  }
  state.activityIndex = startIndex;
  const firstActivity = nodeActivities[startIndex]!;
  await createSessionItem(
    db,
    session.id,
    state,
    node.id,
    firstActivity.id,
    node.kind === 'assessment' ? 'assessment' : 'flow',
    now,
  );
  return 'active';
}

// ---------------------------------------------------------------------------
// Learner auth helper / launch / read
// ---------------------------------------------------------------------------

export async function findOrCreateGuestLearner(
  db: Database,
  input: { displayName?: string; locale?: string },
) {
  const [learner] = await db
    .insert(learners)
    .values({
      displayName: input.displayName?.trim() || 'سیکھنے والے',
      locale: input.locale ?? 'ur',
      isGuest: true,
    })
    .returning();
  return learner;
}

export async function launchSession(
  db: Database,
  actor: Actor,
  lessonId: string,
  options: { preview?: boolean } = {},
): Promise<LearningSessionDTO> {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
  if (!lesson) {
    throw notFound('Lesson not found');
  }
  const now = new Date();
  const preview = Boolean(options.preview);

  let learnerId: string;
  let versionId: string;
  let snapshot: CompiledSnapshot;
  let isPreview = false;
  let existingActive: SessionRow | null = null;

  if (preview) {
    if (actor.role === 'learner') {
      throw forbidden('Staff access is required to preview lesson drafts');
    }
    const versions = await db
      .select()
      .from(lessonVersions)
      .where(eq(lessonVersions.lessonId, lessonId))
      .orderBy(desc(lessonVersions.versionNumber));
    const editable = versions.find(
      version => version.status === 'draft' || version.status === 'in_review',
    );
    const chosen =
      editable ??
      versions.find(version => version.status === 'published') ??
      versions[0];
    if (!chosen) {
      throw unprocessable('NO_VERSION', 'This lesson does not have a version to preview');
    }
    const compiled = await compileLessonVersion(db, chosen.id);
    if (!compiled || compiled.activities.length === 0) {
      throw unprocessable(
        'EMPTY_DRAFT',
        'Add at least one activity before previewing this lesson',
      );
    }
    versionId = chosen.id;
    snapshot = compiled;
    const [previewLearner] = await db
      .insert(learners)
      .values({
        displayName: 'Preview Learner',
        locale: 'ur',
        isGuest: true,
      })
      .returning();
    learnerId = previewLearner.id;
    isPreview = true;
  } else {
    if (actor.role !== 'learner') {
      throw forbidden('A learner token is required to start a lesson');
    }
    learnerId = actor.id;
    const [learner] = await db.select().from(learners).where(eq(learners.id, learnerId)).limit(1);
    if (!learner) {
      throw notFound('Learner not found');
    }
    if (!lesson.publishedVersionId) {
      throw unprocessable(
        'LESSON_NOT_PUBLISHED',
        'This lesson has no published version yet',
      );
    }
    const [version] = await db
      .select()
      .from(lessonVersions)
      .where(eq(lessonVersions.id, lesson.publishedVersionId))
      .limit(1);
    if (!version) {
      throw notFound('Published lesson version not found');
    }
    const compiled = version.compiledSnapshot ?? (await compileLessonVersion(db, version.id));
    if (!compiled) {
      throw notFound('Unable to load published lesson content');
    }
    versionId = version.id;
    snapshot = compiled;

    // Unlock rules: the learner path must expose this lesson as available or in progress.
    const path = await getCoursePath(db, learnerId);
    let pathStatus: string | null = null;
    for (const module of path.modules) {
      for (const topic of module.topics) {
        for (const pathLesson of topic.lessons) {
          if (pathLesson.id === lesson.id) {
            pathStatus = pathLesson.status;
          }
        }
      }
    }
    if (pathStatus === 'locked') {
      throw new AppError(
        403,
        'LESSON_LOCKED',
        'Complete the previous lesson to unlock this lesson',
      );
    }

    const [active] = await db
      .select()
      .from(learningSessions)
      .where(
        and(
          eq(learningSessions.learnerId, learnerId),
          eq(learningSessions.lessonId, lessonId),
          eq(learningSessions.status, 'active'),
          eq(learningSessions.isPreview, false),
        ),
      )
      .orderBy(desc(learningSessions.startedAt))
      .limit(1);
    if (active && active.lessonVersionId === versionId) {
      return getSessionView(db, active.id, actor);
    }
    if (active) {
      await db
        .update(learningSessions)
        .set({ status: 'abandoned', lastActivityAt: now })
        .where(eq(learningSessions.id, active.id));
    }
    existingActive = active ?? null;
    await db
      .insert(lessonProgress)
      .values({
        learnerId,
        lessonId,
        status: 'in_progress',
        startedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.learnerId, lessonProgress.lessonId],
        set: { updatedAt: now },
      });
  }
  void existingActive;

  const initialState = createEmptyState();
  const [inserted] = await db
    .insert(learningSessions)
    .values({
      learnerId,
      lessonId,
      lessonVersionId: versionId,
      status: 'active',
      state: initialState,
      snapshot,
      isPreview,
      startedAt: now,
      lastActivityAt: now,
    })
    .returning();

  const state = structuredClone(inserted.state);
  const entryNodeId = snapshot.entryNodeId || getEntryNodeId(snapshot) || '';
  const status = await enterNode(db, snapshot, inserted, state, entryNodeId, now);
  await db
    .update(learningSessions)
    .set({
      state,
      status,
      completedAt: status === 'completed' ? now : null,
      lastActivityAt: now,
    })
    .where(eq(learningSessions.id, inserted.id));

  return getSessionView(db, inserted.id, actor);
}

export async function getSessionView(
  db: Database,
  sessionId: string,
  actor: Actor,
): Promise<LearningSessionDTO> {
  const session = await requireSession(db, sessionId);
  assertSessionAccess(session, actor);
  const state = session.state;
  let currentItem: PublicActivityItem | null = null;
  if (session.status === 'active' && state.currentSessionItemId) {
    const [item] = await db
      .select()
      .from(sessionItems)
      .where(eq(sessionItems.id, state.currentSessionItemId))
      .limit(1);
    if (item && item.status === 'pending') {
      const activity = session.snapshot.activities.find(candidate => candidate.id === item.activityId);
      if (activity) {
        currentItem = buildPublicItem(session.snapshot, session, state, item, activity);
      }
    }
  }
  return toSessionDTO(session, currentItem, session.status === 'completed' ? state.result : null);
}

export async function getHint(
  db: Database,
  sessionId: string,
  input: { itemId: string },
  actor: Actor,
) {
  const session = await requireSession(db, sessionId);
  assertSessionAccess(session, actor);
  if (session.status !== 'active') {
    throw conflict('Only active sessions can request hints', 'SESSION_NOT_ACTIVE');
  }
  const state = structuredClone(session.state);
  if (state.currentSessionItemId !== input.itemId) {
    throw conflict('Hint requested for an item that is not active', 'ITEM_MISMATCH');
  }
  const item = await requireItem(db, sessionId, input.itemId);
  const activity = session.snapshot.activities.find(candidate => candidate.id === item.activityId);
  if (!activity) {
    throw notFound('Activity not found in snapshot');
  }
  const hintIndex = state.hintsUsedOnCurrentItem;
  const hint = activity.hints[hintIndex];
  if (!hint) {
    throw unprocessable('NO_MORE_HINTS', 'No further hints are available for this activity');
  }
  await db.insert(hintEvents).values({
    sessionId,
    sessionItemId: item.id,
    hintId: hint.id,
  });
  state.hintsUsedOnCurrentItem = hintIndex + 1;
  await db
    .update(learningSessions)
    .set({ state, lastActivityAt: new Date() })
    .where(eq(learningSessions.id, sessionId));
  return {
    hint: { id: hint.id, text: hint.text, index: hintIndex + 1 },
    hintsUsed: state.hintsUsedOnCurrentItem,
  };
}

// ---------------------------------------------------------------------------
// Attempts
// ---------------------------------------------------------------------------

export async function submitAttempt(
  db: Database,
  sessionId: string,
  rawInput: unknown,
  actor: Actor,
): Promise<AttemptResult> {
  const parsed = attemptRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw badRequest('INVALID_ATTEMPT', parsed.error.message, parsed.error.issues);
  }
  const input = parsed.data;
  const session = await requireSession(db, sessionId);
  assertSessionAccess(session, actor);
  const snapshot = session.snapshot;

  if (session.status !== 'active') {
    throw conflict('This learning session is not active', 'SESSION_NOT_ACTIVE');
  }

  if (input.idempotencyKey) {
    const [existingAttempt] = await db
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.idempotencyKey, input.idempotencyKey))
      .limit(1);
    if (existingAttempt) {
      if (existingAttempt.sessionId !== sessionId) {
        throw conflict('Idempotency key belongs to another session', 'IDEMPOTENCY_CONFLICT');
      }
      if (existingAttempt.resultPayload) {
        return existingAttempt.resultPayload as AttemptResult;
      }
      throw conflict('Attempt is already recorded', 'IDEMPOTENCY_REPLAY');
    }
  }

  const state = structuredClone(session.state);
  if (state.currentSessionItemId !== input.itemId) {
    throw conflict(
      'Submitted item does not match the active session item',
      'ITEM_MISMATCH',
    );
  }
  const item = await requireItem(db, session.id, input.itemId);
  if (item.status !== 'pending') {
    throw conflict('This item has already been completed', 'ITEM_ALREADY_COMPLETED');
  }
  const node = state.nodeId ? getNode(snapshot, state.nodeId) : undefined;
  if (!node) {
    throw new AppError(500, 'SESSION_CORRUPT', 'Session is not attached to a valid node');
  }
  const nodeActivities = getNodeActivities(snapshot, node.id);
  const activity = snapshot.activities.find(candidate => candidate.id === item.activityId);
  if (!activity) {
    throw notFound('Activity not found in snapshot');
  }

  const now = new Date();
  const evaluation = evaluateActivity(activity.activityType, activity.payload, input.response);
  const feedback = resolveFeedback(activity.feedback, evaluation);
  const attemptNumber = item.attemptCount + 1;
  const maxAttemptsRaw = node.config.maxAttemptsPerItem;
  const maxAttempts = Math.max(
    1,
    typeof maxAttemptsRaw === 'number' && Number.isFinite(maxAttemptsRaw)
      ? Math.floor(maxAttemptsRaw)
      : node.kind === 'assessment'
        ? 1
        : 2,
  );
  const itemCompleted = evaluation.correct || attemptNumber >= maxAttempts;
  const itemCorrect = evaluation.correct;
  const hintsUsed = state.hintsUsedOnCurrentItem;

  const [attempt] = await db
    .insert(activityAttempts)
    .values({
      sessionId: session.id,
      sessionItemId: item.id,
      activityId: activity.id,
      attemptNumber,
      response: input.response,
      isCorrect: itemCorrect,
      score: evaluation.score,
      maxScore: evaluation.maxScore,
      responseTimeMs: input.responseTimeMs,
      hintCount: hintsUsed,
      idempotencyKey: input.idempotencyKey ?? null,
      feedback: feedback as unknown as Record<string, unknown>,
      createdAt: now,
    })
    .returning();

  if (itemCompleted) {
    await db
      .update(sessionItems)
      .set({ attemptCount: attemptNumber, status: 'completed', completedAt: now })
      .where(eq(sessionItems.id, item.id));
  } else {
    await db
      .update(sessionItems)
      .set({ attemptCount: attemptNumber })
      .where(eq(sessionItems.id, item.id));
  }

  const masteryUpdates: AttemptResult['masteryUpdates'] = [];

  if (itemCompleted) {
    state.totalAnswered += 1;
    if (itemCorrect) {
      state.totalCorrect += 1;
    }
    for (const conceptId of activity.conceptIds) {
      if (!state.conceptIds.includes(conceptId)) {
        state.conceptIds.push(conceptId);
      }
    }
    if (node.kind === 'assessment') {
      state.gateResults.push({
        activityId: activity.id,
        correct: itemCorrect,
        score: evaluation.score,
      });
    }
    if (!state.completedNodeActivityIds.includes(activity.id)) {
      state.completedNodeActivityIds.push(activity.id);
    }

    const policy = snapshot.course.settings.reviewPolicy;
    const model = snapshot.course.settings.masteryModel;
    for (const conceptId of activity.conceptIds) {
      await updateReviewSchedule(
        db,
        session.learnerId,
        conceptId,
        itemCorrect ? 'success' : 'failure',
        policy,
        now,
      );
    }
    for (const conceptId of activity.conceptIds) {
      await db.insert(masteryEvidence).values({
        learnerId: session.learnerId,
        conceptId,
        attemptId: attempt.id,
        activityId: activity.id,
        activityType: activity.activityType,
        cognitiveStage: activity.cognitiveStage,
        difficulty: activity.difficulty,
        independent: hintsUsed === 0 && attemptNumber === 1,
        transfer:
          activity.cognitiveStage === 'application' || activity.difficulty >= 4,
        score: evaluation.score,
        occurredAt: now,
      });
      const computation = await recomputeConceptMastery(
        db,
        session.learnerId,
        conceptId,
        model,
      );
      const concept = snapshot.concepts.find(candidate => candidate.id === conceptId);
      masteryUpdates.push({
        conceptId,
        conceptTitle: concept?.title ?? { ur: conceptId, en: conceptId },
        masteryScore: computation.masteryScore,
        masteryLevel: computation.masteryLevel,
        confidence: computation.confidence,
        breakdown: computation.breakdown as unknown as Record<string, unknown>,
        evidenceCount: computation.evidenceCount,
      });
    }

    const xpAmount = snapshot.course.settings.gamification.xpPerActivity;
    if (itemCorrect && xpAmount > 0) {
      const awarded = await awardXp(
        db,
        session.learnerId,
        xpAmount,
        'activity_completed',
        'session_item',
        item.id,
        `xp-activity:${session.id}:${item.id}`,
      );
      if (awarded) {
        state.xpEarned += xpAmount;
      }
    }
  }

  // Adaptive decision (deterministic, explainable, recorded for analytics).
  const conceptMasteryMap = await getMasteryMap(db, session.learnerId, activity.conceptIds);
  const alternatives = await loadAlternatives(db, snapshot, activity.id);
  const prerequisiteGaps = await findPrerequisiteGaps(
    db,
    session.learnerId,
    snapshot,
    activity.conceptIds,
    activity.id,
  );
  const adaptiveMode = snapshot.settings.adaptivePolicy.mode;
  const decision = decideAdaptive({
    mode: adaptiveMode,
    correct: itemCorrect,
    attemptNumber,
    maxAttempts,
    hintsAvailable: activity.hints.length,
    hintsUsed,
    activity: {
      id: activity.id,
      activityType: activity.activityType,
      difficulty: activity.difficulty,
      cognitiveStage: activity.cognitiveStage,
      conceptIds: activity.conceptIds,
    },
    mastery: conceptMasteryMap,
    alternatives,
    prerequisiteGaps,
  });
  if (decision) {
    await db.insert(adaptiveDecisions).values({
      learnerId: session.learnerId,
      sessionId: session.id,
      sessionItemId: item.id,
      attemptId: attempt.id,
      policyVersion: 'deterministic-v1',
      action: decision.action,
      reasonCode: decision.reasonCode,
      explanation: decision.explanation,
      inputs: {
        mode: adaptiveMode,
        correct: itemCorrect,
        attemptNumber,
        maxAttempts,
        hintsUsed,
        hintsAvailable: activity.hints.length,
        difficulty: activity.difficulty,
        cognitiveStage: activity.cognitiveStage,
        mastery: conceptMasteryMap,
        alternatives: alternatives.map(alt => alt.kind),
        prerequisiteGapIds: prerequisiteGaps.map(gap => gap.conceptId),
      },
      createdAt: now,
    });
  }

  type NextStep =
    | { type: 'retry_same_item' }
    | { type: 'next_activity_in_node' }
    | { type: 'node'; nextNodeId: string | null }
    | { type: 'fallback_result' };
  let nextStep: NextStep;

  if (!itemCompleted) {
    state.attemptsOnCurrentItem = attemptNumber;
    nextStep = { type: 'retry_same_item' };
  } else if (node.kind === 'assessment') {
    if (state.gateResults.length < nodeActivities.length) {
      state.activityIndex = Math.min(state.activityIndex + 1, nodeActivities.length - 1);
      nextStep = { type: 'next_activity_in_node' };
    } else {
      const gate = computeGateResult(snapshot, node, state.gateResults);
      const threshold =
        typeof node.config.passThreshold === 'number'
          ? node.config.passThreshold
          : (snapshot.settings.gatePassThreshold ?? 0.8);
      const scoringMode = node.config.scoringMode === 'weighted' ? 'weighted' : 'accuracy';
      const passValue = scoringMode === 'weighted' ? gate.weightedScore : gate.accuracy;
      const passed = passValue >= threshold;
      const next = resolveNextNode(snapshot, node.id, {
        attempt: {
          correct: itemCorrect,
          score: evaluation.score,
          attempts: attemptNumber,
          hintsUsed,
        },
        hint: { used: hintsUsed > 0 ? 1 : 0 },
        gate: {
          passed,
          score: passValue,
          accuracy: gate.accuracy,
          weightedScore: gate.weightedScore,
          correct: gate.correct,
          total: gate.total,
        },
      });
      nextStep = next ? { type: 'node', nextNodeId: next } : { type: 'fallback_result' };
    }
  } else if (state.activityIndex + 1 < nodeActivities.length) {
    state.activityIndex += 1;
    nextStep = { type: 'next_activity_in_node' };
  } else {
    const next = resolveNextNode(snapshot, node.id, {
      attempt: {
        correct: itemCorrect,
        score: evaluation.score,
        attempts: attemptNumber,
        hintsUsed,
      },
      hint: { used: hintsUsed > 0 ? 1 : 0 },
      session: {
        totalAnswered: state.totalAnswered,
        totalCorrect: state.totalCorrect,
      },
    });
    nextStep = next ? { type: 'node', nextNodeId: next } : { type: 'fallback_result' };
  }

  let status: 'active' | 'completed' = 'active';
  if (nextStep.type === 'retry_same_item') {
    // Stay on the same item; the retry will be evaluated against updated attempt count.
  } else if (nextStep.type === 'next_activity_in_node') {
    const nextActivity = nodeActivities[state.activityIndex];
    if (nextActivity) {
      await createSessionItem(
        db,
        session.id,
        state,
        node.id,
        nextActivity.id,
        node.kind === 'assessment' ? 'assessment' : 'flow',
        now,
      );
    }
  } else {
    const enforce =
      adaptiveMode === 'enforce' &&
      decision?.targetNodeId &&
      decision.targetNodeId !== node.id &&
      snapshot.nodes.some(candidate => candidate.id === decision.targetNodeId);
    const targetNodeId =
      (enforce ? decision?.targetNodeId : undefined) ??
      (nextStep.type === 'node' ? nextStep.nextNodeId : undefined);
    if (targetNodeId) {
      const targetActivityId = enforce ? decision?.targetActivityId : undefined;
      status = await enterNode(
        db,
        snapshot,
        session,
        state,
        targetNodeId,
        now,
        targetActivityId,
      );
    } else {
      const result = await buildResult(db, snapshot, session, state, null, now);
      state.result = result;
      state.currentSessionItemId = null;
      state.currentActivityId = null;
      status = 'completed';
    }
  }

  await db
    .update(learningSessions)
    .set({
      state,
      status,
      completedAt: status === 'completed' ? now : session.completedAt,
      lastActivityAt: now,
    })
    .where(eq(learningSessions.id, session.id));

  let nextItem: PublicActivityItem | null = null;
  if (status === 'active' && state.currentSessionItemId) {
    const [freshItem] = await db
      .select()
      .from(sessionItems)
      .where(eq(sessionItems.id, state.currentSessionItemId))
      .limit(1);
    if (freshItem && freshItem.status === 'pending') {
      const nextActivity = snapshot.activities.find(
        candidate => candidate.id === freshItem.activityId,
      );
      if (nextActivity) {
        nextItem = buildPublicItem(snapshot, session, state, freshItem, nextActivity);
      }
    }
  }

  const resultPayload: AttemptResult = {
    attemptId: attempt.id,
    itemId: item.id,
    correct: evaluation.correct,
    score: evaluation.score,
    maxScore: evaluation.maxScore,
    attemptNumber,
    feedback: {
      kind: feedback.kind,
      ...(feedback.message ? { message: feedback.message } : {}),
      ...(feedback.explanation ? { explanation: feedback.explanation } : {}),
      ...(feedback.correctAnswerReveal !== undefined
        ? { correctAnswerReveal: feedback.correctAnswerReveal }
        : {}),
    },
    masteryUpdates,
    recommendation: decision
      ? {
          action: decision.action,
          reasonCode: decision.reasonCode,
          explanation: decision.explanation,
          conceptId: decision.conceptId,
          targetNodeId: decision.targetNodeId ?? null,
          targetActivityId: decision.targetActivityId ?? null,
        }
      : null,
    sessionStatus: status,
    nextItem,
    result: state.result ?? null,
  };

  await db
    .update(activityAttempts)
    .set({ resultPayload })
    .where(eq(activityAttempts.id, attempt.id));

  return resultPayload;
}

// ---------------------------------------------------------------------------
// Preview simulator helper
// ---------------------------------------------------------------------------

export function buildSimulatedResponse(
  activityType: ActivityType,
  payload: unknown,
  mode: 'correct' | 'wrong',
): unknown {
  const parsed = activityPayloadSchemas[activityType].safeParse(payload);
  if (!parsed.success) {
    throw unprocessable(
      'INVALID_ACTIVITY_PAYLOAD',
      `Cannot simulate an answer for invalid ${activityType} content`,
    );
  }
  const data = parsed.data as Record<string, any>;
  const correct = mode === 'correct';

  switch (activityType) {
    case 'explanation':
    case 'explore_collection':
    case 'diagram':
    case 'comparison':
      return { acknowledged: true };

    case 'mcq': {
      const optionIds = (data.options as Array<{ id: string }>).map(option => option.id);
      const correctIds = data.correctOptionIds as string[];
      if (correct) {
        return { selectedOptionIds: correctIds };
      }
      const wrongIds =
        correctIds.length > 1
          ? correctIds.slice(0, -1)
          : [
              optionIds.find(id => !correctIds.includes(id)) ??
                `__simulated_wrong_${Date.now()}`,
            ];
      return { selectedOptionIds: wrongIds };
    }

    case 'classification': {
      const categories = data.categories as Array<{ id: string }>;
      const answers: Record<string, string> = {};
      for (const item of data.items as Array<{ id: string; correctCategoryId: string }>) {
        if (correct) {
          answers[item.id] = item.correctCategoryId;
        } else {
          const other = categories.find(category => category.id !== item.correctCategoryId);
          answers[item.id] = other?.id ?? item.correctCategoryId;
        }
      }
      return { answers };
    }

    case 'matching': {
      const matches = { ...(data.correctMatches as Record<string, string>) };
      if (correct) {
        return { matches };
      }
      const leftIds = (data.left as Array<{ id: string }>).map(item => item.id);
      const rightIds = (data.right as Array<{ id: string }>).map(item => item.id);
      const firstLeft = leftIds[0];
      const firstRight = rightIds[0];
      if (firstLeft && firstRight) {
        if (matches[firstLeft] === firstRight) {
          const otherRight = rightIds.find(id => id !== firstRight);
          if (otherRight) {
            matches[firstLeft] = otherRight;
          }
        } else {
          // If another left item already uses firstRight, swap their matches.
          const conflictingLeft = leftIds.find(
            leftId => leftId !== firstLeft && matches[leftId] === firstRight,
          );
          const previous = matches[firstLeft] ?? firstRight;
          matches[firstLeft] = firstRight;
          if (conflictingLeft) {
            matches[conflictingLeft] = previous;
          }
        }
      }
      return { matches };
    }

    case 'listening':
    case 'image_question':
    case 'scenario': {
      const optionIds = (data.options as Array<{ id: string }>).map(option => option.id);
      const correctId = data.correctOptionId as string;
      return {
        selectedOptionId: correct
          ? correctId
          : optionIds.find(id => id !== correctId) ?? correctId,
      };
    }

    case 'fill_blank': {
      const answers: Record<string, string> = {};
      for (const part of data.parts as Array<Record<string, any>>) {
        if (part.kind === 'blank') {
          const accepted = part.acceptedAnswers as string[];
          answers[part.id] = correct
            ? accepted[0] ?? ''
            : `__simulated_wrong_${part.id}__`;
        }
      }
      return { answers };
    }

    case 'ordering': {
      const expected = data.correctOrderIds as string[];
      return { order: correct ? expected : [...expected].reverse() };
    }

    case 'word_selection': {
      const tokens = data.tokens as Array<{ id: string; correct: boolean }>;
      return {
        selectedTokenIds: correct
          ? tokens.filter(token => token.correct).map(token => token.id)
          : tokens.filter(token => !token.correct).map(token => token.id),
      };
    }

    case 'speaking':
      return {
        recorded: true,
        selfAssessment: correct ? 'good' : 'again',
      };

    default:
      return {};
  }
}

export async function autoAnswerPreview(
  db: Database,
  sessionId: string,
  input: {
    itemId: string;
    mode: 'correct' | 'wrong';
    responseTimeMs?: number;
    idempotencyKey?: string;
  },
  actor: Actor,
): Promise<AttemptResult> {
  if (actor.role === 'learner') {
    throw forbidden('Preview simulation is only available to staff');
  }
  const session = await requireSession(db, sessionId);
  if (!session.isPreview) {
    throw forbidden('Auto-answer simulation is only available for preview sessions');
  }
  assertSessionAccess(session, actor);
  const state = session.state;
  if (state.currentSessionItemId !== input.itemId) {
    throw conflict('This item is not the active preview item', 'ITEM_MISMATCH');
  }
  const [item] = await db
    .select()
    .from(sessionItems)
    .where(eq(sessionItems.id, input.itemId))
    .limit(1);
  if (!item) {
    throw notFound('Session item not found');
  }
  const activity = session.snapshot.activities.find(candidate => candidate.id === item.activityId);
  if (!activity) {
    throw notFound('Activity not found in snapshot');
  }
  const response = buildSimulatedResponse(activity.activityType, activity.payload, input.mode);
  return submitAttempt(
    db,
    sessionId,
    {
      itemId: input.itemId,
      response,
      responseTimeMs: input.responseTimeMs ?? 2500,
      idempotencyKey: input.idempotencyKey,
    },
    actor,
  );
}

// ---------------------------------------------------------------------------
// Learner progress, course path, review, recommendations, events
// ---------------------------------------------------------------------------

export async function getLearnerProgress(db: Database, learnerId: string) {
  const [learner] = await db.select().from(learners).where(eq(learners.id, learnerId)).limit(1);
  if (!learner) {
    throw notFound('Learner not found');
  }
  const xp = await getXpTotal(db, learnerId);
  const streak = await getStreak(db, learnerId);
  const completedRows = await db
    .select({
      lessonId: lessonProgress.lessonId,
      bestScore: lessonProgress.bestScore,
      completedAt: lessonProgress.completedAt,
      lessonTitle: lessons.title,
    })
    .from(lessonProgress)
    .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
    .where(
      and(
        eq(lessonProgress.learnerId, learnerId),
        eq(lessonProgress.status, 'completed'),
      ),
    )
    .orderBy(desc(lessonProgress.completedAt));
  const masteryRows = await db
    .select({
      conceptId: conceptMastery.conceptId,
      masteryScore: conceptMastery.masteryScore,
      masteryLevel: conceptMastery.masteryLevel,
      confidence: conceptMastery.confidence,
      evidenceCount: conceptMastery.evidenceCount,
      breakdown: conceptMastery.breakdown,
      updatedAt: conceptMastery.updatedAt,
      conceptTitle: conceptsTable.title,
    })
    .from(conceptMastery)
    .innerJoin(conceptsTable, eq(conceptsTable.id, conceptMastery.conceptId))
    .where(eq(conceptMastery.learnerId, learnerId))
    .orderBy(desc(conceptMastery.masteryScore));

  return {
    xp,
    level: levelForXp(xp),
    streak,
    completedLessons: completedRows.map(row => ({
      lessonId: row.lessonId,
      lessonTitle: row.lessonTitle,
      bestScore: row.bestScore ?? null,
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    })),
    mastery: masteryRows.map(row => ({
      conceptId: row.conceptId,
      conceptTitle: row.conceptTitle,
      masteryScore: row.masteryScore,
      masteryLevel: row.masteryLevel,
      confidence: row.confidence,
      evidenceCount: row.evidenceCount,
      breakdown: row.breakdown,
      updatedAt: row.updatedAt.toISOString(),
    })),
  };
}

function combinePathStatus(
  statuses: Array<'locked' | 'available' | 'in_progress' | 'completed'>,
  totalLessons: number,
): 'locked' | 'available' | 'in_progress' | 'completed' {
  if (totalLessons === 0) {
    return 'locked';
  }
  if (statuses.length > 0 && statuses.every(status => status === 'completed')) {
    return 'completed';
  }
  if (statuses.some(status => status === 'completed' || status === 'in_progress')) {
    return 'in_progress';
  }
  if (statuses.some(status => status === 'available')) {
    return 'available';
  }
  return 'locked';
}

export async function getCoursePath(
  db: Database,
  learnerId: string,
  slugOrDefault = 'default',
): Promise<CoursePathDTO> {
  const [learner] = await db.select().from(learners).where(eq(learners.id, learnerId)).limit(1);
  if (!learner) {
    throw notFound('Learner not found');
  }
  const [course] =
    slugOrDefault === 'default'
      ? await db.select().from(courses).orderBy(asc(courses.createdAt)).limit(1)
      : await db.select().from(courses).where(eq(courses.slug, slugOrDefault)).limit(1);
  if (!course) {
    throw notFound('Course not found');
  }
  const structure = await getCourseStructure(db, course.id);
  const xp = await getXpTotal(db, learnerId);
  const level = levelForXp(xp);
  const progressRows = await db
    .select()
    .from(lessonProgress)
    .where(eq(lessonProgress.learnerId, learnerId));
  const completedSet = new Set(
    progressRows.filter(row => row.status === 'completed').map(row => row.lessonId),
  );
  const inProgressSet = new Set(
    progressRows.filter(row => row.status === 'in_progress').map(row => row.lessonId),
  );
  const masteryRows = await db
    .select()
    .from(conceptMastery)
    .where(eq(conceptMastery.learnerId, learnerId));
  const masteryByConcept = new Map(masteryRows.map(row => [row.conceptId, row.masteryScore]));
  const { unlockRequires } = course.settings.gamification;
  const proficientThreshold = course.settings.masteryModel.levels.proficient;

  let previous: { id: string; conceptIds: string[] } | null = null;
  let nextLessonId: string | null = null;
  let completedLessons = 0;
  let totalLessons = 0;
  const modulesOut: CoursePathDTO['modules'] = [];

  const sortedModules = [...structure.modules].sort(
    (a, b) => a.position - b.position || a.slug.localeCompare(b.slug),
  );
  for (const module of sortedModules) {
    const topicsOut: CoursePathDTO['modules'][number]['topics'] = [];
    const sortedTopics = [...module.topics].sort(
      (a, b) => a.position - b.position || a.slug.localeCompare(b.slug),
    );
    for (const topic of sortedTopics) {
      const lessonOuts: CoursePathDTO['modules'][number]['topics'][number]['lessons'] = [];
      const sortedLessons = [...topic.lessons].sort(
        (a, b) => a.position - b.position || a.createdAt.getTime() - b.createdAt.getTime(),
      );
      for (const lesson of sortedLessons) {
        if (!lesson.publishedVersionId) {
          continue;
        }
        totalLessons += 1;
        const [versionRow] = await db
          .select()
          .from(lessonVersions)
          .where(eq(lessonVersions.id, lesson.publishedVersionId))
          .limit(1);
        const snapshot =
          versionRow?.compiledSnapshot ??
          (versionRow ? await compileLessonVersion(db, versionRow.id) : null);
        const conceptIds = snapshot
          ? [...new Set(snapshot.activities.flatMap(activity => activity.conceptIds))]
          : [];

        let status: 'locked' | 'available' | 'in_progress' | 'completed';
        if (completedSet.has(lesson.id)) {
          status = 'completed';
          completedLessons += 1;
        } else {
          let unlocked = true;
          if (previous) {
            if (unlockRequires === 'completion') {
              unlocked = completedSet.has(previous.id);
            } else if (unlockRequires === 'mastery') {
              unlocked =
                completedSet.has(previous.id) &&
                previous.conceptIds.every(
                  conceptId => (masteryByConcept.get(conceptId) ?? 0) >= proficientThreshold,
                );
            }
          }
          status = unlocked ? (inProgressSet.has(lesson.id) ? 'in_progress' : 'available') : 'locked';
        }

        let milestones: PathMilestone[] = (snapshot?.sections ?? []).map(section => ({
          id: section.id,
          key: section.key,
          title: section.title,
          icon: section.icon,
          kind: section.kind,
          status:
            status === 'completed'
              ? 'completed'
              : status === 'locked'
                ? 'locked'
                : 'available',
        }));
        if (status === 'in_progress') {
          const [activeSession] = await db
            .select()
            .from(learningSessions)
            .where(
              and(
                eq(learningSessions.learnerId, learnerId),
                eq(learningSessions.lessonId, lesson.id),
                eq(learningSessions.status, 'active'),
              ),
            )
            .orderBy(desc(learningSessions.startedAt))
            .limit(1);
          if (activeSession && activeSession.snapshot.sections.length > 0) {
            const visited = new Set(activeSession.state.visitedNodeIds);
            const currentNodeId = activeSession.state.nodeId;
            const visitedSectionIds = new Set(
              activeSession.snapshot.nodes
                .filter(node => visited.has(node.id) && node.id !== currentNodeId)
                .map(node => node.sectionId ?? ''),
            );
            const currentSectionId =
              activeSession.snapshot.nodes.find(node => node.id === currentNodeId)
                ?.sectionId ?? '';
            milestones = milestones.map(milestone => {
              if (visitedSectionIds.has(milestone.id)) {
                return { ...milestone, status: 'completed' as const };
              }
              if (milestone.id === currentSectionId) {
                return { ...milestone, status: 'in_progress' as const };
              }
              return milestone;
            });
          }
        }

        lessonOuts.push({
          id: lesson.id,
          slug: lesson.slug,
          title: lesson.title,
          summary: lesson.summary,
          estimatedMinutes: topic.estimatedMinutes,
          xp: snapshot?.course.settings.gamification.xpPerLesson ?? course.settings.gamification.xpPerLesson,
          status,
          versionNumber: versionRow?.versionNumber ?? null,
          milestones,
        });
        if (!nextLessonId && (status === 'available' || status === 'in_progress')) {
          nextLessonId = lesson.id;
        }
        previous = { id: lesson.id, conceptIds };
      }

      topicsOut.push({
        id: topic.id,
        title: topic.title,
        description: topic.description,
        status: combinePathStatus(
          lessonOuts.map(lesson => lesson.status),
          lessonOuts.length,
        ),
        lessons: lessonOuts,
      });
    }

    modulesOut.push({
      id: module.id,
      title: module.title,
      region: module.region,
      tagline: module.tagline,
      description: module.description,
      symbol: module.symbol,
      status: combinePathStatus(
        topicsOut.map(topic => topic.status),
        topicsOut.reduce((sum, topic) => sum + topic.lessons.length, 0),
      ),
      topics: topicsOut,
    });
  }

  const activeModuleId =
    modulesOut.find(module => module.status !== 'completed' && module.status !== 'locked')
      ?.id ?? null;

  return {
    learner: {
      id: learner.id,
      displayName: learner.displayName,
      locale: learner.locale,
      xp,
      level,
    },
    course: {
      id: course.id,
      title: course.title,
      subtitle: course.subtitle,
      objective: course.objective,
    },
    modules: modulesOut,
    activeModuleId,
    nextLessonId,
    completedLessons,
    totalLessons,
  };
}

export async function getReviewItems(db: Database, learnerId: string) {
  const rows = await db
    .select({
      id: reviewItems.id,
      conceptId: reviewItems.conceptId,
      conceptTitle: conceptsTable.title,
      dueAt: reviewItems.dueAt,
      intervalDays: reviewItems.intervalDays,
      reviewCount: reviewItems.reviewCount,
      lastOutcome: reviewItems.lastOutcome,
    })
    .from(reviewItems)
    .innerJoin(conceptsTable, eq(conceptsTable.id, reviewItems.conceptId))
    .where(and(eq(reviewItems.learnerId, learnerId), eq(reviewItems.status, 'active')))
    .orderBy(asc(reviewItems.dueAt));
  return rows.map(row => ({
    ...row,
    dueAt: row.dueAt.toISOString(),
  }));
}

export async function getRecommendations(db: Database, learnerId: string) {
  const now = new Date();
  const due = await db
    .select({
      conceptId: reviewItems.conceptId,
      conceptTitle: conceptsTable.title,
      dueAt: reviewItems.dueAt,
    })
    .from(reviewItems)
    .innerJoin(conceptsTable, eq(conceptsTable.id, reviewItems.conceptId))
    .where(
      and(
        eq(reviewItems.learnerId, learnerId),
        eq(reviewItems.status, 'active'),
        sql`${reviewItems.dueAt} <= ${now}`,
      ),
    )
    .orderBy(asc(reviewItems.dueAt))
    .limit(5);

  const weak = await db
    .select({
      conceptId: conceptMastery.conceptId,
      conceptTitle: conceptsTable.title,
      masteryScore: conceptMastery.masteryScore,
      masteryLevel: conceptMastery.masteryLevel,
      evidenceCount: conceptMastery.evidenceCount,
    })
    .from(conceptMastery)
    .innerJoin(conceptsTable, eq(conceptsTable.id, conceptMastery.conceptId))
    .where(
      and(
        eq(conceptMastery.learnerId, learnerId),
        inArray(conceptMastery.masteryLevel, ['emerging', 'developing']),
        sql`${conceptMastery.evidenceCount} > 0`,
      ),
    )
    .orderBy(asc(conceptMastery.masteryScore))
    .limit(5);

  // Map concepts to published lessons for targeted practice.
  const publishedVersions = await db
    .select({
      lessonId: lessonVersions.lessonId,
      snapshot: lessonVersions.compiledSnapshot,
    })
    .from(lessonVersions)
    .innerJoin(lessons, eq(lessons.publishedVersionId, lessonVersions.id));
  const conceptToLesson = new Map<string, string>();
  for (const version of publishedVersions) {
    for (const activity of version.snapshot?.activities ?? []) {
      for (const conceptId of activity.conceptIds) {
        if (!conceptToLesson.has(conceptId)) {
          conceptToLesson.set(conceptId, version.lessonId);
        }
      }
    }
  }

  const recommendations: Array<{
    conceptId: string | null;
    conceptTitle?: LocalizedText;
    action: string;
    reasonCode: string;
    explanation: LocalizedText;
    lessonId: string | null;
  }> = [];

  for (const item of due) {
    recommendations.push({
      conceptId: item.conceptId,
      conceptTitle: item.conceptTitle,
      action: 'schedule_review',
      reasonCode: 'SPACED_REVIEW_DUE',
      explanation: {
        ur: 'یہ تصور دہرانے کا وقت آ گیا ہے۔',
        en: 'It is time to review this concept.',
      },
      lessonId: conceptToLesson.get(item.conceptId) ?? null,
    });
  }
  for (const item of weak) {
    recommendations.push({
      conceptId: item.conceptId,
      conceptTitle: item.conceptTitle,
      action: 'repeat_activity',
      reasonCode: 'LOW_MASTERY_CONCEPT',
      explanation: {
        ur: 'اس تصور میں مزید مشق کی ضرورت ہے۔',
        en: 'This concept needs more practice.',
      },
      lessonId: conceptToLesson.get(item.conceptId) ?? null,
    });
  }
  return recommendations.slice(0, 10);
}

export async function recordLearningEvents(
  db: Database,
  learnerId: string,
  rawBatch: unknown,
) {
  const parsed = learningEventBatchSchema.safeParse(rawBatch);
  if (!parsed.success) {
    throw badRequest('INVALID_EVENTS', parsed.error.message, parsed.error.issues);
  }
  const sessionIds = [
    ...new Set(
      parsed.data.events
        .map(event => event.sessionId)
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  if (sessionIds.length > 0) {
    const owned = await db
      .select({ id: learningSessions.id })
      .from(learningSessions)
      .where(
        and(
          eq(learningSessions.learnerId, learnerId),
          inArray(learningSessions.id, sessionIds),
        ),
      );
    const ownedIds = new Set(owned.map(row => row.id));
    const unknown = sessionIds.filter(id => !ownedIds.has(id));
    if (unknown.length > 0) {
      throw forbidden('One or more events reference a session that is not yours');
    }
  }
  let accepted = 0;
  for (const event of parsed.data.events) {
    const inserted = await db
      .insert(learningEvents)
      .values({
        clientEventId: event.clientEventId,
        learnerId,
        sessionId: event.sessionId ?? null,
        eventType: event.eventType,
        payload: event.payload,
        occurredAt: event.occurredAt ? new Date(event.occurredAt) : new Date(),
      })
      .onConflictDoNothing()
      .returning({ id: learningEvents.id });
    if (inserted.length > 0) {
      accepted += 1;
    }
  }
  return { accepted, received: parsed.data.events.length };
}

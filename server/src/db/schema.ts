import { sql } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  ActivityFeedback,
  ActivityHint,
  ActivityScoring,
  ActivityType,
  CognitiveStage,
  CourseSettings,
  FlowCondition,
  LessonSettings,
  LocalizedText,
  RichTextDoc,
} from '@loq/contracts';

const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).defaultNow().notNull();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true }).defaultNow().notNull();

export const adminUsers = pgTable('admin_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').$type<'admin' | 'author' | 'reviewer'>().notNull(),
  displayName: text('display_name').notNull(),
  createdAt: createdAt(),
});

export const learners = pgTable('learners', {
  id: uuid('id').primaryKey().defaultRandom(),
  displayName: text('display_name').notNull().default('سیکھنے والے'),
  locale: text('locale').notNull().default('ur'),
  isGuest: boolean('is_guest').notNull().default(true),
  createdAt: createdAt(),
});

export const assets = pgTable('assets', {
  id: uuid('id').primaryKey().defaultRandom(),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  kind: text('kind').$type<'audio' | 'image' | 'diagram' | 'document'>().notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  storageKey: text('storage_key').notNull(),
  alt: jsonb('alt').$type<LocalizedText>(),
  caption: jsonb('caption').$type<LocalizedText>(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: createdAt(),
});

export const contentItems = pgTable(
  'content_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    kind: text('kind')
      .$type<'term' | 'definition' | 'example' | 'rule' | 'sentence'>()
      .notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
    version: integer('version').notNull().default(1),
    createdBy: uuid('created_by'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex('content_items_slug_uq').on(table.slug)],
);

export const concepts = pgTable(
  'concepts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    title: jsonb('title').$type<LocalizedText>().notNull(),
    description: jsonb('description').$type<LocalizedText>(),
    tags: text('tags').array().notNull().default(sql`'{}'::text[]`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex('concepts_slug_uq').on(table.slug)],
);

export const conceptPrerequisites = pgTable(
  'concept_prerequisites',
  {
    conceptId: uuid('concept_id')
      .notNull()
      .references(() => concepts.id, { onDelete: 'cascade' }),
    prerequisiteConceptId: uuid('prerequisite_concept_id')
      .notNull()
      .references(() => concepts.id, { onDelete: 'cascade' }),
    minMastery: doublePrecision('min_mastery').notNull().default(0.6),
    isHard: boolean('is_hard').notNull().default(false),
  },
  table => [primaryKey({ columns: [table.conceptId, table.prerequisiteConceptId] })],
);

export const courses = pgTable(
  'courses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    title: jsonb('title').$type<LocalizedText>().notNull(),
    subtitle: jsonb('subtitle').$type<LocalizedText>().notNull(),
    objective: jsonb('objective').$type<LocalizedText>().notNull(),
    settings: jsonb('settings').$type<CourseSettings>().notNull(),
    createdBy: uuid('created_by'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex('courses_slug_uq').on(table.slug)],
);

export const modules = pgTable(
  'modules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    title: jsonb('title').$type<LocalizedText>().notNull(),
    region: jsonb('region').$type<LocalizedText>().notNull(),
    tagline: jsonb('tagline').$type<LocalizedText>().notNull(),
    description: jsonb('description').$type<LocalizedText>().notNull(),
    symbol: text('symbol').notNull(),
    position: integer('position').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex('modules_course_slug_uq').on(table.courseId, table.slug)],
);

export const topics = pgTable(
  'topics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    moduleId: uuid('module_id')
      .notNull()
      .references(() => modules.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id'),
    slug: text('slug').notNull(),
    title: jsonb('title').$type<LocalizedText>().notNull(),
    description: jsonb('description').$type<LocalizedText>().notNull(),
    difficulty: text('difficulty')
      .$type<'beginner' | 'intermediate' | 'advanced'>()
      .notNull()
      .default('beginner'),
    estimatedMinutes: integer('estimated_minutes').notNull().default(10),
    keywords: text('keywords').array().notNull().default(sql`'{}'::text[]`),
    position: integer('position').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex('topics_module_slug_uq').on(table.moduleId, table.slug)],
);

export const learningObjectives = pgTable('learning_objectives', {
  id: uuid('id').primaryKey().defaultRandom(),
  topicId: uuid('topic_id')
    .notNull()
    .references(() => topics.id, { onDelete: 'cascade' }),
  conceptId: uuid('concept_id').references(() => concepts.id, {
    onDelete: 'set null',
  }),
  statement: jsonb('statement').$type<LocalizedText>().notNull(),
  cognitiveLevel: text('cognitive_level').notNull().default('understand'),
  position: integer('position').notNull().default(0),
  createdAt: createdAt(),
});

export const lessons = pgTable(
  'lessons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    title: jsonb('title').$type<LocalizedText>().notNull(),
    summary: jsonb('summary').$type<LocalizedText>().notNull(),
    position: integer('position').notNull().default(0),
    publishedVersionId: uuid('published_version_id'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex('lessons_topic_slug_uq').on(table.topicId, table.slug)],
);

export const lessonVersions = pgTable(
  'lesson_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    status: text('status')
      .$type<'draft' | 'in_review' | 'published' | 'archived'>()
      .notNull()
      .default('draft'),
    entryNodeId: uuid('entry_node_id'),
    settings: jsonb('settings').$type<LessonSettings>().notNull(),
    compiledSnapshot: jsonb('compiled_snapshot').$type<CompiledSnapshot>(),
    createdBy: uuid('created_by'),
    reviewedBy: uuid('reviewed_by'),
    reviewNote: text('review_note'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  table => [
    uniqueIndex('lesson_versions_lesson_version_uq').on(
      table.lessonId,
      table.versionNumber,
    ),
  ],
);

export const lessonSections = pgTable('lesson_sections', {
  id: uuid('id').primaryKey(),
  lessonVersionId: uuid('lesson_version_id')
    .notNull()
    .references(() => lessonVersions.id, { onDelete: 'cascade' }),
  key: text('key').notNull(),
  title: jsonb('title').$type<LocalizedText>().notNull(),
  icon: text('icon').notNull().default('◇'),
  kind: text('kind')
    .$type<'lesson' | 'practice' | 'assessment' | 'review'>()
    .notNull(),
  position: integer('position').notNull().default(0),
});

export const lessonNodes = pgTable('lesson_nodes', {
  id: uuid('id').primaryKey(),
  lessonVersionId: uuid('lesson_version_id')
    .notNull()
    .references(() => lessonVersions.id, { onDelete: 'cascade' }),
  sectionId: uuid('section_id'),
  key: text('key').notNull(),
  kind: text('kind').$type<'activity' | 'assessment' | 'result'>().notNull(),
  title: jsonb('title').$type<LocalizedText>().notNull(),
  position: integer('position').notNull().default(0),
  config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
});

export const activities = pgTable(
  'activities',
  {
    id: uuid('id').primaryKey(),
    lessonVersionId: uuid('lesson_version_id')
      .notNull()
      .references(() => lessonVersions.id, { onDelete: 'cascade' }),
    nodeId: uuid('node_id').notNull(),
    key: text('key').notNull(),
    activityType: text('activity_type').$type<ActivityType>().notNull(),
    schemaVersion: integer('schema_version').notNull().default(1),
    prompt: jsonb('prompt').$type<LocalizedText>().notNull(),
    instructions: jsonb('instructions').$type<LocalizedText>(),
    payload: jsonb('payload').$type<unknown>().notNull(),
    hints: jsonb('hints').$type<ActivityHint[]>().notNull().default([]),
    feedback: jsonb('feedback').$type<ActivityFeedback>().notNull().default({}),
    cognitiveStage: text('cognitive_stage').$type<CognitiveStage>().notNull(),
    communicationModes: text('communication_modes').array().notNull(),
    difficulty: integer('difficulty').notNull().default(2),
    estimatedSeconds: integer('estimated_seconds').notNull().default(30),
    scoring: jsonb('scoring').$type<ActivityScoring>().notNull(),
    origin: text('origin').$type<'human' | 'ai_draft'>().notNull().default('human'),
    position: integer('position').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [index('activities_version_node_idx').on(table.lessonVersionId, table.nodeId)],
);

export const activityConcepts = pgTable(
  'activity_concepts',
  {
    activityId: uuid('activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    conceptId: uuid('concept_id')
      .notNull()
      .references(() => concepts.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.activityId, table.conceptId] })],
);

export const activityObjectives = pgTable(
  'activity_objectives',
  {
    activityId: uuid('activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    objectiveId: uuid('objective_id')
      .notNull()
      .references(() => learningObjectives.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.activityId, table.objectiveId] })],
);

export const activityAlternatives = pgTable(
  'activity_alternatives',
  {
    sourceActivityId: uuid('source_activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    targetActivityId: uuid('target_activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    kind: text('kind')
      .$type<
        | 'simpler_activity'
        | 'alternative_explanation'
        | 'extra_example'
        | 'harder_activity'
      >()
      .notNull(),
    conceptId: uuid('concept_id').references(() => concepts.id, {
      onDelete: 'set null',
    }),
  },
  table => [
    primaryKey({
      columns: [table.sourceActivityId, table.targetActivityId, table.kind],
    }),
  ],
);

export const lessonTransitions = pgTable('lesson_transitions', {
  id: uuid('id').primaryKey(),
  lessonVersionId: uuid('lesson_version_id')
    .notNull()
    .references(() => lessonVersions.id, { onDelete: 'cascade' }),
  fromNodeId: uuid('from_node_id').notNull(),
  toNodeId: uuid('to_node_id').notNull(),
  priority: integer('priority').notNull().default(0),
  condition: jsonb('condition').$type<FlowCondition | null>(),
  label: jsonb('label').$type<LocalizedText>(),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorId: uuid('actor_id'),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: createdAt(),
});

// ---------------------------------------------------------------------------
// Learner domain
// ---------------------------------------------------------------------------

export interface LessonResultSnapshot {
  lessonId: string;
  lessonVersionId: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  correct: number;
  total: number;
  percentage: number;
  xpEarned: number;
  concepts: Array<{
    id: string;
    title: LocalizedText;
    masteryScore: number;
    masteryLevel: string;
  }>;
  nextLessonId?: string | null;
}

export interface SessionGateResult {
  activityId: string;
  correct: boolean;
  score: number;
}

export interface SessionRuntimeState {
  nodeId: string | null;
  activityIndex: number;
  currentSessionItemId: string | null;
  currentActivityId: string | null;
  attemptsOnCurrentItem: number;
  hintsUsedOnCurrentItem: number;
  gateResults: SessionGateResult[];
  completedNodeActivityIds: string[];
  totalAnswered: number;
  totalCorrect: number;
  visitedNodeIds: string[];
  xpEarned: number;
  conceptIds: string[];
  result: LessonResultSnapshot | null;
  sequence: number;
  retriesByNode: Record<string, number>;
}

export const lessonProgress = pgTable(
  'lesson_progress',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    status: text('status').$type<'in_progress' | 'completed'>().notNull(),
    bestScore: doublePrecision('best_score'),
    startedAt: createdAt(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex('lesson_progress_learner_lesson_uq').on(table.learnerId, table.lessonId)],
);

export const learningSessions = pgTable(
  'learning_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    lessonVersionId: uuid('lesson_version_id')
      .notNull()
      .references(() => lessonVersions.id, { onDelete: 'cascade' }),
    status: text('status')
      .$type<'active' | 'completed' | 'abandoned'>()
      .notNull()
      .default('active'),
    state: jsonb('state').$type<SessionRuntimeState>().notNull(),
    snapshot: jsonb('snapshot').$type<CompiledSnapshot>().notNull(),
    isPreview: boolean('is_preview').notNull().default(false),
    startedAt: createdAt(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    lastActivityAt: updatedAt(),
  },
  table => [index('learning_sessions_learner_idx').on(table.learnerId, table.status)],
);

export const sessionItems = pgTable('session_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => learningSessions.id, { onDelete: 'cascade' }),
  nodeId: uuid('node_id').notNull(),
  activityId: uuid('activity_id').notNull(),
  source: text('source')
    .$type<'flow' | 'assessment' | 'adaptive' | 'review'>()
    .notNull()
    .default('flow'),
  sequence: integer('sequence').notNull(),
  status: text('status').$type<'pending' | 'completed'>().notNull().default('pending'),
  attemptCount: integer('attempt_count').notNull().default(0),
  createdAt: createdAt(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

export const activityAttempts = pgTable(
  'activity_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => learningSessions.id, { onDelete: 'cascade' }),
    sessionItemId: uuid('session_item_id')
      .notNull()
      .references(() => sessionItems.id, { onDelete: 'cascade' }),
    activityId: uuid('activity_id').notNull(),
    attemptNumber: integer('attempt_number').notNull(),
    response: jsonb('response').$type<unknown>().notNull(),
    isCorrect: boolean('is_correct').notNull(),
    score: doublePrecision('score').notNull(),
    maxScore: doublePrecision('max_score').notNull().default(1),
    responseTimeMs: integer('response_time_ms').notNull().default(0),
    hintCount: integer('hint_count').notNull().default(0),
    idempotencyKey: text('idempotency_key'),
    feedback: jsonb('feedback').$type<Record<string, unknown>>().notNull().default({}),
    resultPayload: jsonb('result_payload').$type<unknown>(),
    createdAt: createdAt(),
  },
  table => [
    uniqueIndex('activity_attempts_idempotency_uq').on(table.idempotencyKey),
    index('activity_attempts_session_idx').on(table.sessionId),
  ],
);

export const hintEvents = pgTable('hint_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => learningSessions.id, { onDelete: 'cascade' }),
  sessionItemId: uuid('session_item_id')
    .notNull()
    .references(() => sessionItems.id, { onDelete: 'cascade' }),
  hintId: text('hint_id').notNull(),
  createdAt: createdAt(),
});

export const masteryEvidence = pgTable('mastery_evidence', {
  id: uuid('id').primaryKey().defaultRandom(),
  learnerId: uuid('learner_id')
    .notNull()
    .references(() => learners.id, { onDelete: 'cascade' }),
  conceptId: uuid('concept_id')
    .notNull()
    .references(() => concepts.id, { onDelete: 'cascade' }),
  attemptId: uuid('attempt_id').references(() => activityAttempts.id, {
    onDelete: 'set null',
  }),
  activityId: uuid('activity_id').notNull(),
  activityType: text('activity_type').notNull(),
  cognitiveStage: text('cognitive_stage').notNull(),
  difficulty: integer('difficulty').notNull(),
  independent: boolean('independent').notNull(),
  transfer: boolean('transfer').notNull(),
  score: doublePrecision('score').notNull(),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).defaultNow().notNull(),
});

export const conceptMastery = pgTable(
  'concept_mastery',
  {
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    conceptId: uuid('concept_id')
      .notNull()
      .references(() => concepts.id, { onDelete: 'cascade' }),
    masteryScore: doublePrecision('mastery_score').notNull().default(0),
    masteryLevel: text('mastery_level').notNull().default('emerging'),
    confidence: doublePrecision('confidence').notNull().default(0),
    breakdown: jsonb('breakdown').$type<Record<string, unknown>>().notNull().default({}),
    evidenceCount: integer('evidence_count').notNull().default(0),
    lastSuccessAt: timestamp('last_success_at', { withTimezone: true }),
    updatedAt: updatedAt(),
  },
  table => [primaryKey({ columns: [table.learnerId, table.conceptId] })],
);

export const reviewItems = pgTable(
  'review_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    conceptId: uuid('concept_id')
      .notNull()
      .references(() => concepts.id, { onDelete: 'cascade' }),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    intervalIndex: integer('interval_index').notNull().default(0),
    intervalDays: doublePrecision('interval_days').notNull().default(1),
    easeFactor: doublePrecision('ease_factor').notNull().default(2.5),
    lastReviewedAt: timestamp('last_reviewed_at', { withTimezone: true }),
    lastOutcome: text('last_outcome'),
    reviewCount: integer('review_count').notNull().default(0),
    successCount: integer('success_count').notNull().default(0),
    failureCount: integer('failure_count').notNull().default(0),
    status: text('status').$type<'active' | 'suspended'>().notNull().default('active'),
  },
  table => [uniqueIndex('review_items_learner_concept_uq').on(table.learnerId, table.conceptId)],
);

export const adaptiveDecisions = pgTable('adaptive_decisions', {
  id: uuid('id').primaryKey().defaultRandom(),
  learnerId: uuid('learner_id'),
  sessionId: uuid('session_id'),
  sessionItemId: uuid('session_item_id'),
  attemptId: uuid('attempt_id'),
  policyVersion: text('policy_version').notNull(),
  action: text('action').notNull(),
  reasonCode: text('reason_code').notNull(),
  explanation: jsonb('explanation').$type<LocalizedText>().notNull(),
  inputs: jsonb('inputs').$type<Record<string, unknown>>().notNull(),
  createdAt: createdAt(),
});

export const xpLedger = pgTable(
  'xp_ledger',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    reason: text('reason').notNull(),
    sourceType: text('source_type').notNull(),
    sourceId: text('source_id').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    createdAt: createdAt(),
  },
  table => [uniqueIndex('xp_ledger_idempotency_uq').on(table.idempotencyKey)],
);

export const achievementDefinitions = pgTable(
  'achievement_definitions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    key: text('key').notNull().unique(),
    title: jsonb('title').$type<LocalizedText>().notNull(),
    description: jsonb('description').$type<LocalizedText>().notNull(),
    rule: jsonb('rule').$type<Record<string, unknown>>().notNull(),
  },
);

export const learnerAchievements = pgTable(
  'learner_achievements',
  {
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    achievementId: uuid('achievement_id')
      .notNull()
      .references(() => achievementDefinitions.id, { onDelete: 'cascade' }),
    awardedAt: timestamp('awarded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  table => [primaryKey({ columns: [table.learnerId, table.achievementId] })],
);

export const learningEvents = pgTable(
  'learning_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientEventId: text('client_event_id'),
    learnerId: uuid('learner_id'),
    sessionId: uuid('session_id'),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().default({}).notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).defaultNow().notNull(),
  },
  table => [
    uniqueIndex('learning_events_client_id_uq').on(table.clientEventId),
    index('learning_events_type_idx').on(table.eventType),
  ],
);

// Snapshot types used by compiler and runtime
export interface ConceptSnapshot {
  id: string;
  slug: string;
  title: LocalizedText;
  description?: LocalizedText | null;
  tags: string[];
  prerequisites?: Array<{
    prerequisiteConceptId: string;
    minMastery: number;
    isHard: boolean;
  }>;
}

export interface ObjectiveSnapshot {
  id: string;
  statement: LocalizedText;
  conceptId: string | null;
  cognitiveLevel: string;
}

export interface SectionSnapshot {
  id: string;
  key: string;
  title: LocalizedText;
  icon: string;
  kind: 'lesson' | 'practice' | 'assessment' | 'review';
  position: number;
}

export interface NodeSnapshot {
  id: string;
  key: string;
  sectionId: string | null;
  kind: 'activity' | 'assessment' | 'result';
  title: LocalizedText;
  position: number;
  config: Record<string, unknown>;
}

export interface ActivitySnapshot {
  id: string;
  nodeId: string;
  key: string;
  position: number;
  activityType: ActivityType;
  schemaVersion: number;
  prompt: LocalizedText;
  instructions?: LocalizedText | null;
  payload: unknown;
  hints: ActivityHint[];
  feedback: ActivityFeedback;
  cognitiveStage: CognitiveStage;
  communicationModes: string[];
  difficulty: number;
  estimatedSeconds: number;
  scoring: ActivityScoring;
  origin: 'human' | 'ai_draft';
  conceptIds: string[];
  objectiveIds: string[];
}

export interface TransitionSnapshot {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  priority: number;
  condition: FlowCondition | null;
  label?: LocalizedText | null;
}

export interface CompiledSnapshot {
  schemaVersion: 1;
  generatedAt: string;
  course: {
    id: string;
    slug: string;
    title: LocalizedText;
    settings: CourseSettings;
  };
  module: {
    id: string;
    title: LocalizedText;
  };
  topic: {
    id: string;
    title: LocalizedText;
    description: LocalizedText;
  };
  lesson: {
    id: string;
    slug: string;
    title: LocalizedText;
    summary: LocalizedText;
    versionId: string;
    versionNumber: number;
  };
  entryNodeId: string;
  concepts: ConceptSnapshot[];
  objectives: ObjectiveSnapshot[];
  sections: SectionSnapshot[];
  nodes: NodeSnapshot[];
  activities: ActivitySnapshot[];
  transitions: TransitionSnapshot[];
  settings: LessonSettings;
  contentItems: Array<{
    id: string;
    slug: string;
    kind: string;
    version: number;
    data: Record<string, unknown>;
  }>;
  assets: Array<{
    id: string;
    kind: string;
    mimeType: string;
    url: string;
    alt?: LocalizedText | null;
    caption?: LocalizedText | null;
    metadata: Record<string, unknown>;
  }>;
}

export type ContentItemRow = typeof contentItems.$inferSelect;
export type ActivityRow = typeof activities.$inferSelect;
export type LessonVersionRow = typeof lessonVersions.$inferSelect;
export type LearningSessionRow = typeof learningSessions.$inferSelect;

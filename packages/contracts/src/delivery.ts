import { z } from 'zod';
import {
  cognitiveStageSchema,
  localizedTextSchema,
  richTextBlockSchema,
} from './common';
import { flowConditionSchema, lessonNodeKindSchema } from './flow';
import {
  feedbackSchema,
  hintSchema,
  optionSchema,
  activityTypeSchema,
} from './activities';

export const assetRefSchema = z.object({
  id: z.string(),
  kind: z.enum(['audio', 'image', 'diagram', 'document']),
  mimeType: z.string(),
  url: z.string(),
  alt: localizedTextSchema.optional(),
  caption: localizedTextSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type AssetRef = z.infer<typeof assetRefSchema>;

export const authLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const guestAuthSchema = z.object({
  displayName: z.string().optional(),
  locale: z.string().min(2).default('ur'),
});

export const authResponseSchema = z.object({
  token: z.string(),
  user: z.object({
    id: z.string(),
    role: z.enum(['admin', 'author', 'reviewer', 'learner']),
    email: z.string().nullable().optional(),
    displayName: z.string(),
    locale: z.string().optional(),
  }),
});

export const publicActivityItemSchema = z.object({
  itemId: z.string(),
  activityId: z.string(),
  sessionId: z.string(),
  lessonId: z.string(),
  lessonVersionId: z.string(),
  nodeId: z.string(),
  nodeKind: lessonNodeKindSchema,
  section: z
    .object({
      id: z.string(),
      title: localizedTextSchema,
      icon: z.string(),
      index: z.number().int(),
      total: z.number().int(),
    })
    .nullable(),
  activityType: activityTypeSchema,
  schemaVersion: z.number().int(),
  prompt: localizedTextSchema,
  instructions: localizedTextSchema.optional(),
  publicPayload: z.unknown(),
  assets: z.array(assetRefSchema),
  hintsAvailable: z.number().int(),
  hintsUsed: z.number().int(),
  attemptNumber: z.number().int(),
  meta: z.object({
    cognitiveStage: cognitiveStageSchema,
    communicationModes: z.array(z.string()),
    difficulty: z.number(),
    estimatedSeconds: z.number(),
    conceptIds: z.array(z.string()),
  }),
  progress: z.object({
    current: z.number().int(),
    total: z.number().int(),
    percent: z.number(),
  }),
});
export type PublicActivityItem = z.infer<typeof publicActivityItemSchema>;

export const lessonResultSchema = z.object({
  lessonId: z.string(),
  lessonVersionId: z.string(),
  title: localizedTextSchema,
  subtitle: localizedTextSchema.optional(),
  correct: z.number().int(),
  total: z.number().int(),
  percentage: z.number(),
  xpEarned: z.number().int(),
  concepts: z.array(
    z.object({
      id: z.string(),
      title: localizedTextSchema,
      masteryScore: z.number(),
      masteryLevel: z.string(),
    }),
  ),
  nextLessonId: z.string().nullable().optional(),
});
export type LessonResult = z.infer<typeof lessonResultSchema>;

export const learningSessionSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  lessonVersionId: z.string(),
  status: z.enum(['active', 'completed', 'abandoned']),
  isPreview: z.boolean(),
  lessonTitle: localizedTextSchema,
  currentItem: publicActivityItemSchema.nullable(),
  result: lessonResultSchema.nullable(),
  startedAt: z.string(),
});
export type LearningSessionDTO = z.infer<typeof learningSessionSchema>;

export const attemptRequestSchema = z.object({
  itemId: z.string().min(1),
  response: z.unknown(),
  responseTimeMs: z.number().int().min(0).default(0),
  idempotencyKey: z.string().min(8).optional(),
});

export const attemptFeedbackSchema = z.object({
  kind: z.enum(['correct', 'incorrect', 'neutral']),
  message: localizedTextSchema.optional(),
  explanation: localizedTextSchema.optional(),
  correctAnswerReveal: z.unknown().optional(),
});

export const adaptiveRecommendationSchema = z.object({
  action: z.enum([
    'repeat_activity',
    'show_alternative_explanation',
    'simpler_activity',
    'additional_example',
    'review_prerequisite',
    'increase_difficulty',
    'schedule_review',
    'advance',
  ]),
  reasonCode: z.string(),
  explanation: localizedTextSchema,
  conceptId: z.string().nullable().optional(),
  targetNodeId: z.string().nullable().optional(),
  targetActivityId: z.string().nullable().optional(),
});

export const masteryUpdateSchema = z.object({
  conceptId: z.string(),
  conceptTitle: localizedTextSchema,
  masteryScore: z.number(),
  masteryLevel: z.string(),
  confidence: z.number(),
  breakdown: z.record(z.string(), z.unknown()),
  evidenceCount: z.number().int(),
});

export const attemptResultSchema = z.object({
  attemptId: z.string(),
  itemId: z.string(),
  correct: z.boolean(),
  score: z.number(),
  maxScore: z.number(),
  attemptNumber: z.number().int(),
  feedback: attemptFeedbackSchema,
  masteryUpdates: z.array(masteryUpdateSchema).default([]),
  recommendation: adaptiveRecommendationSchema.nullable(),
  sessionStatus: z.enum(['active', 'completed', 'abandoned']),
  nextItem: publicActivityItemSchema.nullable(),
  result: lessonResultSchema.nullable(),
});
export type AttemptResult = z.infer<typeof attemptResultSchema>;

export const hintResponseSchema = z.object({
  hint: z.object({
    id: z.string(),
    text: localizedTextSchema,
    index: z.number().int(),
  }),
  hintsUsed: z.number().int(),
});

export const explanationResponseSchema = z.object({
  explanation: localizedTextSchema.nullable(),
  blocks: z.array(richTextBlockSchema).optional(),
});

export const learningEventBatchSchema = z.object({
  events: z
    .array(
      z.object({
        clientEventId: z.string().min(1),
        eventType: z.string().min(1),
        sessionId: z.string().uuid().optional(),
        itemId: z.string().uuid().optional(),
        payload: z.record(z.string(), z.unknown()).default({}),
        occurredAt: z.string().optional(),
      }),
    )
    .min(1)
    .max(100),
});

export const pathMilestoneSchema = z.object({
  id: z.string(),
  key: z.string(),
  title: localizedTextSchema,
  icon: z.string(),
  kind: z.enum(['lesson', 'practice', 'assessment', 'review']),
  status: z.enum(['locked', 'available', 'in_progress', 'completed']),
});
export type PathMilestone = z.infer<typeof pathMilestoneSchema>;

export const coursePathSchema = z.object({
  learner: z.object({
    id: z.string(),
    displayName: z.string(),
    locale: z.string(),
    xp: z.number().int(),
    level: z.number().int(),
  }),
  course: z.object({
    id: z.string(),
    title: localizedTextSchema,
    subtitle: localizedTextSchema,
    objective: localizedTextSchema,
  }),
  modules: z.array(
    z.object({
      id: z.string(),
      title: localizedTextSchema,
      region: localizedTextSchema,
      tagline: localizedTextSchema,
      description: localizedTextSchema,
      symbol: z.string(),
      status: z.enum(['locked', 'available', 'in_progress', 'completed']),
      topics: z.array(
        z.object({
          id: z.string(),
          title: localizedTextSchema,
          description: localizedTextSchema,
          status: z.enum(['locked', 'available', 'in_progress', 'completed']),
          lessons: z.array(
            z.object({
              id: z.string(),
              slug: z.string(),
              title: localizedTextSchema,
              summary: localizedTextSchema,
              estimatedMinutes: z.number().int(),
              xp: z.number().int(),
              status: z.enum(['locked', 'available', 'in_progress', 'completed']),
              versionNumber: z.number().int().nullable(),
              milestones: z.array(pathMilestoneSchema),
            }),
          ),
        }),
      ),
    }),
  ),
  activeModuleId: z.string().nullable(),
  nextLessonId: z.string().nullable(),
  completedLessons: z.number().int(),
  totalLessons: z.number().int(),
});
export type CoursePathDTO = z.infer<typeof coursePathSchema>;

export const learnerProgressSchema = z.object({
  xp: z.number().int(),
  level: z.number().int(),
  streak: z.number().int(),
  completedLessons: z.array(
    z.object({
      lessonId: z.string(),
      lessonTitle: localizedTextSchema,
      bestScore: z.number().nullable(),
      completedAt: z.string().nullable(),
    }),
  ),
  mastery: z.array(
    z.object({
      conceptId: z.string(),
      conceptTitle: localizedTextSchema,
      masteryScore: z.number(),
      masteryLevel: z.string(),
      confidence: z.number(),
      evidenceCount: z.number().int(),
      breakdown: z.record(z.string(), z.unknown()),
      updatedAt: z.string(),
    }),
  ),
});

export const reviewItemSchema = z.object({
  id: z.string(),
  conceptId: z.string(),
  conceptTitle: localizedTextSchema,
  dueAt: z.string(),
  intervalDays: z.number(),
  reviewCount: z.number().int(),
  lastOutcome: z.string().nullable(),
});

export const recommendationItemSchema = z.object({
  conceptId: z.string().nullable(),
  conceptTitle: localizedTextSchema.optional(),
  action: z.string(),
  reasonCode: z.string(),
  explanation: localizedTextSchema,
  lessonId: z.string().nullable().optional(),
});

export const validationIssueSchema = z.object({
  severity: z.enum(['error', 'warning']),
  code: z.string(),
  message: z.string(),
  path: z.string().optional(),
});
export type ValidationIssue = z.infer<typeof validationIssueSchema>;

export const lessonVersionResponseSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  versionNumber: z.number().int(),
  status: z.enum(['draft', 'in_review', 'published', 'archived']),
  settings: z.record(z.string(), z.unknown()),
  definition: z.record(z.string(), z.unknown()),
  validation: z.array(validationIssueSchema),
});

export const activityAttemptEnvelope = attemptRequestSchema;
export const flowConditionDTOSchema = flowConditionSchema;
export const publicOptionSchema = optionSchema.omit({ hint: true });
export const publicHintSchema = hintSchema.omit({ penalty: true });
export const publicFeedbackSchema = feedbackSchema;

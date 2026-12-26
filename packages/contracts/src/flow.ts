import { z } from 'zod';
import { localizedTextSchema } from './common';
import { activityInputSchema } from './activities';

export type FlowCondition =
  | { all: FlowCondition[] }
  | { any: FlowCondition[] }
  | {
      fact: string;
      op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains';
      value: unknown;
    };

export const flowConditionSchema: z.ZodType<FlowCondition> = z.lazy(() =>
  z.union([
    z.object({ all: z.array(flowConditionSchema).min(1) }),
    z.object({ any: z.array(flowConditionSchema).min(1) }),
    z.object({
      fact: z.string().min(1),
      op: z.enum(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains']),
      value: z.unknown(),
    }),
  ]),
);

export const lessonNodeKindSchema = z.enum([
  'activity',
  'assessment',
  'result',
]);
export type LessonNodeKind = z.infer<typeof lessonNodeKindSchema>;

export const sectionKindSchema = z.enum([
  'lesson',
  'practice',
  'assessment',
  'review',
]);
export type SectionKind = z.infer<typeof sectionKindSchema>;

export const sectionInputSchema = z.object({
  id: z.string().uuid(),
  key: z.string().min(1),
  title: localizedTextSchema,
  icon: z.string().min(1).default('◇'),
  kind: sectionKindSchema.default('lesson'),
  position: z.number().int().min(0).default(0),
});
export type SectionInput = z.infer<typeof sectionInputSchema>;

export const assessmentConfigSchema = z.object({
  passThreshold: z.number().min(0).max(1).default(0.8),
  scoringMode: z.enum(['accuracy', 'weighted']).default('accuracy'),
  feedbackPolicy: z.enum(['immediate', 'end_of_node']).default('immediate'),
  maxAttempts: z.number().int().min(1).optional(),
});

export const resultConfigSchema = z.object({
  title: localizedTextSchema,
  subtitle: localizedTextSchema.optional(),
  nextLessonId: z.string().uuid().nullable().optional(),
});

export const nodeConfigSchema = z
  .object({
    passThreshold: z.number().min(0).max(1).optional(),
    scoringMode: z.enum(['accuracy', 'weighted']).optional(),
    feedbackPolicy: z.enum(['immediate', 'end_of_node']).optional(),
    maxAttempts: z.number().int().min(1).optional(),
    title: localizedTextSchema.optional(),
    subtitle: localizedTextSchema.optional(),
    nextLessonId: z.string().uuid().nullable().optional(),
    allowRetry: z.boolean().optional(),
  })
  .passthrough();

export const nodeInputSchema = z.object({
  id: z.string().uuid(),
  sectionId: z.string().uuid().nullable().optional(),
  key: z.string().min(1),
  kind: lessonNodeKindSchema,
  title: localizedTextSchema,
  position: z.number().int().min(0).default(0),
  config: nodeConfigSchema.default({}),
});
export type NodeInput = z.infer<typeof nodeInputSchema>;

export const transitionInputSchema = z.object({
  id: z.string().uuid(),
  fromNodeId: z.string().uuid(),
  toNodeId: z.string().uuid(),
  priority: z.number().int().min(0).default(0),
  condition: flowConditionSchema.nullable().default(null),
  label: localizedTextSchema.optional(),
});
export type TransitionInput = z.infer<typeof transitionInputSchema>;

export const reviewPolicySchema = z.object({
  initialIntervalHours: z.number().positive().default(24),
  intervalsDays: z.array(z.number().positive()).min(1).default([1, 3, 7, 14, 30]),
  growthFactor: z.number().positive().default(1.5),
  lapseFactor: z.number().positive().max(1).default(0.5),
  maxIntervalDays: z.number().positive().default(120),
});
export type ReviewPolicy = z.infer<typeof reviewPolicySchema>;

export const masteryModelSchema = z.object({
  weights: z
    .object({
      accuracy: z.number().min(0).default(0.35),
      independence: z.number().min(0).default(0.2),
      transfer: z.number().min(0).default(0.15),
      retention: z.number().min(0).default(0.15),
      consistency: z.number().min(0).default(0.15),
    })
    .default({
      accuracy: 0.35,
      independence: 0.2,
      transfer: 0.15,
      retention: 0.15,
      consistency: 0.15,
    }),
  levels: z
    .object({
      developing: z.number().min(0).max(1).default(0.4),
      proficient: z.number().min(0).max(1).default(0.65),
      mastered: z.number().min(0).max(1).default(0.85),
    })
    .default({ developing: 0.4, proficient: 0.65, mastered: 0.85 }),
  decayHalfLifeDays: z.number().positive().default(14),
  minEvidenceForMastery: z.number().int().positive().default(4),
});
export type MasteryModel = z.infer<typeof masteryModelSchema>;

export const gamificationSettingsSchema = z.object({
  xpPerActivity: z.number().int().min(0).default(10),
  xpPerLesson: z.number().int().min(0).default(25),
  unlockRequires: z.enum(['completion', 'mastery', 'none']).default('completion'),
  streakEnabled: z.boolean().default(true),
});
export type GamificationSettings = z.infer<typeof gamificationSettingsSchema>;

export const lessonSettingsSchema = z.object({
  feedbackPolicy: z.enum(['immediate', 'end_of_node']).default('immediate'),
  adaptivePolicy: z
    .object({
      mode: z.enum(['off', 'suggest', 'enforce']).default('suggest'),
    })
    .default({ mode: 'suggest' }),
  reviewPolicy: reviewPolicySchema.partial().optional(),
  xp: z.number().int().min(0).optional(),
  gatePassThreshold: z.number().min(0).max(1).optional(),
});
export type LessonSettings = z.infer<typeof lessonSettingsSchema>;
export const DEFAULT_LESSON_SETTINGS: LessonSettings = lessonSettingsSchema.parse(
  {},
);

export const lessonVersionDefinitionSchema = z.object({
  entryNodeId: z.string().nullable().optional(),
  sections: z.array(sectionInputSchema).default([]),
  nodes: z.array(nodeInputSchema).default([]),
  activities: z.array(activityInputSchema).default([]),
  transitions: z.array(transitionInputSchema).default([]),
  settings: lessonSettingsSchema.default({
    feedbackPolicy: 'immediate',
    adaptivePolicy: { mode: 'suggest' },
  }),
});
export type LessonVersionDefinition = z.infer<typeof lessonVersionDefinitionSchema>;

export const validateLessonVersionRequestSchema = z.object({
  definition: lessonVersionDefinitionSchema.optional(),
});

export const courseSettingsSchema = z.object({
  defaultLocale: z.string().min(2).default('ur'),
  locales: z.array(z.string().min(2)).default(['ur', 'en', 'ar']),
  reviewPolicy: reviewPolicySchema.default({
    initialIntervalHours: 24,
    intervalsDays: [1, 3, 7, 14, 30],
    growthFactor: 1.5,
    lapseFactor: 0.5,
    maxIntervalDays: 120,
  }),
  masteryModel: masteryModelSchema.default({
    weights: {
      accuracy: 0.35,
      independence: 0.2,
      transfer: 0.15,
      retention: 0.15,
      consistency: 0.15,
    },
    levels: { developing: 0.4, proficient: 0.65, mastered: 0.85 },
    decayHalfLifeDays: 14,
    minEvidenceForMastery: 4,
  }),
  gamification: gamificationSettingsSchema.default({
    xpPerActivity: 10,
    xpPerLesson: 25,
    unlockRequires: 'completion',
    streakEnabled: true,
  }),
  aiReviewRequired: z.boolean().default(true),
});
export type CourseSettings = z.infer<typeof courseSettingsSchema>;

export const DEFAULT_COURSE_SETTINGS: CourseSettings = courseSettingsSchema.parse(
  {},
);

import { z } from 'zod';
import {
  cognitiveStageSchema,
  communicationModeSchema,
  localizedTextSchema,
  richTextDocSchema,
} from './common';

export const activityTypeSchema = z.enum([
  'explanation',
  'explore_collection',
  'mcq',
  'classification',
  'matching',
  'listening',
  'speaking',
  'fill_blank',
  'ordering',
  'diagram',
  'image_question',
  'word_selection',
  'comparison',
  'scenario',
]);
export type ActivityType = z.infer<typeof activityTypeSchema>;

export const ACTIVITY_TYPES = activityTypeSchema.options;

export const optionSchema = z.object({
  id: z.string().min(1),
  label: localizedTextSchema,
  arabic: z.string().optional(),
  hint: localizedTextSchema.optional(),
});
export type ActivityOption = z.infer<typeof optionSchema>;

export const hintSchema = z.object({
  id: z.string().min(1),
  text: localizedTextSchema,
  penalty: z.number().min(0).max(1).optional(),
});
export type ActivityHint = z.infer<typeof hintSchema>;

export const feedbackSchema = z.object({
  correct: localizedTextSchema.optional(),
  incorrect: localizedTextSchema.optional(),
  byOption: z.record(z.string(), localizedTextSchema).optional(),
  explanation: localizedTextSchema.optional(),
});
export type ActivityFeedback = z.infer<typeof feedbackSchema>;

export const scoringSchema = z.object({
  weight: z.number().positive().default(1),
  masteryWeight: z.number().positive().default(1),
});
export type ActivityScoring = z.infer<typeof scoringSchema>;

export const explanationPayloadSchema = z.object({
  blocks: richTextDocSchema,
});

export const exploreCollectionPayloadSchema = z.object({
  layout: z.enum(['grid', 'cards']).default('cards'),
  caption: localizedTextSchema.optional(),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        primary: z.string().min(1),
        secondary: localizedTextSchema.optional(),
        detail: localizedTextSchema.optional(),
        audioAssetId: z.string().optional(),
        imageAssetId: z.string().optional(),
      }),
    )
    .min(1),
});

export const mcqPayloadSchema = z.object({
  options: z.array(optionSchema).min(2),
  selectionMode: z.enum(['single', 'multiple']).default('single'),
  correctOptionIds: z.array(z.string().min(1)).min(1),
});

export const classificationPayloadSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1),
        correctCategoryId: z.string().min(1),
      }),
    )
    .min(1),
  categories: z
    .array(z.object({ id: z.string().min(1), label: localizedTextSchema }))
    .min(2),
});

export const matchingSideSchema = z.object({
  id: z.string().min(1),
  text: localizedTextSchema,
  arabic: z.string().optional(),
  assetId: z.string().optional(),
});

export const matchingPayloadSchema = z.object({
  left: z.array(matchingSideSchema).min(2),
  right: z.array(matchingSideSchema).min(2),
  correctMatches: z.record(z.string(), z.string()),
});

export const listeningPayloadSchema = z.object({
  audioAssetId: z.string().nullable().optional(),
  replayLimit: z.number().int().min(1).max(20).optional(),
  transcript: localizedTextSchema.optional(),
  showTranscriptAfterSubmit: z.boolean().default(true),
  options: z.array(optionSchema).min(2),
  correctOptionId: z.string().min(1),
});

export const speakingPayloadSchema = z.object({
  targetText: z.string().min(1),
  targetTransliteration: localizedTextSchema.optional(),
  note: localizedTextSchema.optional(),
  maxSeconds: z.number().int().min(5).max(120).default(15),
  provider: z.enum(['manual', 'external']).default('manual'),
  passScore: z.number().min(0).max(1).default(0.7),
});

export const fillBlankPayloadSchema = z.object({
  parts: z
    .array(
      z.union([
        z.object({
          kind: z.literal('text'),
          text: localizedTextSchema,
        }),
        z.object({
          kind: z.literal('blank'),
          id: z.string().min(1),
          acceptedAnswers: z.array(z.string().min(1)).min(1),
          inputMode: z.enum(['text', 'arabic']).default('text'),
          wordBank: z.array(z.string()).optional(),
        }),
      ]),
    )
    .min(1),
});

export const orderingPayloadSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        text: localizedTextSchema,
        arabic: z.string().optional(),
      }),
    )
    .min(2),
  correctOrderIds: z.array(z.string().min(1)).min(2),
});

export const diagramPayloadSchema = z.object({
  layout: z.enum(['tree', 'flow', 'compare', 'map']).default('tree'),
  interactive: z.boolean().default(true),
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        label: localizedTextSchema,
        detail: localizedTextSchema.optional(),
        parentId: z.string().nullable().optional(),
      }),
    )
    .min(1),
  edges: z
    .array(
      z.object({
        from: z.string().min(1),
        to: z.string().min(1),
        label: localizedTextSchema.optional(),
      }),
    )
    .optional(),
});

export const imageQuestionPayloadSchema = z.object({
  imageAssetId: z.string().min(1),
  alt: localizedTextSchema,
  caption: localizedTextSchema.optional(),
  options: z.array(optionSchema).min(2),
  correctOptionId: z.string().min(1),
});

export const wordSelectionPayloadSchema = z.object({
  tokens: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1),
        correct: z.boolean(),
      }),
    )
    .min(1)
    .refine(tokens => tokens.some(token => token.correct), {
      message: 'At least one token must be marked correct',
    }),
  instruction: localizedTextSchema.optional(),
});

export const comparisonPayloadSchema = z.object({
  columns: z
    .array(z.object({ id: z.string().min(1), label: localizedTextSchema }))
    .min(2),
  rows: z
    .array(
      z.object({
        id: z.string().min(1),
        label: localizedTextSchema,
        cells: z.record(z.string(), localizedTextSchema),
      }),
    )
    .min(1),
  footnote: localizedTextSchema.optional(),
});

export const scenarioPayloadSchema = z.object({
  scenario: localizedTextSchema,
  passageArabic: z.string().optional(),
  options: z.array(optionSchema).min(2),
  correctOptionId: z.string().min(1),
});

export const activityPayloadSchemas = {
  explanation: explanationPayloadSchema,
  explore_collection: exploreCollectionPayloadSchema,
  mcq: mcqPayloadSchema,
  classification: classificationPayloadSchema,
  matching: matchingPayloadSchema,
  listening: listeningPayloadSchema,
  speaking: speakingPayloadSchema,
  fill_blank: fillBlankPayloadSchema,
  ordering: orderingPayloadSchema,
  diagram: diagramPayloadSchema,
  image_question: imageQuestionPayloadSchema,
  word_selection: wordSelectionPayloadSchema,
  comparison: comparisonPayloadSchema,
  scenario: scenarioPayloadSchema,
} satisfies Record<ActivityType, z.ZodTypeAny>;

export type ActivityPayloadMap = {
  [K in ActivityType]: z.infer<(typeof activityPayloadSchemas)[K]>;
};

export function validateActivityPayload(
  type: ActivityType,
  payload: unknown,
): { success: true; data: unknown } | { success: false; error: z.ZodError } {
  const schema = activityPayloadSchemas[type];
  const result = schema.safeParse(payload);
  if (!result.success) {
    return { success: false, error: result.error };
  }
  return { success: true, data: result.data };
}

/** Input shape for creating/updating an activity in the authoring portal. */
export const activityInputSchema = z.object({
  id: z.string().uuid().optional(),
  key: z.string().min(1).max(120).optional(),
  nodeId: z.string().uuid(),
  position: z.number().int().min(0).default(0),
  activityType: activityTypeSchema,
  schemaVersion: z.number().int().positive().default(1),
  prompt: localizedTextSchema,
  instructions: localizedTextSchema.optional(),
  payload: z.unknown(),
  hints: z.array(hintSchema).default([]),
  feedback: feedbackSchema.default({}),
  cognitiveStage: cognitiveStageSchema.default('comprehension'),
  communicationModes: z.array(communicationModeSchema).default(['text']),
  difficulty: z.number().int().min(1).max(5).default(2),
  estimatedSeconds: z.number().int().min(5).max(600).default(30),
  scoring: scoringSchema.partial().default({ weight: 1, masteryWeight: 1 }),
  conceptIds: z.array(z.string().uuid()).default([]),
  objectiveIds: z.array(z.string().uuid()).default([]),
  origin: z.enum(['human', 'ai_draft']).default('human'),
});
export type ActivityInput = z.infer<typeof activityInputSchema>;

export const activityAlternativesInputSchema = z.object({
  alternativeActivityId: z.string().uuid(),
  kind: z.enum([
    'simpler_activity',
    'alternative_explanation',
    'extra_example',
    'harder_activity',
  ]),
});

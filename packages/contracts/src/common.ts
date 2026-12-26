import { z } from 'zod';

export const localeSchema = z.string().min(2).max(10);

/** Keyed by locale, e.g. { ur: "…", en: "…" }. */
export const localizedTextSchema = z
  .record(z.string(), z.string())
  .refine(value => Object.keys(value).length > 0, {
    message: 'At least one localized value is required',
  });
export type LocalizedText = z.infer<typeof localizedTextSchema>;

export function pickLocalized(
  text: LocalizedText | string | null | undefined,
  locale = 'ur',
  fallback = 'en',
): string {
  if (!text) {
    return '';
  }
  if (typeof text === 'string') {
    return text;
  }
  return text[locale] ?? text[fallback] ?? text.ur ?? Object.values(text)[0] ?? '';
}

export function localized(ur: string, en?: string): LocalizedText {
  return en ? { ur, en } : { ur };
}

export const richTextBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('paragraph'), text: localizedTextSchema }),
  z.object({
    type: z.literal('heading'),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    text: localizedTextSchema,
  }),
  z.object({
    type: z.literal('bullet_list'),
    items: z.array(localizedTextSchema).min(1),
  }),
  z.object({
    type: z.literal('callout'),
    text: localizedTextSchema,
    tone: z.enum(['info', 'success', 'warning']).optional(),
  }),
  z.object({
    type: z.literal('example'),
    arabic: z.string().min(1),
    translation: localizedTextSchema.optional(),
    note: localizedTextSchema.optional(),
  }),
  z.object({
    type: z.literal('image'),
    assetId: z.string().min(1),
    alt: localizedTextSchema,
    caption: localizedTextSchema.optional(),
  }),
  z.object({
    type: z.literal('audio'),
    assetId: z.string().min(1),
    label: localizedTextSchema.optional(),
  }),
  z.object({
    type: z.literal('table'),
    headers: z.array(localizedTextSchema).min(1),
    rows: z.array(z.array(localizedTextSchema)).min(1),
  }),
]);
export type RichTextBlock = z.infer<typeof richTextBlockSchema>;

export const richTextDocSchema = z.object({
  version: z.literal(1),
  blocks: z.array(richTextBlockSchema).min(1),
});
export type RichTextDoc = z.infer<typeof richTextDocSchema>;

export const cognitiveStageSchema = z.enum([
  'attention',
  'prior_knowledge',
  'comprehension',
  'encoding',
  'retrieval',
  'application',
]);
export type CognitiveStage = z.infer<typeof cognitiveStageSchema>;

export const communicationModeSchema = z.enum([
  'text',
  'audio',
  'visual',
  'speaking',
  'interactive',
]);
export type CommunicationMode = z.infer<typeof communicationModeSchema>;

export const contentStatusSchema = z.enum([
  'draft',
  'in_review',
  'published',
  'archived',
]);
export type ContentStatus = z.infer<typeof contentStatusSchema>;

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export const idParamSchema = z.object({ id: z.string().uuid() });

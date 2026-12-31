import { z } from 'zod';
import { contentStatusSchema, localizedTextSchema } from './common';

export const createModuleSchema = z.object({
  slug: z.string().min(2).max(120),
  title: localizedTextSchema,
  region: localizedTextSchema,
  tagline: localizedTextSchema,
  description: localizedTextSchema,
  symbol: z.string().min(1).max(8),
  position: z.number().int().min(0).default(0),
});

export const updateModuleSchema = z.object({
  slug: z.string().min(2).max(120).optional(),
  title: localizedTextSchema.optional(),
  region: localizedTextSchema.optional(),
  tagline: localizedTextSchema.optional(),
  description: localizedTextSchema.optional(),
  symbol: z.string().min(1).max(8).optional(),
  position: z.number().int().min(0).optional(),
});

export const createTopicSchema = z.object({
  slug: z.string().min(2).max(120),
  parentId: z.string().uuid().nullable().optional(),
  title: localizedTextSchema,
  description: localizedTextSchema,
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  estimatedMinutes: z.number().int().positive().default(10),
  keywords: z.array(z.string()).default([]),
  position: z.number().int().min(0).default(0),
});

export const updateTopicSchema = createTopicSchema.partial();

export const createLessonSchema = z.object({
  slug: z.string().min(2).max(120),
  title: localizedTextSchema,
  position: z.number().int().min(0).default(0),
});

export const createConceptSchema = z.object({
  slug: z.string().min(2).max(120),
  title: localizedTextSchema,
  description: localizedTextSchema.optional(),
  tags: z.array(z.string()).default([]),
});

export const createObjectiveSchema = z.object({
  conceptId: z.string().uuid().nullable().optional(),
  statement: localizedTextSchema,
  cognitiveLevel: z.string().default('understand'),
  position: z.number().int().min(0).default(0),
});

export const createContentItemSchema = z.object({
  slug: z.string().min(2).max(120),
  kind: z.enum(['term', 'definition', 'example', 'rule', 'sentence']),
  data: z.record(z.string(), z.unknown()),
});

export const createAssetSchema = z.object({
  filename: z.string().min(1),
  mimeType: z.string().min(1),
  kind: z.enum(['audio', 'image', 'diagram', 'document']),
  dataBase64: z.string().min(1),
  alt: localizedTextSchema.optional(),
  caption: localizedTextSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const addPrerequisiteSchema = z.object({
  prerequisiteConceptId: z.string().uuid(),
  minMastery: z.number().min(0).max(1).default(0.6),
  isHard: z.boolean().default(false),
});

export const createVersionSchema = z.object({
  cloneFromVersionId: z.string().uuid().optional(),
});

export const workflowActionSchema = z.object({
  note: z.string().optional(),
});

export const workflowStatusSchema = contentStatusSchema;

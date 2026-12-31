import { z } from 'zod';

export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const REQUEST_ID_RE = /^req-[a-z0-9]+(?:-[a-z0-9]+)*$/;

const idSchema = z.string().regex(ID_RE);

const hotspotSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
});

export const screenManifestSchema = z.object({
  id: z.string().regex(ID_RE),
  title: z.string().trim().min(1),
  group: z.enum(['onboarding', 'course', 'lesson', 'new']),
  description: z.string().min(1),
  source: z.string().nullable(),
  hotspots: z.array(hotspotSchema),
});

export const flowEdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  hotspot: z.string().min(1),
  to: z.string().min(1),
  label: z.string().optional(),
});

export const flowDefinitionSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  description: z.string().min(1),
  startScreenId: z.string().min(1),
  screenIds: z.array(idSchema).min(1),
  edges: z.array(flowEdgeSchema),
  layout: z.record(z.string(), z.object({ x: z.number(), y: z.number() })).optional(),
});

const attachToSchema = z.object({
  screenId: z.string().min(1),
  hotspotId: z.string().min(1),
});

const requestBaseFields = {
  title: z.string().trim().min(1),
  requirements: z.string().trim().min(1),
  references: z.array(idSchema),
  flowId: z.string().nullable(),
  attachTo: attachToSchema.nullable(),
};

const attachRequiresFlowIssue = { message: 'Attach point requires a flow', path: ['flowId'] };
const attachRequiresFlow = (data: { flowId: string | null; attachTo: unknown }) =>
  data.attachTo === null || data.flowId !== null;

export const designRequestSchema = z
  .object({
    id: z.string().regex(REQUEST_ID_RE),
    ...requestBaseFields,
    createdAt: z.iso.datetime(),
    status: z.enum(['pending', 'in_progress', 'done']),
  })
  .refine(attachRequiresFlow, attachRequiresFlowIssue);

export const createDesignRequestSchema = z
  .object({
    ...requestBaseFields,
    references: requestBaseFields.references.default([]),
    flowId: requestBaseFields.flowId.default(null),
    attachTo: requestBaseFields.attachTo.default(null),
  })
  .refine(attachRequiresFlow, attachRequiresFlowIssue);

export type ScreenManifest = z.infer<typeof screenManifestSchema>;
export type FlowEdge = z.infer<typeof flowEdgeSchema>;
export type FlowDefinition = z.infer<typeof flowDefinitionSchema>;
export type DesignRequest = z.infer<typeof designRequestSchema>;
export type CreateDesignRequest = z.infer<typeof createDesignRequestSchema>;

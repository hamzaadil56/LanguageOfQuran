import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  activityAlternativesInputSchema,
  addPrerequisiteSchema,
  courseSettingsSchema,
  createAssetSchema,
  createConceptSchema,
  createContentItemSchema,
  createCourseSchema,
  createLessonSchema,
  createModuleSchema,
  createObjectiveSchema,
  createTopicSchema,
  createVersionSchema,
  localizedTextSchema,
  updateTopicSchema,
  workflowActionSchema,
} from '@loq/contracts';
import { getDb } from '../../db/client';
import { actorOf, requireRole } from '../../lib/auth';
import * as service from './service';
import { getCourseAnalytics } from '../analytics/service';

const staff = { preHandler: requireRole('admin', 'author', 'reviewer') };
const editors = { preHandler: requireRole('admin', 'author') };
const reviewers = { preHandler: requireRole('admin', 'reviewer') };

const updateCourseSchema = z.object({
  title: localizedTextSchema.optional(),
  subtitle: localizedTextSchema.optional(),
  objective: localizedTextSchema.optional(),
  settings: courseSettingsSchema.partial().optional(),
});

const reviewSchema = z.object({
  decision: z.enum(['approve', 'request_changes']),
  note: z.string().max(4000).optional(),
});

const alternativeBodySchema = activityAlternativesInputSchema.extend({
  conceptId: z.string().uuid().nullable().optional(),
});

const alternativeParamsSchema = z.object({
  activityId: z.string().uuid(),
  targetActivityId: z.string().uuid(),
});
const alternativeQuerySchema = z.object({
  kind: z.enum([
    'simpler_activity',
    'alternative_explanation',
    'extra_example',
    'harder_activity',
  ]),
});

export function registerAuthoringRoutes(app: FastifyInstance): void {
  app.get('/api/v1/admin/overview', staff, async () => {
    const db = getDb();
    const [overview, learning] = await Promise.all([
      service.getAdminOverview(db),
      import('../analytics/service').then(analytics =>
        analytics.getPlatformLearningMetrics(db),
      ),
    ]);
    return { ...overview, learning };
  });

  // ---- Courses / modules / topics / lessons --------------------------------

  app.get('/api/v1/admin/courses', staff, async () =>
    service.listCourses(getDb()),
  );

  app.post('/api/v1/admin/courses', editors, async request => {
    const body = createCourseSchema.parse(request.body);
    const course = await service.createCourse(getDb(), body, actorOf(request));
    return { course };
  });

  app.get('/api/v1/admin/courses/:courseId', staff, async request => {
    const { courseId } = z.object({ courseId: z.string().uuid() }).parse(request.params);
    const structure = await service.getCourseStructure(getDb(), courseId);
    return structure;
  });

  app.patch('/api/v1/admin/courses/:courseId', editors, async request => {
    const { courseId } = z.object({ courseId: z.string().uuid() }).parse(request.params);
    const body = updateCourseSchema.parse(request.body);
    const course = await service.updateCourse(getDb(), courseId, body, actorOf(request));
    return { course };
  });

  app.get('/api/v1/admin/courses/:courseId/analytics', staff, async request => {
    const { courseId } = z.object({ courseId: z.string().uuid() }).parse(request.params);
    return getCourseAnalytics(getDb(), courseId);
  });

  app.post('/api/v1/admin/courses/:courseId/modules', editors, async request => {
    const { courseId } = z.object({ courseId: z.string().uuid() }).parse(request.params);
    const body = createModuleSchema.parse(request.body);
    const module = await service.createModule(getDb(), courseId, body, actorOf(request));
    return { module };
  });

  app.post('/api/v1/admin/modules/:moduleId/topics', editors, async request => {
    const { moduleId } = z.object({ moduleId: z.string().uuid() }).parse(request.params);
    const body = createTopicSchema.parse(request.body);
    const topic = await service.createTopic(getDb(), moduleId, body, actorOf(request));
    return { topic };
  });

  app.patch('/api/v1/admin/topics/:topicId', editors, async request => {
    const { topicId } = z.object({ topicId: z.string().uuid() }).parse(request.params);
    const body = updateTopicSchema.parse(request.body);
    const topic = await service.updateTopic(getDb(), topicId, body, actorOf(request));
    return { topic };
  });

  app.post('/api/v1/admin/topics/:topicId/objectives', editors, async request => {
    const { topicId } = z.object({ topicId: z.string().uuid() }).parse(request.params);
    const body = createObjectiveSchema.parse(request.body);
    const objective = await service.createObjective(getDb(), topicId, body, actorOf(request));
    return { objective };
  });

  app.post('/api/v1/admin/topics/:topicId/lessons', editors, async request => {
    const { topicId } = z.object({ topicId: z.string().uuid() }).parse(request.params);
    const body = createLessonSchema.parse(request.body);
    const result = await service.createLesson(getDb(), topicId, body, actorOf(request));
    return result;
  });

  // ---- Concepts, content library, assets ----------------------------------

  app.get('/api/v1/admin/concepts', staff, async () =>
    service.listConcepts(getDb()),
  );

  app.post('/api/v1/admin/concepts', editors, async request => {
    const body = createConceptSchema.parse(request.body);
    const concept = await service.createConcept(getDb(), body, actorOf(request));
    return { concept };
  });

  app.post('/api/v1/admin/concepts/:conceptId/prerequisites', editors, async request => {
    const { conceptId } = z.object({ conceptId: z.string().uuid() }).parse(request.params);
    const body = addPrerequisiteSchema.parse(request.body);
    const prerequisite = await service.addPrerequisite(
      getDb(),
      conceptId,
      body,
      actorOf(request),
    );
    return { prerequisite };
  });

  app.get('/api/v1/admin/content-items', staff, async () =>
    service.listContentItems(getDb()),
  );

  app.post('/api/v1/admin/content-items', editors, async request => {
    const body = createContentItemSchema.parse(request.body);
    const item = await service.createContentItem(getDb(), body, actorOf(request));
    return { item };
  });

  app.get('/api/v1/admin/assets', staff, async () => service.listAssets(getDb()));

  app.post('/api/v1/admin/assets', editors, async request => {
    const body = createAssetSchema.parse(request.body);
    const asset = await service.createAsset(getDb(), body, actorOf(request));
    return { asset };
  });

  // ---- Versions, definition, workflow, analytics --------------------------

  app.get('/api/v1/admin/lessons/:lessonId/versions', staff, async request => {
    const { lessonId } = z.object({ lessonId: z.string().uuid() }).parse(request.params);
    return { versions: await service.listLessonVersions(getDb(), lessonId) };
  });

  app.post('/api/v1/admin/lessons/:lessonId/versions', editors, async request => {
    const { lessonId } = z.object({ lessonId: z.string().uuid() }).parse(request.params);
    const body = createVersionSchema.parse(request.body ?? {});
    const detail = await service.createVersion(
      getDb(),
      lessonId,
      body.cloneFromVersionId,
      actorOf(request),
    );
    return detail;
  });

  app.get('/api/v1/admin/versions/:versionId', staff, async request => {
    const { versionId } = z.object({ versionId: z.string().uuid() }).parse(request.params);
    return service.getVersionDetail(getDb(), versionId);
  });

  app.put('/api/v1/admin/versions/:versionId/definition', editors, async request => {
    const { versionId } = z.object({ versionId: z.string().uuid() }).parse(request.params);
    const body = z.object({ definition: z.unknown() }).parse(request.body);
    return service.saveVersionDefinition(getDb(), versionId, body.definition, actorOf(request));
  });

  app.post('/api/v1/admin/versions/:versionId/validate', staff, async request => {
    const { versionId } = z.object({ versionId: z.string().uuid() }).parse(request.params);
    return service.validateVersion(getDb(), versionId, request.body ?? {});
  });

  app.post('/api/v1/admin/versions/:versionId/submit-review', editors, async request => {
    const { versionId } = z.object({ versionId: z.string().uuid() }).parse(request.params);
    const body = workflowActionSchema.parse(request.body ?? {});
    return service.submitForReview(getDb(), versionId, body.note, actorOf(request));
  });

  app.post('/api/v1/admin/versions/:versionId/review', reviewers, async request => {
    const { versionId } = z.object({ versionId: z.string().uuid() }).parse(request.params);
    const body = reviewSchema.parse(request.body);
    return service.reviewVersion(getDb(), versionId, body, actorOf(request));
  });

  app.post('/api/v1/admin/versions/:versionId/publish', reviewers, async request => {
    const { versionId } = z.object({ versionId: z.string().uuid() }).parse(request.params);
    const body = workflowActionSchema.parse(request.body ?? {});
    return service.publishVersion(getDb(), versionId, body.note, actorOf(request));
  });

  app.post('/api/v1/admin/activities/:activityId/alternatives', editors, async request => {
    const { activityId } = z.object({ activityId: z.string().uuid() }).parse(request.params);
    const body = alternativeBodySchema.parse(request.body);
    const alternative = await service.addActivityAlternative(
      getDb(),
      activityId,
      body,
      body.conceptId ?? null,
      actorOf(request),
    );
    return { alternative };
  });

  app.delete(
    '/api/v1/admin/activities/:activityId/alternatives/:targetActivityId',
    editors,
    async request => {
      const params = alternativeParamsSchema.parse(request.params);
      const query = alternativeQuerySchema.parse(request.query);
      return service.removeActivityAlternative(
        getDb(),
        params.activityId,
        params.targetActivityId,
        query.kind,
        actorOf(request),
      );
    },
  );

  app.get('/api/v1/admin/lessons/:lessonId/analytics', staff, async request => {
    const { lessonId } = z.object({ lessonId: z.string().uuid() }).parse(request.params);
    return service.getLessonAnalyticsForAdmin(getDb(), lessonId);
  });

  app.get('/api/v1/admin/audit-logs', staff, async request => {
    const query = z
      .object({ limit: z.coerce.number().int().min(1).max(200).default(50) })
      .parse(request.query ?? {});
    return { logs: await service.listAuditLogs(getDb(), query.limit) };
  });
}

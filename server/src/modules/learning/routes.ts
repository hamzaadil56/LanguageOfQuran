import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getDb } from '../../db/client';
import { actorOf, requireRole } from '../../lib/auth';
import { badRequest } from '../../lib/errors';
import * as service from './service';

const learnerOnly = { preHandler: requireRole('learner') };
const staffOnly = { preHandler: requireRole('admin', 'author', 'reviewer') };
const anyAuth = { preHandler: requireRole('admin', 'author', 'reviewer', 'learner') };

const launchSchema = z.object({
  preview: z.boolean().optional().default(false),
});

const hintBodySchema = z.object({
  itemId: z.string().uuid(),
});

const autoAnswerSchema = z.object({
  itemId: z.string().uuid(),
  mode: z.enum(['correct', 'wrong']),
  responseTimeMs: z.number().int().min(0).max(600000).optional(),
  idempotencyKey: z.string().min(8).optional(),
});

const sessionParams = z.object({ sessionId: z.string().uuid() });

export function registerLearningRoutes(app: FastifyInstance): void {
  // ---- Learner profile, reviews, recommendations, events -------------------

  app.get('/api/v1/learners/me', learnerOnly, async request =>
    service.getLearnerProgress(getDb(), actorOf(request).id),
  );

  app.get('/api/v1/learners/me/review-items', learnerOnly, async request => ({
    items: await service.getReviewItems(getDb(), actorOf(request).id),
  }));

  app.get('/api/v1/learners/me/recommendations', learnerOnly, async request => ({
    recommendations: await service.getRecommendations(getDb(), actorOf(request).id),
  }));

  app.post('/api/v1/learners/me/events', learnerOnly, async request =>
    service.recordLearningEvents(getDb(), actorOf(request).id, request.body),
  );

  // ---- Course path ---------------------------------------------------------

  app.get('/api/v1/courses/:slug/path', anyAuth, async request => {
    const { slug } = z.object({ slug: z.string().min(1).max(120) }).parse(request.params);
    const actor = actorOf(request);
    if (actor.role !== 'learner') {
      throw badRequest('LEARNER_REQUIRED', 'The course path is a learner endpoint');
    }
    return service.getCoursePath(getDb(), actor.id, slug);
  });

  // ---- Sessions ------------------------------------------------------------

  app.post('/api/v1/lessons/:lessonId/sessions', anyAuth, async request => {
    const { lessonId } = z.object({ lessonId: z.string().uuid() }).parse(request.params);
    const body = launchSchema.parse(request.body ?? {});
    return service.launchSession(getDb(), actorOf(request), lessonId, body);
  });

  app.get('/api/v1/sessions/:sessionId', anyAuth, async request => {
    const { sessionId } = sessionParams.parse(request.params);
    return service.getSessionView(getDb(), sessionId, actorOf(request));
  });

  app.post('/api/v1/sessions/:sessionId/hint', anyAuth, async request => {
    const { sessionId } = sessionParams.parse(request.params);
    const body = hintBodySchema.parse(request.body);
    return service.getHint(getDb(), sessionId, body, actorOf(request));
  });

  app.post('/api/v1/sessions/:sessionId/attempts', anyAuth, async request => {
    const { sessionId } = sessionParams.parse(request.params);
    return service.submitAttempt(getDb(), sessionId, request.body, actorOf(request));
  });

  app.post('/api/v1/sessions/:sessionId/preview/auto-answer', staffOnly, async request => {
    const { sessionId } = sessionParams.parse(request.params);
    const body = autoAnswerSchema.parse(request.body);
    return service.autoAnswerPreview(getDb(), sessionId, body, actorOf(request));
  });

  app.post('/api/v1/sessions/:sessionId/events', anyAuth, async request => {
    const { sessionId } = sessionParams.parse(request.params);
    const actor = actorOf(request);
    if (actor.role !== 'learner') {
      throw badRequest('LEARNER_REQUIRED', 'Session events are recorded by learners');
    }
    // Attach the session id to every event so the payload schema stays simple.
    const parsed = z
      .object({ events: z.array(z.record(z.string(), z.unknown())) })
      .parse(request.body);
    return service.recordLearningEvents(getDb(), actor.id, {
      events: parsed.events.map(event => ({
        ...event,
        sessionId,
      })),
    });
  });
}

import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { ZodError } from 'zod';
import { config } from './config';
import { AppError } from './lib/errors';
import { registerAuthRoutes } from './modules/auth/routes';
import { registerAuthoringRoutes } from './modules/authoring/routes';
import { registerLearningRoutes } from './modules/learning/routes';
import { openApiDocument, swaggerHtml } from './openapi';

const MIME_BY_EXT: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
};

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv === 'test' ? false : { level: 'info' },
    bodyLimit: 30 * 1024 * 1024,
  });

  await app.register(cors, { origin: true, credentials: true });
  await app.register(jwt, { secret: config.jwtSecret });
  app.decorateRequest('auth', null);

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      void reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      });
      return;
    }
    if (error instanceof ZodError) {
      void reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: error.issues,
        },
      });
      return;
    }
    const anyError = error as { statusCode?: number; code?: string; message?: string };
    if (typeof anyError.statusCode === 'number' && anyError.statusCode >= 400 && anyError.statusCode < 500) {
      void reply.status(anyError.statusCode).send({
        error: {
          code: anyError.code ?? 'REQUEST_ERROR',
          message: anyError.message ?? 'Request failed',
        },
      });
      return;
    }
    // Postgres error codes
    if (anyError.code === '23505') {
      void reply.status(409).send({
        error: {
          code: 'DUPLICATE_RESOURCE',
          message: 'A resource with this unique value already exists',
        },
      });
      return;
    }
    if (anyError.code === '23503') {
      void reply.status(400).send({
        error: {
          code: 'REFERENCE_ERROR',
          message: 'A referenced record does not exist or is still in use',
        },
      });
      return;
    }
    if (anyError.code === '22P02' || anyError.code === '23502' || anyError.code === '23514') {
      void reply.status(400).send({
        error: {
          code: 'INVALID_DATABASE_INPUT',
          message: 'One or more values are invalid for this request',
        },
      });
      return;
    }
    request.log.error(error);
    void reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error' },
    });
  });

  registerAuthRoutes(app);
  registerAuthoringRoutes(app);
  registerLearningRoutes(app);

  app.get('/api/docs', async (_request, reply) => {
    reply.type('text/html; charset=utf-8').send(swaggerHtml);
  });

  app.get('/api/openapi.json', async () => openApiDocument);

  app.get('/uploads/:key', async (request, reply) => {
    const { key } = request.params as { key: string };
    // Only allow generated storage keys (uuid + optional extension).
    if (!/^[a-zA-Z0-9._-]+$/.test(key) || key.includes('..')) {
      reply.status(400).send({ error: { code: 'INVALID_KEY', message: 'Invalid asset key' } });
      return;
    }
    const filePath = path.resolve(process.cwd(), config.uploadsDir, key);
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Asset not found' } });
      return;
    }
    const mime = MIME_BY_EXT[path.extname(key).toLowerCase()] ?? 'application/octet-stream';
    reply.header('Content-Type', mime);
    reply.header('Cache-Control', 'public, max-age=31536000, immutable');
    return reply.send(createReadStream(filePath));
  });

  app.setNotFoundHandler((request, reply) => {
    reply.status(404).send({
      error: {
        code: 'NOT_FOUND',
        message: `Route ${request.method} ${request.url} not found`,
      },
    });
  });

  return app;
}

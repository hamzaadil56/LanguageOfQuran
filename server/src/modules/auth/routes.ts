import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authLoginSchema, guestAuthSchema } from '@loq/contracts';
import { adminUsers } from '../../db/schema';
import { getDb } from '../../db/client';
import { verifyPassword } from '../../lib/password';
import { badRequest, unauthorized } from '../../lib/errors';
import { requireAuth } from '../../lib/auth';
import { findOrCreateGuestLearner } from '../learning/service';

export function registerAuthRoutes(app: FastifyInstance) {
  app.post('/api/v1/auth/admin/login', async request => {
    const body = authLoginSchema.parse(request.body);
    const db = getDb();
    const [user] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, body.email.toLowerCase()))
      .limit(1);
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      throw unauthorized('Invalid email or password');
    }
    const token = await app.jwt.sign({
      sub: user.id,
      role: user.role,
      type: 'admin',
      email: user.email,
    });
    return {
      token,
      user: {
        id: user.id,
        role: user.role,
        email: user.email,
        displayName: user.displayName,
      },
    };
  });

  app.get('/api/v1/auth/me', async request => {
    const token = await requireAuth(request, undefined as never);
    if (token.type === 'admin') {
      const db = getDb();
      const [user] = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.id, token.sub))
        .limit(1);
      if (!user) {
        throw unauthorized('Account no longer exists');
      }
      return {
        user: {
          id: user.id,
          role: user.role,
          email: user.email,
          displayName: user.displayName,
        },
      };
    }
    return {
      user: {
        id: token.sub,
        role: token.role,
        email: null,
        displayName: 'Learner',
      },
    };
  });

  app.post('/api/v1/auth/learner/guest', async request => {
    const parsed = guestAuthSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw badRequest('INVALID_GUEST_PROFILE', parsed.error.message);
    }
    const db = getDb();
    const learner = await findOrCreateGuestLearner(db, parsed.data);
    const token = await app.jwt.sign({
      sub: learner.id,
      role: 'learner',
      type: 'learner',
    });
    return {
      token,
      user: {
        id: learner.id,
        role: 'learner',
        email: null,
        displayName: learner.displayName,
        locale: learner.locale,
      },
    };
  });

  app.get('/api/v1/health', async () => ({
    status: 'ok',
    service: 'loq-learning-engine',
    time: new Date().toISOString(),
  }));
}

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

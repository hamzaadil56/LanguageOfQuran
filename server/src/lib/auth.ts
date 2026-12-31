import { z } from 'zod';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { forbidden, unauthorized } from '../lib/errors';

export type AdminRole = 'admin' | 'author' | 'reviewer';

export interface AuthToken {
  sub: string;
  role: AdminRole | 'learner';
  type: 'admin' | 'learner';
  email?: string | null;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AuthToken;
    user: AuthToken;
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    auth: AuthToken | null;
  }
}

export async function requireAuth(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<AuthToken> {
  try {
    await request.jwtVerify();
  } catch {
    throw unauthorized('Missing or invalid bearer token');
  }
  return request.user;
}

export function requireRole(...roles: Array<AdminRole | 'learner'>) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = await requireAuth(request, reply);
    if (!roles.includes(token.role)) {
      throw forbidden(
        `This action requires one of the following roles: ${roles.join(', ')}`,
      );
    }
  };
}

export function parseWith<T extends z.ZodTypeAny>(schema: T, value: unknown): z.infer<T> {
  return schema.parse(value);
}

export function actorOf(request: FastifyRequest): {
  id: string;
  role: AuthToken['role'];
} {
  const user = request.user;
  return { id: user.sub, role: user.role };
}

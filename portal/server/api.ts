import type { IncomingMessage, ServerResponse } from 'node:http';
import type { CreateDesignRequest, FlowDefinition } from '../src/lib/schemas';
import {
  NotFoundError,
  ValidationError,
  assertSafeId,
  type FileStore,
} from './fileStore';

const MAX_BODY_BYTES = 1024 * 1024;

export type ApiMiddleware = (
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
) => void;

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(body));
}

function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let size = 0;
    const chunks: Buffer[] = [];

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    req.on('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      size += buffer.length;
      if (size > MAX_BODY_BYTES) {
        fail(new ValidationError('Request body exceeds 1 MB limit.'));
        req.resume();
        return;
      }
      chunks.push(buffer);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8');
      try {
        resolve(JSON.parse(text) as unknown);
      } catch {
        reject(new ValidationError('Invalid JSON body.'));
      }
    });

    req.on('error', (error) => {
      fail(error);
    });
  });
}

function sendError(res: ServerResponse, error: unknown): void {
  if (res.writableEnded) return;
  if (error instanceof ValidationError) {
    sendJson(res, 400, { error: error.message });
    return;
  }
  if (error instanceof NotFoundError) {
    sendJson(res, 404, { error: error.message });
    return;
  }
  sendJson(res, 500, { error: error instanceof Error ? error.message : 'Internal server error' });
}

async function handleRequest(
  store: FileStore,
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
): Promise<void> {
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/api/flows') {
    sendJson(res, 200, { flows: await store.listFlows() });
    return;
  }

  if (req.method === 'PUT' && pathname.startsWith('/api/flows/')) {
    const rawId = pathname.slice('/api/flows/'.length);
    const body = await readJson(req);
    let flowId: string;
    try {
      flowId = decodeURIComponent(rawId);
    } catch {
      throw new ValidationError(`Invalid flow id "${rawId}".`);
    }
    assertSafeId(flowId, 'flow id');
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new ValidationError('Flow body must be a JSON object.');
    }
    const record = body as Record<string, unknown>;
    if (typeof record.id !== 'string') {
      throw new ValidationError('Flow body must include an id.');
    }
    assertSafeId(record.id, 'flow id');
    if (record.id !== flowId) {
      throw new ValidationError(`Flow id "${record.id}" does not match URL id "${flowId}".`);
    }
    const flow = await store.saveFlow(body as FlowDefinition);
    sendJson(res, 200, { flow });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/requests') {
    sendJson(res, 200, { requests: await store.listRequests() });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/requests') {
    const body = await readJson(req);
    const request = await store.createRequest(body as CreateDesignRequest);
    sendJson(res, 201, { request });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/handoffs') {
    const body = await readJson(req);
    if (
      typeof body !== 'object' ||
      body === null ||
      Array.isArray(body) ||
      typeof (body as { screenId?: unknown }).screenId !== 'string'
    ) {
      throw new ValidationError('Request body must include a string "screenId".');
    }
    const result = await store.exportHandoff((body as { screenId: string }).screenId);
    sendJson(res, 200, result);
    return;
  }

  sendJson(res, 404, { error: 'Not found.' });
}

export function createApiMiddleware(store: FileStore): ApiMiddleware {
  return (req, res, next) => {
    let url: URL;
    try {
      url = new URL(req.url ?? '/', 'http://local');
    } catch {
      sendJson(res, 400, { error: 'Invalid request URL.' });
      return;
    }
    if (!url.pathname.startsWith('/api/')) {
      next();
      return;
    }
    void handleRequest(store, req, res, url).catch((error: unknown) => {
      sendError(res, error);
    });
  };
}

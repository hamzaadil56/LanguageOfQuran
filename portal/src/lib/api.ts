import { z } from 'zod';
import {
  designRequestSchema,
  flowDefinitionSchema,
  type CreateDesignRequest,
  type DesignRequest,
  type FlowDefinition,
} from './schemas';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
  if (!res.ok) {
    const message = typeof body?.error === 'string' ? body.error : 'Request failed';
    throw new ApiError(res.status, message);
  }
  return body as T;
}

function postJson(path: string, method: 'POST' | 'PUT', payload: unknown): Promise<unknown> {
  return request<unknown>(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function listFlows(): Promise<FlowDefinition[]> {
  const body = await request<{ flows: unknown }>('/api/flows');
  return z.array(flowDefinitionSchema).parse(body.flows);
}

export async function saveFlow(flow: FlowDefinition): Promise<void> {
  await postJson(`/api/flows/${encodeURIComponent(flow.id)}`, 'PUT', flow);
}

export async function listRequests(): Promise<DesignRequest[]> {
  const body = await request<{ requests: unknown }>('/api/requests');
  return z.array(designRequestSchema).parse(body.requests);
}

export async function createRequest(input: CreateDesignRequest): Promise<DesignRequest> {
  const body = await postJson('/api/requests', 'POST', input) as { request: unknown };
  return designRequestSchema.parse(body.request);
}

export async function exportHandoff(screenId: string): Promise<{ path: string }> {
  return request<{ path: string }>('/api/handoffs', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ screenId }),
  });
}

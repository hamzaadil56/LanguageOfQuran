import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, exportHandoff, listFlows } from './api';

afterEach(() => vi.unstubAllGlobals());

it('posts handoff requests and returns the path', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true, status: 200, json: async () => ({ path: 'design/handoffs/splash/HANDOFF.md' }),
  });
  vi.stubGlobal('fetch', fetchMock);
  await expect(exportHandoff('splash')).resolves.toEqual({ path: 'design/handoffs/splash/HANDOFF.md' });
  expect(fetchMock).toHaveBeenCalledWith('/api/handoffs', expect.objectContaining({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ screenId: 'splash' }),
  }));
});

it('throws ApiError with server message', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ error: 'Bad flow' }) }));
  await expect(listFlows()).rejects.toMatchObject({ status: 400, message: 'Bad flow' });
  await expect(listFlows()).rejects.toBeInstanceOf(ApiError);
});

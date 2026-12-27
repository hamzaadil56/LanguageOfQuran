// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApiMiddleware } from './api';
import { createFileStore } from './fileStore';
import type { FlowDefinition } from '../src/lib/schemas';

const demoFlow: FlowDefinition = {
  id: 'demo',
  name: 'Demo',
  description: 'Demo flow',
  startScreenId: 'a',
  screenIds: ['a'],
  edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'a' }],
};

const jsonHeaders = { 'content-type': 'application/json' };

let repoRoot: string;
let server: Server;
let base: string;

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function putFlow(id: string, body: unknown): Promise<Response> {
  return fetch(`${base}/api/flows/${id}`, {
    method: 'PUT',
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
}

async function postJson(pathname: string, body: unknown): Promise<Response> {
  return fetch(`${base}${pathname}`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
}

beforeEach(async () => {
  repoRoot = await mkdtemp(path.join(tmpdir(), 'loq-portal-api-'));
  await mkdir(path.join(repoRoot, 'portal/src/flows'), { recursive: true });
  await mkdir(path.join(repoRoot, 'portal/src/screens/frames/a'), { recursive: true });
  await mkdir(path.join(repoRoot, 'design/requests'), { recursive: true });
  await mkdir(path.join(repoRoot, 'design/handoffs'), { recursive: true });
  await writeFile(
    path.join(repoRoot, 'portal/src/screens/frames/a/manifest.json'),
    JSON.stringify(
      {
        id: 'a',
        title: 'A',
        group: 'new',
        description: 'Test screen.',
        source: null,
        hotspots: [{ id: 'go', label: 'Go' }],
      },
      null,
      2,
    ),
  );
  await writeFile(
    path.join(repoRoot, 'portal/src/screens/frames/a/screen.tsx'),
    'export default function Screen() { return null; }\n',
  );

  const store = createFileStore(repoRoot);
  const middleware = createApiMiddleware(store);
  server = createServer((req, res) => void middleware(req, res, () => {
    res.statusCode = 404;
    res.end('not found');
  }));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
  await rm(repoRoot, { recursive: true, force: true });
});

describe('portal file API', () => {
  it('GET /api/flows returns an empty list initially and saved flows after PUT', async () => {
    const initial = await fetch(`${base}/api/flows`);
    expect(initial.status).toBe(200);
    expect(await initial.json()).toEqual({ flows: [] });

    const put = await putFlow('demo', demoFlow);
    expect(put.status).toBe(200);

    const after = await fetch(`${base}/api/flows`);
    expect(after.status).toBe(200);
    expect(await after.json()).toEqual({ flows: [demoFlow] });
  });

  it('PUT /api/flows/:id validates flows, preserves the file on rejection, and blocks unsafe ids', async () => {
    const put = await putFlow('demo', demoFlow);
    expect(put.status).toBe(200);
    expect(await put.json()).toEqual({ flow: demoFlow });

    const flowsDir = path.join(repoRoot, 'portal/src/flows');
    const flowPath = path.join(flowsDir, 'demo.json');
    const saved = await readFile(flowPath, 'utf8');
    expect(JSON.parse(saved)).toEqual(demoFlow);
    expect(saved.endsWith('\n')).toBe(true);

    const badHotspotFlow = {
      ...demoFlow,
      edges: [{ id: 'a::nope', from: 'a', hotspot: 'nope', to: 'a' }],
    };
    const invalidEdge = await putFlow('demo', badHotspotFlow);
    expect(invalidEdge.status).toBe(400);
    expect(await invalidEdge.json()).toEqual({ error: expect.any(String) });
    expect(await readFile(flowPath, 'utf8')).toBe(saved);

    const invalidSchema = await putFlow('demo', { ...demoFlow, name: '' });
    expect(invalidSchema.status).toBe(400);
    expect(await readFile(flowPath, 'utf8')).toBe(saved);

    const mismatch = await putFlow('demo', { ...demoFlow, id: 'other' });
    expect(mismatch.status).toBe(400);
    expect(await mismatch.json()).toEqual({ error: expect.any(String) });
    expect(await readFile(flowPath, 'utf8')).toBe(saved);

    const badSpace = await putFlow('bad%20id', demoFlow);
    expect(badSpace.status).toBe(400);
    expect(await badSpace.json()).toEqual({ error: expect.any(String) });

    const traversal = await putFlow('%2e%2e%2fevil', demoFlow);
    expect(traversal.status).toBe(400);
    expect(await traversal.json()).toEqual({ error: expect.any(String) });

    expect((await readdir(flowsDir)).sort()).toEqual(['demo.json']);
    expect(await readdir(path.join(repoRoot, 'design/requests'))).toEqual([]);
    expect(await readdir(path.join(repoRoot, 'design/handoffs'))).toEqual([]);
    expect(await fileExists(path.join(repoRoot, 'portal/src/evil.json'))).toBe(false);
    expect(await fileExists(path.join(repoRoot, 'design/evil.json'))).toBe(false);
    expect(await fileExists(path.join(repoRoot, 'evil.json'))).toBe(false);
    expect(await fileExists(path.join(path.dirname(repoRoot), 'evil.json'))).toBe(false);
  });

  it('POST /api/requests creates pending requests, GET lists them, and invalid bodies write nothing', async () => {
    const input = {
      title: 'Add reminder step',
      requirements: 'Ask for reminder time.',
      references: ['a'],
      flowId: 'demo',
      attachTo: { screenId: 'a', hotspotId: 'go' },
    };
    const create = await postJson('/api/requests', input);
    expect(create.status).toBe(201);
    const createdBody = await create.json();
    const request = createdBody.request;
    expect(request.id).toMatch(/^req-/);
    expect(request.status).toBe('pending');
    expect(request).toMatchObject({
      title: 'Add reminder step',
      requirements: 'Ask for reminder time.',
      references: ['a'],
      flowId: 'demo',
      attachTo: { screenId: 'a', hotspotId: 'go' },
    });
    expect(typeof request.createdAt).toBe('string');

    const requestsDir = path.join(repoRoot, 'design/requests');
    expect(JSON.parse(await readFile(path.join(requestsDir, `${request.id}.json`), 'utf8'))).toEqual(request);

    const list = await fetch(`${base}/api/requests`);
    expect(list.status).toBe(200);
    expect(await list.json()).toEqual({ requests: [request] });

    const invalid = await postJson('/api/requests', {
      title: 'x',
      requirements: 'y',
      flowId: null,
      attachTo: { screenId: 'a', hotspotId: 'go' },
    });
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ error: expect.any(String) });
    expect(await readdir(requestsDir)).toEqual([`${request.id}.json`]);

    const unsafeInputs = [
      { ...input, references: ['../x'] },
      { ...input, flowId: 'bad id' },
      { ...input, attachTo: { screenId: 'a', hotspotId: 'bad hotspot' } },
      { ...input, attachTo: { screenId: '../a', hotspotId: 'go' } },
    ];
    for (const unsafeInput of unsafeInputs) {
      const response = await postJson('/api/requests', unsafeInput);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: expect.any(String) });
    }
    expect(await readdir(requestsDir)).toEqual([`${request.id}.json`]);
  });

  it('POST /api/handoffs writes handoff markdown and rejects unsafe screen ids', async () => {
    expect((await putFlow('demo', demoFlow)).status).toBe(200);

    const exported = await postJson('/api/handoffs', { screenId: 'a' });
    expect(exported.status).toBe(200);
    expect(await exported.json()).toEqual({ path: 'design/handoffs/a/HANDOFF.md' });

    const content = await readFile(path.join(repoRoot, 'design/handoffs/a/HANDOFF.md'), 'utf8');
    expect(content.startsWith('# Mobile Handoff — A')).toBe(true);
    expect(content).toContain('## Hotspots');
    expect(content).toContain('## Flow connections');
    expect(content).toContain('## Mapping');
    expect(content).toContain('## Before mobile implementation');
    expect(content).toContain('portal/docs/mobile-handoff.md');
    expect(content).toContain('`go`');
    expect(content).toContain('Go');
    expect(content).toContain('a.go → a');

    const unsafe = await postJson('/api/handoffs', { screenId: '../x' });
    expect(unsafe.status).toBe(400);
    expect(await unsafe.json()).toEqual({ error: expect.any(String) });
    expect(await readdir(path.join(repoRoot, 'design/handoffs'))).toEqual(['a']);
    expect(await fileExists(path.join(repoRoot, 'design/x/HANDOFF.md'))).toBe(false);

    const missing = await postJson('/api/handoffs', { screenId: 'missing' });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: 'Screen "missing" was not found.' });
  });

  it('rejects manifest folders whose manifest id does not match the folder name', async () => {
    await writeFile(
      path.join(repoRoot, 'portal/src/screens/frames/a/manifest.json'),
      JSON.stringify({
        id: 'other',
        title: 'A',
        group: 'new',
        description: 'Test screen.',
        source: null,
        hotspots: [{ id: 'go', label: 'Go' }],
      }),
    );
    const response = await putFlow('demo', demoFlow);
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error).toContain('"other"');
    expect(body.error).toContain('"a"');
    expect(await readdir(path.join(repoRoot, 'portal/src/flows'))).toEqual([]);
  });

  it('rejects stored request files that violate the stored schema', async () => {
    const requestsDir = path.join(repoRoot, 'design/requests');
    const stored = {
      id: 'req-bad-1',
      title: 'T',
      requirements: 'R',
      references: [],
      flowId: null,
      attachTo: null,
      createdAt: '2026-12-27T00:00:00.000Z',
      status: 'pending',
    };
    const filePath = path.join(requestsDir, 'req-bad-1.json');
    await writeFile(filePath, JSON.stringify({ ...stored, createdAt: 'not-a-date' }));
    const badDate = await fetch(`${base}/api/requests`);
    expect(badDate.status).toBe(500);
    expect((await badDate.json()).error).toContain('createdAt');

    await writeFile(filePath, JSON.stringify({
      ...stored,
      attachTo: { screenId: 'a', hotspotId: 'go' },
    }));
    const badAttach = await fetch(`${base}/api/requests`);
    expect(badAttach.status).toBe(500);
    expect((await badAttach.json()).error).toContain('flowId');
  });

  it('returns 400 for invalid JSON bodies and forwards non-API requests', async () => {
    const badFlow = await fetch(`${base}/api/flows/demo`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: '{not json',
    });
    expect(badFlow.status).toBe(400);
    expect(await badFlow.json()).toEqual({ error: expect.any(String) });
    expect(await readdir(path.join(repoRoot, 'portal/src/flows'))).toEqual([]);

    const badRequest = await fetch(`${base}/api/requests`, {
      method: 'POST',
      headers: jsonHeaders,
      body: '{"title":',
    });
    expect(badRequest.status).toBe(400);
    expect(await badRequest.json()).toEqual({ error: expect.any(String) });

    const fallback = await fetch(`${base}/not-an-api-path`);
    expect(fallback.status).toBe(404);
    expect(await fallback.text()).toBe('not found');
  });
});

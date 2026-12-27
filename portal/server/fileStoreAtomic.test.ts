// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { rename, writeFile } from 'node:fs/promises';
import { createFileStore } from './fileStore';
import type { FlowDefinition } from '../src/lib/schemas';

const actualFs = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  return {
    ...actual,
    writeFile: vi.fn(actual.writeFile),
    rename: vi.fn(actual.rename),
  };
});

const demoFlow: FlowDefinition = {
  id: 'demo',
  name: 'Demo',
  description: 'Demo flow',
  startScreenId: 'a',
  screenIds: ['a'],
  edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'a' }],
};

const updatedFlow: FlowDefinition = { ...demoFlow, name: 'Updated demo' };

let repoRoot: string;
let flowsDir: string;
let requestsDir: string;
let handoffsDir: string;
let store: ReturnType<typeof createFileStore>;

beforeEach(async () => {
  vi.mocked(writeFile).mockReset();
  vi.mocked(writeFile).mockImplementation(actualFs.writeFile);
  vi.mocked(rename).mockReset();
  vi.mocked(rename).mockImplementation(actualFs.rename);

  repoRoot = await actualFs.mkdtemp(path.join(tmpdir(), 'loq-portal-atomic-'));
  flowsDir = path.join(repoRoot, 'portal/src/flows');
  requestsDir = path.join(repoRoot, 'design/requests');
  handoffsDir = path.join(repoRoot, 'design/handoffs');
  const framesDir = path.join(repoRoot, 'portal/src/screens/frames/a');
  await actualFs.mkdir(flowsDir, { recursive: true });
  await actualFs.mkdir(framesDir, { recursive: true });
  await actualFs.mkdir(requestsDir, { recursive: true });
  await actualFs.mkdir(handoffsDir, { recursive: true });
  await actualFs.writeFile(
    path.join(framesDir, 'manifest.json'),
    JSON.stringify({
      id: 'a',
      title: 'A',
      group: 'new',
      description: 'Test screen.',
      source: null,
      hotspots: [{ id: 'go', label: 'Go' }],
    }),
  );
  await actualFs.writeFile(path.join(framesDir, 'screen.tsx'), 'export default function Screen() { return null; }\n');
  store = createFileStore(repoRoot);
});

afterEach(async () => {
  await actualFs.rm(repoRoot, { recursive: true, force: true });
});

it('writes flows, requests, and handoffs atomically without leaving temp files', async () => {
  await store.saveFlow(demoFlow);
  const request = await store.createRequest({
    title: 'Add reminder step',
    requirements: 'Ask for reminder time.',
    references: ['a'],
    flowId: 'demo',
    attachTo: { screenId: 'a', hotspotId: 'go' },
  });
  await store.exportHandoff('a');

  expect(await actualFs.readdir(flowsDir)).toEqual(['demo.json']);
  expect(await actualFs.readdir(requestsDir)).toEqual([`${request.id}.json`]);
  expect(await actualFs.readdir(handoffsDir)).toEqual(['a']);
  expect(await actualFs.readdir(path.join(handoffsDir, 'a'))).toEqual(['HANDOFF.md']);
});

it('keeps the previous flow file intact and removes temp files when a write or rename fails', async () => {
  await store.saveFlow(demoFlow);
  const flowPath = path.join(flowsDir, 'demo.json');
  const saved = await actualFs.readFile(flowPath, 'utf8');

  vi.mocked(writeFile).mockImplementationOnce(async () => {
    throw new Error('disk full');
  });
  await expect(store.saveFlow(updatedFlow)).rejects.toThrow('disk full');
  expect(await actualFs.readFile(flowPath, 'utf8')).toBe(saved);
  expect(await actualFs.readdir(flowsDir)).toEqual(['demo.json']);

  vi.mocked(rename).mockImplementationOnce(async () => {
    throw new Error('rename failed');
  });
  await expect(store.saveFlow(updatedFlow)).rejects.toThrow('rename failed');
  expect(await actualFs.readFile(flowPath, 'utf8')).toBe(saved);
  expect(await actualFs.readdir(flowsDir)).toEqual(['demo.json']);
});

it('keeps the previous request file and handoff content intact when writes fail', async () => {
  const request = await store.createRequest({
    title: 'First request',
    requirements: 'Keep me.',
    references: [],
    flowId: null,
    attachTo: null,
  });
  const requestPath = path.join(requestsDir, `${request.id}.json`);
  const savedRequest = await actualFs.readFile(requestPath, 'utf8');
  vi.mocked(writeFile).mockImplementationOnce(async () => {
    throw new Error('disk full');
  });
  await expect(store.createRequest({
    title: 'Second request',
    requirements: 'Do not write.',
    references: [],
    flowId: null,
    attachTo: null,
  })).rejects.toThrow('disk full');
  expect(await actualFs.readdir(requestsDir)).toEqual([`${request.id}.json`]);
  expect(await actualFs.readFile(requestPath, 'utf8')).toBe(savedRequest);

  await store.exportHandoff('a');
  const handoffPath = path.join(handoffsDir, 'a', 'HANDOFF.md');
  const savedHandoff = await actualFs.readFile(handoffPath, 'utf8');
  await actualFs.writeFile(
    path.join(repoRoot, 'portal/src/screens/frames/a/manifest.json'),
    JSON.stringify({
      id: 'a',
      title: 'Edited A',
      group: 'new',
      description: 'Test screen.',
      source: null,
      hotspots: [{ id: 'go', label: 'Go' }],
    }),
  );
  vi.mocked(rename).mockImplementationOnce(async () => {
    throw new Error('rename failed');
  });
  await expect(store.exportHandoff('a')).rejects.toThrow('rename failed');
  expect(await actualFs.readFile(handoffPath, 'utf8')).toBe(savedHandoff);
  expect(await actualFs.readdir(path.join(handoffsDir, 'a'))).toEqual(['HANDOFF.md']);
});

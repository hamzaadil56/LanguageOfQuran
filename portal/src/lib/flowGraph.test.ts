import { expect, it } from 'vitest';
import type { ScreenEntry } from './types';
import type { FlowDefinition } from './schemas';
import {
  addScreenToFlow,
  autoLayout,
  edgeId,
  getLayout,
  removeEdge,
  resolveEdge,
  upsertEdge,
  validateFlow,
  withNodePosition,
} from './flowGraph';

const Empty = () => null;
const screens: Record<string, ScreenEntry> = {
  a: { manifest: { id: 'a', title: 'A', group: 'new', description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }] }, Component: Empty },
  b: { manifest: { id: 'b', title: 'B', group: 'new', description: '', source: null, hotspots: [] }, Component: Empty },
};
const base: FlowDefinition = {
  id: 'demo', name: 'Demo', description: '', startScreenId: 'a',
  screenIds: ['a', 'b'], edges: [],
};

it('builds and edits flow edges', () => {
  expect(edgeId('a', 'go')).toBe('a::go');
  const once = upsertEdge(base, { from: 'a', hotspot: 'go', to: 'b' });
  expect(once.edges).toEqual([{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b' }]);
  expect(upsertEdge(once, { from: 'a', hotspot: 'go', to: 'a' }).edges).toEqual([
    { id: 'a::go', from: 'a', hotspot: 'go', to: 'a' },
  ]);
  expect(resolveEdge(once, 'a', 'go')?.to).toBe('b');
  expect(removeEdge(once, 'a::go').edges).toEqual([]);
});

it('includes labels only when supplied', () => {
  expect(upsertEdge(base, { from: 'a', hotspot: 'go', to: 'b' }).edges[0]).not.toHaveProperty('label');
  expect(upsertEdge(base, { from: 'a', hotspot: 'go', to: 'b', label: 'Next' }).edges).toEqual([
    { id: 'a::go', from: 'a', hotspot: 'go', to: 'b', label: 'Next' },
  ]);
});

it('adds screens and positions to a flow', () => {
  expect(addScreenToFlow(base, 'b').screenIds).toEqual(['a', 'b']);
  expect(addScreenToFlow(base, 'c').screenIds).toEqual(['a', 'b', 'c']);
  expect(withNodePosition(base, 'b', { x: 10, y: 20 }).layout).toEqual({ b: { x: 10, y: 20 } });
});

it('auto-lays out screens in a four-column grid', () => {
  expect(autoLayout({ ...base, screenIds: ['a', 'b', 'c', 'd', 'e'] })).toEqual({
    a: { x: 32, y: 32 }, b: { x: 252, y: 32 }, c: { x: 472, y: 32 },
    d: { x: 692, y: 32 }, e: { x: 32, y: 212 },
  });
});

it('merges stored layout over auto layout for current screens only', () => {
  expect(getLayout({ ...base, layout: { a: { x: 1, y: 2 }, stale: { x: 9, y: 9 } } })).toEqual({
    a: { x: 1, y: 2 },
    b: { x: 252, y: 32 },
  });
});

it('does not treat inherited object properties as screens or positions', () => {
  const ctorFlow: FlowDefinition = {
    ...base,
    startScreenId: 'constructor',
    screenIds: ['constructor'],
    edges: [],
  };
  const errors = validateFlow(ctorFlow, screens);
  expect(errors).toContain('Unknown start screen "constructor".');
  expect(errors).toContain('Unknown screen "constructor" in screenIds.');

  const edgeErrors = validateFlow(
    { ...base, edges: [{ id: 'constructor::go', from: 'constructor', hotspot: 'go', to: 'b' }] },
    screens,
  );
  expect(edgeErrors).toContain('Edge "constructor::go" references unknown screen "constructor".');
  expect(edgeErrors).not.toContain(
    'Edge "constructor::go" references unknown hotspot "go" on "constructor".',
  );

  const hotspotErrors = validateFlow(
    { ...base, edges: [{ id: 'a::constructor', from: 'a', hotspot: 'constructor', to: 'b' }] },
    screens,
  );
  expect(hotspotErrors).toContain(
    'Edge "a::constructor" references unknown hotspot "constructor" on "a".',
  );

  expect(getLayout({ ...base, screenIds: ['constructor'] })).toEqual({
    constructor: { x: 32, y: 32 },
  });
});

it('validates flows against screen manifests', () => {
  expect(validateFlow(base, screens)).toEqual([]);
  expect(validateFlow({ ...base, startScreenId: 'missing' }, screens)).toContain('Unknown start screen "missing".');
  expect(validateFlow({ ...base, screenIds: ['a', 'b', 'x'] }, screens)).toContain('Unknown screen "x" in screenIds.');
  expect(validateFlow({ ...base, edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'x' }] }, screens)).toContain('Edge "a::go" references unknown screen "x".');
  expect(validateFlow({ ...base, edges: [{ id: 'a::nope', from: 'a', hotspot: 'nope', to: 'b' }] }, screens)).toContain('Edge "a::nope" references unknown hotspot "nope" on "a".');
  const once = upsertEdge(base, { from: 'a', hotspot: 'go', to: 'b' });
  expect(validateFlow({ ...base, edges: [once.edges[0], once.edges[0]] }, screens)).toContain('Duplicate edge for hotspot "a::go".');
  expect(validateFlow({ ...base, edges: [{ id: 'wrong', from: 'a', hotspot: 'go', to: 'b' }] }, screens)).toContain('Edge id "wrong" does not match "a::go".');
});

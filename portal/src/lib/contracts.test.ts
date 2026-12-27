import { expect, it } from 'vitest';
import { buildScreenRegistry } from './screens';
import { createDesignRequestSchema, designRequestSchema, screenManifestSchema } from './schemas';

it('rejects malformed manifests and accepts a valid request', () => {
  expect(screenManifestSchema.safeParse({ id: 'Bad ID', title: 'x', group: 'new', description: 'x', source: null, hotspots: [] }).success).toBe(false);
  expect(createDesignRequestSchema.parse({ title: 'T', requirements: 'R' })).toEqual({ title: 'T', requirements: 'R', references: [], flowId: null, attachTo: null });
  expect(createDesignRequestSchema.safeParse({ title: 'T', requirements: 'R', flowId: null, attachTo: { screenId: 'a', hotspotId: 'go' } }).success).toBe(false);
  expect(createDesignRequestSchema.safeParse({ title: ' ', requirements: 'R' }).success).toBe(false);
});

it('applies stored-request datetime and attach-to-flow rules', () => {
  const stored = {
    id: 'req-abc',
    title: 'T',
    requirements: 'R',
    references: ['a'],
    flowId: null,
    attachTo: null,
    createdAt: '2026-12-27T00:00:00.000Z',
    status: 'pending',
  };
  expect(designRequestSchema.safeParse(stored).success).toBe(true);
  expect(designRequestSchema.safeParse({ ...stored, createdAt: 'not-a-date' }).success).toBe(false);
  expect(designRequestSchema.safeParse({ ...stored, createdAt: '2026-12-27' }).success).toBe(false);
  expect(designRequestSchema.safeParse({
    ...stored,
    attachTo: { screenId: 'a', hotspotId: 'go' },
  }).success).toBe(false);
  expect(designRequestSchema.safeParse({
    ...stored,
    flowId: 'demo',
    attachTo: { screenId: 'a', hotspotId: 'go' },
  }).success).toBe(true);
});

it('throws when a screen manifest is missing or has the wrong id', () => {
  const Component = () => null;
  expect(() => buildScreenRegistry({ './frames/splash/screen.tsx': { default: Component } }, {}))
    .toThrow('Missing manifest for screen folder "splash".');
  expect(() => buildScreenRegistry(
    { './frames/splash/screen.tsx': { default: Component } },
    { './frames/splash/manifest.json': { id: 'other', title: 'Splash', group: 'onboarding', description: 'x', source: null, hotspots: [] } },
  )).toThrow('Manifest id "other" does not match folder "splash".');
});

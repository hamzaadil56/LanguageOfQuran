import { expect, it } from 'vitest';
import { buildScreenRegistry } from './screens';
import { createDesignRequestSchema, screenManifestSchema } from './schemas';

it('rejects malformed manifests and accepts a valid request', () => {
  expect(screenManifestSchema.safeParse({ id: 'Bad ID', title: 'x', group: 'new', description: 'x', source: null, hotspots: [] }).success).toBe(false);
  expect(createDesignRequestSchema.parse({ title: 'T', requirements: 'R' })).toEqual({ title: 'T', requirements: 'R', references: [], flowId: null, attachTo: null });
  expect(createDesignRequestSchema.safeParse({ title: 'T', requirements: 'R', flowId: null, attachTo: { screenId: 'a', hotspotId: 'go' } }).success).toBe(false);
  expect(createDesignRequestSchema.safeParse({ title: ' ', requirements: 'R' }).success).toBe(false);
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

import type { ComponentType } from 'react';
import { screenManifestSchema, type ScreenManifest } from './schemas';
import type { ScreenEntry, ScreenProps } from './types';

type ComponentModule = { default: ComponentType<ScreenProps> } | ComponentType<ScreenProps>;
type ManifestModule = ScreenManifest | { default: ScreenManifest };

const SCREEN_KEY_RE = /\/frames\/([^/]+)\/screen\.tsx$/;
const MANIFEST_KEY_RE = /\/frames\/([^/]+)\/manifest\.json$/;

const screenModules = import.meta.glob('../screens/frames/*/screen.tsx', { eager: true });
const manifestModules = import.meta.glob('../screens/frames/*/manifest.json', {
  eager: true,
  import: 'default',
});

const GROUP_ORDER: Record<ScreenManifest['group'], number> = {
  onboarding: 0,
  course: 1,
  lesson: 2,
  new: 3,
};

export const SCREEN_GROUP_LABELS: Record<ScreenManifest['group'], string> = {
  onboarding: 'Onboarding',
  course: 'Course map',
  lesson: 'Lesson',
  new: 'New screens',
};

function folderFromKey(key: string, pattern: RegExp): string | null {
  const normalized = key.startsWith('.') ? key : `./${key}`;
  return pattern.exec(normalized)?.[1] ?? null;
}

export function buildScreenRegistry(
  components: Record<string, ComponentModule>,
  manifests: Record<string, ManifestModule>,
): Record<string, ScreenEntry> {
  const componentByFolder = new Map<string, { key: string; module: ComponentModule }>();
  for (const [key, module] of Object.entries(components)) {
    const folder = folderFromKey(key, SCREEN_KEY_RE);
    if (folder) componentByFolder.set(folder, { key, module });
  }

  const manifestByFolder = new Map<string, { key: string; module: ManifestModule }>();
  for (const [key, module] of Object.entries(manifests)) {
    const folder = folderFromKey(key, MANIFEST_KEY_RE);
    if (folder) manifestByFolder.set(folder, { key, module });
  }

  const folders = new Set([...componentByFolder.keys(), ...manifestByFolder.keys()]);
  const registry: Record<string, ScreenEntry> = {};

  for (const folder of folders) {
    const componentEntry = componentByFolder.get(folder);
    const manifestEntry = manifestByFolder.get(folder);

    if (!manifestEntry) {
      throw new Error(`Missing manifest for screen folder "${folder}".`);
    }
    if (!componentEntry) {
      throw new Error(`Missing screen component for folder "${folder}".`);
    }

    const rawComponent = componentEntry.module as { default?: ComponentType<ScreenProps> };
    const Component =
      typeof componentEntry.module === 'function' ? componentEntry.module : rawComponent.default;
    if (!Component) {
      throw new Error(`Missing screen component for folder "${folder}".`);
    }

    const rawManifest = manifestEntry.module as { default?: unknown };
    const manifestValue = rawManifest?.default ?? rawManifest;
    const parsed = screenManifestSchema.safeParse(manifestValue);
    if (!parsed.success) {
      throw new Error(`Invalid manifest for "${manifestEntry.key}": ${parsed.error.message}`);
    }
    if (parsed.data.id !== folder) {
      throw new Error(`Manifest id "${parsed.data.id}" does not match folder "${folder}".`);
    }

    registry[folder] = { manifest: parsed.data, Component };
  }

  return registry;
}

export function loadScreens(): Record<string, ScreenEntry> {
  return buildScreenRegistry(
    screenModules as unknown as Record<string, ComponentModule>,
    manifestModules as unknown as Record<string, ManifestModule>,
  );
}

export function screenList(screens: Record<string, ScreenEntry>): ScreenEntry[] {
  return Object.values(screens).sort(
    (a, b) =>
      GROUP_ORDER[a.manifest.group] - GROUP_ORDER[b.manifest.group] ||
      a.manifest.title.localeCompare(b.manifest.title),
  );
}

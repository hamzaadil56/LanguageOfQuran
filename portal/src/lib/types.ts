import type { ComponentType } from 'react';
import type { ScreenManifest } from './schemas';

export type PreviewTheme = 'light' | 'dark';

export interface ScreenProps {
  onHotspot: (hotspotId: string) => void;
}

export interface ScreenEntry {
  manifest: ScreenManifest;
  Component: ComponentType<ScreenProps>;
}

import type { MissionDefinition } from '../domain/mission';
import rawHurufAlHijjaMission from './missions/huruf-al-hijja-v1.json';

/**
 * Prototype content loader.
 *
 * The mission lives in a standalone JSON document so lesson edits do not
 * require changes to the React Native lesson screens. In production this
 * function will be replaced by the published-bundle loader from the API/CDN.
 */
export const HURUF_AL_HIJJA_MISSION =
  rawHurufAlHijjaMission as unknown as MissionDefinition;

export const MISSION_CATALOG: MissionDefinition[] = [HURUF_AL_HIJJA_MISSION];

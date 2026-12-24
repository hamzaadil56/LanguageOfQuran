import type {
  AudioKey,
  ConceptStationDefinition,
  MissionStationDefinition,
} from '../../models/mission';

export function getStationShortTitle(
  station: MissionStationDefinition,
): string {
  if (station.kind === 'assessment') {
    return 'دروازۂ امتحان';
  }
  return station.viewId === 'letter_grid' ? 'حروفِ ہجاء' : 'حرکات';
}

export function getStationIcon(station: MissionStationDefinition): string {
  if (station.kind === 'assessment') {
    return '✦';
  }
  return station.viewId === 'letter_grid' ? 'ا' : 'بَ';
}

export function getPreviewAudioKey(
  station: ConceptStationDefinition,
): AudioKey | null {
  if (station.display.type === 'letter_grid') {
    return station.display.letters[0]?.audioKey ?? null;
  }
  return station.display.items[0]?.audioKey ?? null;
}

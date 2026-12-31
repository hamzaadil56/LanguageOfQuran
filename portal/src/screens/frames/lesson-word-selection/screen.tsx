import type { ScreenProps } from '../../../lib/types';
import { LessonActivityScreen } from '../../../components/loq/lesson/LessonActivityScreen';
import { getActivityFixture } from '../../fixtures/lesson';

export default function WordSelectionScreen({ onHotspot }: ScreenProps) {
  return <LessonActivityScreen fixture={getActivityFixture('word_selection')} onHotspot={onHotspot} />;
}

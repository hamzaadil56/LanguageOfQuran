import type { ScreenProps } from '../../../lib/types';
import { LessonActivityScreen } from '../../../components/loq/lesson/LessonActivityScreen';
import { getActivityFixture } from '../../fixtures/lesson';

export default function McqScreen({ onHotspot }: ScreenProps) {
  return <LessonActivityScreen fixture={getActivityFixture('mcq')} onHotspot={onHotspot} />;
}

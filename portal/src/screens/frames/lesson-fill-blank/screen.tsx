import type { ScreenProps } from '../../../lib/types';
import { LessonActivityScreen } from '../../../components/loq/lesson/LessonActivityScreen';
import { getActivityFixture } from '../../fixtures/lesson';

export default function FillBlankScreen({ onHotspot }: ScreenProps) {
  return <LessonActivityScreen fixture={getActivityFixture('fill_blank')} onHotspot={onHotspot} />;
}

import type { ScreenProps } from '../../../lib/types';
import { LessonActivityScreen } from '../../../components/loq/lesson/LessonActivityScreen';
import { getActivityFixture } from '../../fixtures/lesson';

export default function ComparisonScreen({ onHotspot }: ScreenProps) {
  return <LessonActivityScreen fixture={getActivityFixture('comparison')} onHotspot={onHotspot} />;
}

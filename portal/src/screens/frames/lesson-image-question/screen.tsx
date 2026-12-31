import type { ScreenProps } from '../../../lib/types';
import { LessonActivityScreen } from '../../../components/loq/lesson/LessonActivityScreen';
import { getActivityFixture } from '../../fixtures/lesson';

export default function ImageQuestionScreen({ onHotspot }: ScreenProps) {
  return <LessonActivityScreen fixture={getActivityFixture('image_question')} onHotspot={onHotspot} />;
}

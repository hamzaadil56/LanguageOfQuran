import type { ScreenProps } from '../../../lib/types';
import { CoursePathHeader } from '../../../components/loq/course/CoursePathHeader';
import { LearningPath } from '../../../components/loq/course/LearningPath';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { courseMapFixture } from '../../fixtures/courseMap';

export default function CourseMapScreen({ onHotspot }: ScreenProps) {
  const model = courseMapFixture;
  const startLabel = model.dock?.buttonLabel ?? 'شروع کریں';
  const start = () => onHotspot('start');

  return (
    <div dir="rtl" className="relative flex h-full flex-col overflow-hidden bg-canvas text-on-canvas">
      <CoursePathHeader model={model} />
      <div className="flex-1 overflow-y-auto pb-6">
        <LearningPath topics={model.topics} />
      </div>
      <footer className="border-t border-canvas-border bg-canvas px-4 pb-4 pt-3">
        <PrimaryButton label={startLabel} hotspot="start" onClick={start} className="w-full" />
      </footer>
    </div>
  );
}

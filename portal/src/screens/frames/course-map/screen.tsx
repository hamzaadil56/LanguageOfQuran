import type { ScreenProps } from '../../../lib/types';
import { CoursePathHeader } from '../../../components/loq/course/CoursePathHeader';
import { LearningPath } from '../../../components/loq/course/LearningPath';
import { LessonActionDock } from '../../../components/loq/course/LessonActionDock';
import { ModuleChapterRail } from '../../../components/loq/course/ModuleChapterRail';
import { courseMapFixture } from '../../fixtures/courseMap';

export default function CourseMapScreen({ onHotspot }: ScreenProps) {
  const model = courseMapFixture;
  const start = () => onHotspot('start');

  return (
    <div dir="rtl" className="relative flex h-full flex-col overflow-hidden bg-canvas text-on-canvas">
      <CoursePathHeader model={model} />
      <div className="flex-1 overflow-y-auto pb-52">
        <ModuleChapterRail chapters={model.chapters} />
        <LearningPath topics={model.topics} hotspot="start" onStart={start} />
      </div>
      {model.dock && <LessonActionDock dock={model.dock} hotspot="start" onStart={start} />}
    </div>
  );
}

import { CoursePathHeader } from '../../../components/loq/course/CoursePathHeader';
import { courseMapEmptyFixture } from '../../fixtures/courseMap';

export default function CourseMapEmptyScreen() {
  return (
    <div dir="rtl" className="flex min-h-full flex-col bg-canvas text-on-canvas">
      <CoursePathHeader model={courseMapEmptyFixture} />
      <div className="flex flex-1 flex-col items-center px-6 pt-8">
        <p className="text-center font-arabic text-15 font-semibold leading-arabic text-on-canvas-muted">
          کورس میں ابھی کوئی ماڈیول شائع نہیں ہوا
        </p>
      </div>
    </div>
  );
}

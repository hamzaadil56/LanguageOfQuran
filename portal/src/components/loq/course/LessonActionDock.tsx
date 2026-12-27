import { PrimaryButton } from '../PrimaryButton';
import type { CourseMapModel } from '../../../screens/fixtures/courseMap';

interface LessonActionDockProps {
  dock: NonNullable<CourseMapModel['dock']>;
  hotspot: string;
  onStart: () => void;
}

export function LessonActionDock({ dock, hotspot, onStart }: LessonActionDockProps) {
  return (
    <div className="absolute inset-x-4 bottom-4 z-10 rounded-xl border border-canvas-border bg-canvas-surface p-4 shadow-md">
      <div className="flex flex-row items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-[50px] shrink-0 items-center justify-center rounded-lg bg-accent font-arabic text-28 font-bold leading-arabic text-on-accent"
        >
          {dock.icon}
        </span>
        <div className="flex min-w-0 flex-1 flex-col items-start">
          <p className="font-arabic-label text-12 font-bold leading-body text-on-canvas">{dock.eyebrow}</p>
          <h3 className="w-full truncate text-start font-arabic text-18 font-bold leading-arabic text-on-canvas">
            {dock.title}
          </h3>
          <p className="w-full truncate text-start font-arabic-label text-12 leading-body text-on-canvas-muted">
            {dock.stepTitle}
          </p>
        </div>
      </div>

      <PrimaryButton label={dock.buttonLabel} hotspot={hotspot} onClick={onStart} className="mt-3 w-full" />
    </div>
  );
}

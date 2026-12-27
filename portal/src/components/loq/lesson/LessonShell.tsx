import type { ReactNode } from 'react';
import { ProgressHeader } from '../ProgressHeader';
import type { LessonFixture } from '../../../screens/fixtures/lesson';
import { ACTIVITY_LABELS, toUrduDigits } from './labels';

interface LessonShellProps {
  fixture: LessonFixture;
  onExit: () => void;
  children?: ReactNode;
  toast?: ReactNode;
}

export function LessonShell({ fixture, onExit, children, toast }: LessonShellProps) {
  const { activity } = fixture;

  return (
    <div dir="rtl" className="relative flex h-full flex-col overflow-hidden bg-canvas text-on-canvas">
      <ProgressHeader
        title={fixture.lessonTitle}
        stepLabel={fixture.stepLabel}
        progress={fixture.progress}
        onBack={onExit}
        backHotspot="exit"
      />
      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-row items-center gap-2">
            <span aria-hidden="true" className="font-arabic text-18 font-bold leading-arabic text-accent">
              {fixture.section.icon}
            </span>
            <span className="font-arabic-label text-13 font-semibold leading-body text-on-canvas-muted">
              {fixture.section.title}
            </span>
          </div>

          <div className="flex flex-row flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand px-3 py-1 font-arabic text-12 font-semibold leading-body text-on-primary">
              {ACTIVITY_LABELS[activity.type]}
            </span>
            {activity.attemptLabel ? (
              <span className="rounded-full bg-accent-soft px-3 py-1 font-arabic-label text-12 font-semibold leading-body text-on-canvas">
                {activity.attemptLabel}
              </span>
            ) : null}
            <span className="font-arabic-label text-12 leading-body text-on-canvas-muted">
              مشکل: {toUrduDigits(fixture.difficulty)} / ۵
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <p className="font-arabic text-22 font-bold leading-arabic text-start text-on-canvas">{activity.prompt}</p>
            {activity.instructions ? (
              <p className="font-arabic-label text-13 leading-body text-start text-on-canvas-muted">
                {activity.instructions}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-canvas-border bg-canvas-surface p-4">{children}</div>
        </div>
      </div>
      {toast ? <div className="absolute inset-x-4 bottom-4 z-10">{toast}</div> : null}
    </div>
  );
}

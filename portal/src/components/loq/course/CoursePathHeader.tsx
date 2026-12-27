import type { CourseMapModel } from '../../../screens/fixtures/courseMap';

interface CoursePathHeaderProps {
  model: CourseMapModel;
}

export function CoursePathHeader({ model }: CoursePathHeaderProps) {
  const activeModule = model.activeModule;

  return (
    <header className="bg-canvas px-4 pb-3 pt-8">
      <div className="flex flex-row items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-row items-center gap-2">
          <span className="flex size-[42px] shrink-0 items-center justify-center rounded-md bg-accent font-arabic text-24 font-bold leading-arabic text-on-accent">
            ق
          </span>
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <h2 className="font-arabic text-16 font-bold leading-arabic text-on-canvas">{model.course.title}</h2>
            <p className="truncate font-arabic-label text-12 leading-body text-on-canvas-muted">
              {model.learner.greeting}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-row items-center gap-2">
          <span className="flex flex-row items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-3 py-2">
            <span aria-hidden="true" className="font-sans text-12 font-bold leading-body text-accent">
              ✦
            </span>
            <span className="font-sans text-12 font-bold leading-body text-on-canvas">{model.learner.xpLabel}</span>
          </span>
          <span className="rounded-full border border-canvas-border bg-canvas-surface-strong px-3 py-2 font-arabic-label text-12 font-semibold leading-body text-on-canvas">
            {model.learner.levelLabel}
          </span>
        </div>
      </div>

      {activeModule && (
        <div className="mt-4 flex flex-row items-start gap-3 rounded-xl bg-accent p-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-md border border-primary-border bg-primary-soft-strong font-arabic text-28 font-bold leading-arabic text-on-accent">
            {activeModule.symbol}
          </span>
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <p className="font-arabic-label text-12 font-bold leading-body text-on-accent opacity-80">
              {activeModule.moduleLabel} · {activeModule.region}
            </p>
            <h2 className="mt-1 font-arabic text-24 font-bold leading-arabic text-on-accent">{activeModule.title}</h2>
            <div className="mt-2 flex w-full flex-row items-center justify-between gap-2">
              <p className="font-arabic-label text-12 font-semibold leading-body text-on-accent opacity-85">
                {activeModule.tagline}
              </p>
              <p className="font-arabic-label text-12 font-bold leading-body text-on-accent">
                {activeModule.progressLabel}
              </p>
            </div>
            <div className="mt-2 flex h-1.5 w-full justify-start overflow-hidden rounded-full bg-primary-soft-strong">
              <div
                className="h-full rounded-full bg-on-accent"
                style={{ width: `${Math.max(4, Math.round(activeModule.progress * 100))}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

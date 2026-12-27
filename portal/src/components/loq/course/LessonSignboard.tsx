interface LessonSignboardProps {
  title: string;
  progressLabel: string;
  startLabel?: string;
  hotspot: string;
  onStart: () => void;
}

const WEAVE_STYLE = {
  backgroundImage:
    'repeating-linear-gradient(0deg, var(--loq-canvas-border) 0 1px, transparent 1px 14px), repeating-linear-gradient(90deg, var(--loq-canvas-border) 0 1px, transparent 1px 14px)',
};

function Girih({ className }: { className: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
      className={`absolute top-2 text-accent opacity-60 ${className}`}
    >
      <path d="M2.4 22 L2.4 8.4 Q2.4 2.4 8.4 2.4 L22 2.4" strokeLinecap="round" />
      <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="1" strokeWidth="1.15" />
      <path d="M12 4.1 L19.9 12 L12 19.9 L4.1 12 Z" strokeWidth="1.15" />
      <circle cx="12" cy="12" r="2.1" strokeWidth="1" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LessonSignboard({ title, progressLabel, startLabel = 'شروع', hotspot, onStart }: LessonSignboardProps) {
  return (
    <div className="relative h-[136px] w-full px-2">
      <span aria-hidden="true" className="absolute inset-y-0 start-0 w-1.5 rounded-full bg-brand" />
      <span aria-hidden="true" className="absolute inset-y-0 end-0 w-1.5 rounded-full bg-brand" />

      <div className="relative h-full rounded-[16px] bg-accent p-[3px] shadow-md">
        <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[13px] bg-linear-to-br from-canvas-surface via-canvas-alt to-canvas-surface-strong px-5 pb-2 pt-3">
          <span aria-hidden="true" className="absolute inset-0 opacity-[0.12]" style={WEAVE_STYLE} />
          <Girih className="start-2" />
          <Girih className="end-2 scale-x-[-1]" />

          <h3 className="relative text-center font-arabic text-22 font-bold leading-arabic text-on-canvas">{title}</h3>

          <div className="relative flex flex-row items-center justify-between">
            <button
              type="button"
              data-hotspot={hotspot}
              onClick={onStart}
              aria-label={`${startLabel} — ${title}`}
              className="relative flex h-10 min-w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-accent px-5 shadow-[0_3px_0_var(--loq-canvas-shadow)] transition active:translate-y-[2px] active:shadow-[0_1px_0_var(--loq-canvas-shadow)]"
            >
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1/2 bg-on-primary-subtle" />
              <span className="relative font-arabic text-16 font-bold leading-arabic text-on-accent">{startLabel}</span>
            </button>

            <p className="flex flex-row items-center gap-1.5 font-arabic-label text-13 font-bold leading-body text-on-canvas-muted">
              <span aria-hidden="true" className="size-1.5 rotate-45 bg-accent" />
              {progressLabel}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

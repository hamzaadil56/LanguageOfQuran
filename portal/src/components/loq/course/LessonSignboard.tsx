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

function Pillar({ edge }: { edge: 'start-0' | 'end-0' }) {
  return (
    <div data-part="pillar" aria-hidden="true" className={`absolute top-0 h-[188px] w-[34px] ${edge}`}>
      <span className="absolute left-[10px] top-[27px] h-[134px] w-5 rounded-full bg-canvas-shadow/10" />
      <span className="absolute left-[8px] top-[22px] h-[138px] w-[19px] rounded-full bg-canvas-shadow/15 shadow-md" />
      <span className="absolute left-[5px] top-[14px] h-[152px] w-6 rounded-[5px] bg-linear-to-r from-canvas-surface via-canvas-surface-strong to-canvas-border" />
      <span className="absolute left-[7px] top-[18px] h-[136px] w-0.5 rounded-full bg-on-primary opacity-70" />
      <span className="absolute left-[1.2px] top-[13px] h-[5.5px] w-[31.6px] rounded-[2.4px] bg-accent" />
      <span className="absolute left-[2.5px] top-[148.5px] h-[11px] w-[29px] rounded-[4px] bg-canvas-surface-strong" />
      <span className="absolute left-[0.5px] top-[154.5px] h-5 w-[33px] rounded-[5.5px] bg-canvas-alt" />
      <span className="absolute left-[0.5px] top-[170px] h-3 w-[33px] rounded-full bg-canvas-shadow/20 shadow-sm" />
    </div>
  );
}

function MountBracket({ edge, top }: { edge: 'start-[16px]' | 'end-[16px]'; top: 'top-[40px]' | 'top-[126px]' }) {
  return (
    <div
      data-part="bracket"
      aria-hidden="true"
      className={`absolute h-3.5 w-6 rounded-[3.5px] border border-brand bg-brand shadow-md ${edge} ${top}`}
    >
      <span className="absolute start-[4.5px] top-1/2 size-[3px] -translate-y-1/2 rounded-full bg-accent" />
      <span className="absolute end-[4.5px] top-1/2 size-[3px] -translate-y-1/2 rounded-full bg-accent" />
    </div>
  );
}

export function LessonSignboard({ title, progressLabel, startLabel = 'شروع', hotspot, onStart }: LessonSignboardProps) {
  return (
    <div data-part="signboard" className="relative h-[188px] w-full">
      <Pillar edge="start-0" />
      <Pillar edge="end-0" />

      <span aria-hidden="true" className="absolute start-[30.5px] end-[23.5px] top-[43px] h-[104px] rounded-[13px] bg-canvas-shadow" />
      <span aria-hidden="true" className="absolute start-[28.5px] end-[25.5px] top-[40.5px] h-[104px] rounded-[13px] bg-canvas-shadow/60" />

      <div className="absolute start-[27px] end-[27px] top-[38px] h-[104px] rounded-xl bg-accent p-[7px] shadow-md">
        <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[5px] border-[1.5px] border-canvas-shadow bg-linear-to-br from-canvas-surface via-canvas-alt to-canvas-surface-strong px-4 pb-1 pt-[3px]">
          <span aria-hidden="true" className="absolute inset-0 opacity-[0.12]" style={WEAVE_STYLE} />
          <Girih className="start-2" />
          <Girih className="end-2 scale-x-[-1]" />

          <h3 className="relative text-center font-arabic text-22 font-bold leading-[32px] text-on-canvas">{title}</h3>

          <div className="relative flex h-11 flex-row items-center justify-between">
            <button
              type="button"
              data-hotspot={hotspot}
              onClick={onStart}
              aria-label={`${startLabel} — ${title}`}
              className="relative flex min-h-11 min-w-22 shrink-0 flex-col justify-end"
            >
              <span className="relative flex h-[35px] w-full items-center justify-center overflow-hidden rounded-lg bg-accent px-5 shadow-[0_3px_0_var(--loq-canvas-shadow)] transition active:translate-y-[2px] active:shadow-[0_1px_0_var(--loq-canvas-shadow)]">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1/2 bg-on-primary-subtle" />
                <span className="relative font-arabic text-16 font-bold leading-arabic text-on-accent">{startLabel}</span>
              </span>
            </button>

            <p className="flex flex-row items-center gap-1.5 font-arabic-label text-13 font-bold leading-body text-on-canvas-muted">
              <span aria-hidden="true" className="size-1.5 rotate-45 bg-accent" />
              {progressLabel}
            </p>
          </div>
        </div>
      </div>

      <MountBracket edge="start-[16px]" top="top-[40px]" />
      <MountBracket edge="start-[16px]" top="top-[126px]" />
      <MountBracket edge="end-[16px]" top="top-[40px]" />
      <MountBracket edge="end-[16px]" top="top-[126px]" />
    </div>
  );
}

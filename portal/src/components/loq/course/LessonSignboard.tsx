interface LessonSignboardProps {
  title: string;
}

function Rod() {
  return (
    <span
      data-part="rod"
      aria-hidden="true"
      className="relative block h-11 w-4 rounded-b-[6px] border-2 border-t-0 border-on-canvas bg-linear-to-r from-canvas-shadow via-canvas-alt to-canvas-shadow shadow-[4px_6px_8px_-4px_var(--loq-canvas-shadow)]"
    >
      <span
        data-part="rod-highlight"
        className="absolute inset-y-1 left-[3px] w-[2px] rounded-full bg-on-primary/70"
      />
      <span
        data-part="rod-shade"
        className="absolute inset-y-1 right-[3px] w-[2px] rounded-full bg-canvas-shadow/40"
      />
      <span
        data-part="rod-collar"
        className="absolute -inset-x-[3px] top-[5px] z-10 h-2.5 rounded-[2px] border-2 border-on-canvas bg-accent shadow-[0_1px_0_var(--loq-canvas-shadow)]"
      />
      <span
        data-part="rod-shadow"
        className="absolute -bottom-[3px] left-1/2 h-[5px] w-[22px] -translate-x-1/2 rounded-full bg-canvas-shadow/30 blur-[2px]"
      />
    </span>
  );
}

export function LessonSignboard({ title }: LessonSignboardProps) {
  return (
    <div data-part="signboard" className="mx-auto w-full">
      <div className="relative z-10">
        <div
          data-part="banner-depth"
          aria-hidden="true"
          className="absolute inset-0 translate-x-[4px] translate-y-[6px] rounded-lg bg-canvas-shadow shadow-[0_10px_16px_-6px_var(--loq-canvas-shadow)]"
        />
        <div
          data-part="banner"
          className="relative z-10 flex min-h-[66px] items-center justify-center overflow-hidden rounded-lg border-2 border-on-canvas bg-linear-to-b from-canvas-surface via-canvas-alt to-canvas-surface-strong px-4 py-2.5"
        >
          <span
            data-part="banner-highlight"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 top-1 h-1 rounded-full bg-on-primary/70"
          />
          <span
            data-part="banner-shade"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 bottom-1 h-1.5 rounded-full bg-canvas-shadow/20"
          />
          <h3 className="relative text-center font-arabic text-22 font-bold leading-[34px] text-on-canvas [text-shadow:0_1px_0_var(--loq-canvas-surface)]">
            {title}
          </h3>
        </div>
      </div>
      <div aria-hidden="true" className="relative z-0 flex flex-row justify-between px-5">
        <Rod />
        <Rod />
      </div>
    </div>
  );
}

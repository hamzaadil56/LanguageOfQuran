interface ProgressHeaderProps {
  title: string;
  stepLabel: string;
  progress: number;
  onBack?: () => void;
  backHotspot?: string;
}

export function ProgressHeader({
  title,
  stepLabel,
  progress,
  onBack,
  backHotspot = 'back',
}: ProgressHeaderProps) {
  const fillPercent = Math.max(4, Math.min(100, progress * 100));

  return (
    <header className="bg-brand px-4 pb-3 pt-8">
      <div className="flex min-h-12 flex-row-reverse items-center gap-2">
        {onBack ? (
          <button
            type="button"
            data-hotspot={backHotspot}
            onClick={onBack}
            aria-label="واپس جائیں"
            className="flex size-10 shrink-0 items-center justify-center rounded-md bg-on-primary-subtle text-on-primary transition active:bg-on-primary-border"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        ) : (
          <span aria-hidden="true" className="size-10 shrink-0" />
        )}
        <div className="flex min-w-0 flex-1 flex-col items-end">
          <h2 className="font-arabic text-20 font-bold leading-arabic text-on-primary">{title}</h2>
          <span className="font-arabic-label text-12 font-semibold leading-body text-on-primary-muted">
            {stepLabel}
          </span>
        </div>
      </div>
      <div className="mt-2 flex h-1.5 justify-end overflow-hidden rounded-full bg-progress-track-on-primary">
        <div className="h-full rounded-full bg-accent" style={{ width: `${fillPercent}%` }} />
      </div>
    </header>
  );
}

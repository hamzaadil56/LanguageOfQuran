import type { ReactNode } from 'react';

interface LanguageOptionCardProps {
  glyph: string;
  name: string;
  description: string;
  selected: boolean;
  disabled?: boolean;
  badge?: string;
  script?: 'arabic' | 'latin';
  onSelect?: () => void;
  hotspot?: string;
}

export function LanguageOptionCard({
  glyph,
  name,
  description,
  selected,
  disabled = false,
  badge,
  script = 'arabic',
  onSelect,
  hotspot,
}: LanguageOptionCardProps) {
  const isLatin = script === 'latin';

  if (disabled) {
    return (
      <div
        role="radio"
        aria-checked={false}
        aria-disabled="true"
        className="rounded-lg border-[1.5px] border-border bg-neutral-surface p-4 opacity-70"
      >
        <div className="flex flex-row-reverse items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-neutral-surface-strong">
            <span className="font-sans text-20 font-bold leading-body text-muted-foreground">{glyph}</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-end">
            <div className="flex flex-row-reverse items-center gap-2">
              <span className="font-sans text-18 font-bold leading-body text-neutral-700">{name}</span>
              {badge ? (
                <span className="rounded-full bg-primary-soft-strong px-2 py-0.5 font-arabic-label text-12 font-semibold leading-body text-neutral-700">
                  {badge}
                </span>
              ) : null}
            </div>
            <span className="mt-1 font-sans text-12 leading-body text-muted-foreground">{description}</span>
          </div>
          <LockIcon />
        </div>
      </div>
    );
  }

  const content: ReactNode = (
    <div className="flex flex-row-reverse items-center gap-3">
      <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-brand">
        <span
          className={
            isLatin
              ? 'font-sans text-24 font-bold leading-body text-on-primary'
              : 'font-arabic text-24 font-bold leading-arabic text-on-primary'
          }
        >
          {glyph}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-end">
        <span className="font-arabic text-20 font-bold leading-arabic text-primary">{name}</span>
        <span className="mt-1 font-arabic-label text-13 leading-arabic text-neutral-700">{description}</span>
      </div>
    </div>
  );

  const className = [
    'block w-full rounded-lg border-[1.5px] p-4 text-start transition active:opacity-[0.85]',
    selected ? 'border-accent-border bg-accent-soft' : 'border-border bg-background',
  ].join(' ');

  if (!onSelect) {
    return (
      <div role="radio" aria-checked={selected} className={className}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      data-hotspot={hotspot}
      onClick={onSelect}
      className={className}
    >
      {content}
    </button>
  );
}

function LockIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0 text-muted-foreground"
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

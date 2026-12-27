interface CompletionToastProps {
  title: string;
  xp?: number | string;
  hotspot?: string;
  onClick?: () => void;
}

const toastClassName =
  'flex w-full flex-row items-center gap-3 rounded-xl border border-on-primary-border bg-brand px-4 py-3 text-start text-on-primary shadow-md';

export function CompletionToast({ title, xp, hotspot, onClick }: CompletionToastProps) {
  const content = (
    <>
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="font-arabic text-16 font-bold leading-arabic text-on-primary">{title}</span>
        <span className="font-arabic-label text-12 leading-body text-on-primary-muted">اگلا پڑاؤ کھل گیا</span>
      </span>
      {xp != null ? <span className="font-sans text-13 font-bold leading-body text-accent">+{xp} XP</span> : null}
    </>
  );

  if (hotspot === undefined) {
    return (
      <div role="status" className={toastClassName}>
        {content}
      </div>
    );
  }

  return (
    <button type="button" data-hotspot={hotspot} onClick={onClick} className={`${toastClassName} transition active:scale-[0.988]`}>
      {content}
    </button>
  );
}

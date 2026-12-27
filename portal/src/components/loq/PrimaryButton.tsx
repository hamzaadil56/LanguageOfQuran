interface PrimaryButtonProps {
  label: string;
  hotspot: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

export function PrimaryButton({
  label,
  hotspot,
  onClick,
  disabled = false,
  className = '',
}: PrimaryButtonProps) {
  return (
    <button
      type="button"
      data-hotspot={hotspot}
      onClick={onClick}
      disabled={disabled}
      className={[
        'flex min-h-[54px] flex-row-reverse items-center justify-center gap-2 rounded-lg px-5 font-arabic text-16 font-semibold leading-arabic shadow-sm transition active:scale-[0.988] disabled:cursor-not-allowed disabled:shadow-none',
        disabled ? 'bg-muted text-on-accent' : 'bg-accent text-on-accent',
        className,
      ].join(' ')}
    >
      <span>{label}</span>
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
        className={disabled ? 'text-muted-foreground' : undefined}
      >
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
    </button>
  );
}

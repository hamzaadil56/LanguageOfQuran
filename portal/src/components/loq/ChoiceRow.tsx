interface ChoiceRowProps {
  label: string;
  selected?: boolean;
  onClick?: () => void;
  hotspot?: string;
  disabled?: boolean;
}

export function ChoiceRow({ label, selected = false, onClick, hotspot, disabled = false }: ChoiceRowProps) {
  const className = [
    'flex min-h-[58px] w-full flex-row-reverse items-center gap-3 rounded-md border-[1.5px] px-4 py-3 text-right font-arabic text-16 leading-arabic text-primary',
    selected ? 'border-accent-border bg-accent-soft font-semibold' : 'border-border bg-background',
  ].join(' ');

  if (!onClick) {
    return <div className={className}>{label}</div>;
  }

  return (
    <button
      type="button"
      data-hotspot={hotspot}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`${className} transition active:opacity-[0.85] disabled:opacity-60`}
    >
      {label}
    </button>
  );
}

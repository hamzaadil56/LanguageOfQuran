interface LogoMarkProps {
  size?: number;
}

export function LogoMark({ size = 76 }: LogoMarkProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: size * 0.3, fontSize: size * 0.52 }}
      className="flex shrink-0 items-center justify-center bg-accent font-arabic font-bold text-on-accent shadow-md"
    >
      ق
    </span>
  );
}

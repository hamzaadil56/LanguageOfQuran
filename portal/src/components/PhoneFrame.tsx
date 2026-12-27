import type { ReactNode } from 'react';

export type PreviewTheme = 'light' | 'dark';

interface PhoneFrameProps {
  theme?: PreviewTheme;
  label?: string;
  showHotspots?: boolean;
  responsive?: boolean;
  children: ReactNode;
}

export function PhoneFrame({ theme = 'light', label, showHotspots = false, responsive = true, children }: PhoneFrameProps) {
  return (
    <div
      className={[
        'w-[395px] rounded-[44px] border-[10px] border-slate-900 bg-slate-900 shadow-xl',
        responsive ? 'max-sm:zoom-[0.8]' : '',
      ].join(' ')}
    >
      <div
        data-theme={theme}
        data-show-hotspots={showHotspots ? 'true' : undefined}
        dir="ltr"
        role={label ? 'region' : undefined}
        aria-label={label}
        className="h-[812px] w-[375px] overflow-y-auto overscroll-contain rounded-[34px] bg-background text-foreground"
      >
        {children}
      </div>
    </div>
  );
}

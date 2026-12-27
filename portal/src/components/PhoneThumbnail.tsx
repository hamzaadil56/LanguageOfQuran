import type { ReactNode } from 'react';
import { PhoneFrame, type PreviewTheme } from './PhoneFrame';

interface PhoneThumbnailProps {
  children: ReactNode;
  theme?: PreviewTheme;
}

export function PhoneThumbnail({ children, theme = 'light' }: PhoneThumbnailProps) {
  return (
    <div aria-hidden="true" inert className="h-[466px] w-[221px] overflow-hidden">
      <div className="origin-top-left scale-[0.56]">
        <PhoneFrame theme={theme} responsive={false}>{children}</PhoneFrame>
      </div>
    </div>
  );
}

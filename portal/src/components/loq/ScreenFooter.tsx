import type { ReactNode } from 'react';

interface ScreenFooterProps {
  children: ReactNode;
  overlay?: boolean;
  className?: string;
}

export function ScreenFooter({ children, overlay = false, className = '' }: ScreenFooterProps) {
  return (
    <footer
      className={[
        'border-t border-border bg-background px-4 pb-3 pt-3',
        overlay ? 'absolute inset-x-0 bottom-0' : '',
        className,
      ].join(' ')}
    >
      {children}
    </footer>
  );
}

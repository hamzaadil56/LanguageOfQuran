import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Tracks the platform's reduce-motion preference so decorative motion can be
 * skipped without changing behaviour or layout.
 */
export function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    let active = true;
    const update = (value: boolean) => {
      if (!active) {
        return;
      }
      setReducedMotion(previous => (previous === value ? previous : value));
    };

    if (typeof AccessibilityInfo.isReduceMotionEnabled === 'function') {
      Promise.resolve(AccessibilityInfo.isReduceMotionEnabled())
        .then(update)
        .catch(() => {});
    }

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      update,
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reducedMotion;
}

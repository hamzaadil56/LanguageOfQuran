import { EFFORT_TIERS } from './content';
import type { EffortTier, OnboardingState } from './types';

export function getEffortTier(minutes: number | null): EffortTier | null {
  if (minutes == null) {
    return null;
  }
  return (
    EFFORT_TIERS.find(
      tier => minutes >= tier.minMinutes && minutes <= tier.maxMinutes,
    ) ?? null
  );
}

export function onboardingProgress(state: OnboardingState): {
  index: number;
  total: number;
} {
  const total = 10;
  let index = 0;
  if (state.step === 'language') {
    index = 0;
  } else if (state.step === 'ustad') {
    index = 1;
  } else if (state.step === 'questions') {
    index = 2 + state.questionIndex;
  } else if (state.step === 'plan') {
    index = 7;
  } else if (state.step === 'dua') {
    index = 8;
  } else if (state.step === 'roadmap') {
    index = 9;
  }
  return { index, total };
}

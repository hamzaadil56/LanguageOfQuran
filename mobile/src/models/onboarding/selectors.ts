import type { OnboardingState } from './types';

export function onboardingProgress(state: OnboardingState): {
  index: number;
  total: number;
} {
  const total = 9;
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
  }
  return { index, total };
}

import { create } from 'zustand';
import {
  createInitialOnboardingState,
  onboardingReducer,
  type OnboardingAction,
  type OnboardingState,
} from '../models/onboarding';

interface OnboardingStore {
  state: OnboardingState;
  dispatch: (action: OnboardingAction) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingStore>(set => ({
  state: createInitialOnboardingState(),
  dispatch: action =>
    set(store => ({ state: onboardingReducer(store.state, action) })),
  reset: () => set({ state: createInitialOnboardingState() }),
}));

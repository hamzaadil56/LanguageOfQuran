import { create } from 'zustand';
import type { OnboardingProfile } from '../models/onboarding';

export type AppRoute = 'onboarding' | 'course' | 'engine-lesson';

export interface ActiveEngineLesson {
  lessonId: string;
  title: string;
}

interface AppState {
  route: AppRoute;
  profile: OnboardingProfile | null;
  activeEngineLesson: ActiveEngineLesson | null;
  completeOnboarding: (profile: OnboardingProfile) => void;
  openEngineLesson: (lessonId: string, title: string) => void;
  returnToCourse: () => void;
  reset: () => void;
}

const initialState = {
  route: 'onboarding' as AppRoute,
  profile: null as OnboardingProfile | null,
  activeEngineLesson: null as ActiveEngineLesson | null,
};

export const useAppStore = create<AppState>(set => ({
  ...initialState,
  completeOnboarding: profile =>
    set({ profile, route: 'course', activeEngineLesson: null }),
  openEngineLesson: (lessonId, title) =>
    set({ activeEngineLesson: { lessonId, title }, route: 'engine-lesson' }),
  returnToCourse: () => set({ activeEngineLesson: null, route: 'course' }),
  reset: () => set(initialState),
}));

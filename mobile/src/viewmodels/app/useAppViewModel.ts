import { useCallback, useState } from 'react';
import type { OnboardingProfile } from '../../models/onboarding';

export type AppRoute = 'onboarding' | 'course' | 'engine-lesson';

interface ActiveEngineLesson {
  lessonId: string;
  title: string;
}

export function useAppViewModel() {
  const [route, setRoute] = useState<AppRoute>('onboarding');
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  const [activeEngineLesson, setActiveEngineLesson] =
    useState<ActiveEngineLesson | null>(null);

  const completeOnboarding = useCallback(
    (onboardingProfile: OnboardingProfile) => {
      setProfile(onboardingProfile);
      setRoute('course');
    },
    [],
  );

  const openEngineLesson = useCallback((lessonId: string, title: string) => {
    setActiveEngineLesson({ lessonId, title });
    setRoute('engine-lesson');
  }, []);

  const returnToCourse = useCallback(() => {
    setActiveEngineLesson(null);
    setRoute('course');
  }, []);

  return {
    route,
    profile,
    activeEngineLesson,
    actions: {
      completeOnboarding,
      openEngineLesson,
      returnToCourse,
    },
  };
}

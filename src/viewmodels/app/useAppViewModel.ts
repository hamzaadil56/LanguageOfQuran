import { useCallback, useState } from 'react';
import type { OnboardingProfile } from '../../models/onboarding';

type AppRoute = 'onboarding' | 'course' | 'mission';

interface ActiveMission {
  courseMissionId: string;
  playableMissionId: string;
}

export function useAppViewModel() {
  const [route, setRoute] = useState<AppRoute>('onboarding');
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  const [activeMission, setActiveMission] = useState<ActiveMission | null>(
    null,
  );
  const [completedMissionIds, setCompletedMissionIds] = useState<string[]>([]);

  const completeOnboarding = useCallback(
    (onboardingProfile: OnboardingProfile) => {
      setProfile(onboardingProfile);
      setRoute('course');
    },
    [],
  );

  const openMission = useCallback(
    (courseMissionId: string, playableMissionId: string) => {
      setActiveMission({ courseMissionId, playableMissionId });
      setRoute('mission');
    },
    [],
  );

  const returnToCourse = useCallback(() => {
    setActiveMission(null);
    setRoute('course');
  }, []);

  const completeActiveMission = useCallback(() => {
    if (!activeMission) {
      return;
    }
    setCompletedMissionIds(current =>
      current.includes(activeMission.courseMissionId)
        ? current
        : [...current, activeMission.courseMissionId],
    );
  }, [activeMission]);

  return {
    route,
    profile,
    activeMission,
    completedMissionIds,
    actions: {
      completeOnboarding,
      openMission,
      returnToCourse,
      completeActiveMission,
    },
  };
}

import React from 'react';
import { CourseMapPage } from '../pages/course/CourseMapPage';
import { OnboardingPage } from '../pages/onboarding/OnboardingPage';
import { MissionPage } from '../pages/mission/MissionPage';
import { useAppViewModel } from '../viewmodels/app/useAppViewModel';

export function AppNavigator() {
  const model = useAppViewModel();

  if (model.route === 'onboarding') {
    return <OnboardingPage onComplete={model.actions.completeOnboarding} />;
  }

  if (model.route === 'mission' && model.activeMission) {
    return (
      <MissionPage
        missionId={model.activeMission.playableMissionId}
        onBackToCourse={model.actions.returnToCourse}
        onMissionCompleted={model.actions.completeActiveMission}
      />
    );
  }

  return (
    <CourseMapPage
      profile={model.profile}
      completedMissionIds={model.completedMissionIds}
      onOpenMission={model.actions.openMission}
    />
  );
}

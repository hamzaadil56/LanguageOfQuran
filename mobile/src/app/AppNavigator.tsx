import React from 'react';
import { CourseMapPage } from '../pages/course/CourseMapPage';
import { EngineLessonPage } from '../pages/engine/EngineLessonPage';
import { OnboardingPage } from '../pages/onboarding/OnboardingPage';
import { useAppViewModel } from '../viewmodels/app/useAppViewModel';

export function AppNavigator() {
  const model = useAppViewModel();

  if (model.route === 'onboarding') {
    return <OnboardingPage onComplete={model.actions.completeOnboarding} />;
  }

  if (model.route === 'engine-lesson' && model.activeEngineLesson) {
    return (
      <EngineLessonPage
        key={model.activeEngineLesson.lessonId}
        lessonId={model.activeEngineLesson.lessonId}
        lessonTitle={model.activeEngineLesson.title}
        onBack={model.actions.returnToCourse}
      />
    );
  }

  return (
    <CourseMapPage
      profile={model.profile}
      onOpenLesson={model.actions.openEngineLesson}
    />
  );
}

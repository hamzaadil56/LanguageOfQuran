import { QURANIC_ARABIC_COURSE } from '../../data/courseCatalog';
import {
  createCourseProgress,
  type CourseNodeStatus,
  type SubLevelKind,
} from '../../models/course';
import type { OnboardingProfile } from '../../models/onboarding';
import { toUrduDigits } from '../../shared/utils/numerals';

export interface CoursePathStepViewModel {
  id: string;
  title: string;
  icon: string;
  kind: SubLevelKind;
  status: CourseNodeStatus;
  numberLabel: string;
  missionTitle: string;
  missionId?: string;
  courseMissionId: string;
  canOpen: boolean;
  isCurrent: boolean;
}

export function useCourseMapViewModel(
  profile: OnboardingProfile | null,
  completedMissionIds: string[],
) {
  const course = QURANIC_ARABIC_COURSE;
  const progress = createCourseProgress(course, completedMissionIds);
  const activeModule =
    course.modules.find(module => module.id === progress.activeModuleId) ??
    course.modules[course.modules.length - 1];
  const activeModuleIndex = course.modules.findIndex(
    module => module.id === activeModule.id,
  );
  const xp = progress.xpEarned;
  const level = Math.floor(xp / 100) + 1;
  const learnerName = profile?.name.trim() || 'سیکھنے والے';

  let stepCounter = 0;
  const pathSteps: CoursePathStepViewModel[] = [];

  activeModule.topics.forEach(topic => {
    topic.missions.forEach(mission => {
      const missionStatus =
        progress.missionStatuses[mission.id] ?? ('locked' as const);

      mission.subLevels.forEach((subLevel, subLevelIndex) => {
        let status: CourseNodeStatus = 'locked';
        if (missionStatus === 'completed') {
          status = 'completed';
        } else if (missionStatus === 'available' && subLevelIndex === 0) {
          status = 'available';
        }

        stepCounter += 1;
        pathSteps.push({
          id: `${mission.id}-${subLevel.id}`,
          title: subLevel.title,
          icon: subLevel.icon,
          kind: subLevel.kind,
          status,
          numberLabel: toUrduDigits(stepCounter),
          missionTitle: mission.title,
          missionId: mission.missionId,
          courseMissionId: mission.id,
          canOpen: missionStatus !== 'locked' && Boolean(mission.missionId),
          isCurrent: status === 'available',
        });
      });
    });
  });

  const activeStep =
    pathSteps.find(step => step.isCurrent) ??
    [...pathSteps].reverse().find(step => step.status === 'completed') ??
    null;
  const activeModuleCompleted = pathSteps.filter(
    step => step.status === 'completed',
  ).length;
  const nextModule = course.modules[activeModuleIndex + 1] ?? null;
  const courseComplete =
    progress.totalMissions > 0 &&
    progress.completedMissions === progress.totalMissions;

  return {
    learner: {
      greeting: `السلام علیکم، ${learnerName}`,
      xpLabel: `${toUrduDigits(xp)} XP`,
      levelLabel: `سطح ${toUrduDigits(level)}`,
    },
    unit: {
      eyebrow: `ماڈیول ${toUrduDigits(activeModuleIndex + 1)} از ${toUrduDigits(
        course.modules.length,
      )}`,
      region: activeModule.region,
      title: activeModule.title,
      tagline: activeModule.tagline,
      symbol: activeModule.symbol,
      completedSteps: activeModuleCompleted,
      totalSteps: pathSteps.length,
      progressLabel: `${toUrduDigits(activeModuleCompleted)} از ${toUrduDigits(
        pathSteps.length,
      )} مرحلے`,
      progress:
        pathSteps.length === 0 ? 0 : activeModuleCompleted / pathSteps.length,
    },
    path: {
      steps: pathSteps,
      nextModule: nextModule
        ? {
            region: nextModule.region,
            title: nextModule.title,
            symbol: nextModule.symbol,
          }
        : null,
    },
    dock: {
      eyebrow: courseComplete
        ? 'سفر مکمل'
        : activeStep?.isCurrent
        ? 'اگلا سبق'
        : 'مشن مکمل',
      title: activeStep?.missionTitle ?? 'کورس مکمل',
      stepTitle: activeStep?.title ?? 'تمام مراحل مکمل',
      icon: activeStep?.icon ?? '✦',
      courseMissionId: activeStep?.courseMissionId,
      missionId: activeStep?.missionId,
      canStart: Boolean(activeStep?.canOpen && activeStep.missionId),
      buttonLabel: courseComplete
        ? 'سفر مکمل'
        : activeStep?.canOpen
        ? 'شروع کریں'
        : 'اگلا مشن جلد آ رہا ہے',
    },
  };
}

export type CourseMapViewModel = ReturnType<typeof useCourseMapViewModel>;

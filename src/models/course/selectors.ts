import type {
  CourseDefinition,
  CourseMissionDefinition,
  CourseNodeStatus,
} from './types';

export interface CourseProgress {
  moduleStatuses: Record<string, CourseNodeStatus>;
  topicStatuses: Record<string, CourseNodeStatus>;
  missionStatuses: Record<string, CourseNodeStatus>;
  activeModuleId: string | null;
  nextMission: CourseMissionDefinition | null;
  nextPlayableMission: CourseMissionDefinition | null;
  completedMissions: number;
  totalMissions: number;
  completedSubLevels: number;
  totalSubLevels: number;
  xpEarned: number;
  progress: number;
}

function combineStatus(statuses: CourseNodeStatus[]): CourseNodeStatus {
  if (statuses.length > 0 && statuses.every(status => status === 'completed')) {
    return 'completed';
  }
  if (statuses.some(status => status === 'in_progress')) {
    return 'in_progress';
  }
  if (statuses.some(status => status !== 'locked')) {
    return statuses.some(status => status === 'completed')
      ? 'in_progress'
      : 'available';
  }
  return 'locked';
}

export function createCourseProgress(
  course: CourseDefinition,
  completedMissionIds: string[],
): CourseProgress {
  const completedSet = new Set(completedMissionIds);
  const moduleStatuses: Record<string, CourseNodeStatus> = {};
  const topicStatuses: Record<string, CourseNodeStatus> = {};
  const missionStatuses: Record<string, CourseNodeStatus> = {};
  let nextMission: CourseMissionDefinition | null = null;
  let nextPlayableMission: CourseMissionDefinition | null = null;
  let completedMissions = 0;
  let totalMissions = 0;
  let completedSubLevels = 0;
  let totalSubLevels = 0;
  let xpEarned = 0;

  course.modules.forEach(module => {
    const moduleTopicStatuses: CourseNodeStatus[] = [];

    module.topics.forEach(topic => {
      const topicMissionStatuses: CourseNodeStatus[] = [];

      topic.missions.forEach(mission => {
        totalMissions += 1;
        totalSubLevels += mission.subLevels.length;

        if (completedSet.has(mission.id)) {
          missionStatuses[mission.id] = 'completed';
          completedMissions += 1;
          completedSubLevels += mission.subLevels.length;
          xpEarned += mission.xp;
        } else if (!nextMission) {
          missionStatuses[mission.id] = 'available';
          nextMission = mission;
          if (mission.missionId) {
            nextPlayableMission = mission;
          }
        } else {
          missionStatuses[mission.id] = 'locked';
        }

        topicMissionStatuses.push(missionStatuses[mission.id]);
      });

      const topicStatus = combineStatus(topicMissionStatuses);
      topicStatuses[topic.id] = topicStatus;
      moduleTopicStatuses.push(topicStatus);
    });

    moduleStatuses[module.id] = combineStatus(moduleTopicStatuses);
  });

  const activeModule =
    course.modules.find(module => moduleStatuses[module.id] !== 'completed') ??
    null;

  return {
    moduleStatuses,
    topicStatuses,
    missionStatuses,
    activeModuleId: activeModule?.id ?? null,
    nextMission,
    nextPlayableMission,
    completedMissions,
    totalMissions,
    completedSubLevels,
    totalSubLevels,
    xpEarned,
    progress: totalSubLevels === 0 ? 0 : completedSubLevels / totalSubLevels,
  };
}

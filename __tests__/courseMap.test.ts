import { QURANIC_ARABIC_COURSE as course } from '../src/data/courseCatalog';
import { createCourseProgress } from '../src/models/course';

function allMissions() {
  return course.modules.flatMap(module =>
    module.topics.flatMap(topic => topic.missions),
  );
}

test('models the game world as modules, topics, missions, and sublevels', () => {
  expect(course.modules.map(module => module.id)).toEqual([
    'huruf',
    'harakat',
    'words',
    'sentences',
    'quran',
  ]);

  const missions = allMissions();
  expect(missions).toHaveLength(10);
  expect(new Set(missions.map(mission => mission.id)).size).toBe(10);
  expect(missions.every(mission => mission.subLevels.length === 3)).toBe(true);
});

test('starts with only the first playable mission available', () => {
  const progress = createCourseProgress(course, []);

  expect(progress.activeModuleId).toBe('huruf');
  expect(progress.moduleStatuses.huruf).toBe('available');
  expect(progress.moduleStatuses.harakat).toBe('locked');
  expect(progress.nextMission?.id).toBe('huruf-al-hijja-mission');
  expect(progress.nextPlayableMission?.missionId).toBe('huruf-al-hijja-v1');
  expect(progress.completedMissions).toBe(0);
  expect(progress.progress).toBe(0);
});

test('completing a mission awards XP and unlocks the next mission', () => {
  const progress = createCourseProgress(course, ['huruf-al-hijja-mission']);

  expect(progress.missionStatuses['huruf-al-hijja-mission']).toBe('completed');
  expect(progress.missionStatuses['huruf-shapes-mission']).toBe('available');
  expect(progress.topicStatuses['huruf-discovery']).toBe('completed');
  expect(progress.topicStatuses['huruf-sounds']).toBe('available');
  expect(progress.moduleStatuses.huruf).toBe('in_progress');
  expect(progress.moduleStatuses.harakat).toBe('locked');
  expect(progress.nextMission?.id).toBe('huruf-shapes-mission');
  expect(progress.nextPlayableMission).toBeNull();
  expect(progress.xpEarned).toBe(45);
  expect(progress.completedSubLevels).toBe(3);
  expect(progress.progress).toBeCloseTo(0.1);
});

test('completing every mission completes the course world', () => {
  const completedIds = allMissions().map(mission => mission.id);
  const progress = createCourseProgress(course, completedIds);

  expect(progress.completedMissions).toBe(10);
  expect(progress.activeModuleId).toBeNull();
  expect(progress.nextMission).toBeNull();
  expect(progress.nextPlayableMission).toBeNull();
  expect(
    Object.values(progress.moduleStatuses).every(
      status => status === 'completed',
    ),
  ).toBe(true);
  expect(progress.progress).toBe(1);
});

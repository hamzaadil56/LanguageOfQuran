export type CourseNodeStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'completed';

export type SubLevelKind = 'lesson' | 'practice' | 'assessment';

export interface CourseSubLevelDefinition {
  id: string;
  title: string;
  icon: string;
  kind: SubLevelKind;
}

export interface CourseMissionDefinition {
  id: string;
  title: string;
  summary: string;
  missionId?: string;
  xp: number;
  estimatedMinutes: number;
  subLevels: CourseSubLevelDefinition[];
}

export interface CourseTopicDefinition {
  id: string;
  title: string;
  description: string;
  missions: CourseMissionDefinition[];
}

export interface CourseModuleDefinition {
  id: string;
  region: string;
  title: string;
  tagline: string;
  description: string;
  symbol: string;
  topics: CourseTopicDefinition[];
}

export interface CourseDefinition {
  id: string;
  title: string;
  subtitle: string;
  objective: string;
  modules: CourseModuleDefinition[];
}

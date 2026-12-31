import type { PathwayDTO } from '@loq/contracts';
import { toUrduDigits } from '../../shared/utils/numerals';
import { pickLocalized } from '../engine/types';

export type JourneyBannerState = 'untouched' | 'started' | 'completed';

export interface JourneyLesson {
  id: string;
  title: string;
  summary: string;
  icon: string;
  status: 'locked' | 'available' | 'in_progress' | 'completed';
  isCurrent: boolean;
  canOpen: boolean;
  numberLabel: string;
  xp: number;
  estimatedMinutes: number;
}

export interface JourneyTopic {
  id: string;
  title: string;
  description: string;
  bannerState: JourneyBannerState;
  progressLabel: string;
  completedCount: number;
  totalCount: number;
  lessons: JourneyLesson[];
}

export interface JourneyChapter {
  id: string;
  title: string;
  symbol: string;
  region: string;
  tagline: string;
  description: string;
  status: 'locked' | 'available' | 'in_progress' | 'completed';
  selected: boolean;
  canOpen: boolean;
  moduleLabel: string;
  progressLabel: string;
  progress: number;
  completedLessons: number;
  totalLessons: number;
}

export interface JourneyNextLesson {
  lessonId: string;
  lessonTitle: string;
  topicTitle: string;
  moduleTitle: string;
  icon: string;
}

export interface JourneyDock {
  eyebrow: string;
  title: string;
  stepTitle: string;
  icon: string;
  canStart: boolean;
  buttonLabel: string;
  lessonId: string | null;
}

export interface JourneyMap {
  learner: { name: string; greeting: string; xpLabel: string; levelLabel: string };
  pathway: { title: string; subtitle: string; objective: string };
  chapters: JourneyChapter[];
  activeModuleId: string | null;
  activeModule: JourneyChapter | null;
  topics: JourneyTopic[];
  nextLesson: JourneyNextLesson | null;
  dock: JourneyDock;
  completedLessons: number;
  totalLessons: number;
}

type PathModule = PathwayDTO['modules'][number];
type PathTopic = PathModule['topics'][number];
type PathLesson = PathTopic['lessons'][number];

const FALLBACK_ICON = '✦';
const FALLBACK_NAME = 'سیکھنے والے';

function lessonIcon(lesson: PathLesson): string {
  const milestone = lesson.milestones.find(
    item => typeof item.icon === 'string' && item.icon.trim().length > 0,
  );
  return milestone ? milestone.icon : FALLBACK_ICON;
}

function bannerStateFor(
  status: PathTopic['status'],
): JourneyBannerState {
  if (status === 'completed') {
    return 'completed';
  }
  if (status === 'in_progress') {
    return 'started';
  }
  return 'untouched';
}

function buildTopic(
  topic: PathTopic,
  startingNumber: number,
  nextLessonId: string | null,
): { topic: JourneyTopic; nextNumber: number } {
  let number = startingNumber;
  const lessons: JourneyLesson[] = topic.lessons.map(lesson => {
    const currentNumber = number;
    number += 1;
    return {
      id: lesson.id,
      title: pickLocalized(lesson.title, 'ur'),
      summary: pickLocalized(lesson.summary, 'ur'),
      icon: lessonIcon(lesson),
      status: lesson.status,
      isCurrent: lesson.id === nextLessonId,
      canOpen: lesson.status !== 'locked',
      numberLabel: toUrduDigits(currentNumber),
      xp: lesson.xp,
      estimatedMinutes: lesson.estimatedMinutes,
    };
  });
  const completedCount = topic.lessons.filter(
    lesson => lesson.status === 'completed',
  ).length;
  const totalCount = topic.lessons.length;
  return {
    topic: {
      id: topic.id,
      title: pickLocalized(topic.title, 'ur'),
      description: pickLocalized(topic.description, 'ur'),
      bannerState: bannerStateFor(topic.status),
      progressLabel: `${toUrduDigits(completedCount)} از ${toUrduDigits(totalCount)} مکمل`,
      completedCount,
      totalCount,
      lessons,
    },
    nextNumber: number,
  };
}

function findNextLesson(
  path: PathwayDTO,
): JourneyNextLesson | null {
  if (!path.nextLessonId) {
    return null;
  }
  for (const module of path.modules) {
    for (const topic of module.topics) {
      for (const lesson of topic.lessons) {
        if (lesson.id === path.nextLessonId) {
          return {
            lessonId: lesson.id,
            lessonTitle: pickLocalized(lesson.title, 'ur'),
            topicTitle: pickLocalized(topic.title, 'ur'),
            moduleTitle: pickLocalized(module.title, 'ur'),
            icon: lessonIcon(lesson),
          };
        }
      }
    }
  }
  return null;
}

function buildChapter(
  module: PathModule,
  index: number,
  moduleCount: number,
  selectedModuleId: string | null,
): JourneyChapter {
  const lessons = module.topics.flatMap(topic => topic.lessons);
  const totalLessons = lessons.length;
  const completedLessons = lessons.filter(
    lesson => lesson.status === 'completed',
  ).length;
  return {
    id: module.id,
    title: pickLocalized(module.title, 'ur'),
    symbol: module.symbol,
    region: pickLocalized(module.region, 'ur'),
    tagline: pickLocalized(module.tagline, 'ur'),
    description: pickLocalized(module.description, 'ur'),
    status: module.status,
    selected: module.id === selectedModuleId,
    canOpen: module.status !== 'locked',
    moduleLabel: `ماڈیول ${toUrduDigits(index + 1)} از ${toUrduDigits(moduleCount)}`,
    progressLabel: `${toUrduDigits(completedLessons)} از ${toUrduDigits(totalLessons)} اسباق`,
    progress: totalLessons === 0 ? 0 : completedLessons / totalLessons,
    completedLessons,
    totalLessons,
  };
}

export function buildJourneyMap(
  path: PathwayDTO,
  options: { selectedModuleId?: string | null; learnerName?: string } = {},
): JourneyMap {
  const name =
    options.learnerName?.trim() || path.learner.displayName || FALLBACK_NAME;

  const moduleById = new Map(path.modules.map(module => [module.id, module]));
  const requested = options.selectedModuleId
    ? moduleById.get(options.selectedModuleId)
    : undefined;
  let selectedModule: PathModule | undefined;
  if (requested && requested.status !== 'locked') {
    selectedModule = requested;
  } else if (path.activeModuleId && moduleById.has(path.activeModuleId)) {
    selectedModule = moduleById.get(path.activeModuleId);
  } else {
    for (let index = path.modules.length - 1; index >= 0; index -= 1) {
      if (path.modules[index].status !== 'locked') {
        selectedModule = path.modules[index];
        break;
      }
    }
  }
  const selectedModuleId = selectedModule ? selectedModule.id : null;

  const chapters = path.modules.map((module, index) =>
    buildChapter(module, index, path.modules.length, selectedModuleId),
  );
  const activeModule =
    chapters.find(chapter => chapter.id === selectedModuleId) ?? null;

  const topics: JourneyTopic[] = [];
  if (selectedModule) {
    let nextNumber = 1;
    for (const topic of selectedModule.topics) {
      const built = buildTopic(topic, nextNumber, path.nextLessonId);
      topics.push(built.topic);
      nextNumber = built.nextNumber;
    }
  }

  const nextLesson = findNextLesson(path);
  let dock: JourneyDock;
  if (nextLesson) {
    dock = {
      eyebrow: 'اگلا سبق',
      title: nextLesson.lessonTitle,
      stepTitle: nextLesson.topicTitle,
      icon: nextLesson.icon,
      canStart: true,
      buttonLabel: 'شروع کریں',
      lessonId: nextLesson.lessonId,
    };
  } else if (path.totalLessons > 0 && path.completedLessons >= path.totalLessons) {
    dock = {
      eyebrow: 'سفر مکمل',
      title: 'زبانِ قرآن مکمل',
      stepTitle: 'تمام اسباق مکمل',
      icon: FALLBACK_ICON,
      canStart: false,
      buttonLabel: 'زبانِ قرآن مکمل',
      lessonId: null,
    };
  } else if (path.totalLessons === 0) {
    dock = {
      eyebrow: 'سفر کا آغاز',
      title: 'کوئی سبق شائع نہیں ہوا',
      stepTitle: 'ابھی کوئی سبق دستیاب نہیں',
      icon: FALLBACK_ICON,
      canStart: false,
      buttonLabel: 'دستیاب نہیں',
      lessonId: null,
    };
  } else {
    dock = {
      eyebrow: 'اگلا قدم',
      title: 'اگلا سبق مقفل',
      stepTitle: 'پچھلے اسباق مکمل کریں',
      icon: FALLBACK_ICON,
      canStart: false,
      buttonLabel: 'دستیاب نہیں',
      lessonId: null,
    };
  }

  return {
    learner: {
      name,
      greeting: `السلام علیکم، ${name}`,
      xpLabel: `${toUrduDigits(path.learner.xp)} XP`,
      levelLabel: `سطح ${toUrduDigits(path.learner.level)}`,
    },
    pathway: {
      title: pickLocalized(path.pathway.title, 'ur'),
      subtitle: pickLocalized(path.pathway.subtitle, 'ur'),
      objective: pickLocalized(path.pathway.objective, 'ur'),
    },
    chapters,
    activeModuleId: selectedModuleId,
    activeModule,
    topics,
    nextLesson,
    dock,
    completedLessons: path.completedLessons,
    totalLessons: path.totalLessons,
  };
}

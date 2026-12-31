export type CourseLessonStatus = 'completed' | 'current' | 'locked';

export interface CourseLesson {
  id: string;
  numberLabel: string;
  title: string;
  icon: string;
  status: CourseLessonStatus;
}

export interface CourseTopic {
  id: string;
  title: string;
  progressLabel: string;
  lessons: CourseLesson[];
}

export interface CourseChapter {
  id: string;
  title: string;
  symbol: string;
  progressLabel: string;
  status: 'locked' | 'available' | 'in_progress' | 'completed';
  selected: boolean;
}

export interface CourseMapModel {
  course: { title: string };
  learner: { greeting: string; xpLabel: string; levelLabel: string };
  activeModule: {
    title: string;
    symbol: string;
    moduleLabel: string;
    region: string;
    tagline: string;
    progressLabel: string;
    progress: number;
  } | null;
  chapters: CourseChapter[];
  topics: CourseTopic[];
  dock: {
    eyebrow: string;
    title: string;
    stepTitle: string;
    icon: string;
    buttonLabel: string;
  } | null;
}

export const courseMapFixture: CourseMapModel = {
  course: { title: 'عربی زبان کی بنیادیں' },
  learner: {
    greeting: 'السلام علیکم، سیکھنے والے',
    xpLabel: '۱۲۰ XP',
    levelLabel: 'سطح ۲',
  },
  activeModule: {
    title: 'پہلا قدم',
    symbol: '◉',
    moduleLabel: 'ماڈیول ۱ از ۱',
    region: 'بنیاد',
    tagline: 'حروف اور حرکات',
    progressLabel: '۱ از ۲ اسباق',
    progress: 0.5,
  },
  chapters: [
    {
      id: 'basics',
      title: 'پہلا قدم',
      symbol: '◉',
      progressLabel: '۱ از ۲ اسباق',
      status: 'in_progress',
      selected: true,
    },
  ],
  topics: [
    {
      id: 'letters-and-vowels',
      title: 'حروف و حرکات',
      progressLabel: '۱ از ۲ مکمل',
      lessons: [
        {
          id: 'letters-intro',
          numberLabel: '۱',
          title: 'حروفِ ہجاء اور بنیادی حرکات',
          icon: 'ا',
          status: 'completed',
        },
        {
          id: 'letters-practice',
          numberLabel: '۲',
          title: 'مشق: حروف کے نام اور ترتیب',
          icon: 'ب',
          status: 'current',
        },
      ],
    },
  ],
  dock: {
    eyebrow: 'اگلا سبق',
    title: 'مشق: حروف کے نام اور ترتیب',
    stepTitle: 'حروف و حرکات',
    icon: '✦',
    buttonLabel: 'شروع کریں',
  },
};

export const courseMapEmptyFixture: CourseMapModel = {
  ...courseMapFixture,
  activeModule: null,
  chapters: [],
  topics: [],
  dock: null,
};

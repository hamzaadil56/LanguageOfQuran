export type LanguageChoice = 'urdu' | 'english';

export type OnboardingStep =
  | 'splash'
  | 'language'
  | 'ustad'
  | 'questions'
  | 'plan'
  | 'dua'
  | 'roadmap';

export interface ChoiceOption {
  value: string;
  label: string;
}

export type QuestionId = 'name' | 'age' | 'education' | 'profession' | 'reason';

export type QuestionKind = 'text' | 'number' | 'choice';

export interface OnboardingQuestion {
  id: QuestionId;
  title: string;
  hint: string;
  kind: QuestionKind;
  placeholder?: string;
  choices?: ChoiceOption[];
}

export interface OnboardingProfile {
  name: string;
  age: string;
  education: string | null;
  profession: string | null;
  reason: string | null;
  dailyMinutes: number | null;
}

export interface OnboardingState {
  step: OnboardingStep;
  language: LanguageChoice | null;
  questionIndex: number;
  profile: OnboardingProfile;
}

export const DAILY_MINUTE_OPTIONS = [5, 10, 15, 20, 30];

export interface JourneyStage {
  id: string;
  title: string;
  body: string;
  tag: string;
}

export const JOURNEY_STAGES: JourneyStage[] = [
  {
    id: 'huruf',
    title: 'حروفِ ہجاء',
    body: '۲۸ حروف کی پہچان اور درست تلفظ',
    tag: 'پہلا قدم',
  },
  {
    id: 'harakat',
    title: 'حرکات',
    body: 'زبر، زیر اور پیش کے ساتھ پڑھنا',
    tag: 'دوسرا قدم',
  },
  {
    id: 'words',
    title: 'الفاظ و معانی',
    body: 'عام قرآنی الفاظ اور ان کے معانی',
    tag: 'تیسرا قدم',
  },
  {
    id: 'sentences',
    title: 'جملے اور قواعد',
    body: 'بنیادی گرامر کے ساتھ جملے بنانا',
    tag: 'چوتھا قدم',
  },
  {
    id: 'quran',
    title: 'قرآن کو سمجھنا',
    body: 'قرآن پڑھ کر اس کا مفہوم سمجھنا',
    tag: 'منزل',
  },
];

export interface EffortTier {
  id: string;
  label: string;
  title: string;
  body: string;
  minMinutes: number;
  maxMinutes: number;
}

export const EFFORT_TIERS: EffortTier[] = [
  {
    id: 'gentle',
    label: '۵ منٹ',
    title: 'آہستہ اور پائیدار',
    body: 'روزانہ تھوڑا وقت — چند ہفتوں میں حروف اور حرکات کی بنیاد',
    minMinutes: 1,
    maxMinutes: 9,
  },
  {
    id: 'steady',
    label: '۱۰–۱۵ منٹ',
    title: 'متوازن رفتار',
    body: 'چند ماہ میں عام قرآنی الفاظ اور جملے سمجھنا',
    minMinutes: 10,
    maxMinutes: 19,
  },
  {
    id: 'fast',
    label: '۲۰+ منٹ',
    title: 'تیز رفتار',
    body: 'چند ماہ میں قرآن کو سمجھ کر پڑھنے کی صلاحیت',
    minMinutes: 20,
    maxMinutes: 120,
  },
];

export function getEffortTier(minutes: number | null): EffortTier | null {
  if (minutes == null) {
    return null;
  }
  return (
    EFFORT_TIERS.find(
      tier => minutes >= tier.minMinutes && minutes <= tier.maxMinutes,
    ) ?? null
  );
}

export const ONBOARDING_QUESTIONS: OnboardingQuestion[] = [
  {
    id: 'name',
    title: 'آپ کا نام کیا ہے؟',
    hint: 'جس نام سے آپ کو پکارا جائے',
    kind: 'text',
    placeholder: 'اپنا نام لکھیں',
  },
  {
    id: 'age',
    title: 'آپ کی عمر کتنی ہے؟',
    hint: 'برسوں میں لکھیں',
    kind: 'number',
    placeholder: 'مثلاً ۲۵',
  },
  {
    id: 'education',
    title: 'آپ کی تعلیم کیا ہے؟',
    hint: 'قریب ترین آپشن منتخب کریں',
    kind: 'choice',
    choices: [
      { value: 'school', label: 'میٹرک تک' },
      { value: 'intermediate', label: 'انٹرمیڈیٹ' },
      { value: 'graduate', label: 'گریجویشن' },
      { value: 'postgraduate', label: 'ماسٹرز یا اس سے زائد' },
      { value: 'madrasa', label: 'دینی تعلیم (مدرسہ)' },
    ],
  },
  {
    id: 'profession',
    title: 'آپ کا پیشہ کیا ہے؟',
    hint: 'قریب ترین آپشن منتخب کریں',
    kind: 'choice',
    choices: [
      { value: 'student', label: 'طالب علم' },
      { value: 'employed', label: 'ملازمت پیشہ' },
      { value: 'business', label: 'کاروباری' },
      { value: 'homemaker', label: 'گھریلو ذمہ داریاں' },
      { value: 'other', label: 'دیگر' },
    ],
  },
  {
    id: 'reason',
    title: 'آپ عربی کیوں سیکھنا چاہتے ہیں؟',
    hint: 'جو وجہ سب سے اہم ہو',
    kind: 'choice',
    choices: [
      { value: 'understand_quran', label: 'قرآن کو سمجھنا' },
      { value: 'speak_arabic', label: 'عربی بولنا سیکھنا' },
      { value: 'religious_studies', label: 'دینی تعلیم میں آگے بڑھنا' },
      { value: 'personal_interest', label: 'ذاتی دلچسپی' },
    ],
  },
];

export function createInitialOnboardingState(): OnboardingState {
  return {
    step: 'splash',
    language: null,
    questionIndex: 0,
    profile: {
      name: '',
      age: '',
      education: null,
      profession: null,
      reason: null,
      dailyMinutes: null,
    },
  };
}

export function getCurrentQuestion(
  state: OnboardingState,
): OnboardingQuestion | null {
  if (state.step !== 'questions') {
    return null;
  }
  return ONBOARDING_QUESTIONS[state.questionIndex] ?? null;
}

function answerValue(state: OnboardingState, question: OnboardingQuestion) {
  switch (question.id) {
    case 'name':
      return state.profile.name;
    case 'age':
      return state.profile.age;
    case 'education':
      return state.profile.education;
    case 'profession':
      return state.profile.profession;
    case 'reason':
      return state.profile.reason;
  }
}

export function isCurrentQuestionAnswered(state: OnboardingState): boolean {
  const question = getCurrentQuestion(state);
  if (!question) {
    return false;
  }
  if (question.kind === 'choice') {
    return answerValue(state, question) != null;
  }
  return String(answerValue(state, question) ?? '').trim().length > 0;
}

export function isLanguageSelected(state: OnboardingState): boolean {
  return state.language === 'urdu';
}

function applyAnswer(
  state: OnboardingState,
  question: OnboardingQuestion,
  value: string,
): OnboardingProfile {
  switch (question.id) {
    case 'name':
      return { ...state.profile, name: value };
    case 'age':
      return { ...state.profile, age: value };
    case 'education':
      return { ...state.profile, education: value };
    case 'profession':
      return { ...state.profile, profession: value };
    case 'reason':
      return { ...state.profile, reason: value };
  }
}

export type OnboardingAction =
  | { type: 'SPLASH_DONE' }
  | { type: 'SELECT_LANGUAGE'; language: LanguageChoice }
  | { type: 'CONTINUE' }
  | { type: 'BACK' }
  | { type: 'SET_ANSWER'; value: string }
  | { type: 'SET_DAILY_MINUTES'; minutes: number };

export function onboardingReducer(
  state: OnboardingState,
  action: OnboardingAction,
): OnboardingState {
  switch (action.type) {
    case 'SPLASH_DONE': {
      if (state.step !== 'splash') {
        return state;
      }
      return { ...state, step: 'language' };
    }

    case 'SELECT_LANGUAGE': {
      if (state.step !== 'language' || action.language !== 'urdu') {
        return state;
      }
      return { ...state, language: action.language };
    }

    case 'CONTINUE': {
      if (state.step === 'language') {
        if (!isLanguageSelected(state)) {
          return state;
        }
        return { ...state, step: 'ustad' };
      }

      if (state.step === 'ustad') {
        return { ...state, step: 'questions', questionIndex: 0 };
      }

      if (state.step === 'questions') {
        if (!isCurrentQuestionAnswered(state)) {
          return state;
        }
        if (state.questionIndex >= ONBOARDING_QUESTIONS.length - 1) {
          return { ...state, step: 'plan' };
        }
        return { ...state, questionIndex: state.questionIndex + 1 };
      }

      if (state.step === 'plan') {
        if (state.profile.dailyMinutes == null) {
          return state;
        }
        return { ...state, step: 'dua' };
      }

      if (state.step === 'dua') {
        return { ...state, step: 'roadmap' };
      }

      return state;
    }

    case 'BACK': {
      if (state.step === 'ustad') {
        return { ...state, step: 'language' };
      }
      if (state.step === 'questions') {
        if (state.questionIndex > 0) {
          return { ...state, questionIndex: state.questionIndex - 1 };
        }
        return { ...state, step: 'ustad' };
      }
      if (state.step === 'plan') {
        return {
          ...state,
          step: 'questions',
          questionIndex: ONBOARDING_QUESTIONS.length - 1,
        };
      }
      if (state.step === 'roadmap') {
        return { ...state, step: 'dua' };
      }
      return state;
    }

    case 'SET_ANSWER': {
      if (state.step !== 'questions') {
        return state;
      }
      const question = getCurrentQuestion(state);
      if (!question) {
        return state;
      }
      return {
        ...state,
        profile: applyAnswer(state, question, action.value),
      };
    }

    case 'SET_DAILY_MINUTES': {
      if (state.step !== 'plan') {
        return state;
      }
      return {
        ...state,
        profile: { ...state.profile, dailyMinutes: action.minutes },
      };
    }

    default:
      return state;
  }
}

export function onboardingProgress(state: OnboardingState): {
  index: number;
  total: number;
} {
  const total = 10;
  let index = 0;
  if (state.step === 'language') {
    index = 0;
  } else if (state.step === 'ustad') {
    index = 1;
  } else if (state.step === 'questions') {
    index = 2 + state.questionIndex;
  } else if (state.step === 'plan') {
    index = 7;
  } else if (state.step === 'dua') {
    index = 8;
  } else if (state.step === 'roadmap') {
    index = 9;
  }
  return { index, total };
}

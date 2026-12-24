import { ONBOARDING_QUESTIONS } from './content';
import type {
  OnboardingAction,
  OnboardingProfile,
  OnboardingQuestion,
  OnboardingState,
} from './types';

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

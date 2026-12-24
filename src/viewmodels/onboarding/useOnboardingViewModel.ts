import { useEffect, useReducer } from 'react';
import {
  DAILY_MINUTE_OPTIONS,
  EFFORT_TIERS,
  JOURNEY_STAGES,
  ONBOARDING_QUESTIONS,
  createInitialOnboardingState,
  getCurrentQuestion,
  getEffortTier,
  isCurrentQuestionAnswered,
  isLanguageSelected,
  onboardingProgress,
  onboardingReducer,
  type LanguageChoice,
  type OnboardingProfile,
} from '../../models/onboarding';
import { toUrduDigits } from '../../shared/utils/numerals';

export function useOnboardingViewModel(
  onComplete: (profile: OnboardingProfile) => void,
) {
  const [state, dispatch] = useReducer(
    onboardingReducer,
    undefined,
    createInitialOnboardingState,
  );

  useEffect(() => {
    if (state.step !== 'splash') {
      return;
    }
    const timer = setTimeout(() => dispatch({ type: 'SPLASH_DONE' }), 1900);
    return () => clearTimeout(timer);
  }, [state.step]);

  const progress = onboardingProgress(state);
  const currentQuestion = getCurrentQuestion(state);
  const answered = isCurrentQuestionAnswered(state);
  const stepLabel = `قدم ${toUrduDigits(progress.index + 1)} از ${toUrduDigits(
    progress.total,
  )}`;
  const progressValue =
    progress.total > 1 ? progress.index / (progress.total - 1) : 0;

  const textAnswer =
    currentQuestion?.id === 'name'
      ? state.profile.name
      : currentQuestion?.id === 'age'
      ? state.profile.age
      : '';

  const selectedAnswer =
    currentQuestion?.id === 'education'
      ? state.profile.education
      : currentQuestion?.id === 'profession'
      ? state.profile.profession
      : currentQuestion?.id === 'reason'
      ? state.profile.reason
      : null;

  const dailyPlanOptions = DAILY_MINUTE_OPTIONS.map(minutes => ({
    value: String(minutes),
    label: `${toUrduDigits(minutes)} منٹ`,
    minutes,
  }));

  return {
    state,
    profile: state.profile,
    currentQuestion,
    isQuestionAnswered: answered,
    isLastQuestion: state.questionIndex >= ONBOARDING_QUESTIONS.length - 1,
    isLanguageSelected: isLanguageSelected(state),
    textAnswer,
    selectedAnswer,
    dailyPlanOptions,
    journeyStages: JOURNEY_STAGES,
    effortTiers: EFFORT_TIERS,
    activeEffortTier: getEffortTier(state.profile.dailyMinutes),
    stepLabel,
    progressValue,
    actions: {
      selectLanguage: (language: LanguageChoice) =>
        dispatch({ type: 'SELECT_LANGUAGE', language }),
      continue: () => dispatch({ type: 'CONTINUE' }),
      back: () => dispatch({ type: 'BACK' }),
      setAnswer: (value: string) => dispatch({ type: 'SET_ANSWER', value }),
      setDailyMinutes: (minutes: number) =>
        dispatch({ type: 'SET_DAILY_MINUTES', minutes }),
      complete: () => onComplete(state.profile),
    },
  };
}

export type OnboardingViewModel = ReturnType<typeof useOnboardingViewModel>;

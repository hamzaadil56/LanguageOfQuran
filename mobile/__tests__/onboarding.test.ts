import {
  createInitialOnboardingState,
  isCurrentQuestionAnswered,
  onboardingProgress,
  onboardingReducer,
} from '../src/models/onboarding';

function advance(
  state = createInitialOnboardingState(),
  actions: Parameters<typeof onboardingReducer>[1][],
) {
  return actions.reduce(onboardingReducer, state);
}

test('starts on the splash screen', () => {
  const state = createInitialOnboardingState();
  expect(state.step).toBe('splash');
  expect(state.language).toBeNull();
  expect(state.questionIndex).toBe(0);
});

test('only Urdu can be selected for now', () => {
  const atLanguage = onboardingReducer(createInitialOnboardingState(), {
    type: 'SPLASH_DONE',
  });
  const urdu = onboardingReducer(atLanguage, {
    type: 'SELECT_LANGUAGE',
    language: 'urdu',
  });
  expect(urdu.language).toBe('urdu');

  const english = onboardingReducer(atLanguage, {
    type: 'SELECT_LANGUAGE',
    language: 'english',
  });
  expect(english.language).toBeNull();
});

test('language step requires Urdu before continuing', () => {
  const blocked = advance(createInitialOnboardingState(), [
    { type: 'SPLASH_DONE' },
    { type: 'CONTINUE' },
  ]);
  expect(blocked.step).toBe('language');

  const advanced = advance(createInitialOnboardingState(), [
    { type: 'SPLASH_DONE' },
    { type: 'SELECT_LANGUAGE', language: 'urdu' },
    { type: 'CONTINUE' },
  ]);
  expect(advanced.step).toBe('ustad');
});

test('answers are required before advancing through questions', () => {
  const atFirstQuestion = advance(createInitialOnboardingState(), [
    { type: 'SPLASH_DONE' },
    { type: 'SELECT_LANGUAGE', language: 'urdu' },
    { type: 'CONTINUE' },
    { type: 'CONTINUE' },
  ]);
  expect(atFirstQuestion.step).toBe('questions');
  expect(isCurrentQuestionAnswered(atFirstQuestion)).toBe(false);

  const unanswered = advance(atFirstQuestion, [{ type: 'CONTINUE' }]);
  expect(unanswered.questionIndex).toBe(0);

  const answered = advance(atFirstQuestion, [
    { type: 'SET_ANSWER', value: 'علی' },
  ]);
  expect(isCurrentQuestionAnswered(answered)).toBe(true);
});

test('finishes questions and stores the daily plan', () => {
  const atPlan = advance(createInitialOnboardingState(), [
    { type: 'SPLASH_DONE' },
    { type: 'SELECT_LANGUAGE', language: 'urdu' },
    { type: 'CONTINUE' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'علی' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: '25' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'graduate' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'student' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'understand_quran' },
    { type: 'CONTINUE' },
  ]);
  expect(atPlan.step).toBe('plan');

  const withPlan = advance(atPlan, [
    { type: 'SET_DAILY_MINUTES', minutes: 15 },
  ]);
  expect(withPlan.profile.dailyMinutes).toBe(15);

  const atDua = advance(withPlan, [{ type: 'CONTINUE' }]);
  expect(atDua.step).toBe('dua');

  const afterDua = advance(atDua, [{ type: 'CONTINUE' }]);
  expect(afterDua.step).toBe('dua');
});

test('reports progress across the onboarding steps', () => {
  const state = createInitialOnboardingState();
  expect(onboardingProgress(state)).toEqual({ index: 0, total: 9 });

  const atPlan = advance(state, [
    { type: 'SPLASH_DONE' },
    { type: 'SELECT_LANGUAGE', language: 'urdu' },
    { type: 'CONTINUE' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'علی' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: '25' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'graduate' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'student' },
    { type: 'CONTINUE' },
    { type: 'SET_ANSWER', value: 'understand_quran' },
    { type: 'CONTINUE' },
    { type: 'SET_DAILY_MINUTES', minutes: 15 },
  ]);
  expect(onboardingProgress(atPlan)).toEqual({ index: 7, total: 9 });

  const atDua = advance(atPlan, [{ type: 'CONTINUE' }]);
  expect(onboardingProgress(atDua)).toEqual({ index: 8, total: 9 });
});

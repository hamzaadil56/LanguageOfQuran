export type LanguageChoice = 'urdu' | 'english';

export type OnboardingStep =
  | 'splash'
  | 'language'
  | 'ustad'
  | 'questions'
  | 'plan'
  | 'dua';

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

export type OnboardingAction =
  | { type: 'SPLASH_DONE' }
  | { type: 'SELECT_LANGUAGE'; language: LanguageChoice }
  | { type: 'CONTINUE' }
  | { type: 'BACK' }
  | { type: 'SET_ANSWER'; value: string }
  | { type: 'SET_DAILY_MINUTES'; minutes: number };

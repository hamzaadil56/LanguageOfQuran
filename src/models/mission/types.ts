export type MissionPhase = 'concept' | 'assessment' | 'result';

export type StationKind = 'concept' | 'assessment';
export type StationStatus = 'locked' | 'available' | 'completed';
export type LessonViewId = 'letter_grid' | 'harakat_cards' | 'gate';
export type DisplayType = 'letter_grid' | 'harakat_cards';
export type AudioKey =
  | 'letter-01'
  | 'letter-02'
  | 'letter-03'
  | 'letter-04'
  | 'letter-05'
  | 'letter-06'
  | 'letter-07'
  | 'letter-08'
  | 'letter-09'
  | 'letter-10'
  | 'letter-11'
  | 'letter-12'
  | 'letter-13'
  | 'letter-14'
  | 'letter-15'
  | 'letter-16'
  | 'letter-17'
  | 'letter-18'
  | 'letter-19'
  | 'letter-20'
  | 'letter-21'
  | 'letter-22'
  | 'letter-23'
  | 'letter-24'
  | 'letter-25'
  | 'letter-26'
  | 'letter-27'
  | 'letter-28'
  | 'haraka-01'
  | 'haraka-02'
  | 'haraka-03';

export interface LetterCard {
  glyph: string;
  name: string;
  audioKey: Extract<AudioKey, `letter-${string}`>;
}

export interface HarakaCard {
  form: string;
  urduName: string;
  arabicName: string;
  adjective: string;
  rule: string;
  audioKey: Extract<AudioKey, `haraka-${string}`>;
}

export type DisplayDefinition =
  | {
      type: 'letter_grid';
      caption: string;
      letters: LetterCard[];
    }
  | {
      type: 'harakat_cards';
      caption: string;
      items: HarakaCard[];
    };

export interface GateOption {
  id: string;
  label: string;
  variant: 'glyph' | 'text';
}

export interface GateQuestion {
  id: string;
  concept: string;
  prompt: string;
  display?: string;
  audioKey?: AudioKey;
  options: GateOption[];
  correctOptionId: string;
  explanation: string;
}

interface StationBase {
  id: string;
  viewId: LessonViewId;
  eyebrow: string;
  title: string;
  body: string;
  xp: number;
}

export interface ConceptStationDefinition extends StationBase {
  kind: 'concept';
  display: DisplayDefinition;
  practice: GateQuestion[];
  cta: string;
}

export interface AssessmentStationDefinition extends StationBase {
  kind: 'assessment';
  passThreshold: number;
  questions: GateQuestion[];
}

export type MissionStationDefinition =
  | ConceptStationDefinition
  | AssessmentStationDefinition;

export interface MissionDefinition {
  schemaVersion: 1;
  id: string;
  contentVersion: number;
  blueprintId: 'mission_flow_v1';
  title: string;
  subtitle: string;
  objective: string;
  stations: MissionStationDefinition[];
}

export interface GateAnswer {
  questionId: string;
  optionId: string;
  correct: boolean;
}

export interface GateFeedback {
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

export interface GateState {
  questionIndex: number;
  selectedOptionId: string | null;
  answers: GateAnswer[];
  feedback: GateFeedback | null;
  showRemediation: boolean;
  passed: boolean;
  attempt: number;
  missedConcepts: string[];
}

export interface MissionState {
  phase: MissionPhase;
  activeStationIndex: number;
  stationStatuses: Record<string, StationStatus>;
  xp: number;
  gate: GateState;
}

export type MissionAction =
  | { type: 'COMPLETE_CONCEPT' }
  | { type: 'SELECT_GATE_OPTION'; optionId: string }
  | { type: 'SUBMIT_GATE_ANSWER' }
  | { type: 'NEXT_GATE_STEP' }
  | { type: 'RETRY_GATE' }
  | { type: 'RESET' };

export type MissionPhase = 'map' | 'concept' | 'assessment' | 'result';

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
  accent: string;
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
  | { type: 'OPEN_STATION'; stationIndex: number }
  | { type: 'EXIT_STATION' }
  | { type: 'COMPLETE_CONCEPT' }
  | { type: 'SELECT_GATE_OPTION'; optionId: string }
  | { type: 'SUBMIT_GATE_ANSWER' }
  | { type: 'NEXT_GATE_STEP' }
  | { type: 'RETRY_GATE' }
  | { type: 'RESET' };

export function createInitialGateState(attempt = 1): GateState {
  return {
    questionIndex: 0,
    selectedOptionId: null,
    answers: [],
    feedback: null,
    showRemediation: false,
    passed: false,
    attempt,
    missedConcepts: [],
  };
}

export function createInitialMissionState(
  mission: MissionDefinition,
): MissionState {
  return {
    phase: 'map',
    activeStationIndex: 0,
    stationStatuses: Object.fromEntries(
      mission.stations.map((station, index) => [
        station.id,
        index === 0 ? ('available' as const) : ('locked' as const),
      ]),
    ),
    xp: 0,
    gate: createInitialGateState(),
  };
}

function getAssessmentStation(
  mission: MissionDefinition,
  state: MissionState,
): AssessmentStationDefinition | null {
  const station = mission.stations[state.activeStationIndex];
  return station?.kind === 'assessment' ? station : null;
}

function markCompleted(
  statuses: Record<string, StationStatus>,
  stationId: string,
): Record<string, StationStatus> {
  return { ...statuses, [stationId]: 'completed' };
}

function failGate(
  state: MissionState,
  station: AssessmentStationDefinition,
): MissionState {
  const correctCount = state.gate.answers.filter(
    answer => answer.correct,
  ).length;
  const passed =
    correctCount / station.questions.length >= station.passThreshold;

  if (passed) {
    return {
      ...state,
      phase: 'result',
      xp: state.xp + station.xp,
      stationStatuses: markCompleted(state.stationStatuses, station.id),
      gate: {
        ...state.gate,
        passed: true,
        showRemediation: false,
      },
    };
  }

  const missedConcepts = Array.from(
    new Set(
      state.gate.answers
        .filter(answer => !answer.correct)
        .map(answer => {
          const question = station.questions.find(
            item => item.id === answer.questionId,
          );
          return question?.concept ?? station.title;
        }),
    ),
  );

  return {
    ...state,
    gate: {
      ...state.gate,
      passed: false,
      showRemediation: true,
      missedConcepts,
    },
  };
}

export function missionReducer(
  state: MissionState,
  action: MissionAction,
  mission: MissionDefinition,
): MissionState {
  switch (action.type) {
    case 'OPEN_STATION': {
      if (
        state.phase !== 'map' ||
        action.stationIndex !== state.activeStationIndex
      ) {
        return state;
      }

      const station = mission.stations[action.stationIndex];
      const status = station ? state.stationStatuses[station.id] : undefined;
      if (!station || status !== 'available') {
        return state;
      }

      return {
        ...state,
        phase: station.kind === 'assessment' ? 'assessment' : 'concept',
        activeStationIndex: action.stationIndex,
      };
    }

    case 'EXIT_STATION': {
      if (state.phase !== 'concept' && state.phase !== 'assessment') {
        return state;
      }
      return { ...state, phase: 'map' };
    }

    case 'COMPLETE_CONCEPT': {
      const station = mission.stations[state.activeStationIndex];
      if (state.phase !== 'concept' || !station || station.kind !== 'concept') {
        return state;
      }

      const stationStatuses = markCompleted(state.stationStatuses, station.id);
      const nextIndex = state.activeStationIndex + 1;
      const nextStation = mission.stations[nextIndex];

      if (!nextStation) {
        return {
          ...state,
          phase: 'result',
          xp: state.xp + station.xp,
          stationStatuses,
        };
      }

      return {
        ...state,
        phase: 'map',
        activeStationIndex: nextIndex,
        xp: state.xp + station.xp,
        stationStatuses: {
          ...stationStatuses,
          [nextStation.id]: 'available',
        },
      };
    }

    case 'SELECT_GATE_OPTION': {
      if (
        state.phase !== 'assessment' ||
        state.gate.feedback ||
        state.gate.showRemediation
      ) {
        return state;
      }

      return {
        ...state,
        gate: { ...state.gate, selectedOptionId: action.optionId },
      };
    }

    case 'SUBMIT_GATE_ANSWER': {
      const station = getAssessmentStation(mission, state);
      const selectedOptionId = state.gate.selectedOptionId;
      if (
        state.phase !== 'assessment' ||
        !station ||
        !selectedOptionId ||
        state.gate.feedback ||
        state.gate.showRemediation
      ) {
        return state;
      }

      const question = station.questions[state.gate.questionIndex];
      if (!question) {
        return state;
      }

      const correct = selectedOptionId === question.correctOptionId;
      return {
        ...state,
        gate: {
          ...state.gate,
          answers: [
            ...state.gate.answers,
            { questionId: question.id, optionId: selectedOptionId, correct },
          ],
          feedback: {
            correct,
            correctOptionId: question.correctOptionId,
            explanation: question.explanation,
          },
        },
      };
    }

    case 'NEXT_GATE_STEP': {
      const station = getAssessmentStation(mission, state);
      if (state.phase !== 'assessment' || !station || !state.gate.feedback) {
        return state;
      }

      if (state.gate.questionIndex >= station.questions.length - 1) {
        return failGate(state, station);
      }

      return {
        ...state,
        gate: {
          ...state.gate,
          questionIndex: state.gate.questionIndex + 1,
          selectedOptionId: null,
          feedback: null,
        },
      };
    }

    case 'RETRY_GATE': {
      if (
        state.phase !== 'assessment' ||
        !state.gate.showRemediation ||
        state.gate.passed
      ) {
        return state;
      }

      return {
        ...state,
        gate: createInitialGateState(state.gate.attempt + 1),
      };
    }

    case 'RESET':
      return createInitialMissionState(mission);

    default:
      return state;
  }
}

export function getCurrentGateQuestion(
  mission: MissionDefinition,
  state: MissionState,
): GateQuestion | null {
  const station = getAssessmentStation(mission, state);
  return station?.questions[state.gate.questionIndex] ?? null;
}

export function getGateScore(state: MissionState): {
  correct: number;
  total: number;
  percentage: number;
} {
  const correct = state.gate.answers.filter(answer => answer.correct).length;
  const total = state.gate.answers.length;
  return {
    correct,
    total,
    percentage: total === 0 ? 0 : Math.round((correct / total) * 100),
  };
}

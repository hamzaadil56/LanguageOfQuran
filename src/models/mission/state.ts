import type {
  AssessmentStationDefinition,
  GateState,
  MissionAction,
  MissionDefinition,
  MissionState,
  StationStatus,
} from './types';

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
  const firstStation = mission.stations[0];
  return {
    phase: firstStation?.kind === 'assessment' ? 'assessment' : 'concept',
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
        phase: nextStation.kind === 'assessment' ? 'assessment' : 'concept',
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

import type {
  AssessmentStationDefinition,
  GateQuestion,
  MissionDefinition,
  MissionState,
} from './types';

function getAssessmentStation(
  mission: MissionDefinition,
  state: MissionState,
): AssessmentStationDefinition | null {
  const station = mission.stations[state.activeStationIndex];
  return station?.kind === 'assessment' ? station : null;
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

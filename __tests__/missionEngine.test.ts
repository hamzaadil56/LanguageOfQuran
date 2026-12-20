import { HURUF_AL_HIJJA_MISSION as mission } from '../src/content/missionCatalog';
import {
  createInitialMissionState,
  getCurrentGateQuestion,
  getGateScore,
  missionReducer,
  type MissionAction,
  type MissionState,
} from '../src/domain/mission';

function apply(state: MissionState, action: MissionAction): MissionState {
  return missionReducer(state, action, mission);
}

function reachGate(): MissionState {
  let state = apply(createInitialMissionState(mission), {
    type: 'OPEN_STATION',
    stationIndex: 0,
  });
  state = apply(state, { type: 'COMPLETE_CONCEPT' });
  state = apply(state, { type: 'OPEN_STATION', stationIndex: 1 });
  state = apply(state, { type: 'COMPLETE_CONCEPT' });
  return apply(state, { type: 'OPEN_STATION', stationIndex: 2 });
}

function answerAllQuestions(
  initial: MissionState,
  correctness: boolean[],
): MissionState {
  let state = initial;
  const station = mission.stations[state.activeStationIndex];

  if (station.kind !== 'assessment') {
    throw new Error('Expected the learner to be at the assessment station');
  }

  correctness.forEach((shouldBeCorrect, index) => {
    const question = station.questions[index];
    const option = question.options.find(
      candidate =>
        (candidate.id === question.correctOptionId) === shouldBeCorrect,
    );

    if (!option) {
      throw new Error(`No matching option for question ${question.id}`);
    }

    state = apply(state, {
      type: 'SELECT_GATE_OPTION',
      optionId: option.id,
    });
    state = apply(state, { type: 'SUBMIT_GATE_ANSWER' });
    state = apply(state, { type: 'NEXT_GATE_STEP' });
  });

  return state;
}

describe('Huruf al-Hijja mission content', () => {
  test('is loaded as a valid versioned discovery-trail definition', () => {
    expect(mission.schemaVersion).toBe(1);
    expect(mission.blueprintId).toBe('mission_flow_v1');
    expect(mission.stations.map(station => station.kind)).toEqual([
      'concept',
      'concept',
      'assessment',
    ]);
  });

  test('teaches all 28 unique letters and the three basic harakat', () => {
    const [huruf, harakat, gate] = mission.stations;
    expect(huruf.kind).toBe('concept');
    expect(harakat.kind).toBe('concept');
    expect(gate.kind).toBe('assessment');

    if (
      huruf.kind !== 'concept' ||
      harakat.kind !== 'concept' ||
      gate.kind !== 'assessment'
    ) {
      return;
    }

    expect(huruf.display.type).toBe('letter_grid');
    expect(harakat.display.type).toBe('harakat_cards');

    if (
      huruf.display.type !== 'letter_grid' ||
      harakat.display.type !== 'harakat_cards'
    ) {
      return;
    }

    expect(huruf.display.letters).toHaveLength(28);
    expect(
      new Set(huruf.display.letters.map(letter => letter.glyph)).size,
    ).toBe(28);
    expect(harakat.display.items.map(item => item.urduName)).toEqual([
      'زبر',
      'زیر',
      'پیش',
    ]);
    expect(harakat.display.items.map(item => item.adjective)).toEqual([
      'مَفْتُوح',
      'مَكْسُور',
      'مَضْمُوم',
    ]);
    expect(huruf.practice).toHaveLength(2);
    expect(harakat.practice).toHaveLength(2);
    expect(
      [...huruf.practice, ...harakat.practice].every(question =>
        question.options.some(
          option => option.id === question.correctOptionId,
        ),
      ),
    ).toBe(true);
    expect(gate.passThreshold).toBe(0.8);
    expect(gate.questions).toHaveLength(5);
  });

  test('every gate question has three options and one valid answer', () => {
    const gate = mission.stations[2];
    if (gate.kind !== 'assessment') {
      throw new Error('Expected an assessment station');
    }

    gate.questions.forEach(question => {
      expect(question.options).toHaveLength(3);
      expect(
        question.options.some(option => option.id === question.correctOptionId),
      ).toBe(true);
    });
  });
});

describe('mission runtime state machine', () => {
  test('starts on the journey map with the first topic available', () => {
    let state = createInitialMissionState(mission);
    expect(state.phase).toBe('map');
    expect(state.stationStatuses).toEqual({
      huruf: 'available',
      harakat: 'locked',
      gate: 'locked',
    });
    expect(apply(state, { type: 'OPEN_STATION', stationIndex: 1 })).toEqual(
      state,
    );

    state = apply(state, { type: 'OPEN_STATION', stationIndex: 0 });
    expect(state.phase).toBe('concept');
    expect(apply(state, { type: 'EXIT_STATION' }).phase).toBe('map');
  });

  test('completes concepts, awards XP, and unlocks the next station', () => {
    let state = apply(createInitialMissionState(mission), {
      type: 'OPEN_STATION',
      stationIndex: 0,
    });
    state = apply(state, { type: 'COMPLETE_CONCEPT' });

    expect(state.phase).toBe('map');
    expect(state.activeStationIndex).toBe(1);
    expect(state.stationStatuses.huruf).toBe('completed');
    expect(state.stationStatuses.harakat).toBe('available');
    expect(state.xp).toBe(10);

    state = apply(state, { type: 'OPEN_STATION', stationIndex: 1 });
    state = apply(state, { type: 'COMPLETE_CONCEPT' });

    expect(state.phase).toBe('map');
    expect(state.activeStationIndex).toBe(2);
    expect(state.stationStatuses.harakat).toBe('completed');
    expect(state.stationStatuses.gate).toBe('available');
    expect(state.xp).toBe(20);
  });

  test('submits gate answers once and shows feedback before advancing', () => {
    let state = reachGate();
    expect(state.phase).toBe('assessment');

    const question = getCurrentGateQuestion(mission, state);
    expect(question).not.toBeNull();

    state = apply(state, {
      type: 'SELECT_GATE_OPTION',
      optionId: question!.correctOptionId,
    });
    state = apply(state, { type: 'SUBMIT_GATE_ANSWER' });

    expect(state.gate.feedback?.correct).toBe(true);
    expect(state.gate.answers).toHaveLength(1);
    expect(getGateScore(state)).toEqual({
      correct: 1,
      total: 1,
      percentage: 100,
    });

    const lockedSelection = apply(state, {
      type: 'SELECT_GATE_OPTION',
      optionId: question!.options[0].id,
    });
    expect(lockedSelection).toEqual(state);
  });

  test('passes the gate at 80 percent and unlocks the result', () => {
    let state = reachGate();
    state = answerAllQuestions(state, [true, true, false, true, true]);

    expect(state.phase).toBe('result');
    expect(state.gate.passed).toBe(true);
    expect(state.gate.showRemediation).toBe(false);
    expect(state.stationStatuses.gate).toBe('completed');
    expect(state.xp).toBe(45);
    expect(getGateScore(state)).toMatchObject({ correct: 4, total: 5 });
  });

  test('fails below 80 percent, records remediation, and resets on retry', () => {
    let state = reachGate();
    state = answerAllQuestions(state, [true, false, true, false, false]);

    expect(state.phase).toBe('assessment');
    expect(state.gate.passed).toBe(false);
    expect(state.gate.showRemediation).toBe(true);
    expect(state.gate.missedConcepts.length).toBeGreaterThan(0);
    expect(state.stationStatuses.gate).not.toBe('completed');
    expect(state.xp).toBe(20);

    state = apply(state, { type: 'RETRY_GATE' });
    expect(state.gate).toMatchObject({
      questionIndex: 0,
      selectedOptionId: null,
      answers: [],
      feedback: null,
      showRemediation: false,
      attempt: 2,
    });
  });

  test('reset returns the whole mission to its initial state', () => {
    const completed = answerAllQuestions(reachGate(), [
      true,
      true,
      true,
      true,
      true,
    ]);
    const reset = apply(completed, { type: 'RESET' });
    expect(reset).toEqual(createInitialMissionState(mission));
  });
});

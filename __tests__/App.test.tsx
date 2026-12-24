import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({
    currentTime: 0,
    play: jest.fn(),
    replace: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
  }),
}));

jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
}));

jest.mock('../src/shared/theme/fonts', () => ({
  LOQ_FONT_ASSETS: {},
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

import App from '../App';
import { HURUF_AL_HIJJA_MISSION } from '../src/data/missionCatalog';
import type { ConceptStationDefinition } from '../src/models/mission';

type Renderer = ReactTestRenderer.ReactTestRenderer;

let activeTree: Renderer | undefined;

afterEach(() => {
  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });
  activeTree = undefined;
});

async function renderApp(): Promise<Renderer> {
  await ReactTestRenderer.act(() => {
    activeTree = ReactTestRenderer.create(<App />);
  });
  return activeTree!;
}

function press(tree: Renderer, testID: string) {
  ReactTestRenderer.act(() => {
    tree.root.findByProps({ testID }).props.onPress();
  });
}

function type(tree: Renderer, testID: string, value: string) {
  ReactTestRenderer.act(() => {
    tree.root.findByProps({ testID }).props.onChangeText(value);
  });
}

function advanceSplash() {
  ReactTestRenderer.act(() => {
    jest.advanceTimersByTime(2000);
  });
}

function completeOnboarding(tree: Renderer) {
  advanceSplash();

  press(tree, 'language-option-urdu');
  press(tree, 'language-continue-button');
  press(tree, 'ustad-continue-button');

  type(tree, 'question-input', 'علی');
  press(tree, 'question-continue-button');

  type(tree, 'question-input', '25');
  press(tree, 'question-continue-button');

  press(tree, 'question-option-graduate');
  press(tree, 'question-continue-button');

  press(tree, 'question-option-student');
  press(tree, 'question-continue-button');

  press(tree, 'question-option-understand_quran');
  press(tree, 'question-continue-button');

  press(tree, 'plan-option-15');
  press(tree, 'plan-continue-button');
  press(tree, 'dua-continue-button');
  press(tree, 'roadmap-start-button');
}

function completeConceptLesson(
  tree: Renderer,
  station: ConceptStationDefinition,
) {
  press(tree, 'topic-next-button');
  press(tree, 'topic-next-button');

  station.practice.forEach(question => {
    press(tree, `gate-option-${question.correctOptionId}`);
    press(tree, 'topic-next-button');
    press(tree, 'topic-next-button');
  });
}

function completeHurufMission(tree: Renderer) {
  const [huruf, harakat, gate] = HURUF_AL_HIJJA_MISSION.stations;
  if (
    huruf.kind !== 'concept' ||
    harakat.kind !== 'concept' ||
    gate.kind !== 'assessment'
  ) {
    throw new Error('Unexpected Huruf al-Hijja mission structure');
  }

  completeConceptLesson(tree, huruf);
  completeConceptLesson(tree, harakat);

  gate.questions.forEach(question => {
    press(tree, `gate-option-${question.correctOptionId}`);
    press(tree, 'gate-submit-button');
    press(tree, 'gate-next-button');
  });
}

test('shows the splash screen on first launch', async () => {
  const tree = await renderApp();

  expect(tree.root.findByProps({ testID: 'splash-screen' })).toBeTruthy();
});

test('advances from splash to language selection with English blocked', async () => {
  jest.useFakeTimers();
  const tree = await renderApp();

  advanceSplash();

  expect(
    tree.root.findByProps({ testID: 'language-option-urdu' }),
  ).toBeTruthy();
  const english = tree.root.findByProps({
    testID: 'language-option-english',
  });
  expect(english.props.accessibilityState.disabled).toBe(true);

  jest.useRealTimers();
});

test('completes onboarding and lands on the course world map', async () => {
  jest.useFakeTimers();
  const tree = await renderApp();

  advanceSplash();
  press(tree, 'language-option-urdu');
  press(tree, 'language-continue-button');
  press(tree, 'ustad-continue-button');
  type(tree, 'question-input', 'علی');
  press(tree, 'question-continue-button');
  type(tree, 'question-input', '25');
  press(tree, 'question-continue-button');
  press(tree, 'question-option-graduate');
  press(tree, 'question-continue-button');
  press(tree, 'question-option-student');
  press(tree, 'question-continue-button');
  press(tree, 'question-option-understand_quran');
  press(tree, 'question-continue-button');
  press(tree, 'plan-option-15');
  press(tree, 'plan-continue-button');

  expect(tree.root.findByProps({ testID: 'dua-screen' })).toBeTruthy();

  press(tree, 'dua-continue-button');
  expect(
    tree.root.findByProps({ testID: 'journey-roadmap-screen' }),
  ).toBeTruthy();

  press(tree, 'roadmap-start-button');

  expect(tree.root.findByProps({ testID: 'course-map-screen' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'lesson-action-dock' })).toBeTruthy();
  expect(
    tree.root.findByProps({
      testID: 'course-path-step-huruf-al-hijja-mission-huruf',
    }),
  ).toBeTruthy();
  const pathStepIds = new Set(
    tree.root
      .findAll(
        node => node.props.testID?.startsWith('course-path-step-') === true,
      )
      .map(node => node.props.testID),
  );
  expect(pathStepIds.size).toBe(6);
  expect(
    tree.root.findByProps({ testID: 'start-next-mission-button' }),
  ).toBeTruthy();

  press(tree, 'start-next-mission-button');

  expect(tree.root.findByProps({ testID: 'intro-audio-button' })).toBeTruthy();
  expect(tree.root.findAllByProps({ children: 'آپ کا سفر' })).toHaveLength(0);

  press(tree, 'exit-station-button');
  expect(tree.root.findByProps({ testID: 'course-map-screen' })).toBeTruthy();

  jest.useRealTimers();
});

test('flows from the first concept directly into the next concept', async () => {
  jest.useFakeTimers();
  const tree = await renderApp();
  completeOnboarding(tree);

  press(tree, 'start-next-mission-button');
  expect(tree.root.findByProps({ testID: 'intro-audio-button' })).toBeTruthy();

  press(tree, 'topic-next-button');
  press(tree, 'topic-next-button');

  const huruf = HURUF_AL_HIJJA_MISSION.stations[0];
  if (huruf.kind !== 'concept') {
    throw new Error('Expected the first station to be a concept lesson');
  }

  // The intro and explore steps have already been advanced above.
  huruf.practice.forEach(question => {
    press(tree, `gate-option-${question.correctOptionId}`);
    press(tree, 'topic-next-button');
    press(tree, 'topic-next-button');
  });

  expect(tree.root.findByProps({ testID: 'completion-toast' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'intro-audio-button' })).toBeTruthy();
  expect(
    tree.root.findAllByProps({ children: 'حرکات' }).length,
  ).toBeGreaterThan(0);

  jest.useRealTimers();
});

test('completes the mission gate and resets the mission from the result page', async () => {
  jest.useFakeTimers();
  const tree = await renderApp();
  completeOnboarding(tree);
  press(tree, 'start-next-mission-button');
  completeHurufMission(tree);

  expect(
    tree.root.findByProps({ testID: 'restart-mission-button' }),
  ).toBeTruthy();

  press(tree, 'restart-mission-button');
  expect(tree.root.findByProps({ testID: 'intro-audio-button' })).toBeTruthy();

  jest.useRealTimers();
});

test('returns a completed mission to the course map and updates progress', async () => {
  jest.useFakeTimers();
  const tree = await renderApp();
  completeOnboarding(tree);
  press(tree, 'start-next-mission-button');
  completeHurufMission(tree);

  press(tree, 'return-to-course-button');

  expect(tree.root.findByProps({ testID: 'course-map-screen' })).toBeTruthy();
  const completedStep = tree.root.findByProps({
    testID: 'course-path-step-huruf-al-hijja-mission-huruf',
  });
  expect(completedStep.props.accessibilityValue.text).toBe('completed');
  const nextStep = tree.root
    .findAllByProps({
      testID: 'course-path-step-huruf-shapes-mission-shape-match',
    })
    .find(node => node.props.accessibilityState);
  if (!nextStep) {
    throw new Error('Expected an interactive level node');
  }
  expect(nextStep.props.accessibilityState.disabled).toBe(true);
  expect(nextStep.props.accessibilityValue.text).toBe('available');
  expect(
    tree.root.findAllByProps({ children: 'شکلوں کا کھیل' }).length,
  ).toBeGreaterThan(0);
  const nextButton = tree.root.findByProps({
    testID: 'start-next-mission-button',
  });
  expect(nextButton.props.disabled).toBe(true);

  jest.useRealTimers();
});

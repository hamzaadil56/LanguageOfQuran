import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { notifyManager } from '@tanstack/react-query';

beforeAll(() => {
  notifyManager.setScheduler(callback => {
    Promise.resolve().then(callback);
  });
});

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
import {
  fetchCoursePath,
  launchLessonSession,
  submitLessonAttempt,
  requestLessonHint,
  fetchLessonSession,
} from '../src/shared/api/engineApi';
import { useAppStore } from '../src/stores/appStore';
import { useOnboardingStore } from '../src/stores/onboardingStore';
import { JOURNEY_PATH_FIXTURE } from './fixtures/journeyPath';

jest.mock('../src/shared/api/engineApi', () => ({
  fetchCoursePath: jest.fn(),
  launchLessonSession: jest.fn(),
  fetchLessonSession: jest.fn(),
  submitLessonAttempt: jest.fn(),
  requestLessonHint: jest.fn(),
}));
void submitLessonAttempt;
void requestLessonHint;
void fetchLessonSession;

const mockFetchCoursePath = fetchCoursePath as jest.MockedFunction<
  typeof fetchCoursePath
>;
const mockLaunchLessonSession = launchLessonSession as jest.MockedFunction<
  typeof launchLessonSession
>;

type Renderer = ReactTestRenderer.ReactTestRenderer;

let activeTree: Renderer | undefined;

beforeEach(() => {
  useAppStore.getState().reset();
  useOnboardingStore.getState().reset();
});

afterEach(() => {
  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });
  activeTree = undefined;
  jest.clearAllMocks();
});

async function renderApp(): Promise<Renderer> {
  await ReactTestRenderer.act(() => {
    activeTree = ReactTestRenderer.create(<App />);
  });
  return activeTree!;
}

async function flush() {
  await ReactTestRenderer.act(async () => {
    for (let i = 0; i < 10; i += 1) {
      await Promise.resolve();
    }
  });
}

function press(tree: Renderer, testID: string) {
  const target = tree.root
    .findAllByProps({ testID })
    .find(node => typeof node.props.onPress === 'function');
  if (!target) {
    throw new Error(`No pressable found for ${testID}`);
  }
  ReactTestRenderer.act(() => {
    target.props.onPress();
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
}

test('shows the splash screen on first launch', async () => {
  const tree = await renderApp();

  expect(tree.root.findByProps({ testID: 'splash-screen' })).toBeTruthy();
});

test('advances from splash to language selection with English blocked', async () => {
  jest.useFakeTimers();
  try {
    const tree = await renderApp();

    advanceSplash();

    expect(
      tree.root.findByProps({ testID: 'language-option-urdu' }),
    ).toBeTruthy();
    const english = tree.root.findByProps({
      testID: 'language-option-english',
    });
    expect(english.props.accessibilityState.disabled).toBe(true);
  } finally {
    jest.useRealTimers();
  }
});

test('completes onboarding and lands on the dynamic journey map', async () => {
  jest.useFakeTimers();
  try {
    mockFetchCoursePath.mockResolvedValue(JOURNEY_PATH_FIXTURE);
    const tree = await renderApp();

    completeOnboarding(tree);

    expect(
      tree.root.findAllByProps({ testID: 'journey-roadmap-screen' }),
    ).toHaveLength(0);
    expect(
      tree.root.findAllByProps({ testID: 'journey-map-loading' }).length +
        tree.root.findAllByProps({ testID: 'journey-map-screen' }).length,
    ).toBeGreaterThan(0);

    await flush();

    expect(
      tree.root.findByProps({ testID: 'journey-map-screen' }),
    ).toBeTruthy();
    expect(
      tree.root.findAllByProps({ testID: 'journey-roadmap-screen' }),
    ).toHaveLength(0);
    expect(
      tree.root.findAllByProps({ children: 'زبانِ قرآن' }).length,
    ).toBeGreaterThan(0);
    expect(tree.root.findByProps({ testID: 'topic-banner-t1' })).toBeTruthy();
    expect(tree.root.findByProps({ testID: 'journey-step-l2' })).toBeTruthy();
    const startButton = tree.root
      .findAllByProps({ testID: 'start-next-lesson-button' })
      .find(node => node.props.accessibilityState);
    if (!startButton) {
      throw new Error('Expected start button');
    }
    expect(startButton.props.accessibilityState.disabled).toBe(false);
  } finally {
    jest.useRealTimers();
  }
});

test('opening a lesson and returning refreshes the path', async () => {
  jest.useFakeTimers();
  try {
    mockFetchCoursePath.mockResolvedValue(JOURNEY_PATH_FIXTURE);
    mockLaunchLessonSession.mockReturnValue(new Promise(() => {}));
    const tree = await renderApp();

    completeOnboarding(tree);
    await flush();

    expect(
      tree.root.findByProps({ testID: 'journey-map-screen' }),
    ).toBeTruthy();

    press(tree, 'journey-step-l2');
    expect(
      tree.root.findByProps({ testID: 'engine-lesson-loading' }),
    ).toBeTruthy();

    press(tree, 'engine-lesson-exit');
    await flush();

    expect(
      tree.root.findByProps({ testID: 'journey-map-screen' }),
    ).toBeTruthy();
    expect(mockFetchCoursePath).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

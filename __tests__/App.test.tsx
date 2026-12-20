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

jest.mock('../src/design/fonts', () => ({
  LOQ_FONT_ASSETS: {},
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

import App from '../App';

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

test('shows the splash screen on first launch', async () => {
  const tree = await renderApp();

  expect(tree.root.findByProps({ testID: 'splash-screen' })).toBeTruthy();
});

test('advances from splash to language selection with English blocked', async () => {
  jest.useFakeTimers();
  const tree = await renderApp();

  advanceSplash();

  expect(tree.root.findByProps({ testID: 'language-option-urdu' })).toBeTruthy();
  const english = tree.root.findByProps({
    testID: 'language-option-english',
  });
  expect(english.props.accessibilityState.disabled).toBe(true);

  jest.useRealTimers();
});

test('completes onboarding and lands on the first mission roadmap', async () => {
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
  expect(tree.root.findByProps({ testID: 'journey-roadmap-screen' })).toBeTruthy();

  press(tree, 'roadmap-start-button');

  expect(tree.root.findByProps({ testID: 'open-station-huruf' })).toBeTruthy();
  expect(tree.root.findByProps({ children: 'آپ کا سفر' })).toBeTruthy();

  jest.useRealTimers();
});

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

test('renders the 2D roadmap with the first topic ready', async () => {
  let tree: ReactTestRenderer.ReactTestRenderer;

  await ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(<App />);
  });

  expect(tree!.root.findByProps({ testID: 'open-station-huruf' })).toBeTruthy();
  expect(tree!.root.findByProps({ children: 'آپ کا سفر' })).toBeTruthy();
  expect(
    tree!.root.findAllByProps({ children: 'حروفِ ہجاء' }).length,
  ).toBeGreaterThanOrEqual(1);
});

test('opens the first topic flow from its roadmap circle', async () => {
  let tree: ReactTestRenderer.ReactTestRenderer;

  await ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(<App />);
  });

  await ReactTestRenderer.act(() => {
    tree!.root.findByProps({ testID: 'open-station-huruf' }).props.onPress();
  });

  expect(tree!.root.findByProps({ testID: 'intro-audio-button' })).toBeTruthy();
  expect(tree!.root.findByProps({ testID: 'topic-next-button' })).toBeTruthy();
});

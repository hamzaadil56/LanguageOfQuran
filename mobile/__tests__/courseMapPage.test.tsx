import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { CourseMapPage } from '../src/pages/course/CourseMapPage';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';
import { fetchPathway } from '../src/shared/api/engineApi';
import { JOURNEY_PATH_FIXTURE } from './fixtures/journeyPath';

jest.mock('../src/shared/api/engineApi', () => ({
  fetchPathway: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const mockFetchPathway = fetchPathway as jest.MockedFunction<
  typeof fetchPathway
>;

beforeAll(() => {
  notifyManager.setScheduler(callback => {
    Promise.resolve().then(callback);
  });
});

type Renderer = ReactTestRenderer.ReactTestRenderer;

let activeTree: Renderer | undefined;
let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
});

afterEach(() => {
  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });
  activeTree = undefined;
  queryClient.clear();
  jest.clearAllMocks();
});

async function flush() {
  await ReactTestRenderer.act(async () => {
    for (let i = 0; i < 10; i += 1) {
      await Promise.resolve();
    }
  });
}

async function renderPage(onOpenLesson = jest.fn()) {
  await ReactTestRenderer.act(async () => {
    activeTree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <CourseMapPage profile={null} onOpenLesson={onOpenLesson} />
        </ThemeProvider>
      </QueryClientProvider>,
    );
    for (let i = 0; i < 5; i += 1) {
      await Promise.resolve();
    }
  });
  return { tree: activeTree!, onOpenLesson };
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

function disabledState(tree: Renderer, testID: string): boolean {
  const target = tree.root
    .findAllByProps({ testID })
    .find(
      node =>
        node.props.accessibilityState &&
        typeof node.props.accessibilityState.disabled === 'boolean',
    );
  if (!target) {
    throw new Error(`No disabled state found for ${testID}`);
  }
  return target.props.accessibilityState.disabled;
}

test('loads the backend pathway into header, active module, station board, circles and bottom footer', async () => {
  mockFetchPathway.mockResolvedValue(JOURNEY_PATH_FIXTURE);
  const { tree, onOpenLesson } = await renderPage();
  await flush();

  expect(tree.root.findByProps({ testID: 'journey-map-screen' })).toBeTruthy();
  expect(
    tree.root.findAllByProps({ children: 'زبانِ قرآن' }).length,
  ).toBeGreaterThan(0);
  expect(
    tree.root.findAll(node => node.children.includes('\u06a9\u0648\u0631\u0633'))
      .length,
  ).toBe(0);
  expect(tree.root.findByProps({ testID: 'module-banner' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'topic-banner-t1' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'journey-step-l2' })).toBeTruthy();
  expect(
    tree.root.findAllByProps({ testID: 'module-chapter-m1' }),
  ).toHaveLength(0);
  expect(
    tree.root.findAllByProps({ testID: 'lesson-action-dock' }),
  ).toHaveLength(0);
  expect(
    tree.root.findAllByProps({ testID: 'topic-banner-t1-start' }),
  ).toHaveLength(0);

  const scroll = tree.root.findByProps({ testID: 'journey-map-scroll' });
  expect(
    scroll.findAllByProps({ testID: 'start-next-lesson-button' }),
  ).toHaveLength(0);
  const footer = tree.root.findByProps({ testID: 'pathway-map-footer' });
  expect(
    footer.findAllByProps({ testID: 'start-next-lesson-button' }).length,
  ).toBeGreaterThan(0);

  press(tree, 'journey-step-l2');
  expect(onOpenLesson).toHaveBeenCalledWith('l2', 'حرکات سیکھیں');

  press(tree, 'start-next-lesson-button');
  expect(onOpenLesson).toHaveBeenCalledTimes(2);
  expect(onOpenLesson).toHaveBeenLastCalledWith('l2', 'حرکات سیکھیں');
});

test('shows an error and retries', async () => {
  mockFetchPathway
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(JOURNEY_PATH_FIXTURE);
  const { tree } = await renderPage();
  await flush();

  expect(tree.root.findByProps({ testID: 'journey-map-error' })).toBeTruthy();
  expect(
    tree.root.findAllByProps({ children: 'offline' }).length,
  ).toBeGreaterThan(0);

  press(tree, 'journey-map-retry');
  await flush();

  expect(tree.root.findByProps({ testID: 'journey-map-screen' })).toBeTruthy();
  expect(mockFetchPathway).toHaveBeenCalledTimes(2);
});

test('renders an empty pathway with a disabled footer start button', async () => {
  mockFetchPathway.mockResolvedValue({
    ...JOURNEY_PATH_FIXTURE,
    modules: [],
    activeModuleId: null,
    nextLessonId: null,
    completedLessons: 0,
    totalLessons: 0,
  });
  const { tree } = await renderPage();
  await flush();

  expect(tree.root.findByProps({ testID: 'journey-map-empty' })).toBeTruthy();
  expect(
    tree.root.findAllByProps({
      children: 'زبانِ قرآن میں ابھی کوئی ماڈیول شائع نہیں ہوا',
    }).length,
  ).toBeGreaterThan(0);
  expect(disabledState(tree, 'start-next-lesson-button')).toBe(true);
  const startButton = tree.root
    .findAllByProps({ testID: 'start-next-lesson-button' })
    .find(node => node.props.accessibilityLabel !== undefined);
  expect(startButton?.props.accessibilityLabel).toBe('دستیاب نہیں');
});

test('renders an empty pathway when modules exist but no lessons are published', async () => {
  mockFetchPathway.mockResolvedValue({
    ...JOURNEY_PATH_FIXTURE,
    modules: JOURNEY_PATH_FIXTURE.modules.map(module => ({
      ...module,
      topics: module.topics.map(topic => ({ ...topic, lessons: [] })),
    })),
    activeModuleId: null,
    nextLessonId: null,
    completedLessons: 0,
    totalLessons: 0,
  });
  const { tree } = await renderPage();
  await flush();

  expect(tree.root.findByProps({ testID: 'journey-map-empty' })).toBeTruthy();
  expect(tree.root.findAllByProps({ testID: 'journey-step-l1' })).toHaveLength(
    0,
  );
  expect(disabledState(tree, 'start-next-lesson-button')).toBe(true);
  const startButton = tree.root
    .findAllByProps({ testID: 'start-next-lesson-button' })
    .find(node => node.props.accessibilityLabel !== undefined);
  expect(startButton?.props.accessibilityLabel).toBe('دستیاب نہیں');
});

test('renders a blocked pathway with a disabled footer start button', async () => {
  mockFetchPathway.mockResolvedValue({
    ...JOURNEY_PATH_FIXTURE,
    nextLessonId: null,
  });
  const { tree, onOpenLesson } = await renderPage();
  await flush();

  const footer = tree.root.findByProps({ testID: 'pathway-map-footer' });
  expect(footer).toBeTruthy();
  expect(disabledState(tree, 'start-next-lesson-button')).toBe(true);
  const startButton = tree.root
    .findAllByProps({ testID: 'start-next-lesson-button' })
    .find(node => node.props.accessibilityLabel !== undefined);
  if (!startButton) {
    throw new Error('Expected start button');
  }
  expect(startButton.props.accessibilityLabel).toBe('دستیاب نہیں');
  expect(
    startButton.findAllByProps({ children: 'دستیاب نہیں' }).length,
  ).toBeGreaterThan(0);
  press(tree, 'start-next-lesson-button');
  expect(onOpenLesson).not.toHaveBeenCalled();
});

test('shows pathway complete when there is no next lesson and all lessons are done', async () => {
  mockFetchPathway.mockResolvedValue({
    ...JOURNEY_PATH_FIXTURE,
    nextLessonId: null,
    completedLessons: 6,
    totalLessons: 6,
  });
  const { tree, onOpenLesson } = await renderPage();
  await flush();

  const startButton = tree.root
    .findAllByProps({ testID: 'start-next-lesson-button' })
    .find(node => node.props.accessibilityLabel !== undefined);
  if (!startButton) {
    throw new Error('Expected start button');
  }
  expect(disabledState(tree, 'start-next-lesson-button')).toBe(true);
  expect(startButton.props.accessibilityLabel).toBe('زبانِ قرآن مکمل');
  expect(startButton.props.accessibilityLabel).not.toBe('سفر مکمل');
  expect(
    startButton.findAllByProps({ children: 'زبانِ قرآن مکمل' }).length,
  ).toBeGreaterThan(0);
  press(tree, 'start-next-lesson-button');
  expect(onOpenLesson).not.toHaveBeenCalled();
});

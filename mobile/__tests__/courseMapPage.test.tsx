import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { CourseMapPage } from '../src/pages/course/CourseMapPage';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';
import { fetchCoursePath } from '../src/shared/api/engineApi';
import { JOURNEY_PATH_FIXTURE } from './fixtures/journeyPath';

jest.mock('../src/shared/api/engineApi', () => ({
  fetchCoursePath: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const mockFetchCoursePath = fetchCoursePath as jest.MockedFunction<
  typeof fetchCoursePath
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

test('loads the backend course into header, chapters, banners and circles', async () => {
  mockFetchCoursePath.mockResolvedValue(JOURNEY_PATH_FIXTURE);
  const { tree, onOpenLesson } = await renderPage();
  await flush();

  expect(tree.root.findByProps({ testID: 'journey-map-screen' })).toBeTruthy();
  expect(
    tree.root.findAllByProps({ children: 'زبانِ قرآن' }).length,
  ).toBeGreaterThan(0);
  expect(tree.root.findByProps({ testID: 'module-banner' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'module-chapter-m1' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'topic-banner-t1' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'journey-step-l2' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'lesson-action-dock' })).toBeTruthy();

  press(tree, 'journey-step-l2');
  expect(onOpenLesson).toHaveBeenCalledWith('l2', 'حرکات سیکھیں');

  press(tree, 'start-next-lesson-button');
  expect(onOpenLesson).toHaveBeenCalledTimes(2);
  expect(onOpenLesson).toHaveBeenLastCalledWith('l2', 'حرکات سیکھیں');

  press(tree, 'topic-banner-t1-start');
  expect(onOpenLesson).toHaveBeenCalledTimes(3);
  expect(onOpenLesson).toHaveBeenLastCalledWith('l2', 'حرکات سیکھیں');
});

test('switches to an unlocked chapter and back', async () => {
  mockFetchCoursePath.mockResolvedValue(JOURNEY_PATH_FIXTURE);
  const { tree } = await renderPage();
  await flush();

  press(tree, 'module-chapter-m2');
  expect(tree.root.findByProps({ testID: 'topic-banner-t3' })).toBeTruthy();
  expect(tree.root.findAllByProps({ testID: 'topic-banner-t1' })).toHaveLength(
    0,
  );
  expect(
    tree.root.findAllByProps({ children: 'حرکات کا میدان' }).length,
  ).toBeGreaterThan(0);
  expect(disabledState(tree, 'module-chapter-m3')).toBe(true);

  press(tree, 'module-chapter-m1');
  expect(tree.root.findByProps({ testID: 'topic-banner-t1' })).toBeTruthy();
  expect(tree.root.findAllByProps({ testID: 'topic-banner-t3' })).toHaveLength(
    0,
  );
});

test('shows an error and retries', async () => {
  mockFetchCoursePath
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
  expect(mockFetchCoursePath).toHaveBeenCalledTimes(2);
});

test('renders an empty course with disabled dock', async () => {
  mockFetchCoursePath.mockResolvedValue({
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
      children: 'کورس میں ابھی کوئی ماڈیول شائع نہیں ہوا',
    }).length,
  ).toBeGreaterThan(0);
  expect(disabledState(tree, 'start-next-lesson-button')).toBe(true);
});

test('renders an empty course when modules exist but no lessons are published', async () => {
  mockFetchCoursePath.mockResolvedValue({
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
});

test('shows course complete when there is no next lesson', async () => {
  mockFetchCoursePath.mockResolvedValue({
    ...JOURNEY_PATH_FIXTURE,
    nextLessonId: null,
  });
  const { tree } = await renderPage();
  await flush();

  expect(
    tree.root.findAllByProps({ children: 'کورس مکمل' }).length,
  ).toBeGreaterThan(0);
  const startButton = tree.root
    .findAllByProps({ testID: 'start-next-lesson-button' })
    .find(node => node.props.accessibilityLabel !== undefined);
  if (!startButton) {
    throw new Error('Expected start button');
  }
  expect(disabledState(tree, 'start-next-lesson-button')).toBe(true);
  expect(startButton.props.accessibilityLabel).toBe('سفر مکمل');
});

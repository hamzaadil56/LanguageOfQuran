import React from 'react';
import { StyleSheet, Text, useColorScheme } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import type {
  AttemptResult,
  LessonResult,
  PublicActivityItem,
} from '@loq/contracts';
import { CompletionToast } from '../src/components/engine/CompletionToast';
import { sectionCompletionNotice } from '../src/models/engine/sectionNotice';
import { EngineLessonPage } from '../src/pages/engine/EngineLessonPage';
import { darkColors, spacing } from '../src/shared/theme/tokens';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';
import { useEngineLessonViewModel } from '../src/viewmodels/engine/useEngineLessonViewModel';

jest.mock('../src/viewmodels/engine/useEngineLessonViewModel', () => ({
  useEngineLessonViewModel: jest.fn(),
}));
jest.mock('../src/components/engine/ActivityRenderer', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const mockUseEngineLessonViewModel =
  useEngineLessonViewModel as jest.MockedFunction<
    typeof useEngineLessonViewModel
  >;
const mockUseColorScheme = useColorScheme as jest.Mock;

type Renderer = ReactTestRenderer.ReactTestRenderer;

let activeTree: Renderer | undefined;

afterEach(() => {
  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });
  activeTree = undefined;
  mockUseColorScheme.mockReturnValue('light');
  jest.clearAllMocks();
});

const item = {
  itemId: 'i1',
  activityId: 'act1',
  sessionId: 'sess1',
  lessonId: 'l1',
  lessonVersionId: 'v1',
  nodeId: 'n1',
  nodeKind: 'activity',
  section: {
    id: 's1',
    title: { ur: 'پہلا پڑاؤ' },
    icon: 'ا',
    index: 0,
    total: 2,
  },
  activityType: 'mcq',
  schemaVersion: 1,
  prompt: { ur: 'سوال' },
  publicPayload: {},
  assets: [],
  hintsAvailable: 0,
  hintsUsed: 0,
  attemptNumber: 1,
  meta: {
    cognitiveStage: 'remember',
    communicationModes: [],
    difficulty: 1,
    estimatedSeconds: 30,
    conceptIds: [],
  },
  progress: { current: 1, total: 2, percent: 50 },
} as unknown as PublicActivityItem;

const attempt = {
  attemptId: 'a1',
  itemId: 'i1',
  correct: true,
  score: 1,
  maxScore: 1,
  attemptNumber: 1,
  feedback: { kind: 'correct', message: { ur: 'بہت خوب' } },
  masteryUpdates: [],
  recommendation: null,
  sessionStatus: 'active',
  nextItem: null,
  result: null,
} as unknown as AttemptResult;

function flattenText(children: unknown): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(flattenText).join('');
  }
  if (children && typeof children === 'object' && 'props' in children) {
    return flattenText(
      (children as { props: { children?: unknown } }).props.children,
    );
  }
  return '';
}

function allText(tree: Renderer): string[] {
  return tree.root
    .findAllByType(Text)
    .map(node => flattenText(node.props.children));
}

async function render(element: React.ReactElement) {
  await ReactTestRenderer.act(() => {
    activeTree = ReactTestRenderer.create(
      <ThemeProvider>{element}</ThemeProvider>,
    );
  });
  return activeTree!;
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

test('sectionCompletionNotice detects moving to a new section', () => {
  const next = {
    ...item,
    itemId: 'i2',
    section: { ...item.section!, id: 's2' },
  };
  expect(sectionCompletionNotice(item, { ...attempt, nextItem: next })).toEqual(
    { id: 'a1:s1', title: 'پہلا پڑاؤ' },
  );

  expect(
    sectionCompletionNotice(item, { ...attempt, nextItem: item }),
  ).toBeNull();
  expect(
    sectionCompletionNotice(item, { ...attempt, nextItem: null }),
  ).toBeNull();
  expect(
    sectionCompletionNotice(item, {
      ...attempt,
      nextItem: next,
      result: {
        lessonId: 'l1',
        lessonVersionId: 'v1',
        title: { ur: 'مبارک ہو' },
        correct: 1,
        total: 1,
        percentage: 100,
        xpEarned: 10,
        concepts: [],
      },
    }),
  ).toBeNull();
});

test('CompletionToast shows urdu copy, xp pill and auto dismisses', async () => {
  jest.useFakeTimers();
  try {
    const onDismiss = jest.fn();
    let tree!: Renderer;
    ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(
        <ThemeProvider>
          <CompletionToast
            notice={{ id: 'n1', title: 'پہلا پڑاؤ', xp: 20 }}
            onDismiss={onDismiss}
          />
        </ThemeProvider>,
      );
    });
    activeTree = tree;

    expect(tree.root.findByProps({ testID: 'completion-toast' })).toBeTruthy();
    const texts = allText(tree);
    expect(texts).toContain('شاباش! پہلا پڑاؤ مکمل');
    expect(texts).toContain('+۲۰ XP');
    expect(texts).toContain('اگلا پڑاؤ کھل گیا');

    ReactTestRenderer.act(() => {
      jest.advanceTimersByTime(2200);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }

  const withoutXp = await render(
    <CompletionToast notice={{ id: 'n2', title: 'پہلا پڑاؤ' }} />,
  );
  expect(allText(withoutXp).some(text => text.includes('XP'))).toBe(false);
});

test('lesson page reveals items and shows a section toast on advance', async () => {
  const advance = jest.fn();
  const nextItem = {
    ...item,
    itemId: 'i2',
    section: { ...item.section!, id: 's2' },
  };
  mockUseEngineLessonViewModel.mockReturnValue({
    loading: false,
    submitting: false,
    hintLoading: false,
    session: {} as any,
    currentItem: item,
    attempt: { ...attempt, nextItem },
    result: null,
    hint: null,
    hintsRemaining: 0,
    error: null,
    submit: jest.fn(),
    advance,
    requestHint: jest.fn(),
    restart: jest.fn(),
  } as any);

  const tree = await render(
    <EngineLessonPage lessonId="l1" onBack={jest.fn()} />,
  );

  expect(tree.root.findByProps({ testID: 'engine-item-reveal' })).toBeTruthy();
  const itemStack = tree.root.findByProps({ testID: 'engine-item-stack' });
  expect(StyleSheet.flatten(itemStack.props.style).gap).toBe(spacing[4]);
  press(tree, 'engine-next-button');
  expect(advance).toHaveBeenCalledTimes(1);
  expect(tree.root.findByProps({ testID: 'completion-toast' })).toBeTruthy();
  expect(allText(tree).some(text => text.includes('پہلا پڑاؤ'))).toBe(true);
});

test('lesson result renders the celebration with confetti and xp', async () => {
  const result: LessonResult = {
    lessonId: 'l1',
    lessonVersionId: 'v1',
    title: { ur: 'مبارک ہو' },
    correct: 2,
    total: 2,
    percentage: 100,
    xpEarned: 25,
    concepts: [],
  };
  mockUseEngineLessonViewModel.mockReturnValue({
    loading: false,
    submitting: false,
    hintLoading: false,
    session: {} as any,
    currentItem: null,
    attempt: null,
    result,
    hint: null,
    hintsRemaining: 0,
    error: null,
    submit: jest.fn(),
    advance: jest.fn(),
    requestHint: jest.fn(),
    restart: jest.fn(),
  } as any);

  const tree = await render(
    <EngineLessonPage lessonId="l1" onBack={jest.fn()} />,
  );

  expect(
    tree.root.findByProps({ testID: 'engine-result-celebration' }),
  ).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'engine-confetti-1' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'engine-confetti-2' })).toBeTruthy();
  expect(tree.root.findByProps({ testID: 'engine-confetti-3' })).toBeTruthy();
  expect(allText(tree)).toContain('+۲۵ XP');
});

test('restarting a completed lesson shows loading instead of an error', async () => {
  const result: LessonResult = {
    lessonId: 'l1',
    lessonVersionId: 'v1',
    title: { ur: 'مبارک ہو' },
    correct: 2,
    total: 2,
    percentage: 100,
    xpEarned: 25,
    concepts: [],
  };
  mockUseEngineLessonViewModel.mockImplementation(() => {
    const [loading, setLoading] = React.useState(false);
    const [currentResult, setCurrentResult] =
      React.useState<LessonResult | null>(result);
    return {
      loading,
      submitting: false,
      hintLoading: false,
      session: { status: 'completed', currentItem: null } as any,
      currentItem: null,
      attempt: null,
      result: currentResult,
      hint: null,
      hintsRemaining: 0,
      error: null,
      submit: jest.fn(),
      advance: jest.fn(),
      requestHint: jest.fn(),
      restart: () => {
        setLoading(true);
        setCurrentResult(null);
        return new Promise<void>(() => {});
      },
    } as any;
  });

  const tree = await render(
    <EngineLessonPage lessonId="l1" onBack={jest.fn()} />,
  );

  expect(
    tree.root.findByProps({ testID: 'engine-lesson-restart' }),
  ).toBeTruthy();
  press(tree, 'engine-lesson-restart');
  expect(
    tree.root.findByProps({ testID: 'engine-lesson-loading' }),
  ).toBeTruthy();
  expect(
    tree.root.findAllByProps({ testID: 'engine-lesson-error' }),
  ).toHaveLength(0);
});

test('lesson item type badge uses the brand surface in dark mode', async () => {
  mockUseColorScheme.mockReturnValue('dark');
  mockUseEngineLessonViewModel.mockReturnValue({
    loading: false,
    submitting: false,
    hintLoading: false,
    session: {} as any,
    currentItem: item,
    attempt: null,
    result: null,
    hint: null,
    hintsRemaining: 0,
    error: null,
    submit: jest.fn(),
    advance: jest.fn(),
    requestHint: jest.fn(),
    restart: jest.fn(),
  } as any);

  const tree = await render(
    <EngineLessonPage lessonId="l1" onBack={jest.fn()} />,
  );

  const typeBadge = tree.root.findByProps({ testID: 'engine-type-badge' });
  expect(StyleSheet.flatten(typeBadge.props.style).backgroundColor).toBe(
    darkColors.brand,
  );
});

test('result celebration stays readable in dark mode', async () => {
  mockUseColorScheme.mockReturnValue('dark');
  const result: LessonResult = {
    lessonId: 'l1',
    lessonVersionId: 'v1',
    title: { ur: 'مبارک ہو' },
    correct: 2,
    total: 2,
    percentage: 100,
    xpEarned: 25,
    concepts: [],
  };
  mockUseEngineLessonViewModel.mockReturnValue({
    loading: false,
    submitting: false,
    hintLoading: false,
    session: {} as any,
    currentItem: null,
    attempt: null,
    result,
    hint: null,
    hintsRemaining: 0,
    error: null,
    submit: jest.fn(),
    advance: jest.fn(),
    requestHint: jest.fn(),
    restart: jest.fn(),
  } as any);

  const tree = await render(
    <EngineLessonPage lessonId="l1" onBack={jest.fn()} />,
  );

  const hero = tree.root.findByProps({ testID: 'engine-result-celebration' });
  expect(StyleSheet.flatten(hero.props.style).backgroundColor).toBe(
    darkColors.brand,
  );

  const titleNode = tree.root
    .findAllByType(Text)
    .find(node => flattenText(node.props.children) === 'مبارک ہو');
  if (!titleNode) {
    throw new Error('Expected result title');
  }
  expect(StyleSheet.flatten(titleNode.props.style).color).toBe(
    darkColors.onPrimary,
  );

  const scoreNode = tree.root
    .findAllByType(Text)
    .find(node => flattenText(node.props.children).includes('درست'));
  if (!scoreNode) {
    throw new Error('Expected score badge text');
  }
  expect(StyleSheet.flatten(scoreNode.props.style).color).toBe(
    darkColors.onPrimary,
  );
});

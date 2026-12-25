import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { buildJourneyMap } from '../src/models/journey/journeyMap';
import { ModuleChapterRail } from '../src/components/course/ModuleChapterRail';
import { TopicBanner } from '../src/components/course/TopicBanner';
import { getSignboardMetrics } from '../src/components/course/signboard/signboardTheme';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';
import { JOURNEY_PATH_FIXTURE } from './fixtures/journeyPath';

type Renderer = ReactTestRenderer.ReactTestRenderer;

let activeTree: Renderer | undefined;
afterEach(() => {
  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });
  activeTree = undefined;
});

async function render(element: React.ReactElement) {
  await ReactTestRenderer.act(() => {
    activeTree = ReactTestRenderer.create(
      <ThemeProvider>{element}</ThemeProvider>,
    );
  });
  return activeTree!;
}

async function renderFresh(element: React.ReactElement) {
  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });
  activeTree = undefined;
  return render(element);
}

function hasTestID(view: Renderer, testID: string): boolean {
  return view.root.findAllByProps({ testID }).length > 0;
}

function hasText(view: Renderer, testID: string, text: string): boolean {
  return view.root
    .findAllByProps({ testID })
    .some(node => node.props.children === text);
}

function isDisabled(view: Renderer, testID: string): boolean {
  return view.root
    .findAllByProps({ testID })
    .some(node => node.props.accessibilityState?.disabled === true);
}

function press(view: Renderer, testID: string) {
  const target = view.root
    .findAllByProps({ testID })
    .find(node => typeof node.props.onPress === 'function');
  if (!target) {
    throw new Error(`No pressable found for ${testID}`);
  }
  ReactTestRenderer.act(() => {
    target.props.onPress();
  });
}

test('topic signboard mounts a framed board between vertical pillars and starts the next lesson', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  const t1 = map.topics[0];
  const onStart = jest.fn();
  const view = await render(
    <TopicBanner topic={t1} width={360} onStart={onStart} />,
  );

  [
    'topic-banner-t1',
    'topic-banner-t1-pole-left',
    'topic-banner-t1-pole-right',
    'topic-banner-t1-board',
    'topic-banner-t1-surface',
    'topic-banner-t1-bracket-left-top',
    'topic-banner-t1-bracket-left-bottom',
    'topic-banner-t1-bracket-right-top',
    'topic-banner-t1-bracket-right-bottom',
    'topic-banner-t1-ornament-left',
    'topic-banner-t1-ornament-right',
  ].forEach(testID => {
    expect(hasTestID(view, testID)).toBe(true);
  });

  expect(hasText(view, 'topic-banner-t1-title', 'حروف و حرکات')).toBe(true);
  expect(hasText(view, 'topic-banner-t1-progress', '۱ از ۳ مکمل')).toBe(true);
  expect(hasText(view, 'topic-banner-t1-start-label', 'شروع')).toBe(true);
  expect(
    view.root
      .findAllByProps({ testID: 'topic-banner-t1-start' })
      .some(node => node.props.accessibilityState?.disabled === false),
  ).toBe(true);
  expect(
    view.root
      .findAllByProps({ testID: 'topic-banner-t1-start' })
      .some(node => String(node.props.accessibilityLabel).includes('شروع')),
  ).toBe(true);

  press(view, 'topic-banner-t1-start');
  expect(onStart).toHaveBeenCalledWith('l2', 'حرکات سیکھیں');
});

test('topic signboard disables its start action for locked and completed topics', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  const onStart = jest.fn();

  let view = await render(
    <TopicBanner topic={map.topics[1]} width={360} onStart={onStart} />,
  );
  expect(isDisabled(view, 'topic-banner-t2-start')).toBe(true);

  const m2 = buildJourneyMap(JOURNEY_PATH_FIXTURE, {
    selectedModuleId: 'm2',
  });
  view = await renderFresh(
    <TopicBanner topic={m2.topics[0]} width={360} onStart={onStart} />,
  );
  expect(isDisabled(view, 'topic-banner-t3-start')).toBe(true);
  expect(onStart).not.toHaveBeenCalled();
});

test('signboard metrics keep pillars at the edges and adapt the board for narrow phones', () => {
  const regular = getSignboardMetrics(361);
  const compact = getSignboardMetrics(288);

  expect(regular.boardLeft).toBe(27);
  expect(regular.boardWidth).toBe(361 - 27 * 2);
  expect(regular.compact).toBe(false);
  expect(compact.boardWidth).toBe(288 - 27 * 2);
  expect(compact.compact).toBe(true);
  expect(compact.startButtonWidth).toBeLessThan(regular.startButtonWidth);
  expect(compact.titleFontSize).toBeLessThan(regular.titleFontSize);
});

test('chapter rail selects unlocked chapters and disables locked ones', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  const onSelect = jest.fn();
  const view = await render(
    <ModuleChapterRail
      chapters={map.chapters}
      selectedModuleId="m1"
      onSelect={onSelect}
    />,
  );
  const m1 = view.root.findAllByProps({ testID: 'module-chapter-m1' })[0];
  const m2 = view.root.findAllByProps({ testID: 'module-chapter-m2' })[0];
  const m3 = view.root.findAllByProps({ testID: 'module-chapter-m3' })[0];
  expect(m1.props.accessibilityState).toMatchObject({
    selected: true,
    disabled: false,
  });
  expect(m3.props.accessibilityState).toMatchObject({ disabled: true });
  expect(typeof m2.props.onPress).toBe('function');
  ReactTestRenderer.act(() => {
    m2.props.onPress();
  });
  expect(onSelect).toHaveBeenCalledWith('m2');
  expect(m3.props.accessibilityState).toMatchObject({ disabled: true });
});

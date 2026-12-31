import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import { buildJourneyMap } from '../src/models/journey/journeyMap';
import { TopicBanner } from '../src/components/course/TopicBanner';
import { LessonSignboard } from '../src/components/course/signboard/LessonSignboard';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';
import { lightColors, radii } from '../src/shared/theme/tokens';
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

function byTestID(view: Renderer, testID: string) {
  return view.root.findAllByProps({ testID })[0];
}

function styleOf(view: Renderer, testID: string) {
  return StyleSheet.flatten(byTestID(view, testID).props.style);
}

test('topic signboard renders a 3D banner with extruded depth, beveled face, and two shaded cylindrical rods', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  const view = await render(<TopicBanner topic={map.topics[0]} width={360} />);

  [
    'topic-banner-t1',
    'topic-banner-t1-banner',
    'topic-banner-t1-banner-depth',
    'topic-banner-t1-banner-highlight',
    'topic-banner-t1-banner-shade',
    'topic-banner-t1-rod-left',
    'topic-banner-t1-rod-right',
  ].forEach(testID => {
    expect(hasTestID(view, testID)).toBe(true);
  });

  expect(hasText(view, 'topic-banner-t1-title', 'حروف و حرکات')).toBe(true);
  expect(hasTestID(view, 'topic-banner-t1-start')).toBe(false);
  expect(hasTestID(view, 'topic-banner-t1-progress')).toBe(false);
  expect(hasTestID(view, 'topic-banner-t1-pole-left')).toBe(false);
  expect(hasTestID(view, 'topic-banner-t1-bracket-left-top')).toBe(false);
  expect(hasTestID(view, 'topic-banner-t1-ornament-left')).toBe(false);

  const bannerStyle = styleOf(view, 'topic-banner-t1-banner');
  expect(bannerStyle.borderWidth).toBe(2);
  expect(bannerStyle.borderColor).toBe(lightColors.onCanvas);
  expect(bannerStyle.borderRadius).toBe(radii.lg);
  expect(bannerStyle.minHeight).toBe(66);
  expect(bannerStyle.overflow).toBe('hidden');

  const depthStyle = styleOf(view, 'topic-banner-t1-banner-depth');
  expect(depthStyle.backgroundColor).toBe(lightColors.canvasShadow);
  expect(depthStyle.transform).toEqual([{ translateX: 4 }, { translateY: 6 }]);

  const backgroundStyle = styleOf(
    view,
    'topic-banner-t1-banner-background',
  );
  expect(backgroundStyle.position).toBe('absolute');
  expect(backgroundStyle.top).toBe(0);
  expect(backgroundStyle.left).toBe(0);
  expect(backgroundStyle.right).toBe(0);
  expect(backgroundStyle.bottom).toBe(0);
  expect(backgroundStyle.padding).toBeUndefined();
  expect(backgroundStyle.paddingHorizontal).toBeUndefined();
  expect(
    byTestID(view, 'topic-banner-t1-banner-background').findAllByProps({
      width: '100%',
      height: '100%',
    }).length,
  ).toBeGreaterThan(0);

  const highlightStyle = styleOf(view, 'topic-banner-t1-banner-highlight');
  expect(highlightStyle.backgroundColor).toBe(lightColors.onPrimary);
  const shadeStyle = styleOf(view, 'topic-banner-t1-banner-shade');
  expect(shadeStyle.backgroundColor).toBe(lightColors.canvasShadow);

  ['left', 'right'].forEach(side => {
    const prefix = `topic-banner-t1-rod-${side}`;
    expect(styleOf(view, prefix).width).toBe(16);
    expect(styleOf(view, prefix).height).toBe(44);
    expect(hasTestID(view, `${prefix}-highlight`)).toBe(true);
    expect(hasTestID(view, `${prefix}-shade`)).toBe(true);
    expect(hasTestID(view, `${prefix}-shadow`)).toBe(true);
    const collarStyle = styleOf(view, `${prefix}-collar`);
    expect(collarStyle.backgroundColor).toBe(lightColors.accent);
    expect(collarStyle.borderColor).toBe(lightColors.onCanvas);
    expect(collarStyle.borderWidth).toBe(2);
  });
});

test('topic signboard stays presentational for locked and completed topics', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  let view = await render(<TopicBanner topic={map.topics[1]} width={360} />);
  expect(hasText(view, 'topic-banner-t2-title', 'تلفظ اور شکلیں')).toBe(true);
  expect(hasTestID(view, 'topic-banner-t2-start')).toBe(false);

  const m2 = buildJourneyMap(JOURNEY_PATH_FIXTURE, {
    selectedModuleId: 'm2',
  });
  view = await renderFresh(<TopicBanner topic={m2.topics[0]} width={360} />);
  expect(hasText(view, 'topic-banner-t3-title', 'زبر زیر پیش')).toBe(true);
  expect(hasTestID(view, 'topic-banner-t3-start')).toBe(false);
});

test('signboard adapts its width for narrow phones', async () => {
  const view = await render(
    <LessonSignboard
      title="حروف و حرکات"
      width={288}
      testIDPrefix="signboard"
    />,
  );
  expect(styleOf(view, 'signboard').width).toBe(288);
});

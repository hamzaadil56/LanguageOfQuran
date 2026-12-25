import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { buildJourneyMap } from '../src/models/journey/journeyMap';
import { ModuleChapterRail } from '../src/components/course/ModuleChapterRail';
import { TopicBanner } from '../src/components/course/TopicBanner';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';
import { JOURNEY_PATH_FIXTURE } from './fixtures/journeyPath';

let tree: ReactTestRenderer.ReactTestRenderer | undefined;
afterEach(() => { ReactTestRenderer.act(() => { tree?.unmount(); }); tree = undefined; });

async function render(element: React.ReactElement) {
  await ReactTestRenderer.act(() => { tree = ReactTestRenderer.create(<ThemeProvider>{element}</ThemeProvider>); });
  return tree!;
}

test('topic banner hangs a board between bamboo poles and shows state and progress', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  const t1 = map.topics[0];
  const view = await render(<TopicBanner topic={t1} />);
  expect(view.root.findByProps({ testID: 'topic-banner-t1' })).toBeTruthy();
  expect(view.root.findByProps({ testID: 'topic-banner-pole-left-t1' })).toBeTruthy();
  expect(view.root.findByProps({ testID: 'topic-banner-pole-right-t1' })).toBeTruthy();
  expect(view.root.findByProps({ testID: 'topic-banner-board-t1' })).toBeTruthy();
  expect(view.root.findByProps({ testID: 'topic-banner-stamp-t1' }).props.children).toContain('شروع');
  expect(view.root.findAllByProps({ children: 'حروف و حرکات' }).length).toBeGreaterThan(0);
  expect(view.root.findAllByProps({ children: '۱ از ۳ مکمل' }).length).toBeGreaterThan(0);
});

test('topic banner stamp reflects untouched and completed topics', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  let view = await render(<TopicBanner topic={map.topics[1]} />);
  expect(view.root.findByProps({ testID: 'topic-banner-stamp-t2' }).props.children).toBe('شروع نہیں ہوا');

  const m2 = buildJourneyMap(JOURNEY_PATH_FIXTURE, { selectedModuleId: 'm2' });
  view = await render(<TopicBanner topic={m2.topics[0]} />);
  expect(view.root.findByProps({ testID: 'topic-banner-stamp-t3' }).props.children).toBe('مکمل ✓');
});

test('chapter rail selects unlocked chapters and disables locked ones', async () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  const onSelect = jest.fn();
  const view = await render(
    <ModuleChapterRail chapters={map.chapters} selectedModuleId="m1" onSelect={onSelect} />,
  );
  const m1 = view.root.findByProps({ testID: 'module-chapter-m1' });
  const m2 = view.root.findByProps({ testID: 'module-chapter-m2' });
  const m3 = view.root.findByProps({ testID: 'module-chapter-m3' });
  expect(m1.props.accessibilityState).toMatchObject({ selected: true, disabled: false });
  expect(m3.props.accessibilityState).toMatchObject({ disabled: true });
  m2.props.onPress();
  expect(onSelect).toHaveBeenCalledWith('m2');
  expect(m3.props.onPress).toBeUndefined();
});

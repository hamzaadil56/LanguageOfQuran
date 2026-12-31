import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { activityFixtures, getActivityFixture } from './fixtures/lesson';
import FeedbackCorrectScreen from './frames/lesson-feedback-correct/screen';
import LessonResultScreen from './frames/lesson-result/screen';
import LessonErrorScreen from './frames/lesson-error/screen';
import SpeakingScreen from './frames/lesson-speaking/screen';

it('has fixtures for all 14 activity types', () => {
  expect(Object.keys(activityFixtures).sort()).toEqual([
    'classification', 'comparison', 'diagram', 'explanation', 'explore_collection',
    'fill_blank', 'image_question', 'listening', 'matching', 'mcq', 'ordering',
    'scenario', 'speaking', 'word_selection',
  ]);
  const { container } = render(<SpeakingScreen onHotspot={() => {}} />);
  expect(container.querySelector('[data-hotspot="submit"]')).not.toBeNull();
});

it('wires feedback, result, and error hotspots', () => {
  const onHotspot = vi.fn();
  const feedback = render(<FeedbackCorrectScreen onHotspot={onHotspot} />);
  fireEvent.click(feedback.container.querySelector('[data-hotspot="next"]')!);
  expect(onHotspot).toHaveBeenLastCalledWith('next');

  const result = render(<LessonResultScreen onHotspot={onHotspot} />);
  fireEvent.click(result.container.querySelector('[data-hotspot="restart"]')!);
  fireEvent.click(result.container.querySelector('[data-hotspot="exit"]')!);
  expect(onHotspot.mock.calls.map(([id]) => id).slice(-2)).toEqual(['restart', 'exit']);
  expect(screen.getByText('مبارک ہو!')).toBeInTheDocument();

  const error = render(<LessonErrorScreen onHotspot={onHotspot} />);
  fireEvent.click(error.container.querySelector('[data-hotspot="retry"]')!);
  expect(onHotspot).toHaveBeenLastCalledWith('retry');
});

it('getActivityFixture throws an explicit error for a missing key', () => {
  expect(() => getActivityFixture('unknown' as never)).toThrow('Missing demo fixture for activity "unknown".');
});

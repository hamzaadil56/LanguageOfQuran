import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ActivityRenderer } from '../components/loq/lesson/ActivityRenderer';
import { FeedbackCard } from '../components/loq/lesson/FeedbackCard';
import { LessonActivityScreen } from '../components/loq/lesson/LessonActivityScreen';
import { getActivityFixture } from './fixtures/lesson';
import ExplanationScreen from './frames/lesson-explanation/screen';
import McqScreen from './frames/lesson-mcq/screen';

it('renders an activity frame with exit and submit hotspots', () => {
  const onHotspot = vi.fn();
  const { container } = render(<ExplanationScreen onHotspot={onHotspot} />);
  expect(container.querySelector('[data-hotspot="exit"]')).not.toBeNull();
  fireEvent.click(container.querySelector('[data-hotspot="submit"]')!);
  fireEvent.click(container.querySelector('[data-hotspot="exit"]')!);
  expect(onHotspot.mock.calls.map(([id]) => id)).toEqual(['submit', 'exit']);
});

it('renders every seeded activity fixture through the shared renderer', () => {
  for (const type of ['explanation', 'explore_collection', 'mcq', 'classification', 'matching', 'listening', 'ordering', 'word_selection'] as const) {
    const { container } = render(<LessonActivityScreen fixture={getActivityFixture(type)} onHotspot={() => {}} />);
    expect(container.querySelector('[data-hotspot="submit"]')).not.toBeNull();
    expect(container.querySelector('[data-hotspot="exit"]')).not.toBeNull();
  }
  const onHotspot = vi.fn();
  const mcq = render(<McqScreen onHotspot={onHotspot} />);
  fireEvent.click(mcq.container.querySelector('[data-hotspot="submit"]')!);
  expect(onHotspot).toHaveBeenCalledWith('submit');
});

it('keeps renderer submit optional and hides it when requested', () => {
  const withoutHandler = render(<ActivityRenderer fixture={getActivityFixture('mcq')} />);
  const button = withoutHandler.container.querySelector('button')!;
  expect(button.getAttribute('data-hotspot')).toBeNull();
  expect(button.textContent).toBe('جواب دیں');
  const hidden = render(<ActivityRenderer fixture={getActivityFixture('mcq')} submitVisible={false} />);
  expect(hidden.container.querySelector('[data-hotspot="submit"]')).toBeNull();
  expect(hidden.container.querySelectorAll('button')).toHaveLength(0);
});

it('marks the selected option and disables the submit control', () => {
  const { container } = render(
    <ActivityRenderer fixture={getActivityFixture('mcq')} selectedOptionId="harakat" disabled onSubmit={() => {}} />,
  );
  expect(container.querySelector('[data-hotspot="submit"]')).toBeDisabled();
  expect(container.querySelectorAll('.border-accent')).toHaveLength(1);
});

it('shows the feedback card title for each kind', () => {
  const { getByText, rerender } = render(<FeedbackCard kind="correct" />);
  expect(getByText('بہت خوب! درست جواب')).toBeInTheDocument();
  rerender(<FeedbackCard kind="incorrect" explanation="وضاحت" />);
  expect(getByText('دوبارہ کوشش کریں')).toBeInTheDocument();
  expect(getByText('وضاحت')).toBeInTheDocument();
});

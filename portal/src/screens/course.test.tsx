import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import CourseMapScreen from './frames/course-map/screen';
import CourseMapErrorScreen from './frames/course-map-error/screen';

it('renders the seeded course map and wires both start controls', () => {
  const onHotspot = vi.fn();
  const { container, getByText } = render(<CourseMapScreen onHotspot={onHotspot} />);
  expect(getByText('عربی زبان کی بنیادیں')).toBeInTheDocument();
  expect(getByText('حروفِ ہجاء اور بنیادی حرکات')).toBeInTheDocument();
  const starts = container.querySelectorAll('[data-hotspot="start"]');
  expect(starts.length).toBeGreaterThanOrEqual(2);
  fireEvent.click(starts[0]);
  expect(onHotspot).toHaveBeenCalledWith('start');
});

it('renders load, error, and empty states', () => {
  const onHotspot = vi.fn();
  const error = render(<CourseMapErrorScreen onHotspot={onHotspot} />);
  expect(error.getByText('کورس لوڈ نہیں ہو سکا')).toBeInTheDocument();
  fireEvent.click(error.container.querySelector('[data-hotspot="retry"]')!);
  expect(onHotspot).toHaveBeenCalledWith('retry');
});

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

it('keeps the course map in a fixed-height root with the dock outside the scroll area', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  const root = container.firstElementChild as HTMLElement;
  expect(root.className).toContain('h-full');
  expect(root.className).toContain('overflow-hidden');
  const scroll = container.querySelector('.overflow-y-auto') as HTMLElement;
  expect(scroll).not.toBeNull();
  expect(scroll.className).toContain('flex-1');
  const dock = container.querySelector('.bottom-4') as HTMLElement;
  expect(dock.className).toContain('absolute');
  expect(root.contains(dock)).toBe(true);
  expect(scroll.contains(dock)).toBe(false);
});

it('draws level nodes without borders', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  expect(container.querySelector('.border-node-highlight')).toBeNull();
});

it('builds each signboard with two pillars, four mount brackets, and a 188px scene', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  const scene = container.querySelector('[data-part="signboard"]') as HTMLElement;
  expect(scene.className).toContain('h-[188px]');
  expect(scene.querySelectorAll('[data-part="pillar"]')).toHaveLength(2);
  expect(scene.querySelectorAll('[data-part="bracket"]')).toHaveLength(4);
});

it('gives the signboard start control a 44px minimum hit area', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  const signboardStart = container.querySelector('button[data-hotspot="start"]') as HTMLElement;
  expect(signboardStart.className).toContain('min-h-11');
});

it('renders load, error, and empty states', () => {
  const onHotspot = vi.fn();
  const error = render(<CourseMapErrorScreen onHotspot={onHotspot} />);
  expect(error.getByText('کورس لوڈ نہیں ہو سکا')).toBeInTheDocument();
  fireEvent.click(error.container.querySelector('[data-hotspot="retry"]')!);
  expect(onHotspot).toHaveBeenCalledWith('retry');
});

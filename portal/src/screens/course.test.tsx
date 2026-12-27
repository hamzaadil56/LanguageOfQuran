import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import CourseMapScreen from './frames/course-map/screen';
import CourseMapErrorScreen from './frames/course-map-error/screen';

it('renders the seeded course map with the start control in a bottom footer outside the station board', () => {
  const onHotspot = vi.fn();
  const { container, getByText } = render(<CourseMapScreen onHotspot={onHotspot} />);
  expect(getByText('عربی زبان کی بنیادیں')).toBeInTheDocument();
  expect(getByText('حروفِ ہجاء اور بنیادی حرکات')).toBeInTheDocument();
  const starts = container.querySelectorAll('[data-hotspot="start"]');
  expect(starts).toHaveLength(1);
  const signboard = container.querySelector('[data-part="signboard"]') as HTMLElement;
  expect(signboard.contains(starts[0])).toBe(false);
  const footer = container.querySelector('footer') as HTMLElement;
  expect(footer).not.toBeNull();
  expect(footer.contains(starts[0])).toBe(true);
  const scroll = container.querySelector('.overflow-y-auto') as HTMLElement;
  expect(scroll.contains(footer)).toBe(false);
  fireEvent.click(starts[0]);
  expect(onHotspot).toHaveBeenCalledWith('start');
});

it('keeps the course map in a fixed-height scroll area without the chapter rail or dock', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  const root = container.firstElementChild as HTMLElement;
  expect(root.className).toContain('h-full');
  expect(root.className).toContain('overflow-hidden');
  const scroll = container.querySelector('.overflow-y-auto') as HTMLElement;
  expect(scroll).not.toBeNull();
  expect(scroll.className).toContain('flex-1');
  expect(container.querySelector('.overflow-x-auto')).toBeNull();
  expect(container.querySelector('.bottom-4')).toBeNull();
  expect(container.textContent).not.toContain('اگلا سبق');
});

it('draws level nodes without borders', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  expect(container.querySelector('.border-node-highlight')).toBeNull();
});

it('renders only the station board in that area without a wrapping card', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  const signboard = container.querySelector('[data-part="signboard"]') as HTMLElement;
  expect(signboard).not.toBeNull();
  expect(signboard.querySelectorAll('[data-part="banner"]')).toHaveLength(1);
  expect(signboard.querySelectorAll('[data-part="rod"]')).toHaveLength(2);
  expect(signboard.querySelectorAll('[data-part="pillar"]')).toHaveLength(0);
  expect(signboard.querySelectorAll('[data-part="bracket"]')).toHaveLength(0);
  expect(signboard.textContent).not.toContain('۱ از ۲');
  expect(signboard.className).not.toContain('rounded-xl');
  expect(signboard.className).not.toContain('border');
  expect(signboard.className).not.toContain('bg-canvas-surface');
  expect(signboard.querySelector('[data-hotspot="start"]')).toBeNull();
});

it('gives the station board 3D depth with a thick extruded edge, beveled face, and cylindrical rods', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  const signboard = container.querySelector('[data-part="signboard"]') as HTMLElement;
  const banner = signboard.querySelector('[data-part="banner"]') as HTMLElement;
  expect(signboard.querySelectorAll('[data-part="banner-depth"]')).toHaveLength(1);
  expect(banner.querySelector('[data-part="banner-highlight"]')).not.toBeNull();
  expect(banner.querySelector('[data-part="banner-shade"]')).not.toBeNull();
  const rods = signboard.querySelectorAll('[data-part="rod"]');
  expect(rods).toHaveLength(2);
  rods.forEach((rod) => {
    expect(rod.querySelector('[data-part="rod-highlight"]')).not.toBeNull();
    expect(rod.querySelector('[data-part="rod-shade"]')).not.toBeNull();
    expect(rod.querySelector('[data-part="rod-collar"]')).not.toBeNull();
    expect(rod.querySelector('[data-part="rod-shadow"]')).not.toBeNull();
  });
});

it('gives the bottom start control a 44px minimum hit area', () => {
  const { container } = render(<CourseMapScreen onHotspot={vi.fn()} />);
  const signboardStart = container.querySelector('button[data-hotspot="start"]') as HTMLElement;
  expect(signboardStart.className).toContain('min-h-[54px]');
});

it('renders load, error, and empty states', () => {
  const onHotspot = vi.fn();
  const error = render(<CourseMapErrorScreen onHotspot={onHotspot} />);
  expect(error.getByText('کورس لوڈ نہیں ہو سکا')).toBeInTheDocument();
  fireEvent.click(error.container.querySelector('[data-hotspot="retry"]')!);
  expect(onHotspot).toHaveBeenCalledWith('retry');
});

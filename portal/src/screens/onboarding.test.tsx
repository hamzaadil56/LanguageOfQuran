import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import UstadScreen from './frames/ustad/screen';
import SplashScreen from './frames/splash/screen';
import PlanScreen from './frames/plan/screen';

it('wires back and continue hotspots on onboarding frames', () => {
  const onHotspot = vi.fn();
  const { container } = render(<UstadScreen onHotspot={onHotspot} />);
  fireEvent.click(container.querySelector('[data-hotspot="back"]')!);
  fireEvent.click(container.querySelector('[data-hotspot="continue"]')!);
  expect(onHotspot.mock.calls.map(([id]) => id)).toEqual(['back', 'continue']);
});

it('makes the splash continue button span the full phone viewport', () => {
  const { container } = render(<SplashScreen onHotspot={vi.fn()} />);
  const button = container.querySelector('[data-hotspot="continue"]')!;
  const root = button.parentElement!;
  expect(root.className).toContain('min-h-full');
  expect(root.className).toContain('flex-col');
  expect(button.className).toContain('flex-1');
});

it('renders splash and plan with their primary hotspot', () => {
  const onHotspot = vi.fn();
  const splash = render(<SplashScreen onHotspot={onHotspot} />);
  fireEvent.click(splash.container.querySelector('[data-hotspot="continue"]')!);
  expect(onHotspot).toHaveBeenCalledWith('continue');
  const plan = render(<PlanScreen onHotspot={onHotspot} />);
  expect(plan.getByText('آپ روزانہ کتنا وقت دے سکتے ہیں؟')).toBeInTheDocument();
  expect(plan.container.querySelector('[data-hotspot="continue"]')).not.toBeNull();
});

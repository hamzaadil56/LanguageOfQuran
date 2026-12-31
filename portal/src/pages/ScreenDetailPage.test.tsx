import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import ScreenDetailPage from './ScreenDetailPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn().mockResolvedValue([]),
  exportHandoff: vi.fn().mockResolvedValue({ path: 'design/handoffs/splash/HANDOFF.md' }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.listFlows).mockResolvedValue([]);
  vi.mocked(api.exportHandoff).mockResolvedValue({ path: 'design/handoffs/splash/HANDOFF.md' });
});

it('toggles preview theme, links requests, and exports handoff', async () => {
  render(
    <MemoryRouter initialEntries={['/screens/splash']}>
      <Routes><Route path="/screens/:screenId" element={<ScreenDetailPage />} /></Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { name: 'Splash' })).toBeInTheDocument();
  expect(document.querySelector('[data-theme="light"]')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /dark preview/i }));
  expect(document.querySelector('[data-theme="dark"]')).not.toBeNull();
  expect(screen.getByRole('link', { name: 'Request change' })).toHaveAttribute('href', '/requests?refs=splash');
  fireEvent.click(screen.getByRole('button', { name: /export handoff/i }));
  await waitFor(() => expect(api.exportHandoff).toHaveBeenCalledWith('splash'));
  expect(await screen.findByText('design/handoffs/splash/HANDOFF.md')).toBeInTheDocument();
});

it('keeps the preview hotspot controls inert and outside the tab order', () => {
  render(
    <MemoryRouter initialEntries={['/screens/splash']}>
      <Routes><Route path="/screens/:screenId" element={<ScreenDetailPage />} /></Routes>
    </MemoryRouter>,
  );
  const hotspot = document.querySelector('[data-hotspot="continue"]')!;
  const inertWrapper = hotspot.closest('[inert]');
  expect(inertWrapper).not.toBeNull();
  expect(inertWrapper?.contains(hotspot)).toBe(true);
  const themeToggle = screen.getByRole('button', { name: /dark preview/i });
  expect(themeToggle.closest('[inert]')).toBeNull();
});

it('announces a flows load failure with role alert', async () => {
  vi.mocked(api.listFlows).mockRejectedValueOnce(new Error('Flows down'));
  render(
    <MemoryRouter initialEntries={['/screens/splash']}>
      <Routes><Route path="/screens/:screenId" element={<ScreenDetailPage />} /></Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load flows.');
});

it('shows a 44px back link when the screen is not found', () => {
  render(
    <MemoryRouter initialEntries={['/screens/missing']}>
      <Routes><Route path="/screens/:screenId" element={<ScreenDetailPage />} /></Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { name: 'Screen not found' })).toBeInTheDocument();
  const back = screen.getByRole('link', { name: /back to screens/i });
  expect(back).toHaveAttribute('href', '/');
  expect(back.classList.contains('inline-flex')).toBe(true);
  expect(back.classList.contains('min-h-11')).toBe(true);
});

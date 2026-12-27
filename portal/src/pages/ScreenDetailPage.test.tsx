import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import ScreenDetailPage from './ScreenDetailPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn().mockResolvedValue([]),
  exportHandoff: vi.fn().mockResolvedValue({ path: 'design/handoffs/splash/HANDOFF.md' }),
}));

beforeEach(() => vi.clearAllMocks());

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

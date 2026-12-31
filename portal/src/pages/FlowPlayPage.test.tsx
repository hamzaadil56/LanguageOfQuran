import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import type { FlowDefinition } from '../lib/schemas';
import FlowPlayPage from './FlowPlayPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn(),
}));

const flow: FlowDefinition = {
  id: 'demo',
  name: 'Demo flow',
  description: 'Demo',
  startScreenId: 'splash',
  screenIds: ['splash', 'language', 'unregistered-screen'],
  edges: [],
};

function renderPlay(search = '') {
  return render(
    <MemoryRouter initialEntries={[`/flows/demo/play${search}`]}>
      <Routes><Route path="/flows/:flowId/play" element={<FlowPlayPage />} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.listFlows).mockResolvedValue([flow]);
});

it('shows a not-found alert when ?screen is not in the flow instead of falling back', async () => {
  renderPlay('?screen=dua');
  expect(await screen.findByRole('heading', { name: 'Screen not found' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('dua');
  expect(screen.queryByRole('button', { name: 'Restart' })).not.toBeInTheDocument();
  const back = screen.getByRole('link', { name: /back to flows/i });
  expect(back).toHaveAttribute('href', '/flows');
  expect(back.classList.contains('inline-flex')).toBe(true);
  expect(back.classList.contains('min-h-11')).toBe(true);
  expect(screen.getByRole('link', { name: /edit flow/i })).toHaveAttribute('href', '/flows/demo');
});

it('shows a not-found alert when ?screen is in the flow but unregistered', async () => {
  renderPlay('?screen=unregistered-screen');
  expect(await screen.findByRole('heading', { name: 'Screen not found' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('unregistered-screen');
  expect(screen.queryByRole('button', { name: 'Restart' })).not.toBeInTheDocument();
});

it('plays the flow start screen when ?screen is omitted', async () => {
  renderPlay();
  expect(await screen.findByRole('heading', { name: 'Demo flow' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Splash' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Restart' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Screen not found' })).not.toBeInTheDocument();
});

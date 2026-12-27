import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import RequestsPage from './RequestsPage';

vi.mock('../lib/api', () => ({
  listRequests: vi.fn().mockResolvedValue([]),
  listFlows: vi.fn().mockResolvedValue([{ id: 'onboarding', name: 'Onboarding', description: '', startScreenId: 'splash', screenIds: ['splash'], edges: [{ id: 'splash::continue', from: 'splash', hotspot: 'continue', to: 'splash' }] }]),
  createRequest: vi.fn().mockResolvedValue({ id: 'req-new-1', title: 'Add reminder step', requirements: 'Ask for reminder time.', references: ['splash'], flowId: 'onboarding', attachTo: { screenId: 'splash', hotspotId: 'continue' }, createdAt: '2026-12-27T00:00:00.000Z', status: 'pending' }),
}));

beforeEach(() => vi.clearAllMocks());

it('prefills from query params and submits a design request', async () => {
  render(
    <MemoryRouter initialEntries={['/requests?refs=splash&flow=onboarding&from=splash&hotspot=continue']}>
      <Routes><Route path="/requests" element={<RequestsPage />} /></Routes>
    </MemoryRouter>,
  );
  await waitFor(() => expect(api.listFlows).toHaveBeenCalled());
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Add reminder step' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'Ask for reminder time.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  await waitFor(() => expect(api.createRequest).toHaveBeenCalledWith({
    title: 'Add reminder step', requirements: 'Ask for reminder time.', references: ['splash'],
    flowId: 'onboarding', attachTo: { screenId: 'splash', hotspotId: 'continue' },
  }));
  expect(await screen.findByText(/Pick up design request req-new-1/)).toBeInTheDocument();
});

it('blocks empty submissions with an inline error', async () => {
  render(<MemoryRouter initialEntries={['/requests']}><Routes><Route path="/requests" element={<RequestsPage />} /></Routes></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  expect(await screen.findByText('Title and requirements are required.')).toBeInTheDocument();
  expect(api.createRequest).not.toHaveBeenCalled();
});

it('surfaces an API failure without showing a saved request', async () => {
  vi.mocked(api.createRequest).mockRejectedValueOnce(new Error('Invalid request'));
  render(<MemoryRouter initialEntries={['/requests']}><Routes><Route path="/requests" element={<RequestsPage />} /></Routes></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Failing request' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'Should fail.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid request');
  expect(screen.queryByText(/Pick up design request/)).not.toBeInTheDocument();
});

it('shows a flows load failure in an alert', async () => {
  vi.mocked(api.listFlows).mockRejectedValueOnce(new Error('Flows unavailable'));
  render(<MemoryRouter initialEntries={['/requests']}><Routes><Route path="/requests" element={<RequestsPage />} /></Routes></MemoryRouter>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load flows: Flows unavailable');
});

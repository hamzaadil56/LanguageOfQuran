import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import FlowCanvasPage from './FlowCanvasPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn().mockResolvedValue([{
    id: 'demo', name: 'Demo', description: '', startScreenId: 'splash',
    screenIds: ['splash', 'language'],
    edges: [{ id: 'splash::continue', from: 'splash', hotspot: 'continue', to: 'language' }],
  }]),
  saveFlow: vi.fn().mockRejectedValue(new Error('Disk full')),
}));

it('shows an inline error and retains the edited flow when saving fails', async () => {
  render(
    <MemoryRouter initialEntries={['/flows/demo']}>
      <Routes><Route path="/flows/:flowId" element={<FlowCanvasPage />} /></Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('heading', { name: 'Demo' });
  fireEvent.click(screen.getByRole('button', { name: 'Remove connection splash::continue' }));
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalled());
  expect(await screen.findByRole('alert')).toHaveTextContent('Disk full');
  expect(screen.queryByRole('button', { name: 'Remove connection splash::continue' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Demo' })).toBeInTheDocument();
});

it('shows a not found message with a link back for an unknown flow', async () => {
  render(
    <MemoryRouter initialEntries={['/flows/missing']}>
      <Routes><Route path="/flows/:flowId" element={<FlowCanvasPage />} /></Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByRole('heading', { name: 'Flow not found' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /back to flows/i })).toHaveAttribute('href', '/flows');
});

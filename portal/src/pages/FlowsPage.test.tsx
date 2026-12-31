import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import FlowsPage from './FlowsPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn().mockResolvedValue([{ id: 'demo', name: 'Demo', description: '', startScreenId: 'splash', screenIds: ['splash'], edges: [] }]),
  saveFlow: vi.fn(),
}));

it('lists flows with an Edit and Run link', async () => {
  render(<MemoryRouter><FlowsPage /></MemoryRouter>);
  expect(await screen.findByText('Demo')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /run/i })).toHaveAttribute('href', '/flows/demo/play');
});

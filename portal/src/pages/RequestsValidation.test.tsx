import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import { createDesignRequestSchema } from '../lib/schemas';
import RequestsPage from './RequestsPage';

vi.mock('../lib/api', () => ({
  listRequests: vi.fn().mockResolvedValue([]),
  listFlows: vi.fn().mockResolvedValue([]),
  createRequest: vi.fn(),
}));

vi.mock('../lib/schemas', async importOriginal => {
  const actual = await importOriginal<typeof import('../lib/schemas')>();
  return {
    ...actual,
    createDesignRequestSchema: { safeParse: vi.fn(actual.createDesignRequestSchema.safeParse) },
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.listRequests).mockResolvedValue([]);
  vi.mocked(api.listFlows).mockResolvedValue([]);
  vi.mocked(api.createRequest).mockReset();
});

it('shows a readable message instead of a raw schema issue', async () => {
  vi.mocked(createDesignRequestSchema.safeParse).mockReturnValueOnce({
    success: false,
    error: { issues: [{ message: 'Invalid input: expected string, received undefined' }] },
  } as never);
  render(
    <MemoryRouter initialEntries={['/requests']}>
      <Routes><Route path="/requests" element={<RequestsPage />} /></Routes>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Bad request' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'Should not send.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Check the selected references, flow, and hotspot.');
  expect(alert).not.toHaveTextContent('Invalid input: expected string');
  expect(api.createRequest).not.toHaveBeenCalled();
});

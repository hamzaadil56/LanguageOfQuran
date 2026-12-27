import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import type { FlowDefinition } from '../lib/schemas';
import FlowCanvasPage from './FlowCanvasPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn(),
  saveFlow: vi.fn(),
}));

const demoFlow: FlowDefinition = {
  id: 'demo', name: 'Demo', description: '', startScreenId: 'splash',
  screenIds: ['splash', 'language'],
  edges: [{ id: 'splash::continue', from: 'splash', hotspot: 'continue', to: 'language' }],
};

function deferred() {
  let resolve!: () => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderPage(path = '/flows/demo') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/flows/:flowId" element={<FlowCanvasPage />} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.listFlows).mockResolvedValue([demoFlow]);
  vi.mocked(api.saveFlow).mockReset();
  vi.mocked(api.saveFlow).mockResolvedValue(undefined);
});

it('shows an inline error and retains the edited flow when saving fails', async () => {
  vi.mocked(api.saveFlow).mockRejectedValueOnce(new Error('Disk full'));
  renderPage();
  await screen.findByRole('heading', { name: 'Demo' });
  fireEvent.click(screen.getByRole('button', { name: 'Remove connection splash::continue' }));
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalled());
  expect(await screen.findByRole('alert')).toHaveTextContent('Disk full');
  expect(screen.queryByRole('button', { name: 'Remove connection splash::continue' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Demo' })).toBeInTheDocument();
});

it('shows a not found message with a 44px link back for an unknown flow', async () => {
  renderPage('/flows/missing');
  expect(await screen.findByRole('heading', { name: 'Flow not found' })).toBeInTheDocument();
  const back = screen.getByRole('link', { name: /back to flows/i });
  expect(back).toHaveAttribute('href', '/flows');
  expect(back.classList.contains('inline-flex')).toBe(true);
  expect(back.classList.contains('min-h-11')).toBe(true);
});

it('serializes rapid saves and only reports Saved after the newest state is stored', async () => {
  const first = deferred();
  const second = deferred();
  vi.mocked(api.saveFlow)
    .mockImplementationOnce(() => first.promise)
    .mockImplementationOnce(() => second.promise);

  renderPage();
  await screen.findByRole('heading', { name: 'Demo' });

  fireEvent.click(screen.getByRole('button', { name: 'Remove connection splash::continue' }));
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalledTimes(1));

  fireEvent.click(screen.getByRole('button', { name: 'Add screen to flow' }));
  expect(api.saveFlow).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Saving…')).toBeInTheDocument();
  expect(screen.queryByText('Saved')).not.toBeInTheDocument();

  const firstFlow = vi.mocked(api.saveFlow).mock.calls[0][0];
  expect(firstFlow.edges).toHaveLength(0);
  expect(firstFlow.screenIds).toHaveLength(2);

  await act(async () => {
    first.resolve();
  });
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalledTimes(2));

  const secondFlow = vi.mocked(api.saveFlow).mock.calls[1][0];
  expect(secondFlow.edges).toHaveLength(0);
  expect(secondFlow.screenIds).toHaveLength(3);
  expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  expect(screen.getByText('Saving…')).toBeInTheDocument();

  await act(async () => {
    second.resolve();
  });
  expect(await screen.findByText('Saved')).toBeInTheDocument();
});

it('shows Saved when an older failed save is superseded by a newer successful one', async () => {
  const first = deferred();
  const second = deferred();
  vi.mocked(api.saveFlow)
    .mockImplementationOnce(() => first.promise)
    .mockImplementationOnce(() => second.promise);

  renderPage();
  await screen.findByRole('heading', { name: 'Demo' });

  fireEvent.click(screen.getByRole('button', { name: 'Remove connection splash::continue' }));
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Add screen to flow' }));
  expect(api.saveFlow).toHaveBeenCalledTimes(1);

  await act(async () => {
    first.reject(new Error('Temporary failure'));
  });
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByText('Saving…')).toBeInTheDocument();

  await act(async () => {
    second.resolve();
  });
  expect(await screen.findByText('Saved')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('updates status safely after unmount while a save is pending', async () => {
  const pending = deferred();
  vi.mocked(api.saveFlow).mockImplementationOnce(() => pending.promise);

  const { unmount } = renderPage();
  await screen.findByRole('heading', { name: 'Demo' });
  fireEvent.click(screen.getByRole('button', { name: 'Remove connection splash::continue' }));
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalledTimes(1));
  unmount();

  await act(async () => {
    pending.reject(new Error('Unmounted failure'));
  });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

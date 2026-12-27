import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import type { DesignRequest, FlowDefinition } from '../lib/schemas';
import RequestsPage from './RequestsPage';

vi.mock('../lib/api', () => ({
  listRequests: vi.fn(),
  listFlows: vi.fn(),
  createRequest: vi.fn(),
}));

const defaultFlow: FlowDefinition = {
  id: 'onboarding', name: 'Onboarding', description: '', startScreenId: 'splash', screenIds: ['splash'],
  edges: [{ id: 'splash::continue', from: 'splash', hotspot: 'continue', to: 'splash' }],
};

const defaultCreated: DesignRequest = {
  id: 'req-new-1', title: 'Add reminder step', requirements: 'Ask for reminder time.',
  references: ['splash'], flowId: 'onboarding', attachTo: { screenId: 'splash', hotspotId: 'continue' },
  createdAt: '2026-12-27T00:00:00.000Z', status: 'pending',
};

const sampleRequest: DesignRequest = {
  id: 'req-sample-1', title: 'Sample request', requirements: 'Copy this prompt.',
  references: ['splash'], flowId: null, attachTo: null,
  createdAt: '2026-12-27T00:00:00.000Z', status: 'pending',
};

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderPage(path = '/requests') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/requests" element={<RequestsPage />} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.listRequests).mockReset().mockResolvedValue([]);
  vi.mocked(api.listFlows).mockReset().mockResolvedValue([defaultFlow]);
  vi.mocked(api.createRequest).mockReset().mockResolvedValue(defaultCreated);
});

afterEach(() => {
  vi.useRealTimers();
  if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
  else delete (navigator as { clipboard?: unknown }).clipboard;
});

it('prefills from query params and submits a design request', async () => {
  renderPage('/requests?refs=splash&flow=onboarding&from=splash&hotspot=continue');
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
  renderPage();
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  expect(await screen.findByText('Title and requirements are required.')).toBeInTheDocument();
  expect(api.createRequest).not.toHaveBeenCalled();
});

it('surfaces an API failure without showing a saved request', async () => {
  vi.mocked(api.createRequest).mockRejectedValueOnce(new Error('Invalid request'));
  renderPage();
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Failing request' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'Should fail.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid request');
  expect(screen.queryByText(/Pick up design request/)).not.toBeInTheDocument();
});

it('shows a flows load failure in an alert', async () => {
  vi.mocked(api.listFlows).mockRejectedValueOnce(new Error('Flows unavailable'));
  renderPage();
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load flows: Flows unavailable');
});

it('drops invalid prefill ids instead of injecting or submitting them', async () => {
  renderPage('/requests?refs=not-a-screen&flow=missing-flow&from=not-a-screen&hotspot=ghost');
  await waitFor(() => expect(api.listFlows).toHaveBeenCalled());
  const flowSelect = screen.getByLabelText('Flow (optional)');
  await waitFor(() => expect(flowSelect).toHaveValue(''));
  expect(within(flowSelect).queryByRole('option', { name: 'missing-flow' })).not.toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: /not-a-screen/ })).not.toBeInTheDocument();

  const sourceSelect = screen.getByLabelText('Attach source screen');
  expect(sourceSelect).toHaveValue('');
  expect(within(sourceSelect).queryByRole('option', { name: 'not-a-screen' })).not.toBeInTheDocument();
  const hotspotSelect = screen.getByLabelText('Attach hotspot');
  expect(hotspotSelect).toHaveValue('');
  expect(within(hotspotSelect).queryByRole('option', { name: /ghost/ })).not.toBeInTheDocument();

  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Clean request' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'No invalid refs.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  await waitFor(() => expect(api.createRequest).toHaveBeenCalledWith({
    title: 'Clean request',
    requirements: 'No invalid refs.',
    references: [],
    flowId: null,
    attachTo: null,
  }));
});

it('keeps a just-created request when the initial list load resolves later', async () => {
  const initialList = deferred<DesignRequest[]>();
  vi.mocked(api.listRequests).mockImplementationOnce(() => initialList.promise);
  vi.mocked(api.createRequest).mockResolvedValueOnce(defaultCreated);
  renderPage();
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Add reminder step' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'Ask for reminder time.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));

  expect(await screen.findByText('Request saved.')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: defaultCreated.title })).toBeInTheDocument();
  expect(screen.getByText(/Pick up design request req-new-1/)).toBeInTheDocument();

  await act(async () => {
    initialList.resolve([]);
    await Promise.resolve();
  });
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.getByRole('heading', { name: defaultCreated.title })).toBeInTheDocument();
  expect(screen.getByText('Request saved.')).toBeInTheDocument();
  expect(screen.queryByText('No design requests yet.')).not.toBeInTheDocument();

  vi.mocked(api.listRequests).mockResolvedValueOnce([defaultCreated]);
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  await waitFor(() => expect(api.listRequests).toHaveBeenCalledTimes(2));
  expect(await screen.findByRole('heading', { name: defaultCreated.title })).toBeInTheDocument();
});

it('announces copy success and resets Copied! after a short timeout', async () => {
  vi.mocked(api.listRequests).mockResolvedValue([sampleRequest]);
  const writeText = vi.fn().mockResolvedValue(undefined);
  setClipboard({ writeText });
  const { unmount } = renderPage();
  const copyButton = await screen.findByRole('button', { name: 'Copy agent prompt' });

  vi.useFakeTimers();
  await act(async () => {
    fireEvent.click(copyButton);
    await Promise.resolve();
  });
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Pick up design request req-sample-1'));
  expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();
  const status = screen.getByText('Agent prompt copied to clipboard.');
  expect(status.closest('[role="status"]')).not.toBeNull();

  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(screen.queryByRole('button', { name: 'Copied!' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Copy agent prompt' })).toBeInTheDocument();
  expect(screen.queryByText('Agent prompt copied to clipboard.')).not.toBeInTheDocument();
  unmount();
});

it('clears the copied feedback timer on unmount', async () => {
  vi.mocked(api.listRequests).mockResolvedValue([sampleRequest]);
  setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
  const { unmount } = renderPage();
  const copyButton = await screen.findByRole('button', { name: 'Copy agent prompt' });

  vi.useFakeTimers();
  await act(async () => {
    fireEvent.click(copyButton);
    await Promise.resolve();
  });
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it('announces a clipboard write failure with role alert', async () => {
  vi.mocked(api.listRequests).mockResolvedValue([sampleRequest]);
  setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('Denied')) });
  renderPage();
  fireEvent.click(await screen.findByRole('button', { name: 'Copy agent prompt' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not copy prompt: clipboard write failed.');
  expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
  expect(screen.queryByText('Agent prompt copied to clipboard.')).not.toBeInTheDocument();
});

it('announces missing clipboard support with role alert', async () => {
  vi.mocked(api.listRequests).mockResolvedValue([sampleRequest]);
  setClipboard(undefined);
  renderPage();
  fireEvent.click(await screen.findByRole('button', { name: 'Copy agent prompt' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not copy prompt: clipboard is not available.');
  expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
});

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ZodError } from 'zod';
import { createRequest, listFlows, listRequests } from '../lib/api';
import { buildAgentPrompt } from '../lib/requests';
import { loadScreens, screenList, SCREEN_GROUP_LABELS } from '../lib/screens';
import {
  createDesignRequestSchema,
  type DesignRequest,
  type FlowDefinition,
  type ScreenManifest,
} from '../lib/schemas';

type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

const TITLE_REQUIRED = 'Title and requirements are required.';
const ATTACH_INCOMPLETE = 'Choose a flow, source screen, and hotspot together, or leave all attach fields empty';
const INVALID_SELECTION = 'Check the selected references, flow, and hotspot.';
const COPY_SUCCESS = 'Agent prompt copied to clipboard.';
const COPY_UNAVAILABLE = 'Could not copy prompt: clipboard is not available.';
const COPY_FAILED = 'Could not copy prompt: clipboard write failed.';
const COPY_RESET_MS = 2000;

const STATUS_LABELS: Record<DesignRequest['status'], string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  done: 'Done',
};

const fieldClass =
  'w-full min-h-11 rounded-md border border-canvas-border bg-canvas-surface px-3 font-sans text-14 leading-body text-on-canvas placeholder:text-on-canvas-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const labelClass = 'font-sans text-14 font-semibold leading-body text-on-canvas';
const cardClass = 'flex flex-col gap-4 rounded-lg border border-canvas-border bg-canvas-surface p-4 shadow-sm';
const buttonClass =
  'inline-flex min-h-11 items-center justify-center rounded-md px-4 font-sans text-14 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60';

function describeError(error: unknown): string {
  if (error instanceof ZodError) return 'The server returned an unexpected response.';
  return error instanceof Error && error.message ? error.message : 'Unknown error';
}

function parseRefs(value: string | null): string[] {
  const refs = (value ?? '').split(',').map(ref => ref.trim()).filter(Boolean);
  return [...new Set(refs)];
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function RequestsPage() {
  const screens = useMemo(() => screenList(loadScreens()), []);
  const screenById = useMemo(
    () => new Map<string, ScreenManifest>(screens.map(entry => [entry.manifest.id, entry.manifest])),
    [screens],
  );

  const [searchParams] = useSearchParams();
  const [title, setTitle] = useState('');
  const [requirements, setRequirements] = useState('');
  const [references, setReferences] = useState<string[]>(() =>
    parseRefs(searchParams.get('refs')).filter(ref => screenById.has(ref)),
  );
  const [flowId, setFlowId] = useState(() => searchParams.get('flow') ?? '');
  const [attachFrom, setAttachFrom] = useState(() => {
    const value = searchParams.get('from') ?? '';
    return screenById.has(value) ? value : '';
  });
  const [attachHotspot, setAttachHotspot] = useState(() => {
    const screenId = searchParams.get('from') ?? '';
    const value = searchParams.get('hotspot') ?? '';
    if (!screenById.has(screenId)) return '';
    return screenById.get(screenId)?.hotspots.some(hotspot => hotspot.id === value) ? value : '';
  });

  const [flowsState, setFlowsState] = useState<LoadState<FlowDefinition[]>>({ status: 'loading' });
  const [requestsState, setRequestsState] = useState<LoadState<DesignRequest[]>>({ status: 'loading' });
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const requestsLoadId = useRef(0);

  const clearCopyTimer = useCallback(() => {
    if (copyTimer.current !== null) {
      clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearCopyTimer();
    };
  }, [clearCopyTimer]);

  const loadFlows = useCallback(() => {
    setFlowsState({ status: 'loading' });
    return listFlows()
      .then(data => setFlowsState({ status: 'ready', data }))
      .catch((error: unknown) =>
        setFlowsState({ status: 'error', message: `Could not load flows: ${describeError(error)}` }),
      );
  }, []);

  const loadRequests = useCallback(() => {
    const loadId = requestsLoadId.current + 1;
    requestsLoadId.current = loadId;
    setRequestsState({ status: 'loading' });
    return listRequests()
      .then(data => {
        if (requestsLoadId.current === loadId) setRequestsState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (requestsLoadId.current === loadId) {
          setRequestsState({ status: 'error', message: `Could not load requests: ${describeError(error)}` });
        }
      });
  }, []);

  const refresh = useCallback(() => {
    void loadFlows();
    void loadRequests();
  }, [loadFlows, loadRequests]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (flowsState.status !== 'ready') return;
    const matchedFlow = flowId ? flowsState.data.find(flow => flow.id === flowId) : undefined;
    if (flowId && !matchedFlow) {
      setFlowId('');
      return;
    }
    const fromAllowed = attachFrom === ''
      ? true
      : matchedFlow
        ? matchedFlow.screenIds.includes(attachFrom) && screenById.has(attachFrom)
        : screenById.has(attachFrom);
    if (!fromAllowed) {
      setAttachFrom('');
      setAttachHotspot('');
      return;
    }
    if (attachHotspot) {
      const hotspots = screenById.get(attachFrom)?.hotspots ?? [];
      if (!hotspots.some(hotspot => hotspot.id === attachHotspot)) setAttachHotspot('');
    }
  }, [flowsState, flowId, attachFrom, attachHotspot, screenById]);

  const flows = flowsState.status === 'ready' ? flowsState.data : [];
  const selectedFlow = flows.find(flow => flow.id === flowId);

  const flowOptions = flows.map(flow => ({ value: flow.id, label: flow.name }));
  const sourceOptions = flowId
    ? (selectedFlow?.screenIds ?? []).map(id => ({ value: id, label: screenById.get(id)?.title ?? id }))
    : screens.map(entry => ({ value: entry.manifest.id, label: entry.manifest.title }));
  const hotspotOptions = (screenById.get(attachFrom)?.hotspots ?? []).map(hotspot => ({
    value: hotspot.id,
    label: `${hotspot.label} (${hotspot.id})`,
  }));

  const groups = (Object.keys(SCREEN_GROUP_LABELS) as ScreenManifest['group'][]).map(group => ({
    group,
    label: SCREEN_GROUP_LABELS[group],
    entries: screens.filter(entry => entry.manifest.group === group),
  }));

  function toggleReference(id: string, checked: boolean) {
    setReferences(current =>
      checked ? [...current.filter(ref => ref !== id), id] : current.filter(ref => ref !== id),
    );
  }

  function handleFlowChange(value: string) {
    setFlowId(value);
    setAttachFrom('');
    setAttachHotspot('');
  }

  function handleSourceChange(value: string) {
    setAttachFrom(value);
    setAttachHotspot('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedRequirements = requirements.trim();
    if (!trimmedTitle || !trimmedRequirements) {
      setStatusMessage(null);
      setFormError(TITLE_REQUIRED);
      return;
    }
    const normalizedReferences = references.filter(ref => screenById.has(ref));
    const loadedFlows = flowsState.status === 'ready' ? flowsState.data : null;
    const normalizedFlowId = loadedFlows
      ? (flowId && loadedFlows.some(flow => flow.id === flowId) ? flowId : '')
      : flowId;
    const flowScreenIds = loadedFlows && normalizedFlowId
      ? loadedFlows.find(flow => flow.id === normalizedFlowId)?.screenIds ?? null
      : null;
    const normalizedAttachFrom =
      attachFrom && screenById.has(attachFrom) && (!flowScreenIds || flowScreenIds.includes(attachFrom))
        ? attachFrom
        : '';
    const normalizedAttachHotspot =
      normalizedAttachFrom && screenById.get(normalizedAttachFrom)?.hotspots.some(hotspot => hotspot.id === attachHotspot)
        ? attachHotspot
        : '';
    const attachComplete = Boolean(normalizedFlowId && normalizedAttachFrom && normalizedAttachHotspot);
    if ((normalizedAttachFrom || normalizedAttachHotspot) && !attachComplete) {
      setStatusMessage(null);
      setFormError(ATTACH_INCOMPLETE);
      return;
    }

    const payload = {
      title: trimmedTitle,
      requirements: trimmedRequirements,
      references: normalizedReferences,
      flowId: normalizedFlowId || null,
      attachTo: attachComplete ? { screenId: normalizedAttachFrom, hotspotId: normalizedAttachHotspot } : null,
    };
    const parsed = createDesignRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setStatusMessage(null);
      setFormError(INVALID_SELECTION);
      return;
    }

    setFormError(null);
    setStatusMessage(null);
    setSaving(true);
    try {
      const request = await createRequest(payload);
      if (!mounted.current) return;
      requestsLoadId.current += 1;
      setRequestsState(current => ({
        status: 'ready',
        data: [
          request,
          ...(current.status === 'ready' ? current.data.filter(item => item.id !== request.id) : []),
        ],
      }));
      setTitle('');
      setRequirements('');
      setStatusMessage('Request saved.');
    } catch (error: unknown) {
      if (mounted.current) setFormError(`Could not save request: ${describeError(error)}`);
    } finally {
      if (mounted.current) setSaving(false);
    }
  }

  async function copyPrompt(request: DesignRequest) {
    clearCopyTimer();
    setCopiedId(null);
    setCopyError(null);
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      setCopyError(COPY_UNAVAILABLE);
      return;
    }
    try {
      await clipboard.writeText(buildAgentPrompt(request));
    } catch {
      if (mounted.current) setCopyError(COPY_FAILED);
      return;
    }
    if (!mounted.current) return;
    setCopiedId(request.id);
    copyTimer.current = setTimeout(() => {
      copyTimer.current = null;
      setCopiedId(null);
    }, COPY_RESET_MS);
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">Requests</h1>
          <p className="font-sans text-14 leading-body text-on-canvas-muted">
            Describe a design change and hand it to the agent with a pickup prompt.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className={`${buttonClass} border border-canvas-border bg-canvas-surface text-on-canvas`}
        >
          Refresh
        </button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="composer-heading" className={cardClass}>
          <h2 id="composer-heading" className="font-sans text-18 font-semibold leading-body text-on-canvas">
            New design request
          </h2>

          {flowsState.status === 'error' ? (
            <p role="alert" className="font-sans text-14 font-semibold text-red-900">{flowsState.message}</p>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="request-title" className={labelClass}>Title</label>
              <input
                id="request-title"
                type="text"
                required
                value={title}
                onChange={event => setTitle(event.target.value)}
                placeholder="Short name for the change"
                className={fieldClass}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="request-requirements" className={labelClass}>Requirements</label>
              <textarea
                id="request-requirements"
                required
                rows={5}
                value={requirements}
                onChange={event => setRequirements(event.target.value)}
                placeholder="Describe the change to an existing screen, or the new screen to create, including states and copy."
                className={`${fieldClass} min-h-32 py-2 leading-body`}
              />
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className={labelClass}>Reference screens</legend>
              <div className="flex max-h-72 flex-col gap-4 overflow-y-auto pe-1">
                {groups
                  .filter(group => group.entries.length > 0)
                  .map(group => (
                    <div key={group.group} className="flex flex-col gap-2">
                      <p className="font-sans text-12 font-semibold uppercase leading-body text-on-canvas-muted">
                        {group.label}
                      </p>
                      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                        {group.entries.map(({ manifest }) => (
                          <li key={manifest.id}>
                            <label className="flex min-h-11 items-center gap-3 rounded-md px-2 font-sans text-14 leading-body text-on-canvas hover:bg-canvas">
                              <input
                                type="checkbox"
                                checked={references.includes(manifest.id)}
                                onChange={event => toggleReference(manifest.id, event.target.checked)}
                                className="h-4 w-4 accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                              />
                              <span>
                                {manifest.title}{' '}
                                <span className="font-mono text-12 text-on-canvas-muted">{manifest.id}</span>
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-2">
                <label htmlFor="request-flow" className={labelClass}>Flow (optional)</label>
                <select
                  id="request-flow"
                  value={flowId}
                  onChange={event => handleFlowChange(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">None</option>
                  {flowOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="request-attach-source" className={labelClass}>Attach source screen</label>
                <select
                  id="request-attach-source"
                  value={attachFrom}
                  onChange={event => handleSourceChange(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">None</option>
                  {sourceOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="request-attach-hotspot" className={labelClass}>Attach hotspot</label>
                <select
                  id="request-attach-hotspot"
                  value={attachHotspot}
                  onChange={event => setAttachHotspot(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">None</option>
                  {hotspotOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {formError ? (
              <p role="alert" className="font-sans text-14 font-semibold text-red-900">{formError}</p>
            ) : null}
            <div role="status" aria-live="polite" className="font-sans text-14 font-semibold text-on-canvas">
              {statusMessage}
            </div>

            <div>
              <button
                type="submit"
                disabled={saving}
                className={`${buttonClass} bg-brand text-on-primary`}
              >
                Send design request
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="requests-heading" className={cardClass}>
          <h2 id="requests-heading" className="font-sans text-18 font-semibold leading-body text-on-canvas">
            Design requests
          </h2>

          <div role="status" aria-live="polite" className="font-sans text-14 font-semibold text-on-canvas">
            {copiedId ? COPY_SUCCESS : null}
          </div>
          {copyError ? (
            <p role="alert" className="font-sans text-14 font-semibold text-red-900">{copyError}</p>
          ) : null}

          {requestsState.status === 'loading' ? (
            <p className="font-sans text-14 text-on-canvas-muted">Loading requests…</p>
          ) : null}

          {requestsState.status === 'error' ? (
            <p role="alert" className="font-sans text-14 font-semibold text-red-900">{requestsState.message}</p>
          ) : null}

          {requestsState.status === 'ready' && requestsState.data.length === 0 ? (
            <p className="font-sans text-14 text-on-canvas-muted">No design requests yet.</p>
          ) : null}

          {requestsState.status === 'ready' && requestsState.data.length > 0 ? (
            <ul className="flex flex-col gap-4">
              {requestsState.data.map(request => (
                <li key={request.id} className="flex flex-col gap-3 rounded-md border border-canvas-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-sans text-16 font-semibold leading-body text-on-canvas">{request.title}</h3>
                    <span className="shrink-0 rounded-full border border-canvas-border px-2 py-0.5 font-sans text-12 font-semibold leading-body text-on-canvas-muted">
                      {STATUS_LABELS[request.status]}
                    </span>
                  </div>
                  <p className="whitespace-pre-line font-sans text-14 leading-body text-on-canvas">{request.requirements}</p>
                  <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 font-sans text-12 leading-body text-on-canvas-muted">
                    <dt className="font-semibold">References</dt>
                    <dd className="text-on-canvas">{request.references.length > 0 ? request.references.join(', ') : 'None'}</dd>
                    <dt className="font-semibold">Flow</dt>
                    <dd className="text-on-canvas">{request.flowId ?? 'None'}</dd>
                    <dt className="font-semibold">Attach</dt>
                    <dd className="text-on-canvas">
                      {request.attachTo ? `${request.attachTo.screenId}.${request.attachTo.hotspotId}` : 'None'}
                    </dd>
                    <dt className="font-semibold">Created</dt>
                    <dd className="text-on-canvas">{formatDate(request.createdAt)}</dd>
                  </dl>
                  <pre className="whitespace-pre-wrap break-all rounded-md bg-canvas px-3 py-2 font-mono text-12 leading-body text-on-canvas">
                    <code>{buildAgentPrompt(request)}</code>
                  </pre>
                  <div>
                    <button
                      type="button"
                      onClick={() => void copyPrompt(request)}
                      className={`${buttonClass} border border-canvas-border bg-canvas-surface text-on-canvas`}
                    >
                      {copiedId === request.id ? 'Copied!' : 'Copy agent prompt'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>
    </div>
  );
}

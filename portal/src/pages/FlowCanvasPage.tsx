import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FlowCanvas } from '../components/flow/FlowCanvas';
import { listFlows, saveFlow } from '../lib/api';
import { loadScreens } from '../lib/screens';
import type { FlowDefinition } from '../lib/schemas';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; flow: FlowDefinition | null };

type SaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved' }
  | { status: 'error'; message: string };

function describeError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Unknown error';
}

export default function FlowCanvasPage() {
  const { flowId = '' } = useParams();
  const screens = useMemo(() => loadScreens(), []);
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [flow, setFlow] = useState<FlowDefinition | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  const pendingSave = useRef<FlowDefinition | null>(null);
  const saving = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadState({ status: 'loading' });
    listFlows()
      .then(flows => {
        if (cancelled) return;
        const found = flows.find(item => item.id === flowId) ?? null;
        setFlow(found);
        setSaveState({ status: 'idle' });
        setLoadState({ status: 'ready', flow: found });
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadState({ status: 'error', message: `Could not load flow: ${describeError(error)}` });
      });
    return () => {
      cancelled = true;
    };
  }, [flowId]);

  async function flushSaves() {
    if (saving.current) return;
    saving.current = true;
    try {
      while (pendingSave.current) {
        const next = pendingSave.current;
        pendingSave.current = null;
        try {
          await saveFlow(next);
          if (!mounted.current) return;
          if (!pendingSave.current) setSaveState({ status: 'saved' });
        } catch (error) {
          if (!mounted.current) return;
          if (!pendingSave.current) {
            setSaveState({ status: 'error', message: `Could not save flow: ${describeError(error)}` });
            return;
          }
        }
      }
    } finally {
      saving.current = false;
    }
  }

  function handleChange(next: FlowDefinition) {
    setFlow(next);
    pendingSave.current = next;
    setSaveState({ status: 'saving' });
    void flushSaves();
  }

  if (loadState.status === 'loading') {
    return <p className="font-sans text-14 text-on-canvas-muted">Loading flow…</p>;
  }

  if (loadState.status === 'error') {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="font-sans text-14 text-red-900">{loadState.message}</p>
        <Link to="/flows" className="inline-flex min-h-11 items-center font-sans text-14 font-semibold text-on-canvas underline">
          Back to flows
        </Link>
      </div>
    );
  }

  if (!flow) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">Flow not found</h1>
        <p className="font-sans text-14 text-on-canvas-muted">No flow matches “{flowId}”.</p>
        <Link to="/flows" className="inline-flex min-h-11 items-center font-sans text-14 font-semibold text-on-canvas underline">
          Back to flows
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">{flow.name}</h1>
          <p className="font-sans text-14 leading-body text-on-canvas-muted">{flow.description}</p>
          <div role="status" aria-live="polite" className="font-sans text-12 font-semibold leading-body text-on-canvas-muted">
            {saveState.status === 'saving' ? 'Saving…' : null}
            {saveState.status === 'saved' ? 'Saved' : null}
          </div>
          {saveState.status === 'error' ? (
            <p role="alert" className="font-sans text-14 font-semibold text-red-900">{saveState.message}</p>
          ) : null}
        </div>
        <div className="flex gap-3">
          <Link
            to="/flows"
            className="inline-flex min-h-11 items-center rounded-md border border-canvas-border bg-canvas-surface px-4 font-sans text-14 font-semibold text-on-canvas"
          >
            Back to flows
          </Link>
          <Link
            to={`/flows/${flow.id}/play`}
            className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-sans text-14 font-semibold text-on-primary"
          >
            Run flow
          </Link>
        </div>
      </header>

      <FlowCanvas flow={flow} screens={screens} onChange={handleChange} />
    </div>
  );
}

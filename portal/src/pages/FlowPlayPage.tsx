import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FlowPlayer } from '../components/flow/FlowPlayer';
import { listFlows } from '../lib/api';
import { loadScreens } from '../lib/screens';
import type { FlowDefinition } from '../lib/schemas';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; flow: FlowDefinition | null };

function describeError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Unknown error';
}

export default function FlowPlayPage() {
  const { flowId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const screenParam = searchParams.get('screen');
  const screens = useMemo(() => loadScreens(), []);
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setLoadState({ status: 'loading' });
    listFlows()
      .then(flows => {
        if (cancelled) return;
        const found = flows.find(item => item.id === flowId) ?? null;
        setLoadState({ status: 'ready', flow: found });
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadState({ status: 'error', message: `Could not load flow: ${describeError(error)}` });
      });
    return () => {
      cancelled = true;
    };
  }, [flowId]);

  if (loadState.status === 'loading') {
    return <p className="font-sans text-14 text-on-canvas-muted">Loading flow…</p>;
  }

  if (loadState.status === 'error') {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="font-sans text-14 font-semibold text-red-900">{loadState.message}</p>
        <Link to="/flows" className="inline-flex min-h-11 items-center font-sans text-14 font-semibold text-on-canvas underline">
          Back to flows
        </Link>
      </div>
    );
  }

  if (!loadState.flow) {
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

  const flow = loadState.flow;

  if (screenParam !== null && !(flow.screenIds.includes(screenParam) && Object.hasOwn(screens, screenParam))) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">Screen not found</h1>
        <p role="alert" className="font-sans text-14 font-semibold text-red-900">
          Screen “{screenParam}” is not available in flow “{flow.name}”.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link to="/flows" className="inline-flex min-h-11 items-center font-sans text-14 font-semibold text-on-canvas underline">
            Back to flows
          </Link>
          <Link to={`/flows/${flow.id}`} className="inline-flex min-h-11 items-center font-sans text-14 font-semibold text-on-canvas underline">
            Edit flow
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">{flow.name}</h1>
          <p className="font-sans text-14 leading-body text-on-canvas-muted">Play mode</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/flows"
            className="inline-flex min-h-11 items-center rounded-md border border-canvas-border bg-canvas-surface px-4 font-sans text-14 font-semibold text-on-canvas"
          >
            All flows
          </Link>
          <Link
            to={`/flows/${flow.id}`}
            className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-sans text-14 font-semibold text-on-primary"
          >
            Edit flow
          </Link>
        </div>
      </header>

      <FlowPlayer flow={flow} screens={screens} initialScreenId={screenParam ?? undefined} />
    </div>
  );
}

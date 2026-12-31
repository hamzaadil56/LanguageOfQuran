import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listFlows } from '../lib/api';
import { loadScreens } from '../lib/screens';
import type { FlowDefinition } from '../lib/schemas';

type FlowsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; flows: FlowDefinition[] };

function describeError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Unknown error';
}

export default function FlowsPage() {
  const screens = useMemo(() => loadScreens(), []);
  const [state, setState] = useState<FlowsState>({ status: 'loading' });

  const load = useCallback(() => {
    setState({ status: 'loading' });
    return listFlows()
      .then(flows => setState({ status: 'ready', flows }))
      .catch((error: unknown) =>
        setState({ status: 'error', message: `Could not load flows: ${describeError(error)}` }),
      );
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">Flows</h1>
          <p className="font-sans text-14 leading-body text-on-canvas-muted">
            Click-through flows that connect mirrored screens through their hotspots.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="min-h-11 rounded-md border border-canvas-border bg-canvas-surface px-4 font-sans text-14 font-semibold text-on-canvas"
        >
          Refresh
        </button>
      </header>

      {state.status === 'loading' ? (
        <p className="font-sans text-14 text-on-canvas-muted">Loading flows…</p>
      ) : null}

      {state.status === 'error' ? (
        <p role="alert" className="font-sans text-14 text-red-900">{state.message}</p>
      ) : null}

      {state.status === 'ready' && state.flows.length === 0 ? (
        <p className="font-sans text-14 text-on-canvas-muted">
          No flows yet. Add a JSON flow under portal/src/flows and refresh.
        </p>
      ) : null}

      {state.status === 'ready' && state.flows.length > 0 ? (
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {state.flows.map(flow => {
            const start = Object.hasOwn(screens, flow.startScreenId)
              ? screens[flow.startScreenId].manifest.title
              : flow.startScreenId;
            return (
              <li
                key={flow.id}
                className="flex flex-col gap-4 rounded-lg border border-canvas-border bg-canvas-surface p-4 shadow-sm"
              >
                <div className="flex flex-col gap-1">
                  <h2 className="font-sans text-18 font-semibold leading-body text-on-canvas">{flow.name}</h2>
                  <span className="font-mono text-12 leading-body text-on-canvas-muted">{flow.id}</span>
                  <p className="font-sans text-14 leading-body text-on-canvas-muted">{flow.description}</p>
                </div>
                <dl className="grid grid-cols-2 gap-2 font-sans text-12 leading-body text-on-canvas-muted">
                  <dt className="font-semibold">Start screen</dt>
                  <dd className="text-on-canvas">{start} ({flow.startScreenId})</dd>
                  <dt className="font-semibold">Screens</dt>
                  <dd className="text-on-canvas">{flow.screenIds.length}</dd>
                  <dt className="font-semibold">Connections</dt>
                  <dd className="text-on-canvas">{flow.edges.length}</dd>
                </dl>
                <div className="flex gap-3">
                  <Link
                    to={`/flows/${flow.id}`}
                    aria-label={`Edit flow ${flow.name}`}
                    className="inline-flex min-h-11 items-center rounded-md border border-canvas-border px-4 font-sans text-14 font-semibold text-on-canvas"
                  >
                    Edit
                  </Link>
                  <Link
                    to={`/flows/${flow.id}/play`}
                    aria-label={`Run flow ${flow.name}`}
                    className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-sans text-14 font-semibold text-on-primary"
                  >
                    Run
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

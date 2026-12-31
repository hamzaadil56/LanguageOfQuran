import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PhoneFrame } from '../components/PhoneFrame';
import { exportHandoff, listFlows } from '../lib/api';
import { loadScreens, SCREEN_GROUP_LABELS } from '../lib/screens';
import type { FlowDefinition } from '../lib/schemas';
import type { PreviewTheme } from '../lib/types';

type HandoffState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; path: string }
  | { status: 'error'; message: string };

export default function ScreenDetailPage() {
  const { screenId = '' } = useParams();
  const screens = useMemo(() => loadScreens(), []);
  const entry = Object.prototype.hasOwnProperty.call(screens, screenId) ? screens[screenId] : undefined;
  const [theme, setTheme] = useState<PreviewTheme>('light');
  const [flows, setFlows] = useState<FlowDefinition[]>([]);
  const [flowsError, setFlowsError] = useState(false);
  const [handoff, setHandoff] = useState<HandoffState>({ status: 'idle' });

  useEffect(() => {
    let cancelled = false;
    listFlows()
      .then(loaded => {
        if (!cancelled) setFlows(loaded);
      })
      .catch(() => {
        if (!cancelled) setFlowsError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!entry) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">Screen not found</h1>
        <p className="font-sans text-14 text-on-canvas-muted">No screen matches “{screenId}”.</p>
        <Link to="/" className="inline-flex min-h-11 items-center font-sans text-14 font-semibold text-on-canvas underline">
          Back to screens
        </Link>
      </div>
    );
  }

  const { manifest, Component } = entry;
  const { id, title, description, source, hotspots } = manifest;
  const containingFlows = flows.filter(flow => flow.screenIds.includes(id));
  const requestHref = `/requests?refs=${encodeURIComponent(id)}`;
  const exporting = handoff.status === 'loading';

  async function handleExport() {
    setHandoff({ status: 'loading' });
    try {
      const result = await exportHandoff(id);
      setHandoff({ status: 'done', path: result.path });
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown error';
      setHandoff({ status: 'error', message: `Could not export handoff: ${detail}` });
    }
  }

  return (
    <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-10">
      <section aria-label="Preview" className="flex flex-col items-start gap-4">
        <button
          type="button"
          onClick={() => setTheme(current => (current === 'light' ? 'dark' : 'light'))}
          className="min-h-11 rounded-md border border-canvas-border bg-canvas-surface px-4 font-sans text-14 font-semibold text-on-canvas"
        >
          {theme === 'light' ? 'Dark preview' : 'Light preview'}
        </button>
        <div inert>
          <PhoneFrame theme={theme} label={`${title} preview`}>
            <Component onHotspot={() => undefined} />
          </PhoneFrame>
        </div>
        <p className="font-sans text-12 leading-body text-on-canvas-muted">
          Preview is read-only. Open a flow in Play mode to test hotspots.
        </p>
      </section>

      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <header className="flex flex-col gap-3">
          <Link to="/" className="inline-flex min-h-11 w-fit items-center font-sans text-14 font-semibold text-on-canvas-muted underline">
            Back to screens
          </Link>
          <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">{title}</h1>
          <span className="w-fit rounded-full bg-canvas-alt px-3 py-1 font-sans text-12 font-semibold text-on-canvas">
            {SCREEN_GROUP_LABELS[manifest.group]}
          </span>
          <p className="font-sans text-14 leading-body text-on-canvas">{description}</p>
        </header>

        <dl className="grid gap-3 font-sans text-14 leading-body text-on-canvas">
          <div className="flex flex-col gap-1">
            <dt className="text-12 font-semibold text-on-canvas-muted">Source</dt>
            <dd>
              {source ? <code className="font-mono text-13 break-all">{source}</code> : 'New screen'}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-12 font-semibold text-on-canvas-muted">Screen ID</dt>
            <dd>
              <code className="font-mono text-13">{id}</code>
            </dd>
          </div>
        </dl>

        <section aria-labelledby="hotspots-heading" className="flex flex-col gap-2">
          <h2 id="hotspots-heading" className="font-sans text-16 font-semibold text-on-canvas">Hotspots</h2>
          {hotspots.length === 0 ? (
            <p className="font-sans text-14 text-on-canvas-muted">No hotspots.</p>
          ) : (
            <ul className="flex flex-col gap-2 font-sans text-14 text-on-canvas">
              {hotspots.map(hotspot => (
                <li key={hotspot.id} className="flex flex-wrap gap-2">
                  <code className="font-mono text-13">{hotspot.id}</code>
                  <span>{hotspot.label}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="flows-heading" className="flex flex-col gap-2">
          <h2 id="flows-heading" className="font-sans text-16 font-semibold text-on-canvas">Flows</h2>
          {flowsError ? (
            <p role="alert" className="font-sans text-14 font-semibold text-red-900">Could not load flows.</p>
          ) : containingFlows.length === 0 ? (
            <p className="font-sans text-14 text-on-canvas-muted">No flows include this screen.</p>
          ) : (
            <ul className="flex flex-col gap-2 font-sans text-14">
              {containingFlows.map(flow => (
                <li key={flow.id}>
                  <Link to={`/flows/${flow.id}`} className="inline-flex min-h-11 items-center font-semibold text-on-canvas underline">
                    {flow.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            to={requestHref}
            className="flex min-h-11 items-center rounded-md bg-brand px-4 font-sans text-14 font-semibold text-on-primary"
          >
            Request change
          </Link>
          <Link
            to={requestHref}
            className="flex min-h-11 items-center rounded-md border border-canvas-border bg-canvas-surface px-4 font-sans text-14 font-semibold text-on-canvas"
          >
            New screen from this
          </Link>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="min-h-11 rounded-md bg-accent px-4 font-sans text-14 font-semibold text-on-accent disabled:cursor-not-allowed disabled:bg-muted"
          >
            {exporting ? 'Exporting handoff…' : 'Export handoff'}
          </button>
        </div>

        {handoff.status === 'done' ? (
          <p role="status" className="font-sans text-14 text-on-canvas">
            Handoff written to <code className="font-mono text-13">{handoff.path}</code>
          </p>
        ) : null}
        {handoff.status === 'error' ? (
          <p role="alert" className="font-sans text-14 font-semibold text-on-canvas">
            {handoff.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}

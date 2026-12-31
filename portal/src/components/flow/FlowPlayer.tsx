import { useState } from 'react';
import { PhoneFrame } from '../PhoneFrame';
import { resolveEdge } from '../../lib/flowGraph';
import type { FlowDefinition } from '../../lib/schemas';
import type { PreviewTheme, ScreenEntry } from '../../lib/types';

interface FlowPlayerProps {
  flow: FlowDefinition;
  screens: Record<string, ScreenEntry>;
  initialScreenId?: string;
  initialTheme?: PreviewTheme;
}

const buttonClass =
  'inline-flex min-h-11 items-center rounded-md border border-canvas-border bg-canvas-surface px-4 font-sans text-14 font-semibold text-on-canvas disabled:opacity-50';

export function FlowPlayer({ flow, screens, initialScreenId, initialTheme = 'light' }: FlowPlayerProps) {
  const startId = (() => {
    if (initialScreenId && flow.screenIds.includes(initialScreenId) && Object.hasOwn(screens, initialScreenId)) {
      return initialScreenId;
    }
    return flow.startScreenId;
  })();

  const [stack, setStack] = useState<string[]>([startId]);
  const [theme, setTheme] = useState<PreviewTheme>(initialTheme);
  const [showHotspots, setShowHotspots] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const currentId = stack[stack.length - 1];
  const currentEntry = Object.hasOwn(screens, currentId) ? screens[currentId] : undefined;
  const currentTitle = currentEntry?.manifest.title ?? currentId;
  const nextTheme: PreviewTheme = theme === 'light' ? 'dark' : 'light';

  function handleHotspot(hotspotId: string) {
    if (!currentEntry) return;
    const edge = resolveEdge(flow, currentId, hotspotId);
    if (!edge) {
      const label = currentEntry.manifest.hotspots.find((hotspot) => hotspot.id === hotspotId)?.label;
      setNotice(`No connection for "${label ?? hotspotId}" in this flow.`);
      return;
    }
    setNotice(null);
    setStack((previous) => [...previous, edge.to]);
  }

  function handleBack() {
    setNotice(null);
    setStack((previous) => (previous.length > 1 ? previous.slice(0, -1) : previous));
  }

  function handleRestart() {
    setNotice(null);
    setStack([startId]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-sans text-14 font-semibold leading-body text-on-canvas-muted">{flow.name}</p>
          <h2 className="font-sans text-20 font-bold leading-body text-on-canvas">{currentTitle}</h2>
          <p className="font-mono text-12 leading-body text-on-canvas-muted">{currentId}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={buttonClass} disabled={stack.length === 1} onClick={handleBack}>
            Back
          </button>
          <button type="button" className={buttonClass} onClick={handleRestart}>
            Restart
          </button>
          <button
            type="button"
            className={buttonClass}
            aria-pressed={showHotspots}
            onClick={() => setShowHotspots((value) => !value)}
          >
            Hotspots
          </button>
          <button type="button" className={buttonClass} onClick={() => setTheme(nextTheme)}>
            {nextTheme === 'dark' ? 'Dark preview' : 'Light preview'}
          </button>
        </div>
      </div>

      <div role="status" aria-live="polite" className="font-sans text-14 font-semibold leading-body text-on-canvas">
        {notice}
      </div>

      <div className="flex justify-center rounded-xl bg-canvas-alt p-8">
        {currentEntry ? (
          <PhoneFrame theme={theme} showHotspots={showHotspots} label={`${currentTitle} preview`}>
            <currentEntry.Component onHotspot={handleHotspot} />
          </PhoneFrame>
        ) : (
          <p role="alert" className="font-sans text-14 font-semibold text-red-900">
            Screen &quot;{currentId}&quot; is not registered.
          </p>
        )}
      </div>
    </div>
  );
}

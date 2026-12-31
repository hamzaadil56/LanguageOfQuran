import { useId, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import {
  addScreenToFlow,
  getLayout,
  removeEdge,
  upsertEdge,
  validateFlow,
  withNodePosition,
  type NodePosition,
} from '../../lib/flowGraph';
import { placeEdgeLabels } from '../../lib/edgeLabels';
import type { FlowDefinition } from '../../lib/schemas';
import type { ScreenEntry } from '../../lib/types';

const NODE_WIDTH = 190;
const NODE_HEIGHT = 96;
const STAGE_PADDING = 64;

interface FlowCanvasProps {
  flow: FlowDefinition;
  screens: Record<string, ScreenEntry>;
  onChange: (next: FlowDefinition) => void;
}

interface DragState {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  origin: NodePosition;
  dx: number;
  dy: number;
}

function titleOf(screens: Record<string, ScreenEntry>, id: string): string {
  return Object.hasOwn(screens, id) ? screens[id].manifest.title : id;
}

function hotspotsOf(screens: Record<string, ScreenEntry>, id: string) {
  return Object.hasOwn(screens, id) ? screens[id].manifest.hotspots : [];
}

function clampPosition(position: NodePosition): NodePosition {
  return { x: Math.max(0, Math.round(position.x)), y: Math.max(0, Math.round(position.y)) };
}

function SelectField({
  label,
  value,
  onChange,
  disabled,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-sans text-12 font-semibold leading-body text-on-canvas-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={event => onChange(event.target.value)}
        className="min-h-11 rounded-md border border-canvas-border bg-canvas-surface px-2 font-sans text-14 text-on-canvas disabled:opacity-50"
      >
        {children}
      </select>
    </div>
  );
}

export function FlowCanvas({ flow, screens, onChange }: FlowCanvasProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [pickedSource, setPickedSource] = useState<string | null>(null);
  const [pickedHotspot, setPickedHotspot] = useState<string | null>(null);
  const [pickedTarget, setPickedTarget] = useState<string | null>(null);
  const [pickedAddScreen, setPickedAddScreen] = useState<string | null>(null);

  const layout = getLayout(flow);
  const positionOf = (id: string): NodePosition => {
    const base = layout[id];
    if (drag?.id === id) {
      return clampPosition({ x: drag.origin.x + drag.dx, y: drag.origin.y + drag.dy });
    }
    return base;
  };

  const flowScreens = flow.screenIds;
  const defaultSource =
    flowScreens.find(id => hotspotsOf(screens, id).length > 0) ?? flowScreens[0] ?? '';
  const source = pickedSource !== null && flowScreens.includes(pickedSource) ? pickedSource : defaultSource;
  const sourceHotspots = hotspotsOf(screens, source);
  const hotspot =
    pickedHotspot !== null && sourceHotspots.some(item => item.id === pickedHotspot)
      ? pickedHotspot
      : (sourceHotspots[0]?.id ?? '');
  const hotspotLabel = sourceHotspots.find(item => item.id === hotspot)?.label;
  const defaultTarget = flowScreens.find(id => id !== source) ?? '';
  const target = pickedTarget !== null && flowScreens.includes(pickedTarget) ? pickedTarget : defaultTarget;

  const addCandidates = Object.keys(screens)
    .filter(id => !flowScreens.includes(id))
    .sort((a, b) => titleOf(screens, a).localeCompare(titleOf(screens, b)));
  const addScreenId =
    pickedAddScreen !== null && addCandidates.includes(pickedAddScreen)
      ? pickedAddScreen
      : (addCandidates[0] ?? '');

  const canAddConnection = source !== '' && hotspot !== '' && target !== '' && hotspotLabel !== undefined;
  const errors = validateFlow(flow, screens);

  const stageWidth = Math.max(0, ...flowScreens.map(id => positionOf(id).x + NODE_WIDTH)) + STAGE_PADDING;
  const stageHeight = Math.max(0, ...flowScreens.map(id => positionOf(id).y + NODE_HEIGHT)) + STAGE_PADDING;

  const drawnEdges = flow.edges.flatMap(edge => {
    if (!Object.hasOwn(layout, edge.from) || !Object.hasOwn(layout, edge.to)) return [];
    const from = positionOf(edge.from);
    const to = positionOf(edge.to);
    return [{
      id: edge.id,
      text: edge.hotspot,
      x1: from.x + NODE_WIDTH,
      y1: from.y + NODE_HEIGHT / 2,
      x2: to.x,
      y2: to.y + NODE_HEIGHT / 2,
    }];
  });
  const obstacles = flowScreens.map(id => {
    const position = positionOf(id);
    const hotspotCount = hotspotsOf(screens, id).length;
    const listHeight = hotspotCount > 0 ? 12 + 28 * Math.ceil(hotspotCount / 2) : 0;
    return { x: position.x, y: position.y, width: NODE_WIDTH, height: NODE_HEIGHT + listHeight };
  });
  const labelCenters = placeEdgeLabels(drawnEdges, obstacles);

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>, id: string) {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag({
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: layout[id],
      dx: 0,
      dy: 0,
    });
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    setDrag({ ...drag, dx: event.clientX - drag.startX, dy: event.clientY - drag.startY });
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    setDrag(null);
    if (drag.dx === 0 && drag.dy === 0) return;
    onChange(withNodePosition(flow, drag.id, clampPosition({
      x: drag.origin.x + drag.dx,
      y: drag.origin.y + drag.dy,
    })));
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative min-h-[360px] overflow-auto rounded-lg border border-stone-300 bg-stone-100">
        <div className="relative" style={{ width: stageWidth, height: stageHeight }}>
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
            <defs>
              <marker id="flow-canvas-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" className="fill-stone-600" />
              </marker>
            </defs>
            {drawnEdges.map(edge => (
              <line
                key={edge.id}
                x1={edge.x1}
                y1={edge.y1}
                x2={edge.x2}
                y2={edge.y2}
                markerEnd="url(#flow-canvas-arrow)"
                className="stroke-stone-600"
                strokeWidth={2}
              />
            ))}
          </svg>

          {flowScreens.map(id => {
            const position = positionOf(id);
            const entry = Object.hasOwn(screens, id) ? screens[id] : undefined;
            const selected = selectedId === id;
            const isStart = flow.startScreenId === id;
            return (
              <div
                key={id}
                className={[
                  'absolute w-[190px] overflow-hidden rounded-lg border bg-canvas-surface shadow-sm',
                  selected ? 'border-stone-700 ring-2 ring-stone-700' : 'border-stone-300',
                ].join(' ')}
                style={{ left: position.x, top: position.y }}
              >
                <button
                  type="button"
                  aria-label={`Select ${titleOf(screens, id)}`}
                  aria-pressed={selected}
                  onPointerDown={event => handlePointerDown(event, id)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={() => setDrag(null)}
                  onClick={() => setSelectedId(id)}
                  className="flex w-full cursor-grab touch-none flex-col gap-1 bg-stone-200 px-3 py-2 text-left"
                >
                  <span className="font-sans text-14 font-semibold leading-body text-on-canvas">{titleOf(screens, id)}</span>
                  <span className="font-mono text-12 leading-body text-on-canvas-muted">{id}</span>
                  <span className="flex flex-wrap gap-1 font-sans text-12 font-semibold leading-body">
                    {entry ? (
                      <span className="rounded-full bg-canvas-alt px-2 py-0.5 text-on-canvas">{entry.manifest.group}</span>
                    ) : null}
                    {isStart ? (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-on-canvas">Start</span>
                    ) : null}
                  </span>
                </button>
                {entry && entry.manifest.hotspots.length > 0 ? (
                  <ul className="flex flex-wrap gap-1 px-3 py-2">
                    {entry.manifest.hotspots.map(item => (
                      <li key={item.id} className="rounded-full border border-stone-300 px-2 py-0.5 font-sans text-12 leading-body text-on-canvas-muted">
                        {item.label}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}

          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {drawnEdges.map(edge => {
              const center = labelCenters[edge.id];
              if (!center) return null;
              return (
                <span
                  key={edge.id}
                  data-edge-label={edge.id}
                  className="absolute rounded bg-stone-100/95 px-1 font-sans text-12 font-semibold leading-tight text-stone-700 shadow-sm"
                  style={{ left: center.x, top: center.y, transform: 'translate(-50%, -50%)' }}
                >
                  {edge.text}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <aside aria-label="Flow inspector" className="flex flex-col gap-6 rounded-lg border border-stone-300 bg-canvas-surface p-4">
        {errors.length > 0 ? (
          <div role="alert" className="flex flex-col gap-1 rounded-md border border-red-300 bg-red-50 p-3 font-sans text-12 leading-body text-red-900">
            {errors.map(message => (
              <p key={message}>{message}</p>
            ))}
          </div>
        ) : null}

        <section aria-labelledby="flow-connections-heading" className="flex flex-col gap-3">
          <h2 id="flow-connections-heading" className="font-sans text-16 font-semibold leading-body text-on-canvas">Connections</h2>
          {flow.edges.length === 0 ? (
            <p className="font-sans text-14 text-on-canvas-muted">No connections yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {flow.edges.map(edge => (
                <li key={edge.id} className="flex items-center justify-between gap-2 font-sans text-14 text-on-canvas">
                  <span>{`${edge.from}.${edge.hotspot} → ${edge.to}`}</span>
                  <button
                    type="button"
                    aria-label={`Remove connection ${edge.id}`}
                    onClick={() => onChange(removeEdge(flow, edge.id))}
                    className="min-h-11 rounded-md px-2 font-sans text-14 font-semibold text-on-canvas underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="flow-add-connection-heading" className="flex flex-col gap-3">
          <h2 id="flow-add-connection-heading" className="font-sans text-16 font-semibold leading-body text-on-canvas">Add connection</h2>
          <SelectField
            label="Source screen"
            value={source}
            onChange={value => {
              setPickedSource(value);
              setPickedHotspot(null);
            }}
          >
            {flowScreens.map(id => (
              <option key={id} value={id}>{titleOf(screens, id)}</option>
            ))}
          </SelectField>
          <SelectField
            label="Hotspot"
            value={hotspot}
            disabled={sourceHotspots.length === 0}
            onChange={setPickedHotspot}
          >
            {sourceHotspots.map(item => (
              <option key={item.id} value={item.id}>{`${item.label} (${item.id})`}</option>
            ))}
          </SelectField>
          <SelectField label="Target screen" value={target} onChange={setPickedTarget}>
            {flowScreens.map(id => (
              <option key={id} value={id}>{titleOf(screens, id)}</option>
            ))}
          </SelectField>
          <button
            type="button"
            disabled={!canAddConnection}
            onClick={() => {
              if (!canAddConnection) return;
              onChange(upsertEdge(flow, { from: source, hotspot, to: target, label: hotspotLabel }));
            }}
            className="min-h-11 rounded-md bg-brand px-4 font-sans text-14 font-semibold text-on-primary disabled:opacity-50"
          >
            Add connection
          </button>
        </section>

        <section aria-labelledby="flow-add-screen-heading" className="flex flex-col gap-3">
          <h2 id="flow-add-screen-heading" className="font-sans text-16 font-semibold leading-body text-on-canvas">Flow screens</h2>
          <SelectField
            label="Add screen"
            value={addScreenId}
            disabled={addCandidates.length === 0}
            onChange={setPickedAddScreen}
          >
            {addCandidates.map(id => (
              <option key={id} value={id}>{titleOf(screens, id)}</option>
            ))}
          </SelectField>
          <button
            type="button"
            disabled={addScreenId === ''}
            onClick={() => {
              if (addScreenId === '') return;
              onChange(addScreenToFlow(flow, addScreenId));
            }}
            className="min-h-11 rounded-md border border-canvas-border bg-canvas-surface px-4 font-sans text-14 font-semibold text-on-canvas disabled:opacity-50"
          >
            Add screen to flow
          </button>
        </section>
      </aside>
    </div>
  );
}

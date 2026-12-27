import type { FlowDefinition, FlowEdge, ScreenManifest } from './schemas';
import type { ScreenEntry } from './types';

export interface NodePosition {
  x: number;
  y: number;
}

export function edgeId(from: string, hotspot: string): string {
  return `${from}::${hotspot}`;
}

export function upsertEdge(flow: FlowDefinition, edge: Omit<FlowEdge, 'id'>): FlowDefinition {
  const id = edgeId(edge.from, edge.hotspot);
  const next: FlowEdge = {
    id,
    from: edge.from,
    hotspot: edge.hotspot,
    to: edge.to,
    ...(edge.label !== undefined ? { label: edge.label } : {}),
  };
  return {
    ...flow,
    edges: [...flow.edges.filter((existing) => existing.id !== id), next],
  };
}

export function removeEdge(flow: FlowDefinition, id: string): FlowDefinition {
  return { ...flow, edges: flow.edges.filter((edge) => edge.id !== id) };
}

export function resolveEdge(
  flow: FlowDefinition,
  from: string,
  hotspot: string,
): FlowEdge | undefined {
  return flow.edges.find((edge) => edge.from === from && edge.hotspot === hotspot);
}

export function addScreenToFlow(flow: FlowDefinition, screenId: string): FlowDefinition {
  if (flow.screenIds.includes(screenId)) return flow;
  return { ...flow, screenIds: [...flow.screenIds, screenId] };
}

export function withNodePosition(
  flow: FlowDefinition,
  screenId: string,
  position: NodePosition,
): FlowDefinition {
  return {
    ...flow,
    layout: { ...(flow.layout ?? {}), [screenId]: position },
  };
}

export function autoLayout(flow: Pick<FlowDefinition, 'screenIds'>): Record<string, NodePosition> {
  const layout: Record<string, NodePosition> = {};
  flow.screenIds.forEach((screenId, index) => {
    layout[screenId] = {
      x: 32 + (index % 4) * 220,
      y: 32 + Math.floor(index / 4) * 180,
    };
  });
  return layout;
}

export function getLayout(flow: FlowDefinition): Record<string, NodePosition> {
  const auto = autoLayout(flow);
  const stored = flow.layout ?? {};
  const layout: Record<string, NodePosition> = {};
  for (const screenId of flow.screenIds) {
    const storedPosition = Object.hasOwn(stored, screenId) ? stored[screenId] : undefined;
    layout[screenId] = storedPosition ?? auto[screenId];
  }
  return layout;
}

function ownManifest(
  manifestsById: Record<string, ScreenManifest>,
  id: string,
): ScreenManifest | undefined {
  return Object.hasOwn(manifestsById, id) ? manifestsById[id] : undefined;
}

export function validateFlowData(
  flow: FlowDefinition,
  manifestsById: Record<string, ScreenManifest>,
): string[] {
  const errors: string[] = [];

  if (flow.screenIds.length === 0) {
    errors.push('Screen list is empty.');
  }

  if (
    !flow.screenIds.includes(flow.startScreenId) ||
    !ownManifest(manifestsById, flow.startScreenId)
  ) {
    errors.push(`Unknown start screen "${flow.startScreenId}".`);
  }

  for (const screenId of flow.screenIds) {
    if (!ownManifest(manifestsById, screenId)) {
      errors.push(`Unknown screen "${screenId}" in screenIds.`);
    }
  }

  for (const edge of flow.edges) {
    for (const endpoint of [edge.from, edge.to]) {
      if (!flow.screenIds.includes(endpoint) || !ownManifest(manifestsById, endpoint)) {
        errors.push(`Edge "${edge.id}" references unknown screen "${endpoint}".`);
      }
    }
  }

  for (const edge of flow.edges) {
    const source = ownManifest(manifestsById, edge.from);
    if (source && !source.hotspots.some((hotspot) => hotspot.id === edge.hotspot)) {
      errors.push(
        `Edge "${edge.id}" references unknown hotspot "${edge.hotspot}" on "${edge.from}".`,
      );
    }
  }

  const seenHotspots = new Set<string>();
  for (const edge of flow.edges) {
    const key = edgeId(edge.from, edge.hotspot);
    if (seenHotspots.has(key)) {
      errors.push(`Duplicate edge for hotspot "${key}".`);
    }
    seenHotspots.add(key);
  }

  for (const edge of flow.edges) {
    const expected = edgeId(edge.from, edge.hotspot);
    if (edge.id !== expected) {
      errors.push(`Edge id "${edge.id}" does not match "${expected}".`);
    }
  }

  return errors;
}

export function validateFlow(
  flow: FlowDefinition,
  screens: Record<string, ScreenEntry>,
): string[] {
  const manifestsById: Record<string, ScreenManifest> = {};
  for (const [id, entry] of Object.entries(screens)) {
    manifestsById[id] = entry.manifest;
  }
  return validateFlowData(flow, manifestsById);
}

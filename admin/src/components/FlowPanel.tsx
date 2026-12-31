'use client';

import type {
  LessonVersionDefinition,
  NodeInput,
  SectionInput,
} from '@loq/contracts';
import { pickEn } from '@/lib/format';

const NODE_KIND_ICONS: Record<string, string> = {
  activity: '✦',
  assessment: '⚑',
  result: '🏁',
};

const NODE_KIND_LABELS: Record<string, string> = {
  activity: 'Activity node',
  assessment: 'Assessment gate',
  result: 'Result node',
};

export default function FlowPanel({
  definition,
  selectedNodeId,
  onChange,
  onSelectNode,
  onManageSections,
}: {
  definition: LessonVersionDefinition;
  selectedNodeId: string | null;
  onChange: (next: LessonVersionDefinition) => void;
  onSelectNode: (nodeId: string | null) => void;
  onManageSections: () => void;
}) {
  const sortedSections = [...definition.sections].sort((a, b) => a.position - b.position);
  const sortedNodes = [...definition.nodes].sort((a, b) => a.position - b.position);

  const activitiesForNode = (nodeId: string) =>
    definition.activities
      .filter(activity => activity.nodeId === nodeId)
      .sort((a, b) => a.position - b.position);

  const outgoingForNode = (nodeId: string) =>
    definition.transitions.filter(transition => transition.fromNodeId === nodeId);

  const renderNode = (node: NodeInput) => {
    const activities = activitiesForNode(node.id);
    const outgoing = outgoingForNode(node.id);
    const selected = node.id === selectedNodeId;
    return (
      <div key={node.id}>
        <button
          type="button"
          className={`flow-node ${selected ? 'selected' : ''}`}
          style={{ width: '100%', textAlign: 'left' }}
          onClick={() => onSelectNode(node.id)}
        >
          <span className={`flow-node-kind ${node.kind}`}>{NODE_KIND_ICONS[node.kind]}</span>
          <span className="grow">
            <span className="row-wrap" style={{ gap: 6 }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>{pickEn(node.title)}</span>
              {node.id === definition.entryNodeId && (
                <span className="badge tone-emerald">start</span>
              )}
              {node.kind !== 'activity' && (
                <span className="badge tone-gold">{node.kind}</span>
              )}
            </span>
            <span className="small muted" style={{ display: 'block', marginTop: 2 }}>
              {node.kind === 'result'
                ? pickEn(node.config?.title as any) || 'Result screen'
                : `${activities.length} ${activities.length === 1 ? 'activity' : 'activities'}`}
              {outgoing.length > 0 && ` · ${outgoing.length} outgoing`}
            </span>
          </span>
        </button>
        {outgoing.map(transition => {
          const target = definition.nodes.find(entry => entry.id === transition.toNodeId);
          return (
            <div key={transition.id} className="connector">
              ↳ {transition.condition ? `if ${summarizeCondition(transition.condition)} ` : 'always '}
              → {target ? pickEn(target.title) : 'missing target'}
              {transition.priority > 0 && ` (priority ${transition.priority})`}
            </div>
          );
        })}
      </div>
    );
  };

  const unsectioned = sortedNodes.filter(node => !node.sectionId);

  return (
    <div className="stack">
      <div className="between">
        <div>
          <div className="eyebrow">Flow graph</div>
          <div className="small muted" style={{ marginTop: 2 }}>
            Click a node to edit its activities and transitions.
          </div>
        </div>
        <button type="button" className="btn btn-sm" onClick={onManageSections}>
          ⚙ Sections
        </button>
      </div>

      <div
        style={{
          border: '1px dashed var(--border-strong)',
          borderRadius: 10,
          padding: 10,
          background: 'var(--surface-2)',
        }}
      >
        <div className="label" style={{ marginBottom: 6 }}>
          Entry node
        </div>
        <select
          className="select select-sm"
          value={definition.entryNodeId ?? ''}
          onChange={event =>
            onChange({ ...definition, entryNodeId: event.target.value || null })
          }
        >
          <option value="">First node in order</option>
          {sortedNodes.map(node => (
            <option key={node.id} value={node.id}>
              {pickEn(node.title)} ({node.kind})
            </option>
          ))}
        </select>
      </div>

      {sortedSections.map(section => {
        const nodes = sortedNodes.filter(node => node.sectionId === section.id);
        return (
          <div key={section.id}>
            <div
              className="row"
              style={{
                padding: '5px 2px',
                borderBottom: '1px solid var(--border)',
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 15 }}>{section.icon}</span>
              <span className="eyebrow">{pickEn(section.title)}</span>
              <span className="badge tone-gray" style={{ marginLeft: 'auto' }}>
                {section.kind}
              </span>
            </div>
            <div className="stack-sm">
              {nodes.map(renderNode)}
              {nodes.length === 0 && (
                <div className="small muted" style={{ padding: '4px 2px 8px' }}>
                  No nodes yet in this section.
                </div>
              )}
            </div>
          </div>
        );
      })}

      {unsectioned.length > 0 && (
        <div>
          <div
            className="row"
            style={{
              padding: '5px 2px',
              borderBottom: '1px solid var(--border)',
              marginBottom: 8,
            }}
          >
            <span className="eyebrow">Unsectioned / flow control</span>
          </div>
          <div className="stack-sm">{unsectioned.map(renderNode)}</div>
        </div>
      )}

      {definition.nodes.length === 0 && (
        <div className="empty-state" style={{ padding: '24px 8px' }}>
          <div className="empty-state-icon">🧩</div>
          <div className="small">No nodes yet. Add the first node to start building the flow.</div>
        </div>
      )}
    </div>
  );
}

export function summarizeCondition(condition: unknown): string {
  if (!condition) return 'always';
  const value = condition as any;
  if (Array.isArray(value.all)) {
    return `(${value.all.map(summarizeCondition).join(' AND ')})`;
  }
  if (Array.isArray(value.any)) {
    return `(${value.any.map(summarizeCondition).join(' OR ')})`;
  }
  if (typeof value.fact === 'string') {
    return `${value.fact} ${value.op} ${JSON.stringify(value.value)}`;
  }
  return JSON.stringify(condition);
}

export function sectionNodes(
  definition: LessonVersionDefinition,
  sectionId: string | null,
): NodeInput[] {
  return definition.nodes
    .filter(node => (node.sectionId ?? null) === sectionId)
    .sort((a, b) => a.position - b.position);
}

export function nextPosition<T extends { position?: number }>(list: T[]): number {
  return list.reduce((max, item) => Math.max(max, item.position ?? 0), -1) + 1;
}

export function migrateNodeSection(
  definition: LessonVersionDefinition,
  section: SectionInput,
): LessonVersionDefinition {
  return definition;
}

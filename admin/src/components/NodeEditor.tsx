'use client';

import { useState } from 'react';
import type {
  ActivityInput,
  ActivityType,
  LessonVersionDefinition,
  NodeInput,
  TransitionInput,
} from '@loq/contracts';
import { ACTIVITY_TYPES } from '@loq/contracts';
import {
  ACTIVITY_TYPE_ICONS,
  ACTIVITY_TYPE_LABELS,
  pickEn,
} from '@/lib/format';
import { createActivity } from '@/lib/activityDefaults';
import { BilingualInput, Field, LocalizedField, Notice } from './ui';
import { summarizeCondition } from './FlowPanel';

const FACT_SUGGESTIONS = [
  'attempt.correct',
  'attempt.attempts',
  'gate.passed',
  'gate.score',
  'node.score',
  'node.accuracy',
  'lesson.completed',
];

function parseValue(raw: string, op: string): unknown {
  const trimmed = raw.trim();
  if (op === 'in') {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fall through to comma-separated parsing
    }
    return trimmed
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);
  }
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (trimmed !== '' && !Number.isNaN(Number(trimmed))) return Number(trimmed);
  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
}

function valueToText(value: unknown): string {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function ConditionEditor({
  condition,
  onChange,
}: {
  condition: TransitionInput['condition'];
  onChange: (condition: TransitionInput['condition']) => void;
}) {
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const isCompound =
    condition !== null &&
    condition !== undefined &&
    ('all' in condition || 'any' in condition);

  if (isCompound || jsonMode) {
    return (
      <div className="stack-sm">
        <div className="between">
          <span className="small muted">Advanced condition JSON</span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => {
              setJsonMode(false);
              setJsonError(null);
            }}
          >
            Simple condition
          </button>
        </div>
        <textarea
          className="textarea code"
          style={{ minHeight: 64 }}
          defaultValue={condition ? JSON.stringify(condition, null, 2) : ''}
          onChange={event => {
            const raw = event.target.value.trim();
            if (raw === '') {
              setJsonError(null);
              onChange(null);
              return;
            }
            try {
              const parsed = JSON.parse(raw);
              setJsonError(null);
              onChange(parsed);
            } catch (err) {
              setJsonError(err instanceof Error ? err.message : 'Invalid JSON');
            }
          }}
          placeholder='{"all":[{"fact":"attempt.correct","op":"eq","value":true}]}'
        />
        {jsonError && <span className="small" style={{ color: 'var(--red)' }}>⚠ {jsonError}</span>}
      </div>
    );
  }

  const conditionValue = condition as {
    fact: string;
    op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains';
    value: unknown;
  } | null | undefined;

  if (!conditionValue || typeof conditionValue.fact !== 'string') {
    return (
      <div className="stack-sm">
        <div className="row-wrap">
          <span className="badge tone-gray">Always (unconditional)</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              onChange({ fact: 'attempt.correct', op: 'eq', value: true })
            }
          >
            + Add condition
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setJsonMode(true)}
          >
            Advanced JSON
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack-sm">
      <div className="row-wrap">
        <input
          className="input input-sm"
          style={{ width: 190 }}
          list="flow-fact-suggestions"
          value={conditionValue.fact}
          onChange={event => onChange({ ...conditionValue, fact: event.target.value })}
          placeholder="fact, e.g. gate.passed"
        />
        <datalist id="flow-fact-suggestions">
          {FACT_SUGGESTIONS.map(fact => (
            <option key={fact} value={fact} />
          ))}
        </datalist>
        <select
          className="select select-sm"
          style={{ width: 100 }}
          value={conditionValue.op}
          onChange={event => onChange({ ...conditionValue, op: event.target.value as any })}
        >
          {['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains'].map(op => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
        <input
          className="input input-sm"
          style={{ width: 140 }}
          value={valueToText(conditionValue.value)}
          onChange={event =>
            onChange({
              ...conditionValue,
              value: parseValue(event.target.value, conditionValue.op),
            })
          }
          placeholder="value"
        />
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => onChange(null)}
          title="Remove condition"
        >
          ✕ Always
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setJsonMode(true)}
        >
          {'{ }'}
        </button>
      </div>
      <span className="small muted">
        Reads as: {summarizeCondition(conditionValue)}
      </span>
    </div>
  );
}

export default function NodeEditor({
  definition,
  node,
  onChange,
  onSelectActivity,
  onBackToSettings,
}: {
  definition: LessonVersionDefinition;
  node: NodeInput;
  onChange: (next: LessonVersionDefinition) => void;
  onSelectActivity: (activityId: string) => void;
  onBackToSettings: () => void;
}) {
  const [newActivityType, setNewActivityType] = useState<ActivityType>('mcq');
  const activities = definition.activities
    .filter(activity => activity.nodeId === node.id)
    .sort((a, b) => a.position - b.position);
  const outgoing = definition.transitions
    .filter(transition => transition.fromNodeId === node.id)
    .sort((a, b) => a.priority - b.priority);

  const updateNode = (patch: Partial<NodeInput>) => {
    onChange({
      ...definition,
      nodes: definition.nodes.map(entry =>
        entry.id === node.id ? { ...entry, ...patch } : entry,
      ),
    });
  };

  const updateConfig = (patch: Record<string, unknown>) => {
    updateNode({ config: { ...(node.config ?? {}), ...patch } });
  };

  const updateActivities = (nextActivities: ActivityInput[]) => {
    onChange({
      ...definition,
      activities: definition.activities.map(activity =>
        nextActivities.find(entry => entry.id === activity.id) ?? activity,
      ),
    });
  };

  const addActivity = () => {
    const activity = createActivity(node.id, newActivityType, activities.length);
    onChange({ ...definition, activities: [...definition.activities, activity] });
    onSelectActivity(activity.id!);
  };

  const removeActivity = (activityId: string) => {
    onChange({
      ...definition,
      activities: definition.activities.filter(activity => activity.id !== activityId),
    });
  };

  const moveActivity = (activityId: string, delta: number) => {
    const sorted = [...activities];
    const index = sorted.findIndex(activity => activity.id === activityId);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    const positions = new Map(sorted.map((activity, position) => [activity.id, position]));
    onChange({
      ...definition,
      activities: definition.activities.map(activity =>
        positions.has(activity.id)
          ? { ...activity, position: positions.get(activity.id) ?? activity.position }
          : activity,
      ),
    });
  };

  const updateTransition = (transitionId: string, patch: Partial<TransitionInput>) => {
    onChange({
      ...definition,
      transitions: definition.transitions.map(transition =>
        transition.id === transitionId ? { ...transition, ...patch } : transition,
      ),
    });
  };

  const addTransition = () => {
    const target = definition.nodes.find(entry => entry.id !== node.id);
    if (!target) return;
    const transition: TransitionInput = {
      id: crypto.randomUUID(),
      fromNodeId: node.id,
      toNodeId: target.id,
      priority: outgoing.length,
      condition: null,
    };
    onChange({ ...definition, transitions: [...definition.transitions, transition] });
  };

  const removeTransition = (transitionId: string) => {
    onChange({
      ...definition,
      transitions: definition.transitions.filter(transition => transition.id !== transitionId),
    });
  };

  const deleteNode = () => {
    if (definition.nodes.length <= 1) return;
    const remainingNodes = definition.nodes.filter(entry => entry.id !== node.id);
    onChange({
      ...definition,
      entryNodeId:
        definition.entryNodeId === node.id ? remainingNodes[0]?.id ?? null : definition.entryNodeId,
      nodes: remainingNodes,
      activities: definition.activities.filter(activity => activity.nodeId !== node.id),
      transitions: definition.transitions.filter(
        transition =>
          transition.fromNodeId !== node.id && transition.toNodeId !== node.id,
      ),
    });
    onBackToSettings();
  };

  return (
    <div className="stack">
      <div className="between">
        <div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onBackToSettings}>
            ← Lesson settings
          </button>
          <h3 style={{ fontSize: 18, marginTop: 6 }}>
            {node.kind === 'result' ? '🏁' : node.kind === 'assessment' ? '⚑' : '✦'} Node editor
          </h3>
        </div>
        <button type="button" className="btn btn-sm btn-danger" onClick={deleteNode} disabled={definition.nodes.length <= 1}>
          Delete node
        </button>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Node properties</div>
          <span className="badge tone-gray mono">{node.id.slice(0, 8)}</span>
        </div>
        <div className="card-body stack">
          <LocalizedField
            label="Node title"
            value={node.title}
            onChange={title => updateNode({ title })}
            required
          />
          <div className="grid grid-3">
            <Field label="Node kind">
              <select
                className="select"
                value={node.kind}
                onChange={event => updateNode({ kind: event.target.value as any })}
              >
                <option value="activity">Activity</option>
                <option value="assessment">Assessment gate</option>
                <option value="result">Result</option>
              </select>
            </Field>
            <Field label="Section">
              <select
                className="select"
                value={node.sectionId ?? ''}
                onChange={event => updateNode({ sectionId: event.target.value || null })}
              >
                <option value="">Unsectioned (flow control)</option>
                {definition.sections.map(section => (
                  <option key={section.id} value={section.id}>
                    {section.icon} {pickEn(section.title)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Key" hint="Short stable key.">
              <input
                className="input mono"
                value={node.key}
                onChange={event => updateNode({ key: event.target.value })}
              />
            </Field>
          </div>

          {node.kind === 'activity' && (
            <Field
              label="Max attempts per item"
              hint="Retries stay on the same item until this limit; default 2."
            >
              <input
                className="input"
                type="number"
                min={1}
                max={10}
                value={Number(node.config?.maxAttemptsPerItem ?? 2)}
                onChange={event =>
                  updateConfig({ maxAttemptsPerItem: Math.max(1, Number(event.target.value) || 1) })
                }
              />
            </Field>
          )}

          {node.kind === 'assessment' && (
            <div className="grid grid-3">
              <Field label="Pass threshold">
                <input
                  className="input"
                  type="number"
                  step={0.05}
                  min={0}
                  max={1}
                  value={node.config?.passThreshold ?? 0.8}
                  onChange={event =>
                    updateConfig({ passThreshold: Number(event.target.value) })
                  }
                />
              </Field>
              <Field label="Scoring mode">
                <select
                  className="select"
                  value={node.config?.scoringMode ?? 'accuracy'}
                  onChange={event => updateConfig({ scoringMode: event.target.value })}
                >
                  <option value="accuracy">Accuracy</option>
                  <option value="weighted">Weighted</option>
                </select>
              </Field>
              <Field label="Max attempts">
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={node.config?.maxAttempts ?? 1}
                  onChange={event =>
                    updateConfig({ maxAttempts: Math.max(1, Number(event.target.value) || 1) })
                  }
                />
              </Field>
            </div>
          )}

          {node.kind === 'result' && (
            <div className="stack">
              <LocalizedField
                label="Result title"
                value={(node.config?.title as any) ?? {}}
                onChange={title => updateConfig({ title })}
                required
              />
              <LocalizedField
                label="Result subtitle (optional)"
                value={(node.config?.subtitle as any) ?? {}}
                onChange={subtitle => updateConfig({ subtitle })}
              />
            </div>
          )}
        </div>
      </div>

      {node.kind !== 'result' && (
        <div className="card">
          <div className="card-head">
            <div className="card-title">
              Activities in this node ({activities.length})
            </div>
            <div className="row">
              <select
                className="select select-sm"
                style={{ width: 190 }}
                value={newActivityType}
                onChange={event => setNewActivityType(event.target.value as ActivityType)}
              >
                {ACTIVITY_TYPES.map(type => (
                  <option key={type} value={type}>
                    {ACTIVITY_TYPE_ICONS[type]} {ACTIVITY_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-sm btn-primary" onClick={addActivity}>
                + Add activity
              </button>
            </div>
          </div>
          <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>
            {activities.length === 0 && (
              <Notice tone="warn">
                ⚠ This {node.kind} node has no activities. Validation will flag it.
              </Notice>
            )}
            {activities.map((activity, index) => (
              <div
                key={activity.id}
                className="between"
                style={{ padding: '9px 0', borderBottom: '1px solid #efebe1' }}
              >
                <button
                  type="button"
                  className="grow"
                  onClick={() => onSelectActivity(activity.id!)}
                  style={{
                    background: 'none',
                    border: 0,
                    padding: 0,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div className="row-wrap" style={{ gap: 6 }}>
                    <span>{ACTIVITY_TYPE_ICONS[activity.activityType]}</span>
                    <span style={{ fontWeight: 600 }}>{pickEn(activity.prompt)}</span>
                    <span className="badge tone-gray">{ACTIVITY_TYPE_LABELS[activity.activityType]}</span>
                    {activity.origin === 'ai_draft' && (
                      <span className="badge tone-gold">AI draft</span>
                    )}
                  </div>
                  <div className="small muted">
                    #{index + 1} · {activity.key} · {activity.cognitiveStage.replace(/_/g, ' ')} ·{' '}
                    {activity.scoring?.weight ?? 1}× weight · {activity.estimatedSeconds}s
                  </div>
                </button>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost btn-icon"
                    title="Move up"
                    onClick={() => moveActivity(activity.id!, -1)}
                    disabled={index === 0}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost btn-icon"
                    title="Move down"
                    onClick={() => moveActivity(activity.id!, 1)}
                    disabled={index === activities.length - 1}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => onSelectActivity(activity.id!)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    style={{ color: 'var(--red)' }}
                    onClick={() => removeActivity(activity.id!)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <div className="card-title">Transitions ({outgoing.length})</div>
          <button type="button" className="btn btn-sm" onClick={addTransition}>
            + Add transition
          </button>
        </div>
        <div className="card-body stack">
          {outgoing.length === 0 && (
            <Notice tone="info">
              No outgoing transitions. Non-result nodes need at least one path to a result node
              for validation to pass.
            </Notice>
          )}
          {outgoing.map(transition => {
            const target = definition.nodes.find(entry => entry.id === transition.toNodeId);
            const otherNodes = definition.nodes.filter(entry => entry.id !== node.id);
            return (
              <div
                key={transition.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: 12,
                  background: 'var(--surface-2)',
                }}
              >
                <div className="row-wrap" style={{ marginBottom: 8 }}>
                  <span className="badge tone-emerald">→ to</span>
                  <select
                    className="select select-sm"
                    style={{ width: 220 }}
                    value={transition.toNodeId}
                    onChange={event =>
                      updateTransition(transition.id, { toNodeId: event.target.value })
                    }
                  >
                    {otherNodes.map(entry => (
                      <option key={entry.id} value={entry.id}>
                        {entry.kind === 'result' ? '🏁' : entry.kind === 'assessment' ? '⚑' : '✦'}{' '}
                        {pickEn(entry.title)}
                      </option>
                    ))}
                    {!target && <option value={transition.toNodeId}>Missing node</option>}
                  </select>
                  <Field label="Priority">
                    <input
                      className="input input-sm"
                      style={{ width: 70 }}
                      type="number"
                      min={0}
                      value={transition.priority}
                      onChange={event =>
                        updateTransition(transition.id, {
                          priority: Math.max(0, Number(event.target.value) || 0),
                        })
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => removeTransition(transition.id)}
                  >
                    Remove
                  </button>
                </div>
                <LocalizedField
                  label="Transition label (optional)"
                  value={transition.label}
                  onChange={label => updateTransition(transition.id, { label })}
                  showLocaleLabels={false}
                />
                <div style={{ marginTop: 8 }}>
                  <div className="label" style={{ marginBottom: 4 }}>
                    Condition
                  </div>
                  <ConditionEditor
                    condition={transition.condition}
                    onChange={condition => updateTransition(transition.id, { condition })}
                  />
                </div>
              </div>
            );
          })}
          <div className="small muted">
            Transitions are evaluated in ascending priority order when a node finishes. Use facts
            such as <span className="mono">attempt.correct</span>,{' '}
            <span className="mono">gate.passed</span>, <span className="mono">node.score</span>.
          </div>
        </div>
      </div>
    </div>
  );
}

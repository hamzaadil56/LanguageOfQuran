'use client';

import { useMemo, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ACTIVITY_TYPE_ICONS, pickEn } from '@/lib/format';
import type { ConceptRow, VersionDetail } from '@/lib/types';
import { ErrorBox, Field, Loading, Notice } from './ui';

const KINDS = [
  { value: 'simpler_activity', label: 'Simpler activity' },
  { value: 'alternative_explanation', label: 'Alternative explanation' },
  { value: 'extra_example', label: 'Extra example' },
  { value: 'harder_activity', label: 'Harder activity' },
];

export default function AlternativesPanel({
  detail,
  concepts,
  onChanged,
}: {
  detail: VersionDetail;
  concepts: ConceptRow[];
  onChanged: () => Promise<void> | void;
}) {
  const { canEdit } = useAuth();
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [kind, setKind] = useState('simpler_activity');
  const [conceptId, setConceptId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activities = detail.definition.activities;
  const byId = useMemo(() => new Map(activities.map(a => [a.id!, a])), [activities]);
  const nodesById = useMemo(
    () => new Map(detail.definition.nodes.map(n => [n.id, n])),
    [detail.definition.nodes],
  );
  const conceptsById = useMemo(() => new Map(concepts.map(c => [c.id, c])), [concepts]);

  const editable = detail.version.status === 'draft';

  const add = async () => {
    if (!sourceId || !targetId) {
      setError('Choose both a source and an alternative activity.');
      return;
    }
    if (sourceId === targetId) {
      setError('An activity cannot be its own alternative.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api(`/api/v1/admin/activities/${sourceId}/alternatives`, {
        method: 'POST',
        body: {
          alternativeActivityId: targetId,
          kind,
          conceptId: conceptId || null,
        },
      });
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row: VersionDetail['alternatives'][number]) => {
    setBusy(true);
    setError(null);
    try {
      await api(
        `/api/v1/admin/activities/${row.sourceActivityId}/alternatives/${row.targetActivityId}?kind=${encodeURIComponent(row.kind)}`,
        { method: 'DELETE' },
      );
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!detail) return <Loading />;

  return (
    <div className="stack">
      <Notice tone="info">
        Adaptive alternatives are evaluated when a learner struggles (wrong answer or remediation).
        In <strong>suggest</strong> mode they produce an explainable recommendation; in{' '}
        <strong>enforce</strong> mode the engine routes directly to the alternative node.
        Save the draft first so activity IDs exist in the database.
      </Notice>

      {!editable && (
        <Notice tone="warn">
          This version is <strong>{detail.version.status}</strong> and immutable. Create a new
          draft version to change alternatives.
        </Notice>
      )}

      {error && <ErrorBox error={new Error(error)} />}

      {canEdit && editable && (
        <div className="card">
          <div className="card-head">
            <div className="card-title">Add alternative route</div>
          </div>
          <div className="card-body">
            <div className="grid grid-4">
              <Field label="Source activity (when learner struggles)">
                <select
                  className="select"
                  value={sourceId}
                  onChange={event => setSourceId(event.target.value)}
                >
                  <option value="">Select source…</option>
                  {activities.map(activity => (
                    <option key={activity.id} value={activity.id}>
                      {ACTIVITY_TYPE_ICONS[activity.activityType]} {pickEn(activity.prompt)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Target activity (alternative)">
                <select
                  className="select"
                  value={targetId}
                  onChange={event => setTargetId(event.target.value)}
                >
                  <option value="">Select alternative…</option>
                  {activities
                    .filter(activity => activity.id !== sourceId)
                    .map(activity => (
                      <option key={activity.id} value={activity.id}>
                        {ACTIVITY_TYPE_ICONS[activity.activityType]} {pickEn(activity.prompt)}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Kind">
                <select
                  className="select"
                  value={kind}
                  onChange={event => setKind(event.target.value)}
                >
                  {KINDS.map(entry => (
                    <option key={entry.value} value={entry.value}>
                      {entry.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Concept (optional)">
                <select
                  className="select"
                  value={conceptId}
                  onChange={event => setConceptId(event.target.value)}
                >
                  <option value="">Any concept</option>
                  {concepts.map(concept => (
                    <option key={concept.id} value={concept.id}>
                      {pickEn(concept.title)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={add}
                disabled={busy}
              >
                {busy ? 'Linking…' : 'Link alternative activity'}
              </button>
              <span className="small muted">
                Alternatives must target an activity that lives in the same lesson version.
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <div className="card-title">Configured alternatives ({detail.alternatives.length})</div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Source activity</th>
                <th>Kind</th>
                <th>Alternative activity</th>
                <th>Target node</th>
                <th>Concept</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {detail.alternatives.map(row => {
                const source = byId.get(row.sourceActivityId);
                const target = byId.get(row.targetActivityId);
                return (
                  <tr key={`${row.sourceActivityId}-${row.targetActivityId}-${row.kind}`}>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {source
                          ? `${ACTIVITY_TYPE_ICONS[source.activityType]} ${pickEn(source.prompt)}`
                          : <span className="mono">{row.sourceActivityId.slice(0, 8)} (not in this draft)</span>}
                      </div>
                      {source && (
                        <div className="small muted mono">{source.key}</div>
                      )}
                    </td>
                    <td>
                      <span className="badge tone-gold">
                        {KINDS.find(entry => entry.value === row.kind)?.label ?? row.kind}
                      </span>
                    </td>
                    <td>
                      {target ? (
                        <>
                          <div style={{ fontWeight: 600 }}>
                            {ACTIVITY_TYPE_ICONS[target.activityType]} {pickEn(target.prompt)}
                          </div>
                          <div className="small muted mono">{target.key}</div>
                        </>
                      ) : (
                        <span className="mono">{row.targetActivityId.slice(0, 8)} (not in this draft)</span>
                      )}
                    </td>
                    <td>
                      {nodesById.get(row.targetNodeId)
                        ? pickEn(nodesById.get(row.targetNodeId)!.title)
                        : <span className="mono">{row.targetNodeId.slice(0, 8)}</span>}
                    </td>
                    <td>
                      {row.conceptId
                        ? conceptsById.get(row.conceptId)
                          ? pickEn(conceptsById.get(row.conceptId)!.title)
                          : <span className="mono">{row.conceptId.slice(0, 8)}</span>
                        : <span className="muted">Any</span>}
                    </td>
                    <td>
                      {canEdit && editable && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => remove(row)}
                          disabled={busy}
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {detail.alternatives.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    No alternatives configured yet. Link a simpler explanation or extra example to
                    strengthen remediation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

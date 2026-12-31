'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ErrorBox, Loading, Notice } from '@/components/ui';
import { formatDate } from '@/lib/format';

interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  actorEmail?: string | null;
  actorName?: string | null;
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    api<{ logs: AuditLog[] }>('/api/v1/admin/audit-logs?limit=200')
      .then(res => setLogs(res.logs))
      .catch(setError);
  }, []);

  if (error) return <ErrorBox error={error} />;
  if (!logs) return <Loading label="Loading audit log…" />;

  const filtered = logs.filter(log =>
    filter.trim() === ''
      ? true
      : `${log.action} ${log.entityType} ${log.actorEmail ?? ''} ${JSON.stringify(log.metadata)}`
          .toLowerCase()
          .includes(filter.toLowerCase()),
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Governance</div>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">
            Every authoring, review, publish and preview action is recorded with actor, entity and
            metadata for traceability.
          </p>
        </div>
        <input
          className="input"
          style={{ width: 280 }}
          placeholder="Filter by action, actor, entity…"
          value={filter}
          onChange={event => setFilter(event.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <Notice tone="info">No audit entries match this filter.</Notice>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Metadata</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(log => (
                  <tr key={log.id}>
                    <td className="small" style={{ whiteSpace: 'nowrap' }}>
                      {formatDate(log.createdAt)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{log.actorName ?? 'System'}</div>
                      <div className="small muted">{log.actorEmail ?? '—'}</div>
                    </td>
                    <td>
                      <span className="badge tone-emerald">{log.action}</span>
                    </td>
                    <td>
                      <div>{log.entityType}</div>
                      <div className="small muted mono">{log.entityId.slice(0, 8)}</div>
                    </td>
                    <td style={{ maxWidth: 420 }}>
                      <pre
                        className="mono small"
                        style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                      >
                        {JSON.stringify(log.metadata)}
                      </pre>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <div className="small muted">
        Showing {filtered.length} of {logs.length} entries (latest 200).
      </div>
    </div>
  );
}

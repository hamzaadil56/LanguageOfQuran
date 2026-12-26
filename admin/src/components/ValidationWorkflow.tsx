'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, pickEn } from '@/lib/format';
import type { VersionDetail } from '@/lib/types';
import { ErrorBox, Notice, StatusBadge } from './ui';

function IssueList({
  issues,
  tone,
}: {
  issues: Array<{ severity: string; code: string; message: string; path?: string }>;
  tone: 'error' | 'warning';
}) {
  if (issues.length === 0) return null;
  return (
    <div className="stack-sm">
      {issues.map((issue, index) => (
        <div key={`${issue.code}-${index}`} className={`issue ${tone}`}>
          <span>{tone === 'error' ? '⛔' : '⚠️'}</span>
          <div>
            <div style={{ fontWeight: 600 }}>
              {issue.message}{' '}
              <span className="mono small muted">[{issue.code}]</span>
            </div>
            {issue.path && <div className="small muted mono">{issue.path}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ValidationWorkflow({
  detail,
  dirty,
  onReload,
  onOpenVersion,
  onVersionCreated,
  onGoToBuilder,
}: {
  detail: VersionDetail;
  dirty: boolean;
  onReload: () => Promise<void>;
  onOpenVersion: (versionId: string) => void;
  onVersionCreated: (versionId: string) => void;
  onGoToBuilder: () => void;
}) {
  const { canEdit, canReview } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitNote, setSubmitNote] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [publishNote, setPublishNote] = useState('');

  const { version, validation, definition } = detail;
  const isDraft = version.status === 'draft';
  const isInReview = version.status === 'in_review';
  const isPublished = version.status === 'published';
  const isArchived = version.status === 'archived';
  const hasAiDraft = definition.activities.some(activity => activity.origin === 'ai_draft');
  const counts = {
    sections: definition.sections.length,
    nodes: definition.nodes.length,
    activities: definition.activities.length,
    transitions: definition.transitions.length,
  };

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await action();
      setMessage(result);
      await onReload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const validate = () =>
    run(async () => {
      const res = await api(`/api/v1/admin/versions/${version.id}/validate`, {
        method: 'POST',
        body: {},
      });
      const errors = res.validation.errors.length;
      const warnings = res.validation.warnings.length;
      return `Validation complete: ${errors} error(s), ${warnings} warning(s).`;
    });

  const submitForReview = () =>
    run(async () => {
      await api(`/api/v1/admin/versions/${version.id}/submit-review`, {
        method: 'POST',
        body: { note: submitNote || undefined },
      });
      return 'Submitted for review. The draft is now locked until a reviewer responds.';
    });

  const review = (decision: 'approve' | 'request_changes') =>
    run(async () => {
      await api(`/api/v1/admin/versions/${version.id}/review`, {
        method: 'POST',
        body: { decision, note: reviewNote || undefined },
      });
      return decision === 'approve'
        ? 'Approved. You can now publish this version.'
        : 'Changes requested. The version is back in draft for the author.';
    });

  const publish = () =>
    run(async () => {
      await api(`/api/v1/admin/versions/${version.id}/publish`, {
        method: 'POST',
        body: { note: publishNote || undefined },
      });
      return 'Published. A new immutable snapshot is now live for new learner sessions.';
    });

  const createVersion = () =>
    run(async () => {
      const created = await api<VersionDetail>(
        `/api/v1/admin/lessons/${detail.lesson.id}/versions`,
        {
          method: 'POST',
          body: { cloneFromVersionId: version.id },
        },
      );
      onVersionCreated(created.version.id);
      return `Created draft version v${created.version.versionNumber}.`;
    });

  const blockers: string[] = [];
  if (dirty) blockers.push('You have unsaved changes — save the draft before running workflow actions.');
  if (validation.errors.length > 0) blockers.push('Fix validation errors before submitting for review.');

  return (
    <div className="stack">
      {error && <ErrorBox error={new Error(error)} />}
      {message && <Notice tone="success">✓ {message}</Notice>}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-head">
            <div className="card-title">Validation</div>
            <button type="button" className="btn btn-sm" onClick={validate} disabled={busy}>
              Re-validate
            </button>
          </div>
          <div className="card-body stack">
            <div className="row-wrap">
              <span className={`badge ${validation.errors.length ? 'tone-red' : 'tone-green'}`}>
                {validation.errors.length ? '✕' : '✓'} {validation.errors.length} errors
              </span>
              <span className={`badge ${validation.warnings.length ? 'tone-amber' : 'tone-green'}`}>
                ⚠ {validation.warnings.length} warnings
              </span>
              <span className="badge tone-gray">{counts.sections} sections</span>
              <span className="badge tone-gray">{counts.nodes} nodes</span>
              <span className="badge tone-gray">{counts.activities} activities</span>
              <span className="badge tone-gray">{counts.transitions} transitions</span>
            </div>
            {validation.errors.length === 0 && validation.warnings.length === 0 && (
              <div className="alert alert-success">
                ✓ This lesson version is structurally valid and ready for the workflow.
              </div>
            )}
            <IssueList issues={validation.errors} tone="error" />
            <IssueList issues={validation.warnings} tone="warning" />
            {validation.errors.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={onGoToBuilder}>
                Back to flow builder
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Workflow</div>
            <StatusBadge status={version.status} />
          </div>
          <div className="card-body stack">
            <div className="row-wrap">
              {['draft', 'in_review', 'published'].map((step, index) => {
                const active =
                  version.status === step ||
                  (step === 'published' && version.status === 'archived');
                const completedBefore =
                  (step === 'in_review' && (isPublished || isArchived)) ||
                  (step === 'published' && isArchived);
                return (
                  <span
                    key={step}
                    className={`badge ${
                      active ? 'tone-emerald' : completedBefore ? 'tone-green' : 'tone-gray'
                    }`}
                  >
                    {index + 1}. {step.replace('_', ' ')}
                  </span>
                );
              })}
            </div>

            <div className="small muted">
              Version v{version.versionNumber} · updated {formatDate(version.updatedAt)} · created{' '}
              {formatDate(version.createdAt)}
              {version.publishedAt && ` · published ${formatDate(version.publishedAt)}`}
            </div>

            {hasAiDraft && version.status !== 'published' && version.status !== 'archived' && (
              <Notice tone="warn">
                ⚠ This lesson contains AI-drafted activities. A human reviewer must add a note
                when approving/publishing.
              </Notice>
            )}

            {version.reviewedBy && (
              <div className="alert alert-success">
                ✓ Reviewer approval recorded
                {version.reviewNote ? ` — “${version.reviewNote}”` : ''}
              </div>
            )}

            {blockers.length > 0 && (
              <Notice tone="warn">
                {blockers.map(blocker => (
                  <div key={blocker}>• {blocker}</div>
                ))}
              </Notice>
            )}

            {isDraft && canEdit && (
              <div className="stack-sm">
                <label className="field">
                  <span className="label">Note for the reviewer (optional)</span>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 60 }}
                    value={submitNote}
                    onChange={event => setSubmitNote(event.target.value)}
                    placeholder="What should the reviewer focus on?"
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={submitForReview}
                  disabled={busy || blockers.length > 0}
                >
                  Submit for review →
                </button>
                {!canEdit && (
                  <div className="small muted">
                    Only authors and admins can submit versions for review.
                  </div>
                )}
              </div>
            )}

            {isInReview && (
              <div className="stack-sm">
                {canReview && (
                  <>
                    <label className="field">
                      <span className="label">Reviewer note</span>
                      <textarea
                        className="textarea"
                        style={{ minHeight: 60 }}
                        value={reviewNote}
                        onChange={event => setReviewNote(event.target.value)}
                        placeholder={
                          hasAiDraft
                            ? 'Required for AI-drafted content: confirm what you verified.'
                            : 'Optional feedback for the author'
                        }
                      />
                    </label>
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => review('approve')}
                        disabled={busy || dirty}
                      >
                        ✓ Approve
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => review('request_changes')}
                        disabled={busy || dirty}
                      >
                        ↩ Request changes
                      </button>
                    </div>
                  </>
                )}
                {isInReview && version.reviewedBy && canReview && (
                  <div className="stack-sm">
                    <label className="field">
                      <span className="label">Publish note (human review note)</span>
                      <textarea
                        className="textarea"
                        style={{ minHeight: 60 }}
                        value={publishNote}
                        onChange={event => setPublishNote(event.target.value)}
                        placeholder="Summarise the human review check for the audit trail"
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={publish}
                      disabled={busy || dirty || validation.errors.length > 0}
                    >
                      🚀 Publish version v{version.versionNumber}
                    </button>
                    {dirty && (
                      <div className="small muted">
                        Save the draft before publishing. Published versions are immutable snapshots.
                      </div>
                    )}
                  </div>
                )}
                {!canReview && (
                  <Notice tone="info">
                    Waiting for a reviewer. You can keep building a new draft version from the
                    versions list below.
                  </Notice>
                )}
              </div>
            )}

            {isPublished && (
              <div className="stack-sm">
                <div className="alert alert-success">
                  ✓ Published {formatDate(version.publishedAt)}. This version is immutable; learner
                  sessions pin its compiled snapshot at launch.
                </div>
                {canEdit && (
                  <button type="button" className="btn" onClick={createVersion} disabled={busy}>
                    + Create new draft from this version
                  </button>
                )}
              </div>
            )}

            {isArchived && (
              <div className="stack-sm">
                <Notice tone="info">
                  This version was archived after a newer version was published. It is immutable
                  and kept for audit and existing sessions.
                </Notice>
                {canEdit && (
                  <button type="button" className="btn" onClick={createVersion} disabled={busy}>
                    + Clone into a new draft
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">All versions of {pickEn(detail.lesson.title)}</div>
          <span className="small muted">Published version is served to learners</span>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Version</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Published</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {detail.versions.map(entry => (
                <tr key={entry.id}>
                  <td style={{ fontWeight: 700 }}>
                    v{entry.versionNumber}
                    {entry.id === version.id && (
                      <span className="badge tone-emerald" style={{ marginLeft: 8 }}>
                        open
                      </span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={entry.status} />
                  </td>
                  <td className="small muted">{formatDate(entry.updatedAt)}</td>
                  <td className="small muted">{formatDate(entry.publishedAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onOpenVersion(entry.id)}
                      disabled={entry.id === version.id}
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

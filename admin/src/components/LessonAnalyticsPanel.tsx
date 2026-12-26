'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ACTIVITY_TYPE_ICONS, formatNumber, formatPercent, pickEn } from '@/lib/format';
import { ErrorBox, Loading, Notice } from './ui';

interface LessonAnalytics {
  lessonId: string;
  sessions: {
    started: number;
    completed: number;
    active: number;
    staleActive: number;
    abandoned: number;
    completionRate: number;
    avgScore: number;
  };
  activities: Array<{
    activityId: string;
    activityType: string | null;
    prompt: any;
    key: string | null;
    difficulty: number | null;
    attempts: number;
    sessions: number;
    learners: number;
    accuracy: number;
    avgResponseMs: number;
    avgAttempts: number;
    hints: number;
  }>;
  concepts: Array<{
    conceptId: string;
    conceptTitle: Record<string, string>;
    avgMastery: number;
    masteredLearners: number;
    learners: number;
    avgEvidence: number;
  }>;
  adaptiveDecisions: Array<{ action: string; reasonCode: string; count: number }>;
}

export default function LessonAnalyticsPanel({
  lessonId,
  active,
}: {
  lessonId: string;
  active: boolean;
}) {
  const [data, setData] = useState<LessonAnalytics | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!active) return;
    setLoading(true);
    setError(null);
    api<LessonAnalytics>(`/api/v1/admin/lessons/${lessonId}/analytics`)
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [lessonId, active]);

  if (loading && !data) return <Loading label="Crunching lesson analytics…" />;
  if (error) return <ErrorBox error={error} />;
  if (!data) return null;

  return (
    <div className="stack">
      <Notice tone="info">
        Preview sessions are excluded from all analytics, mastery, XP, and review scheduling.
      </Notice>
      <div className="grid grid-4">
        <div className="card stat">
          <div className="stat-label">Sessions started</div>
          <div className="stat-value">{formatNumber(data.sessions.started)}</div>
          <div className="stat-hint">
            {data.sessions.active} active · {data.sessions.abandoned} abandoned
          </div>
        </div>
        <div className="card stat">
          <div className="stat-label">Completion rate</div>
          <div className="stat-value">{formatPercent(data.sessions.completionRate)}</div>
          <div className="stat-hint">{data.sessions.completed} completed</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Average score</div>
          <div className="stat-value">{Math.round(data.sessions.avgScore)}%</div>
          <div className="stat-hint">{data.sessions.staleActive} stale active</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Adaptive decisions</div>
          <div className="stat-value">
            {formatNumber(data.adaptiveDecisions.reduce((sum, row) => sum + row.count, 0))}
          </div>
          <div className="stat-hint">{data.adaptiveDecisions.length} reason types</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Activity performance</div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Activity</th>
                <th>Type</th>
                <th>Attempts</th>
                <th>Learners</th>
                <th>Accuracy</th>
                <th>Avg attempts</th>
                <th>Hints</th>
                <th>Response</th>
              </tr>
            </thead>
            <tbody>
              {data.activities.map(activity => (
                <tr key={activity.activityId}>
                  <td style={{ maxWidth: 320 }}>
                    <div style={{ fontWeight: 600 }}>{pickEn(activity.prompt)}</div>
                    <div className="small muted mono">{activity.key ?? activity.activityId.slice(0, 8)}</div>
                  </td>
                  <td>
                    {activity.activityType
                      ? `${ACTIVITY_TYPE_ICONS[activity.activityType] ?? ''} ${activity.activityType}`
                      : '—'}
                  </td>
                  <td>{activity.attempts}</td>
                  <td>{activity.learners}</td>
                  <td>
                    <span
                      className={`badge ${
                        activity.accuracy >= 0.8
                          ? 'tone-green'
                          : activity.accuracy >= 0.5
                            ? 'tone-amber'
                            : 'tone-red'
                      }`}
                    >
                      {formatPercent(activity.accuracy)}
                    </span>
                  </td>
                  <td>{activity.avgAttempts.toFixed(1)}</td>
                  <td>{activity.hints}</td>
                  <td>{Math.round(activity.avgResponseMs)} ms</td>
                </tr>
              ))}
              {data.activities.length === 0 && (
                <tr>
                  <td colSpan={8} className="muted">
                    No learner attempts yet. Try the Preview simulator to verify the flow.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-head">
            <div className="card-title">Concept mastery</div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Concept</th>
                  <th>Avg mastery</th>
                  <th>Mastered</th>
                  <th>Learners</th>
                </tr>
              </thead>
              <tbody>
                {data.concepts.map(concept => (
                  <tr key={concept.conceptId}>
                    <td style={{ fontWeight: 600 }}>{pickEn(concept.conceptTitle)}</td>
                    <td>{formatPercent(concept.avgMastery)}</td>
                    <td>
                      {concept.masteredLearners}/{concept.learners}
                    </td>
                    <td>{concept.learners}</td>
                  </tr>
                ))}
                {data.concepts.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">
                      No concept evidence recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Adaptive decisions</div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Reason</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {data.adaptiveDecisions.map(row => (
                  <tr key={`${row.action}-${row.reasonCode}`}>
                    <td>
                      <span className="badge tone-emerald">{row.action}</span>
                    </td>
                    <td className="mono small">{row.reasonCode}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
                {data.adaptiveDecisions.length === 0 && (
                  <tr>
                    <td colSpan={3} className="muted">
                      No adaptive decisions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

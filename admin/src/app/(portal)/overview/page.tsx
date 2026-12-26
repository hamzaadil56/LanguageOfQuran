'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ErrorBox, Loading, StatusBadge } from '@/components/ui';
import { formatDate, formatNumber, formatPercent, pickEn } from '@/lib/format';

interface Overview {
  counts: {
    courses: number;
    lessons: number;
    publishedVersions: number;
    inReviewVersions: number;
    staffAccounts: number;
    auditEvents: number;
  };
  recentAudit: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    actorEmail?: string | null;
    actorName?: string | null;
    createdAt: string;
  }>;
  learning: {
    learners: number;
    sessions: number;
    completedSessions: number;
    completionRate: number;
    attempts: number;
    avgAccuracy: number;
    xpAwarded: number;
    dueReviews: number;
  };
}

interface CourseSummary {
  id: string;
  slug: string;
  title: Record<string, string>;
  lessonsCount: number;
  publishedLessonsCount: number;
  draftVersionsCount: number;
  inReviewVersionsCount: number;
}

export default function OverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    Promise.all([
      api<Overview>('/api/v1/admin/overview'),
      api<CourseSummary[]>('/api/v1/admin/courses'),
    ])
      .then(([overview, courseList]) => {
        setData(overview);
        setCourses(courseList);
      })
      .catch(setError);
  }, []);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading label="Loading overview…" />;

  const learning = data.learning;
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Studio overview</div>
          <h1 className="page-title">Good to see you, {user?.displayName?.split(' ')[0] ?? 'there'}.</h1>
          <p className="page-subtitle">
            Everything served to the mobile app flows from here. Lessons stay in draft until a
            reviewer approves and publishes an immutable version snapshot.
          </p>
        </div>
        <div className="row-wrap">
          <Link className="btn" href="/library">
            Content library
          </Link>
          <Link className="btn btn-primary" href="/courses">
            Open courses →
          </Link>
        </div>
      </div>

      <div className="grid grid-4">
        <div className="card stat">
          <div className="stat-label">Published versions</div>
          <div className="stat-value">{formatNumber(data.counts.publishedVersions)}</div>
          <div className="stat-hint">{data.counts.inReviewVersions} awaiting review</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Learners</div>
          <div className="stat-value">{formatNumber(learning.learners)}</div>
          <div className="stat-hint">{formatNumber(learning.sessions)} lesson sessions</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Lesson completion</div>
          <div className="stat-value">{formatPercent(learning.completionRate)}</div>
          <div className="stat-hint">
            {learning.completedSessions} of {learning.sessions} completed
          </div>
        </div>
        <div className="card stat">
          <div className="stat-label">Average accuracy</div>
          <div className="stat-value">{formatPercent(learning.avgAccuracy)}</div>
          <div className="stat-hint">
            {formatNumber(learning.attempts)} attempts · {formatNumber(learning.xpAwarded)} XP
          </div>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-head">
            <div className="card-title">Courses</div>
            <Link className="small" href="/courses">
              Manage all →
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Lessons</th>
                  <th>Published</th>
                  <th>Work in progress</th>
                </tr>
              </thead>
              <tbody>
                {courses.map(course => (
                  <tr key={course.id}>
                    <td>
                      <Link href={`/courses/${course.id}`} style={{ fontWeight: 600 }}>
                        {pickEn(course.title)}
                      </Link>
                      <div className="small muted mono">{course.slug}</div>
                    </td>
                    <td>{course.lessonsCount}</td>
                    <td>{course.publishedLessonsCount}</td>
                    <td>
                      <div className="row-wrap">
                        {course.draftVersionsCount > 0 && (
                          <StatusBadge status="draft" />
                        )}
                        {course.inReviewVersionsCount > 0 && (
                          <StatusBadge status="in_review" />
                        )}
                        {course.draftVersionsCount === 0 && course.inReviewVersionsCount === 0 && (
                          <span className="small muted">Clean</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {courses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">
                      No courses yet. Create your first course from the Courses page.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Recent activity</div>
            <Link className="small" href="/audit">
              Full audit log →
            </Link>
          </div>
          <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>
            {data.recentAudit.length === 0 && <div className="muted small">No audit events yet.</div>}
            {data.recentAudit.map(entry => (
              <div
                key={entry.id}
                style={{ padding: '9px 0', borderBottom: '1px solid #efebe1' }}
              >
                <div className="between" style={{ alignItems: 'flex-start' }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{entry.action}</div>
                  <div className="small muted" style={{ whiteSpace: 'nowrap' }}>
                    {formatDate(entry.createdAt)}
                  </div>
                </div>
                <div className="small muted">
                  {entry.actorEmail ?? 'system'} · {entry.entityType}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card card-pad">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div>
            <div className="card-title">Engine at a glance</div>
            <div className="small muted">
              All learner experiences are assembled at runtime from published snapshots.
            </div>
          </div>
          <div className="row-wrap">
            <span className="badge tone-emerald">14 activity types</span>
            <span className="badge tone-gold">Deterministic adaptive flow</span>
            <span className="badge tone-gray">Spaced review ladder</span>
            <span className="badge tone-gray">Immutable snapshots</span>
            <span className="badge tone-gray">{learning.dueReviews} reviews due</span>
          </div>
        </div>
      </div>
    </div>
  );
}

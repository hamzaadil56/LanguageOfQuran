'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ErrorBox, Loading, Notice } from '@/components/ui';
import { formatDate, formatNumber, formatPercent, pickEn } from '@/lib/format';

interface CourseSummary {
  id: string;
  slug: string;
  title: Record<string, string>;
  lessonsCount: number;
}

interface CourseAnalytics {
  courseId: string;
  lessons: Array<{
    lessonId: string;
    title: Record<string, string>;
    sessions: number;
    completions: number;
    completionRate: number;
    avgScore: number;
  }>;
  difficultConcepts: Array<{
    conceptId: string;
    title: Record<string, string>;
    avgMastery: number;
    learners: number;
  }>;
  adaptiveDecisions: Array<{ action: string; reasonCode: string; count: number }>;
}

interface Overview {
  counts: {
    courses: number;
    lessons: number;
    publishedVersions: number;
    inReviewVersions: number;
    staffAccounts: number;
    auditEvents: number;
  };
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

export default function AnalyticsPage() {
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [courseId, setCourseId] = useState('');
  const [analytics, setAnalytics] = useState<CourseAnalytics | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      api<CourseSummary[]>('/api/v1/admin/courses'),
      api<Overview>('/api/v1/admin/overview'),
    ])
      .then(([courseList, overviewData]) => {
        setCourses(courseList);
        setOverview(overviewData);
        const requested = new URLSearchParams(window.location.search).get('course');
        const initial =
          courseList.find(course => course.id === requested)?.id ?? courseList[0]?.id ?? '';
        setCourseId(initial);
      })
      .catch(setError);
  }, []);

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    setAnalytics(null);
    api<CourseAnalytics>(`/api/v1/admin/courses/${courseId}/analytics`)
      .then(setAnalytics)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [courseId]);

  if (error) return <ErrorBox error={error} />;
  if (!courses || !overview) return <Loading label="Loading analytics…" />;

  const learning = overview.learning;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Insights</div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            Completion, accuracy, concept mastery and adaptive decisions across the course.
            Preview sessions are excluded everywhere.
          </p>
        </div>
        <select
          className="select"
          style={{ width: 280 }}
          value={courseId}
          onChange={event => setCourseId(event.target.value)}
        >
          {courses.length === 0 && <option value="">No courses</option>}
          {courses.map(course => (
            <option key={course.id} value={course.id}>
              {pickEn(course.title)} ({course.slug})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-4">
        <div className="card stat">
          <div className="stat-label">Learners</div>
          <div className="stat-value">{formatNumber(learning.learners)}</div>
          <div className="stat-hint">{formatNumber(learning.sessions)} sessions</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Completion rate</div>
          <div className="stat-value">{formatPercent(learning.completionRate)}</div>
          <div className="stat-hint">
            {learning.completedSessions} / {learning.sessions} completed
          </div>
        </div>
        <div className="card stat">
          <div className="stat-label">Avg accuracy</div>
          <div className="stat-value">{formatPercent(learning.avgAccuracy)}</div>
          <div className="stat-hint">{formatNumber(learning.attempts)} attempts</div>
        </div>
        <div className="card stat">
          <div className="stat-label">XP awarded</div>
          <div className="stat-value">{formatNumber(learning.xpAwarded)}</div>
          <div className="stat-hint">{learning.dueReviews} reviews due</div>
        </div>
      </div>

      {courses.length === 0 ? (
        <Notice tone="info">Create a course to see course analytics.</Notice>
      ) : loading && !analytics ? (
        <Loading label="Loading course analytics…" />
      ) : analytics ? (
        <>
          <div className="card">
            <div className="card-head">
              <div className="card-title">Lesson performance</div>
              <span className="small muted">{analytics.lessons.length} lessons</span>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Lesson</th>
                    <th>Sessions</th>
                    <th>Completions</th>
                    <th>Completion rate</th>
                    <th>Avg score</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {analytics.lessons.map(lesson => (
                    <tr key={lesson.lessonId}>
                      <td style={{ fontWeight: 600 }}>{pickEn(lesson.title)}</td>
                      <td>{lesson.sessions}</td>
                      <td>{lesson.completions}</td>
                      <td>
                        <div className="row">
                          <div className="mini-progress" style={{ width: 90 }}>
                            <span style={{ width: `${Math.round(lesson.completionRate * 100)}%` }} />
                          </div>
                          <span className="small">{formatPercent(lesson.completionRate)}</span>
                        </div>
                      </td>
                      <td>{Math.round(lesson.avgScore)}%</td>
                      <td>
                        <Link className="small" href={`/lessons/${lesson.lessonId}`}>
                          Open builder →
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {analytics.lessons.length === 0 && (
                    <tr>
                      <td colSpan={6} className="muted">
                        This course has no lessons yet.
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
                <div className="card-title">Concepts needing attention</div>
                <span className="small muted">avg mastery below 65%</span>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Concept</th>
                      <th>Avg mastery</th>
                      <th>Learners</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.difficultConcepts.map(concept => (
                      <tr key={concept.conceptId}>
                        <td style={{ fontWeight: 600 }}>{pickEn(concept.title)}</td>
                        <td>
                          <span className="badge tone-amber">
                            {formatPercent(concept.avgMastery)}
                          </span>
                        </td>
                        <td>{concept.learners}</td>
                      </tr>
                    ))}
                    {analytics.difficultConcepts.length === 0 && (
                      <tr>
                        <td colSpan={3} className="muted">
                          No concepts below the attention threshold (or no data yet).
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
                      <th>Reason code</th>
                      <th>Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.adaptiveDecisions.map(row => (
                      <tr key={`${row.action}-${row.reasonCode}`}>
                        <td>
                          <span className="badge tone-emerald">{row.action}</span>
                        </td>
                        <td className="mono small">{row.reasonCode}</td>
                        <td>{row.count}</td>
                      </tr>
                    ))}
                    {analytics.adaptiveDecisions.length === 0 && (
                      <tr>
                        <td colSpan={3} className="muted">
                          No adaptive decisions recorded for this course yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      ) : null}

      <div className="small muted">
        Platform snapshot · {overview.counts.courses} courses · {overview.counts.lessons} lessons ·{' '}
        {overview.counts.publishedVersions} published versions · last refreshed{' '}
        {formatDate(new Date().toISOString())}
      </div>
    </div>
  );
}

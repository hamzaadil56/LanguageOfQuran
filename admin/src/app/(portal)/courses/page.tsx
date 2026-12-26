'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ErrorBox, Field, Loading, LocalizedField, Modal, Notice } from '@/components/ui';
import { emptyLocalized, formatDate, pickEn } from '@/lib/format';
import type { LocalizedText } from '@loq/contracts';

interface CourseSummary {
  id: string;
  slug: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  objective?: LocalizedText;
  createdAt: string;
  updatedAt: string;
  modulesCount: number;
  lessonsCount: number;
  publishedLessonsCount: number;
  draftVersionsCount: number;
  inReviewVersionsCount: number;
}

export default function CoursesPage() {
  const { canEdit } = useAuth();
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(() => {
    api<CourseSummary[]>('/api/v1/admin/courses')
      .then(setCourses)
      .catch(setError);
  }, []);

  useEffect(load, [load]);

  if (error) return <ErrorBox error={error} />;
  if (!courses) return <Loading label="Loading courses…" />;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Content structure</div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">
            A course contains modules → topics → lessons. Each lesson owns versioned flow graphs;
            only the published version is shipped to learners.
          </p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            + New course
          </button>
        )}
      </div>

      {!canEdit && (
        <Notice tone="info">
          You are signed in with a reviewer role. You can inspect content, run previews, and
          approve or publish versions, but structural edits are disabled.
        </Notice>
      )}

      <div className="grid grid-2">
        {courses.map(course => (
          <Link
            key={course.id}
            href={`/courses/${course.id}`}
            className="card card-pad"
            style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
          >
            <div className="between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="eyebrow">{course.slug}</div>
                <h2 style={{ fontSize: 19, marginTop: 4 }}>{pickEn(course.title)}</h2>
                <div className="arabic muted" style={{ marginTop: 2 }}>
                  {course.title.ur}
                </div>
              </div>
              <span
                className="badge tone-emerald"
                style={{ fontSize: 16, padding: '6px 10px', borderRadius: 10 }}
              >
                {course.lessonsCount} lessons
              </span>
            </div>
            <p className="small muted" style={{ margin: '12px 0 14px' }}>
              {pickEn(course.objective) || '—'}
            </p>
            <div className="row-wrap">
              <span className="badge tone-green">{course.publishedLessonsCount} published</span>
              {course.draftVersionsCount > 0 && (
                <span className="badge tone-gray">{course.draftVersionsCount} drafts</span>
              )}
              {course.inReviewVersionsCount > 0 && (
                <span className="badge tone-amber">
                  {course.inReviewVersionsCount} in review
                </span>
              )}
              <span className="badge tone-gray">{course.modulesCount} modules</span>
              <span className="small muted" style={{ marginLeft: 'auto' }}>
                Updated {formatDate(course.updatedAt)}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {courses.length === 0 && (
        <div className="card empty-state">
          <div className="empty-state-icon">📚</div>
          <div style={{ fontWeight: 700, color: 'var(--ink)' }}>No courses yet</div>
          <div className="small">Create a course or run the seed script to load the demo course.</div>
        </div>
      )}

      {showCreate && (
        <CreateCourseModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function CreateCourseModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState<LocalizedText>(emptyLocalized());
  const [subtitle, setSubtitle] = useState<LocalizedText>(emptyLocalized());
  const [objective, setObjective] = useState<LocalizedText>(emptyLocalized());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/api/v1/admin/courses', {
        method: 'POST',
        body: {
          slug,
          title,
          subtitle: subtitle.en || subtitle.ur ? subtitle : title,
          objective: objective.en || objective.ur ? objective : title,
        },
      });
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Create course"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">
            Cancel
          </button>
          <button className="btn btn-primary" form="create-course-form" type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create course'}
          </button>
        </>
      }
    >
      <form id="create-course-form" onSubmit={submit} className="stack">
        <Field label="Slug" hint="Lowercase, URL-safe identifier used to launch this course's path.">
          <input
            className="input"
            value={slug}
            onChange={event => setSlug(slugify(event.target.value))}
            placeholder="arabic-foundations"
            required
            minLength={2}
          />
        </Field>
        <LocalizedField
          label="Title"
          value={title}
          onChange={next => {
            const wasAuto = !slug || slug === slugify(title.en ?? '');
            setTitle(next);
            if (wasAuto && next.en) setSlug(slugify(next.en));
          }}
          required
        />
        <LocalizedField label="Subtitle" value={subtitle} onChange={setSubtitle} />
        <LocalizedField label="Objective" value={objective} onChange={setObjective} multiline />
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

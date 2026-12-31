'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import type { LocalizedText } from '@loq/contracts';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  ErrorBox,
  Field,
  Loading,
  LocalizedField,
  Modal,
  StatusBadge,
} from '@/components/ui';
import { emptyLocalized, pickEn } from '@/lib/format';
import type { PathwaySummary } from '@/lib/types';

interface VersionRow {
  id: string;
  versionNumber: number;
  status: string;
  updatedAt: string;
  publishedAt?: string | null;
}

interface LessonRow {
  id: string;
  slug: string;
  title: LocalizedText;
  summary?: LocalizedText | null;
  position: number;
  publishedVersionId: string | null;
  publishedVersionNumber: number | null;
  latestVersionNumber: number | null;
  draftVersionId: string | null;
  versions: VersionRow[];
}

interface TopicRow {
  id: string;
  slug: string;
  title: LocalizedText;
  description?: LocalizedText | null;
  difficulty: string;
  estimatedMinutes: number;
  objectives: Array<{ id: string; statement: LocalizedText }>;
  lessons: LessonRow[];
}

interface ModuleWorkspace {
  id: string;
  slug: string;
  title: LocalizedText;
  region?: LocalizedText | null;
  tagline?: LocalizedText | null;
  description?: LocalizedText | null;
  symbol: string;
  position: number;
  topics: TopicRow[];
}

interface ModuleWorkspaceResponse {
  pathway: PathwaySummary;
  module: ModuleWorkspace;
}

type ModalState = { type: 'topic' } | { type: 'lesson'; topicId: string } | { type: 'objective'; topicId: string } | null;

export default function ModuleWorkspacePage() {
  const params = useParams<{ moduleId: string }>();
  const moduleId = params.moduleId;
  const router = useRouter();
  const { canEdit } = useAuth();
  const [data, setData] = useState<ModuleWorkspaceResponse | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => {
    api<ModuleWorkspaceResponse>(`/api/v1/admin/modules/${moduleId}`)
      .then(setData)
      .catch(setError);
  }, [moduleId]);

  useEffect(load, [load]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading label="Loading module workspace…" />;

  const { pathway, module } = data;
  const lessons = module.topics.flatMap(topic => topic.lessons);
  const published = lessons.filter(lesson => lesson.publishedVersionId).length;
  const inReview = lessons.filter(lesson =>
    lesson.versions.some(version => version.status === 'in_review'),
  ).length;

  const deleteModule = async () => {
    if (
      !window.confirm(
        `Delete "${pickEn(module.title)}" and all its topics, lessons, versions and learner progress? This cannot be undone.`,
      )
    )
      return;
    try {
      await api(`/api/v1/admin/modules/${moduleId}`, { method: 'DELETE' });
      router.push('/modules');
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="row small muted" style={{ marginBottom: 6 }}>
            <Link href="/modules">Modules</Link>
            <span>/</span>
            <span className="mono">{module.slug}</span>
          </div>
          <h1 className="page-title">{pickEn(module.title)}</h1>
          <p className="page-subtitle">
            {pickEn(module.description) ||
              'Module workspace: organise topics, objectives, and lessons.'}
          </p>
          {(module.region || module.tagline) && (
            <div className="row-wrap small muted" style={{ marginTop: 4 }}>
              {module.region && <span>{pickEn(module.region)}</span>}
              {module.region && module.tagline && <span>·</span>}
              {module.tagline && <span>{pickEn(module.tagline)}</span>}
            </div>
          )}
        </div>
        {canEdit && (
          <div className="row-wrap">
            <button className="btn" onClick={() => setEditing(true)}>
              Edit module
            </button>
            <button className="btn btn-danger" onClick={deleteModule}>
              Delete module
            </button>
          </div>
        )}
      </div>

      {actionError && <div className="alert alert-error">⚠ {actionError}</div>}

      <div className="grid grid-4">
        <div className="card stat">
          <div className="stat-label">Topics</div>
          <div className="stat-value">{module.topics.length}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Lessons</div>
          <div className="stat-value">{lessons.length}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Published lessons</div>
          <div className="stat-value">{published}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">In review</div>
          <div className="stat-value">{inReview}</div>
          <div className="stat-hint">
            Current pathway defaults: {pathway.settings?.adaptivePolicy?.mode ?? '—'} adaptive
          </div>
        </div>
      </div>

      <div className="between">
        <div className="card-title">Topics</div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => setModal({ type: 'topic' })}>
            + Add topic
          </button>
        )}
      </div>

      {module.topics.length === 0 && (
        <div className="card empty-state">
          <div className="empty-state-icon">🧱</div>
          <div style={{ fontWeight: 700, color: 'var(--ink)' }}>This module has no topics yet</div>
          <div className="small">Add a topic to start structuring lessons.</div>
        </div>
      )}

      {module.topics.length > 0 && (
        <div className="tree-module">
          {module.topics.map(topic => (
            <div className="tree-topic" key={topic.id}>
              <div className="between" style={{ marginBottom: 8 }}>
                <div>
                  <div className="row-wrap">
                    <span style={{ fontWeight: 700 }}>{pickEn(topic.title)}</span>
                    <span className="badge tone-emerald">{topic.difficulty}</span>
                    <span className="badge tone-gray">~{topic.estimatedMinutes} min</span>
                  </div>
                  <div className="small muted" style={{ marginTop: 2 }}>
                    {topic.objectives.length} objectives · {topic.lessons.length} lessons ·{' '}
                    <span className="mono">{topic.slug}</span>
                  </div>
                </div>
                {canEdit && (
                  <div className="row">
                    <button
                      className="btn btn-sm btn-ghost"
                      onClick={() => setModal({ type: 'objective', topicId: topic.id })}
                    >
                      + Objective
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => setModal({ type: 'lesson', topicId: topic.id })}
                    >
                      + Lesson
                    </button>
                  </div>
                )}
              </div>

              {topic.objectives.length > 0 && (
                <div className="row-wrap" style={{ marginBottom: 10, gap: 6 }}>
                  {topic.objectives.map(objective => (
                    <span
                      key={objective.id}
                      className="badge tone-gold"
                      title={objective.statement.ur}
                    >
                      🎯 {pickEn(objective.statement)}
                    </span>
                  ))}
                </div>
              )}

              <div className="stack-sm">
                {topic.lessons.map(lesson => {
                  const draft = lesson.versions.find(version => version.status === 'draft');
                  const review = lesson.versions.find(version => version.status === 'in_review');
                  const targetVersion = draft ?? review;
                  return (
                    <Link
                      key={lesson.id}
                      href={`/lessons/${lesson.id}`}
                      className="lesson-row"
                      style={{ background: 'var(--surface-2)' }}
                    >
                      <span className="flow-node-kind">▤</span>
                      <div className="grow">
                        <div className="row-wrap">
                          <span style={{ fontWeight: 600 }}>{pickEn(lesson.title)}</span>
                          {lesson.publishedVersionId ? (
                            <span className="badge tone-green">
                              v{lesson.publishedVersionNumber} published
                            </span>
                          ) : (
                            <span className="badge tone-gray">unpublished</span>
                          )}
                          {draft && <StatusBadge status="draft" />}
                          {review && <StatusBadge status="in_review" />}
                        </div>
                        <div className="small muted">
                          <span className="mono">{lesson.slug}</span>
                          {lesson.latestVersionNumber &&
                            ` · latest v${lesson.latestVersionNumber}`}
                          {targetVersion &&
                            ` · editing v${targetVersion.versionNumber}`}
                        </div>
                      </div>
                      <span className="small" style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                        Open builder →
                      </span>
                    </Link>
                  );
                })}
                {topic.lessons.length === 0 && (
                  <div className="muted small">No lessons in this topic yet.</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <ModuleEditModal
          moduleId={moduleId}
          module={module}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            load();
          }}
        />
      )}
      {modal?.type === 'topic' && (
        <TopicModal
          moduleId={moduleId}
          onClose={() => setModal(null)}
          onCreated={() => {
            setModal(null);
            load();
          }}
        />
      )}
      {modal?.type === 'lesson' && (
        <LessonModal
          topicId={modal.topicId}
          onClose={() => setModal(null)}
          onCreated={() => {
            setModal(null);
            load();
          }}
        />
      )}
      {modal?.type === 'objective' && (
        <ObjectiveModal
          topicId={modal.topicId}
          onClose={() => setModal(null)}
          onCreated={() => {
            setModal(null);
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
    .slice(0, 120);
}

function ModuleEditModal({
  moduleId,
  module,
  onClose,
  onSaved,
}: {
  moduleId: string;
  module: ModuleWorkspace;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [slug, setSlug] = useState(module.slug);
  const [title, setTitle] = useState<LocalizedText>(module.title ?? emptyLocalized());
  const [region, setRegion] = useState<LocalizedText>(module.region ?? emptyLocalized());
  const [tagline, setTagline] = useState<LocalizedText>(module.tagline ?? emptyLocalized());
  const [description, setDescription] = useState<LocalizedText>(
    module.description ?? emptyLocalized(),
  );
  const [symbol, setSymbol] = useState(module.symbol);
  const [position, setPosition] = useState(module.position);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/v1/admin/modules/${moduleId}`, {
        method: 'PATCH',
        body: {
          slug,
          title,
          region,
          tagline,
          description,
          symbol,
          position,
        },
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Edit module"
      onClose={onClose}
      footer={
        <>
          <button className="btn" type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            form="edit-module-form"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </>
      }
    >
      <form id="edit-module-form" onSubmit={submit} className="stack">
        <Field label="Slug" hint="Lowercase identifier, unique within the pathway.">
          <input
            className="input"
            value={slug}
            onChange={event => setSlug(slugify(event.target.value))}
            placeholder="module-one"
            required
            minLength={2}
            maxLength={120}
          />
        </Field>
        <LocalizedField label="Title" value={title} onChange={setTitle} required />
        <div className="grid grid-2">
          <LocalizedField label="Region / theme" value={region} onChange={setRegion} />
          <Field label="Symbol">
            <input
              className="input"
              value={symbol}
              onChange={event => setSymbol(event.target.value.slice(0, 4))}
            />
          </Field>
        </div>
        <LocalizedField label="Tagline" value={tagline} onChange={setTagline} />
        <LocalizedField
          label="Description"
          value={description}
          onChange={setDescription}
          multiline
        />
        <Field label="Position">
          <input
            className="input"
            type="number"
            min={0}
            step={1}
            value={position}
            onChange={event => setPosition(Number(event.target.value) || 0)}
          />
        </Field>
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

function AutoSlugField({
  value,
  onChange,
  suggestion,
}: {
  value: string;
  onChange: (value: string) => void;
  suggestion?: string;
}) {
  return (
    <Field label="Slug" hint="Lowercase identifier, unique within the pathway.">
      <input
        className="input"
        value={value}
        onChange={event => onChange(slugify(event.target.value))}
        placeholder={suggestion}
        required
        minLength={2}
        maxLength={120}
      />
    </Field>
  );
}

function TopicModal({
  moduleId,
  onClose,
  onCreated,
}: {
  moduleId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState<LocalizedText>(emptyLocalized());
  const [description, setDescription] = useState<LocalizedText>(emptyLocalized());
  const [difficulty, setDifficulty] = useState('beginner');
  const [minutes, setMinutes] = useState(10);
  const [keywords, setKeywords] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/v1/admin/modules/${moduleId}/topics`, {
        method: 'POST',
        body: {
          slug,
          title,
          description: description.en || description.ur ? description : title,
          difficulty,
          estimatedMinutes: minutes,
          keywords: keywords
            .split(',')
            .map(item => item.trim())
            .filter(Boolean),
          position: 0,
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
      title="Add topic"
      onClose={onClose}
      footer={
        <>
          <button className="btn" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" form="topic-form" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Add topic'}
          </button>
        </>
      }
    >
      <form id="topic-form" onSubmit={submit} className="stack">
        <AutoSlugField value={slug} onChange={setSlug} suggestion="letters-and-harakat" />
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
        <LocalizedField label="Description" value={description} onChange={setDescription} multiline />
        <div className="grid grid-3">
          <Field label="Difficulty">
            <select className="select" value={difficulty} onChange={event => setDifficulty(event.target.value)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </Field>
          <Field label="Estimated minutes">
            <input
              className="input"
              type="number"
              min={1}
              value={minutes}
              onChange={event => setMinutes(Number(event.target.value) || 1)}
            />
          </Field>
          <Field label="Keywords" hint="Comma separated">
            <input className="input" value={keywords} onChange={event => setKeywords(event.target.value)} />
          </Field>
        </div>
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

function LessonModal({
  topicId,
  onClose,
  onCreated,
}: {
  topicId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState<LocalizedText>(emptyLocalized());
  const [summary, setSummary] = useState<LocalizedText>(emptyLocalized());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/v1/admin/topics/${topicId}/lessons`, {
        method: 'POST',
        body: {
          slug,
          title,
          summary: summary.en || summary.ur ? summary : title,
          position: 0,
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
      title="Add lesson"
      onClose={onClose}
      footer={
        <>
          <button className="btn" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" form="lesson-form" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Add lesson'}
          </button>
        </>
      }
    >
      <form id="lesson-form" onSubmit={submit} className="stack">
        <AutoSlugField value={slug} onChange={setSlug} suggestion="my-new-lesson" />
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
        <LocalizedField label="Summary" value={summary} onChange={setSummary} multiline />
        <div className="alert alert-info">
          A new lesson starts with an empty draft (v1). Use the flow builder to add sections,
          nodes and activities, then validate and submit for review.
        </div>
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

function ObjectiveModal({
  topicId,
  onClose,
  onCreated,
}: {
  topicId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [statement, setStatement] = useState<LocalizedText>(emptyLocalized());
  const [cognitiveLevel, setCognitiveLevel] = useState('understand');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/v1/admin/topics/${topicId}/objectives`, {
        method: 'POST',
        body: { statement, cognitiveLevel, position: 0 },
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
      title="Add learning objective"
      onClose={onClose}
      footer={
        <>
          <button className="btn" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" form="objective-form" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Add objective'}
          </button>
        </>
      }
    >
      <form id="objective-form" onSubmit={submit} className="stack">
        <LocalizedField label="Objective" value={statement} onChange={setStatement} required />
        <Field label="Cognitive level">
          <select
            className="select"
            value={cognitiveLevel}
            onChange={event => setCognitiveLevel(event.target.value)}
          >
            <option value="remember">Remember</option>
            <option value="understand">Understand</option>
            <option value="apply">Apply</option>
            <option value="analyze">Analyze</option>
          </select>
        </Field>
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

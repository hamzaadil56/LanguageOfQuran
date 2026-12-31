'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { LocalizedText } from '@loq/contracts';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ErrorBox, Field, Loading, LocalizedField, Modal, Notice } from '@/components/ui';
import { emptyLocalized, formatDate, pickEn } from '@/lib/format';
import type { ModulesResponse } from '@/lib/types';

export default function ModulesPage() {
  const { canEdit } = useAuth();
  const [data, setData] = useState<ModulesResponse | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(() => {
    api<ModulesResponse>('/api/v1/admin/modules')
      .then(setData)
      .catch(setError);
  }, []);

  useEffect(load, [load]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading label="Loading modules…" />;

  const modules = data.modules;
  const pathway = data.pathway;
  const nextPosition = modules.reduce((max, module) => Math.max(max, module.position), -1) + 1;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Language of Quran pathway</div>
          <h1 className="page-title">Modules</h1>
          <p className="page-subtitle">
            Modules of the Language of Quran pathway. Each module contains topics → lessons. Each
            lesson owns versioned flow graphs; only the published version is shipped to learners.
          </p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            + New module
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
        {modules.map(module => (
          <Link
            key={module.id}
            href={`/modules/${module.id}`}
            className="card card-pad"
            style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
          >
            <div className="between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="eyebrow">{module.slug}</div>
                <h2 style={{ fontSize: 19, marginTop: 4 }}>{pickEn(module.title)}</h2>
                <div className="arabic muted" style={{ marginTop: 2 }}>
                  {module.title.ur}
                </div>
              </div>
              <span
                className="badge tone-emerald"
                style={{ fontSize: 16, padding: '6px 10px', borderRadius: 10 }}
              >
                {module.topicsCount} topics
              </span>
            </div>
            <p className="small muted" style={{ margin: '12px 0 14px' }}>
              {pickEn(module.description) || '—'}
            </p>
            <div className="row-wrap">
              <span className="badge tone-green">{module.publishedLessonsCount} published</span>
              {module.draftVersionsCount > 0 && (
                <span className="badge tone-gray">{module.draftVersionsCount} drafts</span>
              )}
              {module.inReviewVersionsCount > 0 && (
                <span className="badge tone-amber">
                  {module.inReviewVersionsCount} in review
                </span>
              )}
              <span className="badge tone-gray">{module.lessonsCount} lessons</span>
              <span className="small muted" style={{ marginLeft: 'auto' }}>
                Updated {formatDate(module.updatedAt)}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {modules.length === 0 && (
        <div className="card empty-state">
          <div className="empty-state-icon">📚</div>
          <div style={{ fontWeight: 700, color: 'var(--ink)' }}>No modules yet</div>
          <div className="small">
            Create a module or run the seed script to load the Language of Quran pathway.
          </div>
        </div>
      )}

      <div className="card card-pad">
        <div className="card-title" style={{ marginBottom: 8 }}>
          Pathway defaults
        </div>
        <div className="grid grid-3">
          <div>
            <div className="stat-label">Adaptive default</div>
            <div style={{ fontWeight: 600 }}>
              {pathway.settings?.adaptivePolicy?.mode ?? 'suggest'}
            </div>
            <div className="small muted">Lesson settings can override this.</div>
          </div>
          <div>
            <div className="stat-label">Review intervals</div>
            <div style={{ fontWeight: 600 }}>
              {(pathway.settings?.reviewPolicy?.intervalsDays ?? []).join(', ')} days
            </div>
            <div className="small muted">
              Growth ×{pathway.settings?.reviewPolicy?.growthFactor ?? 1.5} · max{' '}
              {pathway.settings?.reviewPolicy?.maxIntervalDays ?? 120}d
            </div>
          </div>
          <div>
            <div className="stat-label">Gamification</div>
            <div style={{ fontWeight: 600 }}>
              {pathway.settings?.gamification?.xpPerActivity ?? 10} XP / activity ·{' '}
              {pathway.settings?.gamification?.xpPerLesson ?? 25} XP / lesson
            </div>
            <div className="small muted">Last updated {formatDate(pathway.updatedAt)}</div>
          </div>
        </div>
      </div>

      {showCreate && (
        <CreateModuleModal
          nextPosition={nextPosition}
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
    .slice(0, 120);
}

function CreateModuleModal({
  nextPosition,
  onClose,
  onCreated,
}: {
  nextPosition: number;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState<LocalizedText>(emptyLocalized());
  const [region, setRegion] = useState<LocalizedText>(emptyLocalized());
  const [tagline, setTagline] = useState<LocalizedText>(emptyLocalized());
  const [description, setDescription] = useState<LocalizedText>(emptyLocalized());
  const [symbol, setSymbol] = useState('◈');
  const [position, setPosition] = useState(String(nextPosition));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/api/v1/admin/modules', {
        method: 'POST',
        body: {
          slug,
          title,
          region: region.en || region.ur ? region : { ur: 'علاقہ', en: 'Region' },
          tagline: tagline.en || tagline.ur ? tagline : { ur: 'ٹیگ لائن', en: 'Tagline' },
          description:
            description.en || description.ur ? description : { ur: 'تفصیل', en: 'Description' },
          symbol,
          position: Math.max(0, Number.parseInt(position, 10) || 0),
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
      title="Add module"
      onClose={onClose}
      footer={
        <>
          <button className="btn" type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            form="create-module-form"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Saving…' : 'Add module'}
          </button>
        </>
      }
    >
      <form id="create-module-form" onSubmit={submit} className="stack">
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
        <Field label="Position" hint="Order in the pathway; lower positions appear first.">
          <input
            className="input"
            type="number"
            min={0}
            step={1}
            value={position}
            onChange={event => setPosition(event.target.value)}
            required
          />
        </Field>
        <LocalizedField label="Tagline" value={tagline} onChange={setTagline} />
        <LocalizedField
          label="Description"
          value={description}
          onChange={setDescription}
          multiline
        />
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

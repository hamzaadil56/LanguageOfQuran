'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { LocalizedText } from '@loq/contracts';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  Badge,
  ErrorBox,
  Field,
  Loading,
  LocalizedField,
  Modal,
  Notice,
} from '@/components/ui';
import {
  emptyLocalized,
  formatDate,
  formatNumber,
  pickEn,
} from '@/lib/format';
import type { AssetRow, ConceptRow, ContentItemRow } from '@/lib/types';

type Tab = 'concepts' | 'items' | 'assets';

const ITEM_TEMPLATES: Record<string, unknown> = {
  term: { term: { ur: 'اصطلاح', en: 'Term' }, text: { ur: 'وضاحت', en: 'Description' } },
  definition: {
    term: { ur: 'حروفِ ہجاء', en: 'Huruf al-Hijja' },
    text: { ur: 'عربی زبان کے بنیادی حروف۔', en: 'The foundational letters of Arabic.' },
  },
  example: {
    arabic: 'ا ب ت',
    translation: { ur: 'الف، با، تا', en: 'Alif, Ba, Ta' },
    note: { ur: 'مثال', en: 'Example' },
  },
  rule: {
    title: { ur: 'قاعدہ', en: 'Rule' },
    body: { ur: 'قاعدے کی تفصیل', en: 'Rule details' },
  },
  sentence: {
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    translation: { ur: 'اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے', en: 'In the name of Allah…' },
  },
};

const ITEM_KINDS = ['term', 'definition', 'example', 'rule', 'sentence'] as const;

export default function LibraryPage() {
  const { canEdit } = useAuth();
  const [tab, setTab] = useState<Tab>('concepts');
  const [concepts, setConcepts] = useState<ConceptRow[] | null>(null);
  const [items, setItems] = useState<ContentItemRow[] | null>(null);
  const [assets, setAssets] = useState<AssetRow[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [showCreateConcept, setShowCreateConcept] = useState(false);
  const [showCreateItem, setShowCreateItem] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [conceptList, itemList, assetList] = await Promise.all([
        api<ConceptRow[]>('/api/v1/admin/concepts'),
        api<ContentItemRow[]>('/api/v1/admin/content-items'),
        api<AssetRow[]>('/api/v1/admin/assets'),
      ]);
      setConcepts(conceptList);
      setItems(itemList);
      setAssets(assetList);
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (error) return <ErrorBox error={error} />;
  if (!concepts || !items || !assets) return <Loading label="Loading library…" />;

  const conceptById = new Map(concepts.map(concept => [concept.id, concept]));

  return (
    <div className="stack">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <div className="eyebrow">Reusable building blocks</div>
          <h1 className="page-title">Content Library</h1>
          <p className="page-subtitle">
            Concepts drive mastery tracking and prerequisites. Content items are reusable
            definitions, examples, rules and sentences. Assets are uploaded media served from the
            backend.
          </p>
        </div>
        <div className="row-wrap">
          {canEdit && tab === 'concepts' && (
            <button className="btn btn-primary" onClick={() => setShowCreateConcept(true)}>
              + New concept
            </button>
          )}
          {canEdit && tab === 'items' && (
            <button className="btn btn-primary" onClick={() => setShowCreateItem(true)}>
              + New content item
            </button>
          )}
          {canEdit && tab === 'assets' && (
            <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
              ⬆ Upload asset
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="between alert alert-success">
          <span>✓ {notice}</span>
          <button className="btn btn-sm btn-ghost" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      <div className="tabs">
        {(
          [
            ['concepts', `Concepts (${concepts.length})`],
            ['items', `Content items (${items.length})`],
            ['assets', `Assets (${assets.length})`],
          ] as Array<[Tab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            className={`tab ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'concepts' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          {concepts.map(concept => (
            <ConceptCard
              key={concept.id}
              concept={concept}
              concepts={concepts}
              canEdit={canEdit}
              onChanged={async () => {
                await loadAll();
              }}
              onNotice={setNotice}
            />
          ))}
        </div>
      )}

      {tab === 'items' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Slug</th>
                  <th>Kind</th>
                  <th>Data</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {item.slug}
                    </td>
                    <td>
                      <Badge tone="emerald">{item.kind}</Badge>
                    </td>
                    <td style={{ maxWidth: 520 }}>
                      <pre
                        className="mono small"
                        style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                      >
                        {JSON.stringify(item.data)}
                      </pre>
                    </td>
                    <td className="small muted">{formatDate(item.updatedAt)}</td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">
                      No content items yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'assets' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Preview</th>
                  <th>File</th>
                  <th>Kind</th>
                  <th>Type / size</th>
                  <th>Alt / caption</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {assets.map(asset => (
                  <tr key={asset.id}>
                    <td style={{ width: 84 }}>
                      {asset.kind === 'image' || asset.kind === 'diagram' ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.url}
                          alt={pickEn(asset.alt) || asset.filename}
                          style={{
                            width: 64,
                            height: 48,
                            objectFit: 'cover',
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            background: '#fff',
                          }}
                        />
                      ) : asset.kind === 'audio' ? (
                        <span style={{ fontSize: 24 }}>🎧</span>
                      ) : (
                        <span style={{ fontSize: 24 }}>📄</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{asset.filename}</div>
                      <a className="small mono" href={asset.url} target="_blank" rel="noreferrer">
                        {asset.url.replace(/^https?:\/\/[^/]+/, '')}
                      </a>
                    </td>
                    <td>
                      <Badge tone="gold">{asset.kind}</Badge>
                    </td>
                    <td className="small muted">
                      {asset.mimeType}
                      <br />
                      {formatNumber(asset.sizeBytes)} bytes
                    </td>
                    <td className="small">{pickEn(asset.alt) || '—'}</td>
                    <td className="small muted">{formatDate(asset.createdAt)}</td>
                  </tr>
                ))}
                {assets.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted">
                      No assets uploaded yet. Upload audio, images, diagrams or documents.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreateConcept && (
        <CreateConceptModal
          onClose={() => setShowCreateConcept(false)}
          onCreated={() => {
            setShowCreateConcept(false);
            loadAll();
            setNotice('Concept created.');
          }}
        />
      )}
      {showCreateItem && (
        <CreateItemModal
          onClose={() => setShowCreateItem(false)}
          onCreated={() => {
            setShowCreateItem(false);
            loadAll();
            setNotice('Content item created.');
          }}
        />
      )}
      {showUpload && (
        <UploadAssetModal
          onClose={() => setShowUpload(false)}
          onCreated={() => {
            setShowUpload(false);
            loadAll();
            setNotice('Asset uploaded.');
          }}
        />
      )}
    </div>
  );
}

function ConceptCard({
  concept,
  concepts,
  canEdit,
  onChanged,
  onNotice,
}: {
  concept: ConceptRow;
  concepts: ConceptRow[];
  canEdit: boolean;
  onChanged: () => Promise<void>;
  onNotice: (message: string) => void;
}) {
  const [showPrereq, setShowPrereq] = useState(false);
  const [prereqId, setPrereqId] = useState('');
  const [minMastery, setMinMastery] = useState(0.6);
  const [isHard, setIsHard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const byId = useMemo(() => new Map(concepts.map(item => [item.id, item])), [concepts]);
  const candidates = concepts.filter(
    candidate =>
      candidate.id !== concept.id &&
      !concept.prerequisites.some(prereq => prereq.prerequisiteConceptId === candidate.id),
  );

  const addPrerequisite = async () => {
    if (!prereqId) {
      setError('Choose a prerequisite concept.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api(`/api/v1/admin/concepts/${concept.id}/prerequisites`, {
        method: 'POST',
        body: { prerequisiteConceptId: prereqId, minMastery, isHard },
      });
      await onChanged();
      setShowPrereq(false);
      setPrereqId('');
      onNotice(`Prerequisite added to ${pickEn(concept.title)}.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="between" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="eyebrow mono">{concept.slug}</div>
          <h3 style={{ fontSize: 16, marginTop: 3 }}>{pickEn(concept.title)}</h3>
          <div className="arabic muted" style={{ marginTop: 2 }}>
            {concept.title.ur}
          </div>
        </div>
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          {concept.tags.map(tag => (
            <Badge key={tag} tone="gray">
              #{tag}
            </Badge>
          ))}
        </div>
      </div>
      {concept.description && (
        <p className="small muted" style={{ margin: 0 }}>
          {pickEn(concept.description)}
        </p>
      )}

      <div>
        <div className="label" style={{ marginBottom: 6 }}>
          Prerequisites ({concept.prerequisites.length})
        </div>
        {concept.prerequisites.length === 0 ? (
          <div className="small muted">No prerequisites — learners can start here.</div>
        ) : (
          <div className="row-wrap">
            {concept.prerequisites.map(prereq => {
              const target = byId.get(prereq.prerequisiteConceptId);
              return (
                <span key={prereq.prerequisiteConceptId} className="badge tone-emerald">
                  {target ? pickEn(target.title) : prereq.prerequisiteConceptId.slice(0, 8)} · ≥
                  {Math.round(prereq.minMastery * 100)}%
                  {prereq.isHard ? ' · hard' : ''}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {canEdit && (
        <div>
          {showPrereq ? (
            <div
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 12,
              }}
              className="stack-sm"
            >
              <div className="grid grid-2">
                <Field label="Requires mastery of">
                  <select
                    className="select"
                    value={prereqId}
                    onChange={event => setPrereqId(event.target.value)}
                  >
                    <option value="">Select concept…</option>
                    {candidates.map(candidate => (
                      <option key={candidate.id} value={candidate.id}>
                        {pickEn(candidate.title)}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="grid grid-2" style={{ gap: 8 }}>
                  <Field label="Min mastery">
                    <input
                      className="input"
                      type="number"
                      min={0}
                      max={1}
                      step={0.05}
                      value={minMastery}
                      onChange={event =>
                        setMinMastery(Math.min(1, Math.max(0, Number(event.target.value) || 0)))
                      }
                    />
                  </Field>
                  <label className="checkbox-row" style={{ paddingTop: 24 }}>
                    <input
                      type="checkbox"
                      checked={isHard}
                      onChange={event => setIsHard(event.target.checked)}
                    />
                    Hard gate
                  </label>
                </div>
              </div>
              {error && <div className="alert alert-error">⚠ {error}</div>}
              <div className="row">
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={addPrerequisite}
                  disabled={busy || !prereqId}
                >
                  {busy ? 'Adding…' : 'Add prerequisite'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setShowPrereq(false);
                    setError(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowPrereq(true)}
              disabled={candidates.length === 0}
            >
              + Add prerequisite
            </button>
          )}
        </div>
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

function CreateConceptModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState<LocalizedText>(emptyLocalized());
  const [description, setDescription] = useState<LocalizedText>(emptyLocalized());
  const [tags, setTags] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/api/v1/admin/concepts', {
        method: 'POST',
        body: {
          slug,
          title,
          description: description.en || description.ur ? description : undefined,
          tags: tags
            .split(',')
            .map(tag => tag.trim())
            .filter(Boolean),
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
      title="Create concept"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="concept-form" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Create concept'}
          </button>
        </>
      }
    >
      <form id="concept-form" onSubmit={submit} className="stack">
        <Field label="Slug">
          <input
            className="input"
            value={slug}
            onChange={event => setSlug(slugify(event.target.value))}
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
        <LocalizedField label="Description" value={description} onChange={setDescription} multiline />
        <Field label="Tags" hint="Comma separated">
          <input className="input" value={tags} onChange={event => setTags(event.target.value)} />
        </Field>
        <Notice tone="info">
          Concepts are attached to activities; mastery evidence flows into explainable adaptive
          recommendations and prerequisite gates.
        </Notice>
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

function CreateItemModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [slug, setSlug] = useState('');
  const [kind, setKind] = useState<(typeof ITEM_KINDS)[number]>('definition');
  const [dataText, setDataText] = useState(JSON.stringify(ITEM_TEMPLATES.definition, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(dataText);
    } catch (err) {
      setError(`Data must be valid JSON: ${err instanceof Error ? err.message : 'parse error'}`);
      setBusy(false);
      return;
    }
    try {
      await api('/api/v1/admin/content-items', {
        method: 'POST',
        body: { slug, kind, data },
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
      title="Create content item"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="item-form" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Create content item'}
          </button>
        </>
      }
    >
      <form id="item-form" onSubmit={submit} className="stack">
        <div className="grid grid-2">
          <Field label="Slug">
            <input
              className="input"
              value={slug}
              onChange={event => setSlug(slugify(event.target.value))}
              required
              minLength={2}
            />
          </Field>
          <Field label="Kind">
            <select
              className="select"
              value={kind}
              onChange={event => {
                const next = event.target.value as (typeof ITEM_KINDS)[number];
                setKind(next);
                setDataText(JSON.stringify(ITEM_TEMPLATES[next], null, 2));
              }}
            >
              {ITEM_KINDS.map(itemKind => (
                <option key={itemKind} value={itemKind}>
                  {itemKind}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field
          label="Data (JSON)"
          hint="Localized fields are objects keyed by locale, e.g. { ur: '…', en: '…' }."
        >
          <textarea
            className="textarea code"
            style={{ minHeight: 180 }}
            value={dataText}
            onChange={event => setDataText(event.target.value)}
            spellCheck={false}
          />
        </Field>
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

function UploadAssetModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<'audio' | 'image' | 'diagram' | 'document'>('image');
  const [alt, setAlt] = useState<LocalizedText>(emptyLocalized());
  const [caption, setCaption] = useState<LocalizedText>(emptyLocalized());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = (next: File | null) => {
    setFile(next);
    if (next) {
      if (next.type.startsWith('audio/')) setKind('audio');
      else if (next.type.startsWith('image/')) setKind('image');
      else setKind('document');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      setError('Choose a file to upload.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result);
          resolve(result.includes(',') ? result.slice(result.indexOf(',') + 1) : result);
        };
        reader.onerror = () => reject(new Error('Unable to read file'));
        reader.readAsDataURL(file);
      });
      await api('/api/v1/admin/assets', {
        method: 'POST',
        body: {
          filename: file.name,
          mimeType: file.type || 'application/octet-stream',
          kind,
          dataBase64: base64,
          alt: alt.en || alt.ur ? alt : undefined,
          caption: caption.en || caption.ur ? caption : undefined,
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
      title="Upload asset"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="asset-form" className="btn btn-primary" disabled={busy}>
            {busy ? 'Uploading…' : 'Upload asset'}
          </button>
        </>
      }
    >
      <form id="asset-form" onSubmit={submit} className="stack">
        <Field label="File" hint="Audio, image, diagram or document.">
          <input
            className="input"
            type="file"
            onChange={event => onFile(event.target.files?.[0] ?? null)}
          />
        </Field>
        <div className="grid grid-2">
          <Field label="Asset kind">
            <select
              className="select"
              value={kind}
              onChange={event => setKind(event.target.value as any)}
            >
              <option value="audio">Audio</option>
              <option value="image">Image</option>
              <option value="diagram">Diagram</option>
              <option value="document">Document</option>
            </select>
          </Field>
          <div className="small muted" style={{ paddingTop: 24 }}>
            {file ? `${file.name} · ${formatNumber(file.size)} bytes` : 'No file selected'}
          </div>
        </div>
        <LocalizedField label="Alt text" value={alt} onChange={setAlt} />
        <LocalizedField label="Caption" value={caption} onChange={setCaption} />
        {error && <div className="alert alert-error">⚠ {error}</div>}
      </form>
    </Modal>
  );
}

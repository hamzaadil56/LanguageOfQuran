'use client';

import { useMemo, useState } from 'react';
import {
  ACTIVITY_TYPES,
  type ActivityInput,
  type ActivityType,
  type LocalizedText,
} from '@loq/contracts';
import {
  ACTIVITY_TYPE_ICONS,
  ACTIVITY_TYPE_LABELS,
  COGNITIVE_STAGES,
} from '@/lib/format';
import { defaultPayload } from '@/lib/activityDefaults';
import { BilingualInput, Field, LocalizedField, Notice } from './ui';

export interface ConceptOption {
  id: string;
  slug: string;
  title: LocalizedText;
}

export interface AssetOption {
  id: string;
  filename: string;
  kind: string;
  url: string;
}

interface Props {
  activity: ActivityInput;
  concepts: ConceptOption[];
  assets: AssetOption[];
  alternativeActivities?: Array<{ id: string; title: string }>;
  onChange: (next: ActivityInput) => void;
  onClose?: () => void;
  onDelete?: () => void;
}

function emptyBilingual(): LocalizedText {
  return { ur: '', en: '' };
}

function IconButton({
  title,
  onClick,
  children,
  danger,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      className={`btn btn-sm btn-icon ${danger ? 'btn-danger' : 'btn-ghost'}`}
      title={title}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const next = [...list];
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/* ------------------------------------------------------------------ */
/* Reusable payload editors                                            */
/* ------------------------------------------------------------------ */

function OptionsListEditor({
  options,
  onChange,
  assets,
}: {
  options: Array<{ id: string; label: LocalizedText; arabic?: string; hint?: LocalizedText }>;
  onChange: (options: any[]) => void;
  assets: AssetOption[];
}) {
  return (
    <div className="stack-sm">
      {options.map((option, index) => (
        <div
          key={index}
          style={{
            border: '1px solid var(--border)',
            borderRadius: 9,
            padding: 10,
            background: 'var(--surface-2)',
          }}
        >
          <div className="row" style={{ marginBottom: 8 }}>
            <span className="badge tone-gray">Option {index + 1}</span>
            <input
              className="input input-sm mono"
              style={{ width: 120 }}
              value={option.id}
              onChange={event => {
                const next = [...options];
                next[index] = { ...option, id: event.target.value };
                onChange(next);
              }}
              placeholder="id"
            />
            <input
              className="input input-sm"
              style={{ width: 120 }}
              value={option.arabic ?? ''}
              onChange={event => {
                const next = [...options];
                next[index] = { ...option, arabic: event.target.value };
                onChange(next);
              }}
              placeholder="Arabic (optional)"
              dir="rtl"
            />
            <div className="grow" />
            <IconButton
              title="Move up"
              onClick={() => onChange(moveItem(options, index, -1))}
            >
              ↑
            </IconButton>
            <IconButton
              title="Move down"
              onClick={() => onChange(moveItem(options, index, 1))}
            >
              ↓
            </IconButton>
            <IconButton
              title="Remove option"
              danger
              onClick={() => onChange(options.filter((_, i) => i !== index))}
            >
              ✕
            </IconButton>
          </div>
          <BilingualInput
            value={option.label}
            onChange={label => {
              const next = [...options];
              next[index] = { ...option, label };
              onChange(next);
            }}
            placeholderEn="English label"
          />
        </div>
      ))}
      <button
        type="button"
        className="btn btn-sm"
        onClick={() =>
          onChange([
            ...options,
            { id: `opt-${Math.random().toString(36).slice(2, 7)}`, label: emptyBilingual() },
          ])
        }
      >
        + Add option
      </button>
      {assets.length === 0 && null}
    </div>
  );
}

function CorrectOptionPicker({
  options,
  value,
  onChange,
}: {
  options: Array<{ id: string; label: LocalizedText }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label="Correct option">
      <select className="select" value={value} onChange={event => onChange(event.target.value)}>
        <option value="">Select the correct option…</option>
        {options.map(option => (
          <option key={option.id} value={option.id}>
            {option.id} — {option.label.ur || option.label.en || '—'}
          </option>
        ))}
      </select>
    </Field>
  );
}

function AudioAssetSelect({
  assets,
  value,
  onChange,
  allowEmpty,
}: {
  assets: AssetOption[];
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  allowEmpty?: boolean;
}) {
  const audio = assets.filter(asset => asset.kind === 'audio');
  return (
    <Field label="Audio asset" hint={audio.length === 0 ? 'Upload audio in the Content Library first.' : undefined}>
      <select
        className="select"
        value={value ?? ''}
        onChange={event => onChange(event.target.value || null)}
      >
        {allowEmpty && <option value="">No audio</option>}
        {!allowEmpty && <option value="">Select audio…</option>}
        {audio.map(asset => (
          <option key={asset.id} value={asset.id}>
            {asset.filename} ({asset.id.slice(0, 8)})
          </option>
        ))}
      </select>
    </Field>
  );
}

function ImageAssetSelect({
  assets,
  value,
  onChange,
}: {
  assets: AssetOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const images = assets.filter(asset => asset.kind === 'image' || asset.kind === 'diagram');
  return (
    <Field label="Image asset" hint={images.length === 0 ? 'Upload an image in the Content Library first.' : undefined}>
      <select className="select" value={value} onChange={event => onChange(event.target.value)}>
        <option value="">Select image…</option>
        {images.map(asset => (
          <option key={asset.id} value={asset.id}>
            {asset.filename} ({asset.id.slice(0, 8)})
          </option>
        ))}
      </select>
    </Field>
  );
}

/* ------------------------------------------------------------------ */
/* Per-type payload editors                                            */
/* ------------------------------------------------------------------ */

function ExplanationEditor({
  payload,
  update,
  assets,
}: {
  payload: any;
  update: (patch: any) => void;
  assets: AssetOption[];
}) {
  const doc = payload.blocks ?? { version: 1, blocks: [] };
  const blocks: any[] = doc.blocks ?? [];
  const setBlocks = (next: any[]) => update({ blocks: { version: 1, blocks: next } });

  const addBlock = (type: string) => {
    const base: any = { type };
    if (type === 'paragraph') base.text = emptyBilingual();
    if (type === 'heading') {
      base.level = 2;
      base.text = emptyBilingual();
    }
    if (type === 'bullet_list') base.items = [emptyBilingual()];
    if (type === 'callout') {
      base.text = emptyBilingual();
      base.tone = 'info';
    }
    if (type === 'example') {
      base.arabic = 'بِسْمِ اللَّهِ';
      base.translation = emptyBilingual();
    }
    if (type === 'image') {
      base.assetId = assets.find(a => a.kind === 'image')?.id ?? '';
      base.alt = emptyBilingual();
    }
    if (type === 'audio') {
      base.assetId = assets.find(a => a.kind === 'audio')?.id ?? '';
      base.label = emptyBilingual();
    }
    if (type === 'table') {
      base.headers = [emptyBilingual(), emptyBilingual()];
      base.rows = [[emptyBilingual(), emptyBilingual()]];
    }
    setBlocks([...blocks, base]);
  };

  return (
    <div className="stack-sm">
      {blocks.map((block, index) => (
        <div
          key={index}
          style={{
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: 12,
            background: 'var(--surface-2)',
          }}
        >
          <div className="between" style={{ marginBottom: 8 }}>
            <span className="badge tone-emerald">{block.type}</span>
            <div className="row">
              <IconButton title="Move up" onClick={() => setBlocks(moveItem(blocks, index, -1))}>
                ↑
              </IconButton>
              <IconButton title="Move down" onClick={() => setBlocks(moveItem(blocks, index, 1))}>
                ↓
              </IconButton>
              <IconButton
                title="Remove block"
                danger
                onClick={() => setBlocks(blocks.filter((_, i) => i !== index))}
              >
                ✕
              </IconButton>
            </div>
          </div>

          {(block.type === 'paragraph' || block.type === 'heading' || block.type === 'callout') && (
            <div className="stack-sm">
              {block.type === 'heading' && (
                <Field label="Heading level">
                  <select
                    className="select select-sm"
                    value={block.level ?? 2}
                    onChange={event => {
                      const next = [...blocks];
                      next[index] = { ...block, level: Number(event.target.value) };
                      setBlocks(next);
                    }}
                  >
                    <option value={1}>H1</option>
                    <option value={2}>H2</option>
                    <option value={3}>H3</option>
                  </select>
                </Field>
              )}
              {block.type === 'callout' && (
                <Field label="Tone">
                  <select
                    className="select select-sm"
                    value={block.tone ?? 'info'}
                    onChange={event => {
                      const next = [...blocks];
                      next[index] = { ...block, tone: event.target.value };
                      setBlocks(next);
                    }}
                  >
                    <option value="info">Info</option>
                    <option value="success">Success</option>
                    <option value="warning">Warning</option>
                  </select>
                </Field>
              )}
              <BilingualInput
                value={block.text}
                onChange={text => {
                  const next = [...blocks];
                  next[index] = { ...block, text };
                  setBlocks(next);
                }}
                multiline
              />
            </div>
          )}

          {block.type === 'bullet_list' && (
            <div className="stack-sm">
              {(block.items ?? []).map((item: LocalizedText, itemIndex: number) => (
                <div key={itemIndex} className="row" style={{ alignItems: 'flex-start' }}>
                  <div className="grow">
                    <BilingualInput
                      value={item}
                      onChange={nextItem => {
                        const items = [...(block.items ?? [])];
                        items[itemIndex] = nextItem;
                        const next = [...blocks];
                        next[index] = { ...block, items };
                        setBlocks(next);
                      }}
                    />
                  </div>
                  <IconButton
                    title="Remove bullet"
                    danger
                    onClick={() => {
                      const next = [...blocks];
                      next[index] = {
                        ...block,
                        items: block.items.filter((_: unknown, i: number) => i !== itemIndex),
                      };
                      setBlocks(next);
                    }}
                  >
                    ✕
                  </IconButton>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const next = [...blocks];
                  next[index] = { ...block, items: [...(block.items ?? []), emptyBilingual()] };
                  setBlocks(next);
                }}
              >
                + Add bullet
              </button>
            </div>
          )}

          {block.type === 'example' && (
            <div className="stack-sm">
              <Field label="Arabic">
                <input
                  className="input arabic"
                  dir="rtl"
                  value={block.arabic ?? ''}
                  onChange={event => {
                    const next = [...blocks];
                    next[index] = { ...block, arabic: event.target.value };
                    setBlocks(next);
                  }}
                />
              </Field>
              <Field label="Translation">
                <BilingualInput
                  value={block.translation}
                  onChange={translation => {
                    const next = [...blocks];
                    next[index] = { ...block, translation };
                    setBlocks(next);
                  }}
                />
              </Field>
              <Field label="Note (optional)">
                <BilingualInput
                  value={block.note}
                  onChange={note => {
                    const next = [...blocks];
                    next[index] = { ...block, note };
                    setBlocks(next);
                  }}
                />
              </Field>
            </div>
          )}

          {block.type === 'image' && (
            <div className="stack-sm">
              <ImageAssetSelect
                assets={assets}
                value={block.assetId ?? ''}
                onChange={assetId => {
                  const next = [...blocks];
                  next[index] = { ...block, assetId };
                  setBlocks(next);
                }}
              />
              <Field label="Alt text">
                <BilingualInput
                  value={block.alt}
                  onChange={alt => {
                    const next = [...blocks];
                    next[index] = { ...block, alt };
                    setBlocks(next);
                  }}
                />
              </Field>
              <Field label="Caption">
                <BilingualInput
                  value={block.caption}
                  onChange={caption => {
                    const next = [...blocks];
                    next[index] = { ...block, caption };
                    setBlocks(next);
                  }}
                />
              </Field>
            </div>
          )}

          {block.type === 'audio' && (
            <div className="stack-sm">
              <AudioAssetSelect
                assets={assets}
                value={block.assetId ?? ''}
                allowEmpty={false}
                onChange={assetId => {
                  const next = [...blocks];
                  next[index] = { ...block, assetId: assetId ?? '' };
                  setBlocks(next);
                }}
              />
              <Field label="Label">
                <BilingualInput
                  value={block.label}
                  onChange={label => {
                    const next = [...blocks];
                    next[index] = { ...block, label };
                    setBlocks(next);
                  }}
                />
              </Field>
            </div>
          )}

          {block.type === 'table' && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {(block.headers ?? []).map((header: LocalizedText, colIndex: number) => (
                      <th key={colIndex}>
                        <BilingualInput
                          value={header}
                          onChange={nextHeader => {
                            const headers = [...block.headers];
                            headers[colIndex] = nextHeader;
                            const next = [...blocks];
                            next[index] = { ...block, headers };
                            setBlocks(next);
                          }}
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(block.rows ?? []).map((row: LocalizedText[], rowIndex: number) => (
                    <tr key={rowIndex}>
                      {row.map((cell, colIndex) => (
                        <td key={colIndex}>
                          <BilingualInput
                            value={cell}
                            onChange={nextCell => {
                              const rows = block.rows.map((r: LocalizedText[], ri: number) =>
                                ri === rowIndex
                                  ? r.map((c, ci) => (ci === colIndex ? nextCell : c))
                                  : r,
                              );
                              const next = [...blocks];
                              next[index] = { ...block, rows };
                              setBlocks(next);
                            }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const next = [...blocks];
                  next[index] = {
                    ...block,
                    rows: [
                      ...(block.rows ?? []),
                      (block.headers ?? []).map(() => emptyBilingual()),
                    ],
                  };
                  setBlocks(next);
                }}
              >
                + Add row
              </button>
            </div>
          )}
        </div>
      ))}
      <div className="row-wrap">
        {(
          ['paragraph', 'heading', 'bullet_list', 'callout', 'example', 'image', 'audio', 'table'] as const
        ).map(type => (
          <button key={type} type="button" className="btn btn-sm" onClick={() => addBlock(type)}>
            + {type.replace('_', ' ')}
          </button>
        ))}
      </div>
    </div>
  );
}

function PayloadFields({
  type,
  payload,
  update,
  assets,
}: {
  type: ActivityType;
  payload: any;
  update: (patch: any) => void;
  assets: AssetOption[];
}) {
  switch (type) {
    case 'explanation':
      return <ExplanationEditor payload={payload} update={update} assets={assets} />;

    case 'explore_collection': {
      const items: any[] = payload.items ?? [];
      return (
        <div className="stack">
          <div className="grid grid-2">
            <Field label="Layout">
              <select
                className="select"
                value={payload.layout ?? 'cards'}
                onChange={event => update({ layout: event.target.value })}
              >
                <option value="cards">Cards</option>
                <option value="grid">Grid</option>
              </select>
            </Field>
            <Field label="Caption">
              <BilingualInput value={payload.caption} onChange={caption => update({ caption })} />
            </Field>
          </div>
          <div className="stack-sm">
            {items.map((item, index) => (
              <div
                key={index}
                style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 10, background: 'var(--surface-2)' }}
              >
                <div className="row" style={{ marginBottom: 8 }}>
                  <span className="badge tone-gray">Item {index + 1}</span>
                  <input
                    className="input input-sm mono"
                    style={{ width: 110 }}
                    value={item.id ?? ''}
                    onChange={event => {
                      const next = [...items];
                      next[index] = { ...item, id: event.target.value };
                      update({ items: next });
                    }}
                    placeholder="id"
                  />
                  <input
                    className="input input-sm arabic"
                    style={{ width: 150 }}
                    dir="rtl"
                    value={item.primary ?? ''}
                    onChange={event => {
                      const next = [...items];
                      next[index] = { ...item, primary: event.target.value };
                      update({ items: next });
                    }}
                    placeholder="Primary (Arabic)"
                  />
                  <div className="grow" />
                  <IconButton title="Remove item" danger onClick={() => update({ items: items.filter((_, i) => i !== index) })}>
                    ✕
                  </IconButton>
                </div>
                <div className="grid grid-2">
                  <div>
                    <span className="loc-tag">Secondary</span>
                    <BilingualInput
                      value={item.secondary}
                      onChange={secondary => {
                        const next = [...items];
                        next[index] = { ...item, secondary };
                        update({ items: next });
                      }}
                    />
                  </div>
                  <div>
                    <span className="loc-tag">Detail</span>
                    <BilingualInput
                      value={item.detail}
                      onChange={detail => {
                        const next = [...items];
                        next[index] = { ...item, detail };
                        update({ items: next });
                      }}
                      multiline
                    />
                  </div>
                </div>
                <div className="grid grid-2" style={{ marginTop: 8 }}>
                  <Field label="Audio asset (optional)">
                    <AudioAssetSelect
                      assets={assets}
                      value={item.audioAssetId}
                      allowEmpty
                      onChange={audioAssetId =>
                        update({
                          items: items.map((entry, i) =>
                            i === index ? { ...entry, audioAssetId: audioAssetId ?? undefined } : entry,
                          ),
                        })
                      }
                    />
                  </Field>
                  <Field label="Image asset (optional)">
                    <ImageAssetSelect
                      assets={assets}
                      value={item.imageAssetId ?? ''}
                      onChange={imageAssetId =>
                        update({
                          items: items.map((entry, i) =>
                            i === index ? { ...entry, imageAssetId: imageAssetId || undefined } : entry,
                          ),
                        })
                      }
                    />
                  </Field>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                update({
                  items: [
                    ...items,
                    { id: `item-${Math.random().toString(36).slice(2, 7)}`, primary: '' },
                  ],
                })
              }
            >
              + Add collection item
            </button>
          </div>
        </div>
      );
    }

    case 'mcq': {
      const options: any[] = payload.options ?? [];
      const correct: string[] = payload.correctOptionIds ?? [];
      return (
        <div className="stack">
          <div className="grid grid-2">
            <Field label="Selection mode">
              <select
                className="select"
                value={payload.selectionMode ?? 'single'}
                onChange={event =>
                  update({
                    selectionMode: event.target.value,
                    correctOptionIds:
                      event.target.value === 'single' ? correct.slice(0, 1) : correct,
                  })
                }
              >
                <option value="single">Single choice</option>
                <option value="multiple">Multiple answers</option>
              </select>
            </Field>
            <div className="field">
              <span className="label">Correct option(s)</span>
              <div className="row-wrap" style={{ paddingTop: 7 }}>
                {options.map(option => {
                  const selected = correct.includes(option.id);
                  return (
                    <label key={option.id} className="checkbox-row">
                      <input
                        type={payload.selectionMode === 'multiple' ? 'checkbox' : 'radio'}
                        name="mcq-correct"
                        checked={selected}
                        onChange={() => {
                          if (payload.selectionMode === 'multiple') {
                            update({
                              correctOptionIds: selected
                                ? correct.filter(id => id !== option.id)
                                : [...correct, option.id],
                            });
                          } else {
                            update({ correctOptionIds: [option.id] });
                          }
                        }}
                      />
                      <span className="mono">{option.id}</span>
                    </label>
                  );
                })}
                {options.length === 0 && <span className="small muted">Add options first.</span>}
              </div>
            </div>
          </div>
          <OptionsListEditor options={options} onChange={options => update({ options })} assets={assets} />
        </div>
      );
    }

    case 'classification': {
      const categories: any[] = payload.categories ?? [];
      const items: any[] = payload.items ?? [];
      return (
        <div className="stack">
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Categories
            </div>
            <div className="stack-sm">
              {categories.map((category, index) => (
                <div key={index} className="row" style={{ alignItems: 'flex-start' }}>
                  <input
                    className="input input-sm mono"
                    style={{ width: 100 }}
                    value={category.id ?? ''}
                    onChange={event => {
                      const next = [...categories];
                      next[index] = { ...category, id: event.target.value };
                      update({ categories: next });
                    }}
                    placeholder="id"
                  />
                  <div className="grow">
                    <BilingualInput
                      value={category.label}
                      onChange={label => {
                        const next = [...categories];
                        next[index] = { ...category, label };
                        update({ categories: next });
                      }}
                    />
                  </div>
                  <IconButton title="Remove category" danger onClick={() => update({ categories: categories.filter((_, i) => i !== index) })}>
                    ✕
                  </IconButton>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update({
                    categories: [
                      ...categories,
                      { id: `cat-${Math.random().toString(36).slice(2, 6)}`, label: emptyBilingual() },
                    ],
                  })
                }
              >
                + Add category
              </button>
            </div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Items to classify
            </div>
            <div className="stack-sm">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="row"
                  style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}
                >
                  <input
                    className="input input-sm mono"
                    style={{ width: 100 }}
                    value={item.id ?? ''}
                    onChange={event => {
                      const next = [...items];
                      next[index] = { ...item, id: event.target.value };
                      update({ items: next });
                    }}
                    placeholder="id"
                  />
                  <input
                    className="input input-sm arabic"
                    style={{ width: 140 }}
                    dir="rtl"
                    value={item.text ?? ''}
                    onChange={event => {
                      const next = [...items];
                      next[index] = { ...item, text: event.target.value };
                      update({ items: next });
                    }}
                    placeholder="Item text"
                  />
                  <select
                    className="select select-sm"
                    style={{ width: 160 }}
                    value={item.correctCategoryId ?? ''}
                    onChange={event => {
                      const next = [...items];
                      next[index] = { ...item, correctCategoryId: event.target.value };
                      update({ items: next });
                    }}
                  >
                    <option value="">Correct category…</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.label?.en || category.label?.ur || category.id}
                      </option>
                    ))}
                  </select>
                  <IconButton title="Remove item" danger onClick={() => update({ items: items.filter((_, i) => i !== index) })}>
                    ✕
                  </IconButton>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update({
                    items: [
                      ...items,
                      { id: `cls-${Math.random().toString(36).slice(2, 6)}`, text: '', correctCategoryId: categories[0]?.id ?? '' },
                    ],
                  })
                }
              >
                + Add item
              </button>
            </div>
          </div>
        </div>
      );
    }

    case 'matching': {
      const left: any[] = payload.left ?? [];
      const right: any[] = payload.right ?? [];
      const matches: Record<string, string> = payload.correctMatches ?? {};
      return (
        <div className="stack">
          <div className="grid grid-2">
            <div>
              <div className="label" style={{ marginBottom: 6 }}>
                Left side
              </div>
              <div className="stack-sm">
                {left.map((entry, index) => (
                  <div key={index} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
                    <div className="row" style={{ marginBottom: 6 }}>
                      <input
                        className="input input-sm mono"
                        style={{ width: 80 }}
                        value={entry.id ?? ''}
                        onChange={event => {
                          const next = [...left];
                          next[index] = { ...entry, id: event.target.value };
                          update({ left: next });
                        }}
                        placeholder="id"
                      />
                      <input
                        className="input input-sm arabic"
                        style={{ width: 110 }}
                        dir="rtl"
                        value={entry.arabic ?? ''}
                        onChange={event => {
                          const next = [...left];
                          next[index] = { ...entry, arabic: event.target.value };
                          update({ left: next });
                        }}
                        placeholder="Arabic"
                      />
                      <div className="grow" />
                      <IconButton title="Remove" danger onClick={() => update({ left: left.filter((_, i) => i !== index) })}>
                        ✕
                      </IconButton>
                    </div>
                    <BilingualInput
                      value={entry.text}
                      onChange={text => {
                        const next = [...left];
                        next[index] = { ...entry, text };
                        update({ left: next });
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    update({ left: [...left, { id: `l-${Math.random().toString(36).slice(2, 6)}`, text: emptyBilingual() }] })
                  }
                >
                  + Add left item
                </button>
              </div>
            </div>
            <div>
              <div className="label" style={{ marginBottom: 6 }}>
                Right side
              </div>
              <div className="stack-sm">
                {right.map((entry, index) => (
                  <div key={index} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
                    <div className="row" style={{ marginBottom: 6 }}>
                      <input
                        className="input input-sm mono"
                        style={{ width: 80 }}
                        value={entry.id ?? ''}
                        onChange={event => {
                          const next = [...right];
                          next[index] = { ...entry, id: event.target.value };
                          update({ right: next });
                        }}
                        placeholder="id"
                      />
                      <div className="grow" />
                      <IconButton title="Remove" danger onClick={() => update({ right: right.filter((_, i) => i !== index) })}>
                        ✕
                      </IconButton>
                    </div>
                    <BilingualInput
                      value={entry.text}
                      onChange={text => {
                        const next = [...right];
                        next[index] = { ...entry, text };
                        update({ right: next });
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    update({ right: [...right, { id: `r-${Math.random().toString(36).slice(2, 6)}`, text: emptyBilingual() }] })
                  }
                >
                  + Add right item
                </button>
              </div>
            </div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Correct matches
            </div>
            <div className="grid grid-2">
              {left.map(entry => (
                <Field key={entry.id} label={`Match for ${entry.id}`}>
                  <select
                    className="select"
                    value={matches[entry.id] ?? ''}
                    onChange={event =>
                      update({ correctMatches: { ...matches, [entry.id]: event.target.value } })
                    }
                  >
                    <option value="">Select right item…</option>
                    {right.map(option => (
                      <option key={option.id} value={option.id}>
                        {option.id} — {option.text?.ur || option.text?.en || '—'}
                      </option>
                    ))}
                  </select>
                </Field>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case 'listening': {
      const options: any[] = payload.options ?? [];
      return (
        <div className="stack">
          <div className="grid grid-2">
            <AudioAssetSelect
              assets={assets}
              value={payload.audioAssetId}
              allowEmpty
              onChange={audioAssetId => update({ audioAssetId })}
            />
            <Field label="Replay limit">
              <input
                className="input"
                type="number"
                min={1}
                max={20}
                value={payload.replayLimit ?? 2}
                onChange={event => update({ replayLimit: Number(event.target.value) || 1 })}
              />
            </Field>
          </div>
          <Field label="Transcript">
            <BilingualInput value={payload.transcript} onChange={transcript => update({ transcript })} multiline />
          </Field>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={payload.showTranscriptAfterSubmit ?? true}
              onChange={event => update({ showTranscriptAfterSubmit: event.target.checked })}
            />
            Show transcript after submit
          </label>
          <OptionsListEditor options={options} onChange={options => update({ options })} assets={assets} />
          <CorrectOptionPicker
            options={options}
            value={payload.correctOptionId ?? ''}
            onChange={correctOptionId => update({ correctOptionId })}
          />
        </div>
      );
    }

    case 'speaking':
      return (
        <div className="stack">
          <div className="grid grid-2">
            <Field label="Target text (Arabic)">
              <input
                className="input arabic"
                dir="rtl"
                value={payload.targetText ?? ''}
                onChange={event => update({ targetText: event.target.value })}
              />
            </Field>
            <Field label="Transliteration">
              <BilingualInput
                value={payload.targetTransliteration}
                onChange={targetTransliteration => update({ targetTransliteration })}
              />
            </Field>
          </div>
          <Field label="Note">
            <BilingualInput value={payload.note} onChange={note => update({ note })} />
          </Field>
          <div className="grid grid-3">
            <Field label="Max seconds">
              <input
                className="input"
                type="number"
                min={5}
                max={120}
                value={payload.maxSeconds ?? 15}
                onChange={event => update({ maxSeconds: Number(event.target.value) || 15 })}
              />
            </Field>
            <Field label="Provider">
              <select
                className="select"
                value={payload.provider ?? 'manual'}
                onChange={event => update({ provider: event.target.value })}
              >
                <option value="manual">Manual self-assessment</option>
                <option value="external">External recognizer</option>
              </select>
            </Field>
            <Field label="Pass score">
              <input
                className="input"
                type="number"
                step={0.05}
                min={0}
                max={1}
                value={payload.passScore ?? 0.7}
                onChange={event => update({ passScore: Number(event.target.value) })}
              />
            </Field>
          </div>
        </div>
      );

    case 'fill_blank': {
      const parts: any[] = payload.parts ?? [];
      return (
        <div className="stack-sm">
          {parts.map((part, index) => (
            <div
              key={index}
              style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 10, background: 'var(--surface-2)' }}
            >
              <div className="row" style={{ marginBottom: 8 }}>
                <span className="badge tone-gray">{part.kind === 'text' ? 'Text' : 'Blank'}</span>
                {part.kind === 'blank' && (
                  <>
                    <input
                      className="input input-sm mono"
                      style={{ width: 110 }}
                      value={part.id ?? ''}
                      onChange={event => {
                        const next = [...parts];
                        next[index] = { ...part, id: event.target.value };
                        update({ parts: next });
                      }}
                      placeholder="blank id"
                    />
                    <select
                      className="select select-sm"
                      style={{ width: 120 }}
                      value={part.inputMode ?? 'text'}
                      onChange={event => {
                        const next = [...parts];
                        next[index] = { ...part, inputMode: event.target.value };
                        update({ parts: next });
                      }}
                    >
                      <option value="text">Text input</option>
                      <option value="arabic">Arabic input</option>
                    </select>
                  </>
                )}
                <div className="grow" />
                <IconButton title="Move up" onClick={() => update({ parts: moveItem(parts, index, -1) })}>
                  ↑
                </IconButton>
                <IconButton title="Move down" onClick={() => update({ parts: moveItem(parts, index, 1) })}>
                  ↓
                </IconButton>
                <IconButton title="Remove" danger onClick={() => update({ parts: parts.filter((_, i) => i !== index) })}>
                  ✕
                </IconButton>
              </div>
              {part.kind === 'text' ? (
                <BilingualInput
                  value={part.text}
                  onChange={text => {
                    const next = [...parts];
                    next[index] = { ...part, text };
                    update({ parts: next });
                  }}
                />
              ) : (
                <div className="grid grid-2">
                  <Field label="Accepted answers (one per line)">
                    <textarea
                      className="textarea"
                      style={{ minHeight: 60 }}
                      value={(part.acceptedAnswers ?? []).join('\n')}
                      onChange={event => {
                        const next = [...parts];
                        next[index] = {
                          ...part,
                          acceptedAnswers: event.target.value
                            .split('\n')
                            .map(value => value.trim())
                            .filter(Boolean),
                        };
                        update({ parts: next });
                      }}
                    />
                  </Field>
                  <Field label="Word bank (comma separated, optional)">
                    <input
                      className="input"
                      value={(part.wordBank ?? []).join(', ')}
                      onChange={event => {
                        const next = [...parts];
                        next[index] = {
                          ...part,
                          wordBank: event.target.value
                            .split(',')
                            .map(value => value.trim())
                            .filter(Boolean),
                        };
                        update({ parts: next });
                      }}
                    />
                  </Field>
                </div>
              )}
            </div>
          ))}
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                update({
                  parts: [
                    ...parts,
                    { kind: 'text', text: emptyBilingual() },
                  ],
                })
              }
            >
              + Text part
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                update({
                  parts: [
                    ...parts,
                    {
                      kind: 'blank',
                      id: `blank-${Math.random().toString(36).slice(2, 6)}`,
                      acceptedAnswers: [],
                      inputMode: 'text',
                    },
                  ],
                })
              }
            >
              + Blank
            </button>
          </div>
        </div>
      );
    }

    case 'ordering': {
      const items: any[] = payload.items ?? [];
      const order: string[] = payload.correctOrderIds ?? [];
      const orderedIds = order.length > 0 ? order : items.map(item => item.id);
      return (
        <div className="stack">
          <div className="stack-sm">
            {items.map((item, index) => (
              <div key={index} className="row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <span className="badge tone-gray" style={{ marginTop: 7 }}>
                  #{index + 1}
                </span>
                <input
                  className="input input-sm mono"
                  style={{ width: 100 }}
                  value={item.id ?? ''}
                  onChange={event => {
                    const next = [...items];
                    next[index] = { ...item, id: event.target.value };
                    update({ items: next });
                  }}
                  placeholder="id"
                />
                <div className="grow">
                  <BilingualInput
                    value={item.text}
                    onChange={text => {
                      const next = [...items];
                      next[index] = { ...item, text };
                      update({ items: next });
                    }}
                  />
                </div>
                <input
                  className="input input-sm arabic"
                  style={{ width: 110 }}
                  dir="rtl"
                  value={item.arabic ?? ''}
                  onChange={event => {
                    const next = [...items];
                    next[index] = { ...item, arabic: event.target.value };
                    update({ items: next });
                  }}
                  placeholder="Arabic"
                />
                <IconButton title="Remove" danger onClick={() => update({ items: items.filter((_, i) => i !== index) })}>
                  ✕
                </IconButton>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                update({
                  items: [
                    ...items,
                    { id: `ord-${Math.random().toString(36).slice(2, 6)}`, text: emptyBilingual() },
                  ],
                })
              }
            >
              + Add ordering item
            </button>
          </div>
          <div className="field">
            <span className="label">Correct sequence</span>
            <div className="row-wrap">
              {orderedIds.map((id, index) => (
                <span key={`${id}-${index}`} className="badge tone-emerald">
                  {index + 1}. {items.find(item => item.id === id)?.text?.en || id}
                </span>
              ))}
            </div>
            <div className="row-wrap" style={{ marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => update({ correctOrderIds: items.map(item => item.id) })}
              >
                Reset to listed order
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => update({ correctOrderIds: [...items].reverse().map(item => item.id) })}
              >
                Reverse order
              </button>
            </div>
            <span className="small muted">
              Default correct order follows the item list. Use the buttons to flip it; learners see a
              shuffled list.
            </span>
          </div>
        </div>
      );
    }

    case 'diagram': {
      const nodes: any[] = payload.nodes ?? [];
      const edges: any[] = payload.edges ?? [];
      return (
        <div className="stack">
          <div className="grid grid-3">
            <Field label="Layout">
              <select
                className="select"
                value={payload.layout ?? 'tree'}
                onChange={event => update({ layout: event.target.value })}
              >
                <option value="tree">Tree</option>
                <option value="flow">Flow</option>
                <option value="compare">Compare</option>
                <option value="map">Map</option>
              </select>
            </Field>
            <label className="checkbox-row" style={{ paddingTop: 24 }}>
              <input
                type="checkbox"
                checked={payload.interactive ?? true}
                onChange={event => update({ interactive: event.target.checked })}
              />
              Interactive
            </label>
          </div>
          <div className="stack-sm">
            <div className="label">Nodes</div>
            {nodes.map((node, index) => (
              <div key={index} style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 10, background: 'var(--surface-2)' }}>
                <div className="row" style={{ marginBottom: 8 }}>
                  <input
                    className="input input-sm mono"
                    style={{ width: 100 }}
                    value={node.id ?? ''}
                    onChange={event => {
                      const next = [...nodes];
                      next[index] = { ...node, id: event.target.value };
                      update({ nodes: next });
                    }}
                    placeholder="id"
                  />
                  <select
                    className="select select-sm"
                    style={{ width: 170 }}
                    value={node.parentId ?? ''}
                    onChange={event => {
                      const next = [...nodes];
                      next[index] = { ...node, parentId: event.target.value || null };
                      update({ nodes: next });
                    }}
                  >
                    <option value="">No parent</option>
                    {nodes.filter(entry => entry.id !== node.id).map(entry => (
                      <option key={entry.id} value={entry.id}>
                        parent: {entry.id}
                      </option>
                    ))}
                  </select>
                  <div className="grow" />
                  <IconButton title="Remove node" danger onClick={() => update({ nodes: nodes.filter((_, i) => i !== index) })}>
                    ✕
                  </IconButton>
                </div>
                <Field label="Label">
                  <BilingualInput
                    value={node.label}
                    onChange={label => {
                      const next = [...nodes];
                      next[index] = { ...node, label };
                      update({ nodes: next });
                    }}
                  />
                </Field>
                <div style={{ marginTop: 6 }}>
                  <Field label="Detail">
                    <BilingualInput
                      value={node.detail}
                      onChange={detail => {
                        const next = [...nodes];
                        next[index] = { ...node, detail };
                        update({ nodes: next });
                      }}
                    />
                  </Field>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                update({
                  nodes: [
                    ...nodes,
                    { id: `dn-${Math.random().toString(36).slice(2, 6)}`, label: emptyBilingual(), parentId: null },
                  ],
                })
              }
            >
              + Add diagram node
            </button>
          </div>
          <div className="stack-sm">
            <div className="label">Edges (optional)</div>
            {edges.map((edge, index) => (
              <div key={index} className="row">
                <select
                  className="select select-sm"
                  value={edge.from ?? ''}
                  onChange={event => {
                    const next = [...edges];
                    next[index] = { ...edge, from: event.target.value };
                    update({ edges: next });
                  }}
                >
                  <option value="">From…</option>
                  {nodes.map(node => (
                    <option key={node.id} value={node.id}>
                      {node.id}
                    </option>
                  ))}
                </select>
                <span className="muted">→</span>
                <select
                  className="select select-sm"
                  value={edge.to ?? ''}
                  onChange={event => {
                    const next = [...edges];
                    next[index] = { ...edge, to: event.target.value };
                    update({ edges: next });
                  }}
                >
                  <option value="">To…</option>
                  {nodes.map(node => (
                    <option key={node.id} value={node.id}>
                      {node.id}
                    </option>
                  ))}
                </select>
                <div className="grow">
                  <BilingualInput
                    value={edge.label}
                    onChange={label => {
                      const next = [...edges];
                      next[index] = { ...edge, label };
                      update({ edges: next });
                    }}
                  />
                </div>
                <IconButton title="Remove edge" danger onClick={() => update({ edges: edges.filter((_, i) => i !== index) })}>
                  ✕
                </IconButton>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                update({
                  edges: [...edges, { from: nodes[0]?.id ?? '', to: nodes[1]?.id ?? '' }],
                })
              }
            >
              + Add edge
            </button>
          </div>
        </div>
      );
    }

    case 'image_question': {
      const options: any[] = payload.options ?? [];
      return (
        <div className="stack">
          <ImageAssetSelect
            assets={assets}
            value={payload.imageAssetId ?? ''}
            onChange={imageAssetId => update({ imageAssetId })}
          />
          <div className="grid grid-2">
            <Field label="Alt text">
              <BilingualInput value={payload.alt} onChange={alt => update({ alt })} />
            </Field>
            <Field label="Caption">
              <BilingualInput value={payload.caption} onChange={caption => update({ caption })} />
            </Field>
          </div>
          <OptionsListEditor options={options} onChange={options => update({ options })} assets={assets} />
          <CorrectOptionPicker
            options={options}
            value={payload.correctOptionId ?? ''}
            onChange={correctOptionId => update({ correctOptionId })}
          />
        </div>
      );
    }

    case 'word_selection': {
      const tokens: any[] = payload.tokens ?? [];
      return (
        <div className="stack">
          <Field label="Instruction">
            <BilingualInput
              value={payload.instruction}
              onChange={instruction => update({ instruction })}
              multiline
            />
          </Field>
          <div className="stack-sm">
            {tokens.map((token, index) => (
              <div key={index} className="row">
                <input
                  className="input input-sm mono"
                  style={{ width: 100 }}
                  value={token.id ?? ''}
                  onChange={event => {
                    const next = [...tokens];
                    next[index] = { ...token, id: event.target.value };
                    update({ tokens: next });
                  }}
                  placeholder="id"
                />
                <input
                  className="input arabic"
                  dir="rtl"
                  value={token.text ?? ''}
                  onChange={event => {
                    const next = [...tokens];
                    next[index] = { ...token, text: event.target.value };
                    update({ tokens: next });
                  }}
                  placeholder="Token text"
                />
                <label className="checkbox-row" style={{ whiteSpace: 'nowrap' }}>
                  <input
                    type="checkbox"
                    checked={!!token.correct}
                    onChange={event => {
                      const next = [...tokens];
                      next[index] = { ...token, correct: event.target.checked };
                      update({ tokens: next });
                    }}
                  />
                  Correct
                </label>
                <IconButton title="Remove token" danger onClick={() => update({ tokens: tokens.filter((_, i) => i !== index) })}>
                  ✕
                </IconButton>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                update({
                  tokens: [
                    ...tokens,
                    { id: `tok-${Math.random().toString(36).slice(2, 6)}`, text: '', correct: false },
                  ],
                })
              }
            >
              + Add token
            </button>
          </div>
        </div>
      );
    }

    case 'comparison': {
      const columns: any[] = payload.columns ?? [];
      const rows: any[] = payload.rows ?? [];
      return (
        <div className="stack">
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Columns
            </div>
            <div className="grid grid-2">
              {columns.map((column, index) => (
                <div key={index} className="row" style={{ alignItems: 'flex-start' }}>
                  <input
                    className="input input-sm mono"
                    style={{ width: 90 }}
                    value={column.id ?? ''}
                    onChange={event => {
                      const next = [...columns];
                      next[index] = { ...column, id: event.target.value };
                      update({ columns: next });
                    }}
                    placeholder="id"
                  />
                  <div className="grow">
                    <BilingualInput
                      value={column.label}
                      onChange={label => {
                        const next = [...columns];
                        next[index] = { ...column, label };
                        update({ columns: next });
                      }}
                    />
                  </div>
                  <IconButton title="Remove column" danger onClick={() => update({ columns: columns.filter((_, i) => i !== index) })}>
                    ✕
                  </IconButton>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-sm"
              style={{ marginTop: 6 }}
              onClick={() =>
                update({
                  columns: [
                    ...columns,
                    { id: `col-${Math.random().toString(36).slice(2, 6)}`, label: emptyBilingual() },
                  ],
                })
              }
            >
              + Add column
            </button>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Rows
            </div>
            <div className="stack-sm">
              {rows.map((row, rowIndex) => (
                <div key={rowIndex} style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 10, background: 'var(--surface-2)' }}>
                  <div className="row" style={{ marginBottom: 8 }}>
                    <input
                      className="input input-sm mono"
                      style={{ width: 90 }}
                      value={row.id ?? ''}
                      onChange={event => {
                        const next = [...rows];
                        next[rowIndex] = { ...row, id: event.target.value };
                        update({ rows: next });
                      }}
                      placeholder="id"
                    />
                    <div className="grow">
                      <BilingualInput
                        value={row.label}
                        onChange={label => {
                          const next = [...rows];
                          next[rowIndex] = { ...row, label };
                          update({ rows: next });
                        }}
                      />
                    </div>
                    <IconButton title="Remove row" danger onClick={() => update({ rows: rows.filter((_, i) => i !== rowIndex) })}>
                      ✕
                    </IconButton>
                  </div>
                  <div className="grid grid-2">
                    {columns.map(column => (
                      <div key={column.id}>
                        <span className="loc-tag">{column.label?.en || column.id}</span>
                        <BilingualInput
                          value={row.cells?.[column.id]}
                          onChange={cell => {
                            const next = [...rows];
                            next[rowIndex] = {
                              ...row,
                              cells: { ...(row.cells ?? {}), [column.id]: cell },
                            };
                            update({ rows: next });
                          }}
                          multiline
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update({
                    rows: [
                      ...rows,
                      { id: `row-${Math.random().toString(36).slice(2, 6)}`, label: emptyBilingual(), cells: {} },
                    ],
                  })
                }
              >
                + Add row
              </button>
            </div>
          </div>
          <Field label="Footnote">
            <BilingualInput value={payload.footnote} onChange={footnote => update({ footnote })} />
          </Field>
        </div>
      );
    }

    case 'scenario': {
      const options: any[] = payload.options ?? [];
      return (
        <div className="stack">
          <Field label="Scenario">
            <BilingualInput
              value={payload.scenario}
              onChange={scenario => update({ scenario })}
              multiline
            />
          </Field>
          <Field label="Arabic passage (optional)">
            <textarea
              className="textarea arabic"
              dir="rtl"
              value={payload.passageArabic ?? ''}
              onChange={event => update({ passageArabic: event.target.value })}
            />
          </Field>
          <OptionsListEditor options={options} onChange={options => update({ options })} assets={assets} />
          <CorrectOptionPicker
            options={options}
            value={payload.correctOptionId ?? ''}
            onChange={correctOptionId => update({ correctOptionId })}
          />
        </div>
      );
    }

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Main editor                                                         */
/* ------------------------------------------------------------------ */

export default function ActivityEditor({
  activity,
  concepts,
  assets,
  onChange,
  onClose,
  onDelete,
}: Props) {
  const [rawOpen, setRawOpen] = useState(false);
  const [rawText, setRawText] = useState('');
  const [rawError, setRawError] = useState<string | null>(null);

  const payload: any = useMemo(
    () => (activity.payload && typeof activity.payload === 'object' ? activity.payload : {}),
    [activity.payload],
  );
  const update = (patch: any) => onChange({ ...activity, payload: { ...payload, ...patch } });

  const openRaw = () => {
    setRawText(JSON.stringify(payload, null, 2));
    setRawError(null);
    setRawOpen(open => !open);
  };

  const applyRaw = () => {
    try {
      const parsed = JSON.parse(rawText);
      setRawError(null);
      onChange({ ...activity, payload: parsed });
    } catch (err) {
      setRawError(err instanceof Error ? err.message : 'Invalid JSON');
    }
  };

  const changeType = (nextType: ActivityType) => {
    if (nextType === activity.activityType) return;
    onChange({
      ...activity,
      activityType: nextType,
      payload: defaultPayload(nextType),
    });
  };

  return (
    <div className="stack">
      <div className="between">
        <div>
          <div className="eyebrow">Activity builder</div>
          <div className="row-wrap" style={{ marginTop: 4 }}>
            <h3 style={{ fontSize: 17 }}>
              {ACTIVITY_TYPE_ICONS[activity.activityType]} {ACTIVITY_TYPE_LABELS[activity.activityType]}
            </h3>
            <span className="mono muted small">{activity.id}</span>
          </div>
        </div>
        <div className="row">
          <button type="button" className="btn btn-sm" onClick={openRaw}>
            {rawOpen ? 'Hide JSON' : 'Edit payload JSON'}
          </button>
          {onClose && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-2">
        <Field label="Activity type">
          <select
            className="select"
            value={activity.activityType}
            onChange={event => changeType(event.target.value as ActivityType)}
          >
            {ACTIVITY_TYPES.map(type => (
              <option key={type} value={type}>
                {ACTIVITY_TYPE_ICONS[type]} {ACTIVITY_TYPE_LABELS[type]} ({type})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Key" hint="Stable identifier within the lesson version.">
          <input
            className="input mono"
            value={activity.key ?? ''}
            onChange={event => onChange({ ...activity, key: event.target.value })}
          />
        </Field>
      </div>

      <LocalizedField
        label="Prompt"
        value={activity.prompt}
        onChange={prompt => onChange({ ...activity, prompt })}
        required
        multiline={activity.activityType === 'explanation' || activity.activityType === 'scenario'}
      />
      <LocalizedField
        label="Instructions (optional)"
        value={activity.instructions}
        onChange={instructions => onChange({ ...activity, instructions })}
      />

      <div className="card">
        <div className="card-head">
          <div className="card-title">
            {activity.activityType} payload
          </div>
          <span className="badge tone-emerald">validated on save</span>
        </div>
        <div className="card-body">
          {rawOpen ? (
            <div className="stack-sm">
              {rawError && <Notice tone="error">⚠ {rawError}</Notice>}
              <textarea
                className="textarea code"
                style={{ minHeight: 280 }}
                value={rawText}
                onChange={event => setRawText(event.target.value)}
                spellCheck={false}
              />
              <div className="row">
                <button type="button" className="btn btn-sm btn-primary" onClick={applyRaw}>
                  Apply JSON
                </button>
                <span className="small muted">
                  Useful for table data or bulk edits. The server re-validates the whole definition.
                </span>
              </div>
            </div>
          ) : (
            <PayloadFields
              type={activity.activityType}
              payload={payload}
              update={update}
              assets={assets}
            />
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Hints & feedback</div>
        </div>
        <div className="card-body stack">
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Hints
            </div>
            <div className="stack-sm">
              {(activity.hints ?? []).map((hint, index) => (
                <div key={index} className="row" style={{ alignItems: 'flex-start' }}>
                  <span className="badge tone-gold" style={{ marginTop: 7 }}>
                    Hint {index + 1}
                  </span>
                  <div className="grow">
                    <BilingualInput
                      value={hint.text}
                      onChange={text => {
                        const next = [...(activity.hints ?? [])];
                        next[index] = { ...hint, text };
                        onChange({ ...activity, hints: next });
                      }}
                      multiline
                    />
                  </div>
                  <IconButton
                    title="Remove hint"
                    danger
                    onClick={() =>
                      onChange({
                        ...activity,
                        hints: (activity.hints ?? []).filter((_, i) => i !== index),
                      })
                    }
                  >
                    ✕
                  </IconButton>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  onChange({
                    ...activity,
                    hints: [
                      ...(activity.hints ?? []),
                      {
                        id: `hint-${Math.random().toString(36).slice(2, 6)}`,
                        text: emptyBilingual(),
                      },
                    ],
                  })
                }
              >
                + Add hint
              </button>
            </div>
          </div>
          <div className="grid grid-2">
            <Field label="Correct feedback">
              <BilingualInput
                value={activity.feedback?.correct}
                onChange={correct =>
                  onChange({ ...activity, feedback: { ...activity.feedback, correct } })
                }
                multiline
              />
            </Field>
            <Field label="Incorrect feedback">
              <BilingualInput
                value={activity.feedback?.incorrect}
                onChange={incorrect =>
                  onChange({ ...activity, feedback: { ...activity.feedback, incorrect } })
                }
                multiline
              />
            </Field>
          </div>
          <Field label="Feedback explanation">
            <BilingualInput
              value={activity.feedback?.explanation}
              onChange={explanation =>
                onChange({ ...activity, feedback: { ...activity.feedback, explanation } })
              }
              multiline
            />
          </Field>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Learning design & metadata</div>
        </div>
        <div className="card-body stack">
          <div className="grid grid-3">
            <Field label="Cognitive stage">
              <select
                className="select"
                value={activity.cognitiveStage}
                onChange={event =>
                  onChange({ ...activity, cognitiveStage: event.target.value as any })
                }
              >
                {COGNITIVE_STAGES.map(stage => (
                  <option key={stage} value={stage}>
                    {stage.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Difficulty (1–5)">
              <input
                className="input"
                type="number"
                min={1}
                max={5}
                value={activity.difficulty}
                onChange={event =>
                  onChange({
                    ...activity,
                    difficulty: Math.min(5, Math.max(1, Number(event.target.value) || 1)),
                  })
                }
              />
            </Field>
            <Field label="Estimated seconds">
              <input
                className="input"
                type="number"
                min={5}
                max={600}
                value={activity.estimatedSeconds}
                onChange={event =>
                  onChange({
                    ...activity,
                    estimatedSeconds: Math.max(5, Number(event.target.value) || 30),
                  })
                }
              />
            </Field>
          </div>
          <div className="grid grid-2">
            <Field label="Scoring weight">
              <input
                className="input"
                type="number"
                step={0.1}
                min={0.1}
                value={activity.scoring?.weight ?? 1}
                onChange={event =>
                  onChange({
                    ...activity,
                    scoring: {
                      weight: Number(event.target.value) || 1,
                      masteryWeight: activity.scoring?.masteryWeight ?? 1,
                    },
                  })
                }
              />
            </Field>
            <Field label="Mastery weight">
              <input
                className="input"
                type="number"
                step={0.1}
                min={0.1}
                value={activity.scoring?.masteryWeight ?? 1}
                onChange={event =>
                  onChange({
                    ...activity,
                    scoring: {
                      weight: activity.scoring?.weight ?? 1,
                      masteryWeight: Number(event.target.value) || 1,
                    },
                  })
                }
              />
            </Field>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Communication modes
            </div>
            <div className="row-wrap">
              {(['text', 'audio', 'visual', 'speaking', 'interactive'] as const).map(mode => {
                const active = activity.communicationModes.includes(mode);
                return (
                  <label key={mode} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() =>
                        onChange({
                          ...activity,
                          communicationModes: active
                            ? activity.communicationModes.filter(item => item !== mode)
                            : [...activity.communicationModes, mode],
                        })
                      }
                    />
                    {mode}
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 6 }}>
              Concepts assessed
            </div>
            <div className="row-wrap" style={{ maxHeight: 130, overflowY: 'auto' }}>
              {concepts.map(concept => {
                const active = activity.conceptIds.includes(concept.id);
                return (
                  <label key={concept.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() =>
                        onChange({
                          ...activity,
                          conceptIds: active
                            ? activity.conceptIds.filter(id => id !== concept.id)
                            : [...activity.conceptIds, concept.id],
                        })
                      }
                    />
                    {concept.title.en || concept.title.ur || concept.slug}
                  </label>
                );
              })}
              {concepts.length === 0 && (
                <span className="small muted">No concepts defined yet. Add them in the Content Library.</span>
              )}
            </div>
          </div>
          <div className="grid grid-2">
            <Field label="Content origin" hint="AI drafts require human review before publish.">
              <select
                className="select"
                value={activity.origin}
                onChange={event => onChange({ ...activity, origin: event.target.value as any })}
              >
                <option value="human">Human authored</option>
                <option value="ai_draft">AI draft (needs review)</option>
              </select>
            </Field>
            {activity.origin === 'ai_draft' && (
              <div style={{ paddingTop: 24 }}>
                <Notice tone="warn">
                  ⚠ This activity is marked as an AI draft. Validation warns about it and publishing
                  requires a reviewer note.
                </Notice>
              </div>
            )}
          </div>
        </div>
      </div>

      {onDelete && (
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-danger btn-sm" onClick={onDelete}>
            Delete this activity
          </button>
        </div>
      )}
    </div>
  );
}

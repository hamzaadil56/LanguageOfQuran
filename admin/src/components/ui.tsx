'use client';

import type { ReactNode } from 'react';
import type { LocalizedText } from '@loq/contracts';
import { LOCALES, LOCALE_LABELS, STATUS_TONES, cleanLocalized, isRtl, pick, type Locale } from '@/lib/format';
import { errorMessage } from '@/lib/api';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="empty-state">
      <div className="spinner" />
      <div style={{ marginTop: 10 }}>{label}</div>
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  return <div className="alert alert-error">⚠ {errorMessage(error)}</div>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'success' | 'warn' | 'error'; children: ReactNode }) {
  return <div className={`alert alert-${tone}`}>{children}</div>;
}

export function StatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, ' ');
  return <span className={`badge ${STATUS_TONES[status] ?? 'tone-gray'}`}>{label}</span>;
}

export function Badge({ children, tone = 'gray' }: { children: ReactNode; tone?: string }) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="modal-title">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="small muted">{hint}</span>}
    </label>
  );
}

/**
 * Three-locale editor (Urdu / English / Arabic). Stores only non-empty values.
 * Renders Urdu and Arabic right-to-left with a Naskh font stack.
 */
export function LocalizedField({
  label,
  value,
  onChange,
  required = false,
  multiline = false,
  showLocaleLabels = true,
  placeholder,
}: {
  label: string;
  value: LocalizedText | null | undefined;
  onChange: (value: LocalizedText) => void;
  required?: boolean;
  multiline?: boolean;
  showLocaleLabels?: boolean;
  placeholder?: string;
}) {
  const current = value ?? {};
  const set = (locale: Locale, text: string) => {
    const next: LocalizedText = { ...current, [locale]: text };
    if (text === '') delete next[locale];
    onChange(next);
  };
  return (
    <div className="field">
      <span className="label">
        {label} {required && <span style={{ color: 'var(--red)' }}>*</span>}
      </span>
      <div className="loc-grid">
        {LOCALES.map(locale => (
          <div key={locale} className={`loc-field ${locale !== 'en' ? 'rtl' : ''}`}>
            {showLocaleLabels && <span className="loc-tag">{LOCALE_LABELS[locale]}</span>}
            {multiline ? (
              <textarea
                className="textarea"
                style={{ minHeight: 70 }}
                value={current[locale] ?? ''}
                onChange={event => set(locale, event.target.value)}
                placeholder={placeholder}
                dir={locale === 'en' ? 'ltr' : 'rtl'}
              />
            ) : (
              <input
                className="input"
                value={current[locale] ?? ''}
                onChange={event => set(locale, event.target.value)}
                placeholder={placeholder}
                dir={locale === 'en' ? 'ltr' : 'rtl'}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Compact bilingual (Urdu + English) inline editor for dense lists. */
export function BilingualInput({
  value,
  onChange,
  placeholderUr,
  placeholderEn,
  multiline = false,
}: {
  value: LocalizedText | null | undefined;
  onChange: (value: LocalizedText) => void;
  placeholderUr?: string;
  placeholderEn?: string;
  multiline?: boolean;
}) {
  const current = value ?? {};
  const set = (locale: 'ur' | 'en', text: string) => {
    const next: LocalizedText = { ...current, [locale]: text };
    if (text === '') delete next[locale];
    onChange(cleanLocalized(next));
  };
  return (
    <div className="loc-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
      <div className="loc-field rtl">
        {multiline ? (
          <textarea
            className="textarea"
            style={{ minHeight: 58 }}
            value={current.ur ?? ''}
            onChange={event => set('ur', event.target.value)}
            placeholder={placeholderUr ?? 'اردو'}
            dir="rtl"
          />
        ) : (
          <input
            className="input"
            value={current.ur ?? ''}
            onChange={event => set('ur', event.target.value)}
            placeholder={placeholderUr ?? 'اردو'}
            dir="rtl"
          />
        )}
      </div>
      <div className="loc-field">
        {multiline ? (
          <textarea
            className="textarea"
            style={{ minHeight: 58 }}
            value={current.en ?? ''}
            onChange={event => set('en', event.target.value)}
            placeholder={placeholderEn ?? 'English'}
          />
        ) : (
          <input
            className="input"
            value={current.en ?? ''}
            onChange={event => set('en', event.target.value)}
            placeholder={placeholderEn ?? 'English'}
          />
        )}
      </div>
    </div>
  );
}

export function BilingualText({ text, prefer = 'en' }: { text: LocalizedText | null | undefined; prefer?: 'en' | 'ur' }) {
  const value = pick(text, prefer);
  const rtl = prefer === 'ur' && isRtl(value);
  return <span className={rtl ? 'arabic' : undefined}>{value}</span>;
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0' }}>
      <span className="muted small">{label}</span>
      <span style={{ fontWeight: 600, textAlign: 'right' }}>{children}</span>
    </div>
  );
}

export function EmptyState({
  icon = '🗂️',
  title,
  children,
}: {
  icon?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <div style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>{title}</div>
      {children && <div className="small">{children}</div>}
    </div>
  );
}

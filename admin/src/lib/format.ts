import type { LocalizedText } from '@loq/contracts';

export const LOCALES = ['ur', 'en', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_LABELS: Record<Locale, string> = {
  ur: 'اردو · Urdu',
  en: 'English',
  ar: 'العربية · Arabic',
};

export function pick(text: LocalizedText | null | undefined, locale = 'en'): string {
  if (!text) return '—';
  return text[locale] ?? text.ur ?? text.en ?? Object.values(text)[0] ?? '—';
}

export function pickEn(text: LocalizedText | null | undefined): string {
  return pick(text, 'en');
}

export function pickUr(text: LocalizedText | null | undefined): string {
  return pick(text, 'ur');
}

export function emptyLocalized(): LocalizedText {
  return { ur: '', en: '', ar: '' };
}

export function cleanLocalized(value: LocalizedText | undefined): LocalizedText {
  const out: LocalizedText = {};
  for (const [key, text] of Object.entries(value ?? {})) {
    if (typeof text === 'string' && text.trim().length > 0) out[key] = text;
  }
  return out;
}

export function isRtl(text: string | undefined): boolean {
  return !!text && /[\u0600-\u06FF]/.test(text);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${Math.round(value * 100)}%`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return value.toLocaleString();
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export const STATUS_TONES: Record<string, string> = {
  draft: 'tone-gray',
  in_review: 'tone-amber',
  published: 'tone-green',
  archived: 'tone-red',
};

export const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  explanation: 'Explanation',
  explore_collection: 'Explore Collection',
  mcq: 'Multiple Choice',
  classification: 'Classification',
  matching: 'Matching',
  listening: 'Listening',
  speaking: 'Speaking',
  fill_blank: 'Fill in the Blank',
  ordering: 'Ordering',
  diagram: 'Diagram',
  image_question: 'Image Question',
  word_selection: 'Word Selection',
  comparison: 'Comparison',
  scenario: 'Scenario',
};

export const ACTIVITY_TYPE_ICONS: Record<string, string> = {
  explanation: '📖',
  explore_collection: '🗂️',
  mcq: '✅',
  classification: '🏷️',
  matching: '🔗',
  listening: '🎧',
  speaking: '🎙️',
  fill_blank: '✏️',
  ordering: '🔢',
  diagram: '🧭',
  image_question: '🖼️',
  word_selection: '👆',
  comparison: '⚖️',
  scenario: '🎭',
};

export const COGNITIVE_STAGES = [
  'attention',
  'prior_knowledge',
  'comprehension',
  'encoding',
  'retrieval',
  'application',
] as const;

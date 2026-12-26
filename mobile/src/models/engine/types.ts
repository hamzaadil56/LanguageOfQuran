import type {
  AttemptResult,
  CoursePathDTO,
  LearningSessionDTO,
  LessonResult,
  LocalizedText,
  PublicActivityItem,
} from '@loq/contracts';

export type {
  AttemptResult,
  CoursePathDTO,
  LearningSessionDTO,
  LessonResult,
  LocalizedText,
  PublicActivityItem,
};

export type EngineLocale = 'ur' | 'en' | 'ar';

/** Prefer Urdu in the learner app, then English, then any available value. */
export function pickLocalized(
  text: LocalizedText | string | null | undefined,
  locale: EngineLocale = 'ur',
): string {
  if (!text) {
    return '';
  }
  if (typeof text === 'string') {
    return text;
  }
  return (
    text[locale] ??
    text.en ??
    text.ar ??
    text.ur ??
    Object.values(text)[0] ??
    ''
  );
}

export interface RichTextBlockDTO {
  type: string;
  text?: LocalizedText;
  level?: number;
  items?: LocalizedText[];
  tone?: string;
  arabic?: string;
  translation?: LocalizedText;
  note?: LocalizedText;
  alt?: LocalizedText;
  caption?: LocalizedText;
  assetId?: string;
  label?: LocalizedText;
  headers?: LocalizedText[];
  rows?: LocalizedText[][];
}

export interface ActivityOptionDTO {
  id: string;
  label: LocalizedText;
  arabic?: string;
  hint?: LocalizedText;
}

export interface ExplanationPayload {
  blocks: { version: number; blocks: RichTextBlockDTO[] };
}

export interface ExploreCollectionPayload {
  layout?: 'grid' | 'cards';
  caption?: LocalizedText;
  items: Array<{
    id: string;
    primary: string;
    secondary?: LocalizedText;
    detail?: LocalizedText;
    audioAssetId?: string;
    imageAssetId?: string;
  }>;
}

export interface McqPayload {
  options: ActivityOptionDTO[];
  selectionMode?: 'single' | 'multiple';
}

export interface ClassificationPayload {
  items: Array<{ id: string; text: string }>;
  categories: Array<{ id: string; label: LocalizedText }>;
}

export interface MatchingSideDTO {
  id: string;
  text: LocalizedText;
  arabic?: string;
  assetId?: string;
}

export interface MatchingPayload {
  left: MatchingSideDTO[];
  right: MatchingSideDTO[];
}

export interface ListeningPayload {
  audioAssetId?: string | null;
  replayLimit?: number;
  showTranscriptAfterSubmit?: boolean;
  hasTranscript?: boolean;
  transcript?: LocalizedText;
  options: ActivityOptionDTO[];
}

export interface SpeakingPayload {
  targetText: string;
  targetTransliteration?: LocalizedText;
  note?: LocalizedText;
  maxSeconds?: number;
  provider?: string;
}

export interface FillBlankPartText {
  kind: 'text';
  text: LocalizedText;
}

export interface FillBlankPartBlank {
  kind: 'blank';
  id: string;
  inputMode?: 'text' | 'arabic';
  wordBank?: string[];
}

export interface FillBlankPayload {
  parts: Array<FillBlankPartText | FillBlankPartBlank>;
}

export interface OrderingPayload {
  items: Array<{ id: string; text: LocalizedText; arabic?: string }>;
}

export interface DiagramPayload {
  layout?: 'tree' | 'flow' | 'compare' | 'map';
  interactive?: boolean;
  nodes: Array<{
    id: string;
    label: LocalizedText;
    detail?: LocalizedText;
    parentId?: string | null;
  }>;
  edges?: Array<{ from: string; to: string; label?: LocalizedText }>;
}

export interface ImageQuestionPayload {
  imageAssetId: string;
  alt: LocalizedText;
  caption?: LocalizedText;
  options: ActivityOptionDTO[];
}

export interface WordSelectionPayload {
  tokens: Array<{ id: string; text: string }>;
  instruction?: LocalizedText;
}

export interface ComparisonPayload {
  columns: Array<{ id: string; label: LocalizedText }>;
  rows: Array<{ id: string; label: LocalizedText; cells: Record<string, LocalizedText> }>;
  footnote?: LocalizedText;
}

export interface ScenarioPayload {
  scenario: LocalizedText;
  passageArabic?: string;
  options: ActivityOptionDTO[];
}

export interface EngineAsset {
  id: string;
  kind: string;
  mimeType: string;
  url: string;
  alt?: LocalizedText;
  caption?: LocalizedText;
}

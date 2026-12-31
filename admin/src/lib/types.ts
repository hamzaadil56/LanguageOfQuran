import type {
  LessonVersionDefinition,
  LocalizedText,
  ValidationIssue,
} from '@loq/contracts';

export interface PathwaySummary {
  id: string;
  slug: string;
  title: LocalizedText;
  subtitle?: LocalizedText | null;
  objective?: LocalizedText | null;
  settings: any;
  updatedAt: string;
}

export interface ModuleSummary {
  id: string;
  slug: string;
  title: LocalizedText;
  region?: LocalizedText | null;
  tagline?: LocalizedText | null;
  description?: LocalizedText | null;
  symbol: string;
  position: number;
  topicsCount: number;
  lessonsCount: number;
  publishedLessonsCount: number;
  draftVersionsCount: number;
  inReviewVersionsCount: number;
  updatedAt: string;
}

export interface ModulesResponse {
  pathway: PathwaySummary;
  modules: ModuleSummary[];
}

export interface VersionSummary {
  id: string;
  versionNumber: number;
  status: 'draft' | 'in_review' | 'published' | 'archived';
  updatedAt: string;
  publishedAt?: string | null;
}

export interface VersionDetail {
  version: {
    id: string;
    lessonId: string;
    versionNumber: number;
    status: 'draft' | 'in_review' | 'published' | 'archived';
    reviewedBy: string | null;
    reviewNote: string | null;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
    settings: LessonVersionDefinition['settings'];
  };
  lesson: {
    id: string;
    slug: string;
    title: LocalizedText;
    summary: LocalizedText | null;
    publishedVersionId: string | null;
    topicId: string;
    moduleId: string;
    pathwayId: string;
  };
  context: {
    pathwayTitle: LocalizedText;
    moduleTitle: LocalizedText;
    topicTitle: LocalizedText;
    pathwaySettings: any;
  };
  definition: LessonVersionDefinition;
  validation: {
    errors: ValidationIssue[];
    warnings: ValidationIssue[];
  };
  alternatives: Array<{
    sourceActivityId: string;
    targetActivityId: string;
    kind: string;
    conceptId: string | null;
    targetNodeId: string;
  }>;
  versions: VersionSummary[];
}

export interface ConceptRow {
  id: string;
  slug: string;
  title: LocalizedText;
  description?: LocalizedText | null;
  tags: string[];
  prerequisites: Array<{
    prerequisiteConceptId: string;
    minMastery: number;
    isHard: boolean;
  }>;
}

export interface AssetRow {
  id: string;
  filename: string;
  mimeType: string;
  kind: 'audio' | 'image' | 'diagram' | 'document';
  sizeBytes: number;
  url: string;
  alt?: LocalizedText | null;
  caption?: LocalizedText | null;
  createdAt: string;
}

export interface ContentItemRow {
  id: string;
  slug: string;
  kind: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface LearningSessionView {
  id: string;
  lessonId: string;
  lessonVersionId: string;
  status: 'active' | 'completed' | 'abandoned';
  isPreview: boolean;
  lessonTitle: LocalizedText;
  currentItem: {
    itemId: string;
    activityId: string;
    nodeId: string;
    nodeKind: 'activity' | 'assessment' | 'result';
    section: { id: string; title: LocalizedText; icon: string; index: number; total: number } | null;
    activityType: string;
    prompt: LocalizedText;
    instructions?: LocalizedText;
    publicPayload: any;
    assets: Array<{ id: string; kind: string; mimeType: string; url: string; alt?: LocalizedText }>;
    hintsAvailable: number;
    hintsUsed: number;
    attemptNumber: number;
    meta: {
      cognitiveStage: string;
      communicationModes: string[];
      difficulty: number;
      estimatedSeconds: number;
      conceptIds: string[];
    };
    progress: { current: number; total: number; percent: number };
  } | null;
  result: {
    lessonId: string;
    title: LocalizedText;
    subtitle?: LocalizedText;
    correct: number;
    total: number;
    percentage: number;
    xpEarned: number;
    concepts: Array<{
      id: string;
      title: LocalizedText;
      masteryScore: number;
      masteryLevel: string;
    }>;
    nextLessonId?: string | null;
  } | null;
  startedAt: string;
}

export interface AttemptResultView {
  attemptId: string;
  itemId: string;
  correct: boolean;
  score: number;
  maxScore: number;
  attemptNumber: number;
  feedback: {
    kind: 'correct' | 'incorrect' | 'neutral';
    message?: LocalizedText;
    explanation?: LocalizedText;
    correctAnswerReveal?: unknown;
  };
  masteryUpdates: Array<{
    conceptId: string;
    conceptTitle: LocalizedText;
    masteryScore: number;
    masteryLevel: string;
    confidence: number;
    evidenceCount: number;
  }>;
  recommendation: {
    action: string;
    reasonCode: string;
    explanation: LocalizedText;
    conceptId?: string | null;
    targetNodeId?: string | null;
    targetActivityId?: string | null;
  } | null;
  sessionStatus: 'active' | 'completed' | 'abandoned';
  nextItem: LearningSessionView['currentItem'];
  result: LearningSessionView['result'];
}

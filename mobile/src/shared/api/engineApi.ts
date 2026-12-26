import type {
  AttemptResult,
  CoursePathDTO,
  LearningSessionDTO,
  LocalizedText,
} from '@loq/contracts';
import { apiRequest } from './client';

export interface HintResult {
  hint: { id: string; text: LocalizedText; index: number };
  hintsUsed: number;
}

export interface AttemptSubmission {
  itemId: string;
  response: unknown;
  responseTimeMs?: number;
  idempotencyKey?: string;
}

const LEARNER_TOKEN_KEY = 'loq_engine_learner_token';
let memoryToken: string | null = null;

interface TokenStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getStorage(): TokenStorage | null {
  return (
    (globalThis as { localStorage?: TokenStorage }).localStorage ?? null
  );
}

function readToken(): string | null {
  if (memoryToken) {
    return memoryToken;
  }
  const storage = getStorage();
  if (storage) {
    memoryToken = storage.getItem(LEARNER_TOKEN_KEY);
  }
  return memoryToken;
}

function writeToken(token: string): void {
  memoryToken = token;
  const storage = getStorage();
  if (storage) {
    storage.setItem(LEARNER_TOKEN_KEY, token);
  }
}

export function clearEngineLearnerToken(): void {
  memoryToken = null;
  const storage = getStorage();
  if (storage) {
    storage.removeItem(LEARNER_TOKEN_KEY);
  }
}

export async function ensureEngineLearnerToken(options: {
  displayName?: string;
  locale?: string;
} = {}): Promise<string> {
  const existing = readToken();
  if (existing) {
    return existing;
  }
  const response = await apiRequest<{ token: string }>(
    '/api/v1/auth/learner/guest',
    {
      method: 'POST',
      body: {
        displayName: options.displayName || undefined,
        locale: options.locale ?? 'ur',
      },
    },
  );
  writeToken(response.token);
  return response.token;
}

async function withLearnerToken<T>(
  action: (token: string) => Promise<T>,
): Promise<T> {
  const token = await ensureEngineLearnerToken();
  try {
    return await action(token);
  } catch (error) {
    // Tokens are signed without expiry by default, but a database reset or
    // secret rotation invalidates them. Retry once with a fresh guest token.
    const status = (error as { status?: number }).status;
    if (status === 401) {
      clearEngineLearnerToken();
      const fresh = await ensureEngineLearnerToken();
      return action(fresh);
    }
    throw error;
  }
}

export async function fetchCoursePath(
  slug: string,
  options: { displayName?: string; locale?: string } = {},
): Promise<CoursePathDTO> {
  // Make sure the guest profile exists before requesting the path.
  if (!readToken()) {
    await ensureEngineLearnerToken({
      displayName: options.displayName,
      locale: options.locale,
    });
  }
  return withLearnerToken(token =>
    apiRequest<CoursePathDTO>(
      `/api/v1/courses/${encodeURIComponent(slug)}/path`,
      { token },
    ),
  );
}

export async function launchLessonSession(
  lessonId: string,
): Promise<LearningSessionDTO> {
  return withLearnerToken(token =>
    apiRequest<LearningSessionDTO>(`/api/v1/lessons/${lessonId}/sessions`, {
      method: 'POST',
      body: { preview: false },
      token,
    }),
  );
}

export async function fetchLessonSession(
  sessionId: string,
): Promise<LearningSessionDTO> {
  return withLearnerToken(token =>
    apiRequest<LearningSessionDTO>(`/api/v1/sessions/${sessionId}`, { token }),
  );
}

export async function submitLessonAttempt(
  sessionId: string,
  submission: AttemptSubmission,
): Promise<AttemptResult> {
  return withLearnerToken(token =>
    apiRequest<AttemptResult>(`/api/v1/sessions/${sessionId}/attempts`, {
      method: 'POST',
      body: {
        itemId: submission.itemId,
        response: submission.response,
        responseTimeMs: submission.responseTimeMs ?? 0,
        ...(submission.idempotencyKey
          ? { idempotencyKey: submission.idempotencyKey }
          : {}),
      },
      token,
    }),
  );
}

export async function requestLessonHint(
  sessionId: string,
  itemId: string,
): Promise<HintResult> {
  return withLearnerToken(token =>
    apiRequest<HintResult>(`/api/v1/sessions/${sessionId}/hint`, {
      method: 'POST',
      body: { itemId },
      token,
    }),
  );
}

export type {
  AttemptResult,
  CoursePathDTO,
  LearningSessionDTO,
  LocalizedText,
};

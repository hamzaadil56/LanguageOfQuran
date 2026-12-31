import {
  activityPayloadSchemas,
  validateActivityPayload,
  type ActivityFeedback,
  type ActivityType,
  type LocalizedText,
} from '@loq/contracts';

export interface EvaluationResult {
  correct: boolean;
  score: number;
  maxScore: number;
  normalizedResponse: Record<string, unknown>;
  reveal?: Record<string, unknown>;
  selectedOptionId?: string | null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const setA = new Set(a);
  return b.every(item => setA.has(item));
}

function normalizeAnswer(value: string, arabic: boolean): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return arabic ? trimmed : trimmed.toLowerCase();
}

export function sanitizeActivityPayload(
  type: ActivityType,
  payload: unknown,
): unknown {
  const parsed = validateActivityPayload(type, payload);
  if (!parsed.success) {
    throw new Error(`Invalid ${type} payload: ${parsed.error.message}`);
  }
  const data = parsed.data as Record<string, unknown>;
  switch (type) {
    case 'mcq':
      return {
        options: data.options,
        selectionMode: data.selectionMode,
      };
    case 'classification':
      return {
        categories: data.categories,
        items: (data.items as Array<Record<string, unknown>>).map(item => ({
          id: item.id,
          text: item.text,
        })),
      };
    case 'matching':
      return {
        left: data.left,
        right: data.right,
      };
    case 'listening':
      return {
        audioAssetId: data.audioAssetId,
        replayLimit: data.replayLimit,
        showTranscriptAfterSubmit: data.showTranscriptAfterSubmit,
        options: data.options,
        hasTranscript: Boolean(data.transcript),
      };
    case 'fill_blank':
      return {
        parts: (data.parts as Array<Record<string, unknown>>).map(part =>
          part.kind === 'blank'
            ? {
                kind: 'blank',
                id: part.id,
                inputMode: part.inputMode,
                wordBank: part.wordBank,
              }
            : part,
        ),
      };
    case 'ordering':
      return {
        items: data.items,
      };
    case 'word_selection':
      return {
        instruction: data.instruction,
        tokens: (data.tokens as Array<Record<string, unknown>>).map(token => ({
          id: token.id,
          text: token.text,
        })),
      };
    case 'scenario':
    case 'image_question':
      return {
        ...(type === 'scenario'
          ? { scenario: data.scenario, passageArabic: data.passageArabic }
          : {
              imageAssetId: data.imageAssetId,
              alt: data.alt,
              caption: data.caption,
            }),
        options: data.options,
      };
    default:
      return data;
  }
}

export function evaluateActivity(
  type: ActivityType,
  payload: unknown,
  rawResponse: unknown,
): EvaluationResult {
  const parsed = activityPayloadSchemas[type].safeParse(payload);
  if (!parsed.success) {
    throw new Error(`Cannot evaluate invalid ${type} payload`);
  }
  const data = parsed.data as Record<string, any>;
  const response = asRecord(rawResponse);

  switch (type) {
    case 'explanation':
    case 'explore_collection':
    case 'diagram':
    case 'comparison':
      return {
        correct: true,
        score: 1,
        maxScore: 1,
        normalizedResponse: { acknowledged: true },
      };

    case 'mcq': {
      const selected = Array.isArray(response.selectedOptionIds)
        ? (response.selectedOptionIds as string[])
        : typeof response.selectedOptionId === 'string'
          ? [response.selectedOptionId]
          : [];
      const correctIds = data.correctOptionIds as string[];
      return {
        correct: sameSet(selected, correctIds),
        score: sameSet(selected, correctIds) ? 1 : 0,
        maxScore: 1,
        normalizedResponse: { selectedOptionIds: selected },
        selectedOptionId: selected[0] ?? null,
        reveal: { correctOptionIds: correctIds },
      };
    }

    case 'classification': {
      const answers = asRecord(response.answers) as Record<string, string>;
      const items = data.items as Array<{
        id: string;
        correctCategoryId: string;
      }>;
      const correct = items.every(
        item => answers[item.id] === item.correctCategoryId,
      );
      return {
        correct,
        score: correct ? 1 : 0,
        maxScore: 1,
        normalizedResponse: { answers },
        reveal: {
          correctAnswers: Object.fromEntries(
            items.map(item => [item.id, item.correctCategoryId]),
          ),
        },
      };
    }

    case 'matching': {
      const matches = asRecord(response.matches) as Record<string, string>;
      const expected = data.correctMatches as Record<string, string>;
      const leftIds = (data.left as Array<{ id: string }>).map(item => item.id);
      const correct = leftIds.every(
        leftId => Boolean(matches[leftId]) && matches[leftId] === expected[leftId],
      );
      return {
        correct,
        score: correct ? 1 : 0,
        maxScore: 1,
        normalizedResponse: { matches },
        reveal: { correctMatches: expected },
      };
    }

    case 'listening':
    case 'image_question':
    case 'scenario': {
      const selectedOptionId =
        typeof response.selectedOptionId === 'string'
          ? response.selectedOptionId
          : null;
      const correct = selectedOptionId === data.correctOptionId;
      return {
        correct,
        score: correct ? 1 : 0,
        maxScore: 1,
        normalizedResponse: { selectedOptionId },
        selectedOptionId,
        reveal: { correctOptionId: data.correctOptionId },
      };
    }

    case 'fill_blank': {
      const answers = asRecord(response.answers) as Record<string, string>;
      const blanks = (data.parts as Array<Record<string, any>>).filter(
        part => part.kind === 'blank',
      );
      let correctCount = 0;
      const accepted: Record<string, string[]> = {};
      for (const blank of blanks) {
        const answer = answers[blank.id];
        accepted[blank.id] = blank.acceptedAnswers;
        if (typeof answer === 'string') {
          const arabic = blank.inputMode === 'arabic';
          const normalized = normalizeAnswer(answer, arabic);
          if (
            (blank.acceptedAnswers as string[]).some(
              candidate => normalizeAnswer(candidate, arabic) === normalized,
            )
          ) {
            correctCount += 1;
          }
        }
      }
      const correct = blanks.length > 0 && correctCount === blanks.length;
      return {
        correct,
        score: blanks.length === 0 ? 0 : correctCount / blanks.length,
        maxScore: 1,
        normalizedResponse: { answers },
        reveal: { acceptedAnswers: accepted },
      };
    }

    case 'ordering': {
      const order = Array.isArray(response.order) ? (response.order as string[]) : [];
      const expected = data.correctOrderIds as string[];
      const correct = order.length === expected.length && order.every((id, index) => id === expected[index]);
      return {
        correct,
        score: correct ? 1 : 0,
        maxScore: 1,
        normalizedResponse: { order },
        reveal: { correctOrderIds: expected },
      };
    }

    case 'word_selection': {
      const selected = Array.isArray(response.selectedTokenIds)
        ? (response.selectedTokenIds as string[])
        : [];
      const correctIds = (data.tokens as Array<{ id: string; correct: boolean }>)
        .filter(token => token.correct)
        .map(token => token.id);
      const correct = sameSet(selected, correctIds);
      return {
        correct,
        score: correct ? 1 : 0,
        maxScore: 1,
        normalizedResponse: { selectedTokenIds: selected },
        reveal: { correctTokenIds: correctIds },
      };
    }

    case 'speaking': {
      const recorded = response.recorded !== false;
      const selfAssessment =
        typeof response.selfAssessment === 'string'
          ? response.selfAssessment
          : 'good';
      const correct = recorded && selfAssessment !== 'again';
      return {
        correct,
        score: correct ? 1 : 0,
        maxScore: 1,
        normalizedResponse: {
          recorded,
          selfAssessment,
          provider: data.provider,
          externalScore: response.externalScore ?? null,
        },
      };
    }

    default:
      throw new Error(`Unsupported activity type: ${type}`);
  }
}

export function resolveFeedback(
  feedback: ActivityFeedback,
  evaluation: EvaluationResult,
): {
  kind: 'correct' | 'incorrect' | 'neutral';
  message?: LocalizedText;
  explanation?: LocalizedText;
  correctAnswerReveal?: unknown;
} {
  const byOptionMessage =
    evaluation.selectedOptionId && feedback.byOption
      ? feedback.byOption[evaluation.selectedOptionId]
      : undefined;
  return {
    kind: evaluation.correct ? 'correct' : 'incorrect',
    message:
      byOptionMessage ??
      (evaluation.correct ? feedback.correct : feedback.incorrect),
    explanation: feedback.explanation,
    correctAnswerReveal: evaluation.reveal,
  };
}

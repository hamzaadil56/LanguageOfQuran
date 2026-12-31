import type { LocalizedText } from '@loq/contracts';

export type AdaptiveMode = 'off' | 'suggest' | 'enforce';

export type AdaptiveAction =
  | 'repeat_activity'
  | 'show_alternative_explanation'
  | 'simpler_activity'
  | 'additional_example'
  | 'review_prerequisite'
  | 'increase_difficulty'
  | 'schedule_review'
  | 'advance';

export interface AdaptiveAlternative {
  targetActivityId: string;
  targetNodeId: string;
  kind:
    | 'simpler_activity'
    | 'alternative_explanation'
    | 'extra_example'
    | 'harder_activity';
  conceptId: string | null;
}

export interface AdaptiveInput {
  mode: AdaptiveMode;
  correct: boolean;
  attemptNumber: number;
  maxAttempts: number;
  hintsAvailable: number;
  hintsUsed: number;
  activity: {
    id: string;
    activityType: string;
    difficulty: number;
    cognitiveStage: string;
    conceptIds: string[];
  };
  mastery: Record<
    string,
    { masteryScore: number; masteryLevel: string }
  >;
  alternatives: AdaptiveAlternative[];
  prerequisiteGaps: Array<{ conceptId: string; conceptTitle?: LocalizedText }>;
}

export interface AdaptiveDecision {
  action: AdaptiveAction;
  reasonCode: string;
  explanation: LocalizedText;
  conceptId: string | null;
  /** Present when the decision can route the learner to a specific node. */
  targetNodeId?: string;
  targetActivityId?: string;
}

function text(ur: string, en: string): LocalizedText {
  return { ur, en };
}

const ALTERNATIVE_ACTIONS: Record<
  AdaptiveAlternative['kind'],
  { action: AdaptiveAction; reasonCode: string; explanation: LocalizedText }
> = {
  simpler_activity: {
    action: 'simpler_activity',
    reasonCode: 'ALTERNATIVE_SIMPLER_ACTIVITY',
    explanation: text(
      'آپ کو اس تصور میں دشواری ہو رہی ہے۔ پہلے آسان سرگرمی کیجیے۔',
      'You are finding this concept difficult. Try a simpler activity first.',
    ),
  },
  alternative_explanation: {
    action: 'show_alternative_explanation',
    reasonCode: 'ALTERNATIVE_EXPLANATION',
    explanation: text(
      'اس تصور کی متبادل وضاحت دیکھیں، پھر دوبارہ کوشش کریں۔',
      'Review an alternative explanation of this concept, then try again.',
    ),
  },
  extra_example: {
    action: 'additional_example',
    reasonCode: 'ALTERNATIVE_EXTRA_EXAMPLE',
    explanation: text(
      'ایک اضافی مثال دیکھ کر تصور کو مضبوط کریں۔',
      'Work through an extra example to strengthen this concept.',
    ),
  },
  harder_activity: {
    action: 'increase_difficulty',
    reasonCode: 'ALTERNATIVE_HARDER_ACTIVITY',
    explanation: text(
      'آپ اس تصور میں مہارت رکھتے ہیں۔ مزید چیلنج دینے والی سرگرمی کیجیے۔',
      'You have mastered this concept. Try a more challenging activity.',
    ),
  },
};

/**
 * Explainable, deterministic adaptive policy. No probabilistic model is used:
 * the same inputs always produce the same decision and reason code.
 */
export function decideAdaptive(input: AdaptiveInput): AdaptiveDecision | null {
  if (input.mode === 'off') {
    return null;
  }
  const conceptId = input.activity.conceptIds[0] ?? null;
  const activityMastery = conceptId ? input.mastery[conceptId] : undefined;

  if (!input.correct) {
    if (input.attemptNumber < input.maxAttempts) {
      return {
        action: 'repeat_activity',
        reasonCode:
          input.hintsUsed < input.hintsAvailable
            ? 'RETRY_WITH_HINT_AVAILABLE'
            : 'RETRY_SAME_ACTIVITY',
        explanation:
          input.hintsUsed < input.hintsAvailable
            ? text(
                'جواب درست نہیں ہے۔ اشارہ استعمال کریں اور دوبارہ کوشش کریں۔',
                'That was not correct. Use a hint and try the activity again.',
              )
            : text(
                'جواب درست نہیں ہے۔ دوبارہ کوشش کریں۔',
                'That was not correct. Try the activity again.',
              ),
        conceptId,
      };
    }

    const alternative =
      input.alternatives.find(item => item.conceptId === conceptId) ??
      input.alternatives[0];
    if (alternative) {
      const mapped = ALTERNATIVE_ACTIONS[alternative.kind];
      return {
        action: mapped.action,
        reasonCode: mapped.reasonCode,
        explanation: mapped.explanation,
        conceptId: alternative.conceptId ?? conceptId,
        targetNodeId: alternative.targetNodeId,
        targetActivityId: alternative.targetActivityId,
      };
    }

    if (input.prerequisiteGaps.length > 0) {
      const gap = input.prerequisiteGaps[0];
      return {
        action: 'review_prerequisite',
        reasonCode: 'PREREQUISITE_GAP',
        explanation: text(
          'آگے بڑھنے سے پہلے شرط والا تصور دوبارہ دیکھیں۔',
          'Review the prerequisite concept before moving on.',
        ),
        conceptId: gap.conceptId,
      };
    }

    const score = activityMastery?.masteryScore ?? 0;
    if (score < 0.4) {
      return {
        action: 'repeat_activity',
        reasonCode: 'LOW_MASTERY_REPEAT',
        explanation: text(
          'یہ تصور ابھی کمزور ہے۔ اسی سرگرمی کو دوبارہ کریں۔',
          'This concept needs more practice. Repeat this activity.',
        ),
        conceptId,
      };
    }
    return {
      action: 'schedule_review',
      reasonCode: 'SCHEDULE_REMEDIAL_REVIEW',
      explanation: text(
        'اس تصور کا جائزہ جلد دوبارہ مقرر کر دیا گیا ہے۔',
        'A review for this concept has been scheduled soon.',
      ),
      conceptId,
    };
  }

  const mastered = activityMastery?.masteryLevel === 'mastered';
  const harder = input.alternatives.find(
    item =>
      item.kind === 'harder_activity' &&
      (item.conceptId === conceptId || item.conceptId === null),
  );
  if (
    mastered &&
    input.attemptNumber === 1 &&
    input.hintsUsed === 0 &&
    input.activity.difficulty >= 3 &&
    harder
  ) {
    return {
      action: 'increase_difficulty',
      reasonCode: 'READY_FOR_HIGHER_DIFFICULTY',
      explanation: ALTERNATIVE_ACTIONS.harder_activity.explanation,
      conceptId,
      targetNodeId: harder.targetNodeId,
      targetActivityId: harder.targetActivityId,
    };
  }

  if (mastered && input.activity.cognitiveStage === 'application') {
    return {
      action: 'schedule_review',
      reasonCode: 'MAINTENANCE_REVIEW_SCHEDULED',
      explanation: text(
        'تصور میں مہارت ثابت ہو گئی ہے۔ یادداشت برقرار رکھنے کے لیے جائزہ مقرر کر دیا گیا ہے۔',
        'Mastery shown. A maintenance review has been scheduled.',
      ),
      conceptId,
    };
  }

  return null;
}

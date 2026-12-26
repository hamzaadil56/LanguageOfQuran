import type { CognitiveStage, MasteryModel } from '@loq/contracts';

export type MasteryLevel = 'emerging' | 'developing' | 'proficient' | 'mastered';

export interface MasteryEvidenceInput {
  score: number;
  independent: boolean;
  transfer: boolean;
  stage: CognitiveStage;
  difficulty: number;
}

export interface MasteryReviewStats {
  totalReviews: number;
  successfulReviews: number;
}

export interface MasteryBreakdown {
  accuracy: number;
  independence: number;
  transfer: number;
  retention: number;
  consistency: number;
}

export interface MasteryComputation {
  masteryScore: number;
  masteryLevel: MasteryLevel;
  confidence: number;
  evidenceCount: number;
  breakdown: MasteryBreakdown;
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function mean(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Deterministic, explainable mastery model.
 *
 * - accuracy: average score across the latest 20 evidence items.
 * - independence: average score, discounted when hints were used (x0.6).
 * - transfer: average score on transfer evidence (application stage or
 *   difficulty >= 4). Without transfer evidence it is discounted to 60% of
 *   accuracy so mastery cannot be reached from recognition items alone.
 * - retention: blends review outcomes with accuracy (50/50 once reviews exist).
 * - consistency: evidence volume against `minEvidenceForMastery`.
 *
 * The weighted sum is scaled by the evidence confidence so a single correct
 * answer can never yield mastery.
 */
export function computeMastery(
  evidences: MasteryEvidenceInput[],
  model: MasteryModel,
  reviewStats: MasteryReviewStats = { totalReviews: 0, successfulReviews: 0 },
): MasteryComputation {
  const recent = evidences.slice(-20);
  const count = recent.length;
  const accuracy = mean(recent.map(item => clamp01(item.score)));
  const independence = mean(
    recent.map(item => clamp01(item.score) * (item.independent ? 1 : 0.6)),
  );
  const transferEvidence = recent.filter(item => item.transfer);
  const transfer =
    transferEvidence.length > 0
      ? mean(transferEvidence.map(item => clamp01(item.score)))
      : accuracy * 0.6;
  const retention =
    reviewStats.totalReviews > 0
      ? 0.5 * (reviewStats.successfulReviews / reviewStats.totalReviews) +
        0.5 * accuracy
      : accuracy * 0.5;
  const consistency = Math.min(1, count / model.minEvidenceForMastery);

  const weights = model.weights;
  const weightSum =
    weights.accuracy +
    weights.independence +
    weights.transfer +
    weights.retention +
    weights.consistency;
  const raw =
    weightSum === 0
      ? 0
      : (accuracy * weights.accuracy +
          independence * weights.independence +
          transfer * weights.transfer +
          retention * weights.retention +
          consistency * weights.consistency) /
        weightSum;

  const confidence = Math.min(1, count / model.minEvidenceForMastery);
  const masteryScore = round(clamp01(raw * confidence));

  let masteryLevel: MasteryLevel = 'emerging';
  if (masteryScore >= model.levels.mastered) {
    masteryLevel = 'mastered';
  } else if (masteryScore >= model.levels.proficient) {
    masteryLevel = 'proficient';
  } else if (masteryScore >= model.levels.developing) {
    masteryLevel = 'developing';
  }

  return {
    masteryScore,
    masteryLevel,
    confidence: round(confidence),
    evidenceCount: count,
    breakdown: {
      accuracy: round(accuracy),
      independence: round(independence),
      transfer: round(transfer),
      retention: round(retention),
      consistency: round(consistency),
    },
  };
}

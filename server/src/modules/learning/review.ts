import type { ReviewPolicy } from '@loq/contracts';

export interface ReviewScheduleState {
  intervalIndex: number;
  intervalDays: number;
  easeFactor: number;
  reviewCount: number;
}

export interface ReviewScheduleUpdate extends ReviewScheduleState {
  dueAt: Date;
  lastOutcome: 'success' | 'failure';
}

const HALF_DAY = 0.5;

/**
 * Deterministic configurable spaced-repetition scheduler.
 * Intervals come from the author/course `reviewPolicy`. Correct recall grows
 * the interval by `growthFactor` (bounded by `maxIntervalDays`); a lapse
 * multiplies the current interval by `lapseFactor` and resets the ladder.
 */
export function scheduleNextReview(
  current: ReviewScheduleState | null,
  outcome: 'success' | 'failure',
  policy: ReviewPolicy,
  now: Date = new Date(),
): ReviewScheduleUpdate {
  const ladder = policy.intervalsDays.length > 0 ? policy.intervalsDays : [1];
  const firstInterval = Math.max(
    0.25,
    policy.initialIntervalHours > 0
      ? Math.min(ladder[0] ?? 1, policy.initialIntervalHours / 24)
      : ladder[0] ?? 1,
  );

  if (!current) {
    const intervalDays =
      outcome === 'success'
        ? Math.max(0.25, firstInterval)
        : Math.max(0.25, firstInterval * policy.lapseFactor);
    return {
      intervalIndex: 0,
      intervalDays: round(intervalDays),
      easeFactor: outcome === 'success' ? 2.5 : 2.3,
      reviewCount: 1,
      lastOutcome: outcome,
      dueAt: addDays(now, intervalDays),
    };
  }

  if (outcome === 'success') {
    const nextIndex = Math.min(current.intervalIndex + 1, ladder.length - 1);
    const ladderInterval = ladder[nextIndex] ?? ladder[ladder.length - 1] ?? 1;
    const grownInterval = current.intervalDays * policy.growthFactor;
    const intervalDays = Math.min(
      policy.maxIntervalDays,
      Math.max(0.25, ladderInterval, grownInterval),
    );
    return {
      intervalIndex: nextIndex,
      intervalDays: round(intervalDays),
      easeFactor: round(Math.min(3, current.easeFactor + 0.05), 2),
      reviewCount: current.reviewCount + 1,
      lastOutcome: outcome,
      dueAt: addDays(now, intervalDays),
    };
  }

  const lapsed = Math.max(
    0.25,
    Math.min(
      policy.maxIntervalDays,
      current.intervalDays * Math.max(0.1, policy.lapseFactor),
    ),
  );
  const intervalDays = Math.max(HALF_DAY, lapsed);
  return {
    intervalIndex: 0,
    intervalDays: round(intervalDays),
    easeFactor: round(Math.max(1.3, current.easeFactor - 0.2), 2),
    reviewCount: current.reviewCount + 1,
    lastOutcome: outcome,
    dueAt: addDays(now, intervalDays),
  };
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function addDays(now: Date, days: number): Date {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

import type { AttemptResult, PublicActivityItem } from '@loq/contracts';
import { pickLocalized } from './types';

export interface SectionCompletionNotice {
  id: string;
  title: string;
}

export function sectionCompletionNotice(
  currentItem: PublicActivityItem,
  attempt: AttemptResult,
): SectionCompletionNotice | null {
  if (
    attempt.result ||
    !attempt.nextItem ||
    !currentItem.section ||
    !attempt.nextItem.section ||
    attempt.nextItem.section.id === currentItem.section.id
  ) {
    return null;
  }
  return {
    id: `${attempt.attemptId}:${currentItem.section.id}`,
    title: pickLocalized(currentItem.section.title),
  };
}

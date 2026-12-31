import { pickLocalized, type ActivityOptionDTO } from './types';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : [];
}

function optionText(
  options: ActivityOptionDTO[] | undefined,
  optionId: string,
): string {
  const option = (options ?? []).find(entry => entry.id === optionId);
  if (!option) {
    return optionId;
  }
  const label = pickLocalized(option.label);
  return option.arabic && option.arabic !== label
    ? `${option.arabic} — ${label}`
    : option.arabic ?? label;
}

/**
 * Turns the evaluator's `correctAnswerReveal` (id-based) into human readable
 * lines for the learner's feedback card. All labels come from the delivered
 * public payload, so no answer data is stored in the mobile app.
 */
export function describeReveal(
  activityType: string,
  reveal: unknown,
  publicPayload: unknown,
): string[] {
  const data = asRecord(reveal);
  const payload = asRecord(publicPayload);
  if (Object.keys(data).length === 0) {
    return [];
  }

  if (Array.isArray(data.correctOptionIds)) {
    const options = payload.options as ActivityOptionDTO[] | undefined;
    return asStringArray(data.correctOptionIds).map(id =>
      optionText(options, id),
    );
  }

  if (typeof data.correctOptionId === 'string') {
    const options = payload.options as ActivityOptionDTO[] | undefined;
    return [optionText(options, data.correctOptionId)];
  }

  if (data.correctMatches) {
    const matches = asRecord(data.correctMatches);
    const left = ((payload.left ?? []) as Array<Record<string, unknown>>).reduce(
      (map, entry) => {
        map[String(entry.id)] = entry;
        return map;
      },
      {} as Record<string, Record<string, unknown>>,
    );
    const right = ((payload.right ?? []) as Array<Record<string, unknown>>).reduce(
      (map, entry) => {
        map[String(entry.id)] = entry;
        return map;
      },
      {} as Record<string, Record<string, unknown>>,
    );
    return Object.entries(matches).map(([leftId, rightId]) => {
      const leftEntry = left[leftId] as Record<string, unknown> | undefined;
      const rightEntry = right[String(rightId)] as
        | Record<string, unknown>
        | undefined;
      const leftLabel = leftEntry
        ? String(leftEntry.arabic ?? '') ||
          pickLocalized(leftEntry.text as never) ||
          leftId
        : leftId;
      const rightLabel = rightEntry
        ? pickLocalized(rightEntry.text as never)
        : String(rightId);
      return `${leftLabel} ↔ ${rightLabel}`;
    });
  }

  if (data.acceptedAnswers) {
    const accepted = asRecord(data.acceptedAnswers);
    const parts = (payload.parts ?? []) as Array<Record<string, unknown>>;
    const blankIds = parts
      .filter(part => part.kind === 'blank')
      .map(part => String(part.id));
    const ids = blankIds.length > 0 ? blankIds : Object.keys(accepted);
    return ids.map((id, index) => {
      const answers = asStringArray(accepted[id]);
      return `خالی جگہ ${index + 1}: ${answers.join(' / ')}`;
    });
  }

  if (Array.isArray(data.correctOrderIds)) {
    const items = (payload.items ?? []) as Array<Record<string, unknown>>;
    const byId = new Map(items.map(item => [String(item.id), item]));
    return asStringArray(data.correctOrderIds).map(id => {
      const entry = byId.get(id);
      if (!entry) {
        return id;
      }
      return String(entry.arabic ?? '') || pickLocalized(entry.text as never);
    });
  }

  if (data.correctAnswers) {
    const answers = asRecord(data.correctAnswers);
    const items = (payload.items ?? []) as Array<Record<string, unknown>>;
    const categories = (payload.categories ?? []) as Array<Record<string, unknown>>;
    const categoryLabels = new Map(
      categories.map(category => [
        String(category.id),
        pickLocalized(category.label as never),
      ]),
    );
    return items.map(item => {
      const categoryId = String(answers[String(item.id)] ?? '');
      return `${String(item.text)} → ${categoryLabels.get(categoryId) ?? categoryId}`;
    });
  }

  if (Array.isArray(data.correctTokenIds)) {
    const tokens = (payload.tokens ?? []) as Array<Record<string, unknown>>;
    const byId = new Map(tokens.map(token => [String(token.id), token]));
    return asStringArray(data.correctTokenIds).map(
      id => String(byId.get(id)?.text ?? id),
    );
  }

  if (activityType === 'speaking' || activityType === 'explanation') {
    return [];
  }

  return [];
}

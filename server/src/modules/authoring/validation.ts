import {
  activityPayloadSchemas,
  type ActivityInput,
  type LessonVersionDefinition,
  type ValidationIssue,
} from '@loq/contracts';
import { evaluateCondition, resolveNextNode } from '../learning/flowEngine';

export interface ValidationResult {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

function issue(
  severity: 'error' | 'warning',
  code: string,
  message: string,
  path?: string,
): ValidationIssue {
  return { severity, code, message, path };
}

function validateActivity(activity: ActivityInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const path = `activities.${activity.id ?? activity.key ?? 'unknown'}`;
  const schema = activityPayloadSchemas[activity.activityType];
  const parsed = schema.safeParse(activity.payload);
  if (!parsed.success) {
    for (const err of parsed.error.issues) {
      issues.push(
        issue(
          'error',
          'INVALID_ACTIVITY_PAYLOAD',
          `${activity.activityType}: ${err.message}`,
          `${path}.payload.${err.path.join('.')}`,
        ),
      );
    }
    return issues;
  }
  const data = parsed.data as Record<string, any>;

  switch (activity.activityType) {
    case 'mcq': {
      const optionIds = new Set((data.options as Array<{ id: string }>).map(o => o.id));
      if (optionIds.size !== data.options.length) {
        issues.push(issue('error', 'DUPLICATE_OPTION_ID', 'MCQ option IDs must be unique', path));
      }
      for (const correctId of data.correctOptionIds as string[]) {
        if (!optionIds.has(correctId)) {
          issues.push(
            issue('error', 'UNKNOWN_CORRECT_OPTION', `Correct option ${correctId} is not in options`, path),
          );
        }
      }
      if (data.selectionMode === 'single' && data.correctOptionIds.length !== 1) {
        issues.push(
          issue('error', 'SINGLE_CHOICE_MULTIPLE_ANSWERS', 'Single-select MCQ must have exactly one correct option', path),
        );
      }
      break;
    }
    case 'classification': {
      const categoryIds = new Set(
        (data.categories as Array<{ id: string }>).map(category => category.id),
      );
      for (const item of data.items as Array<{ id: string; correctCategoryId: string }>) {
        if (!categoryIds.has(item.correctCategoryId)) {
          issues.push(
            issue('error', 'UNKNOWN_CATEGORY', `Item ${item.id} references an unknown category`, path),
          );
        }
      }
      break;
    }
    case 'matching': {
      const leftIds = new Set((data.left as Array<{ id: string }>).map(item => item.id));
      const rightIds = new Set((data.right as Array<{ id: string }>).map(item => item.id));
      const matches = data.correctMatches as Record<string, string>;
      for (const leftId of leftIds) {
        if (!matches[leftId] || !rightIds.has(matches[leftId])) {
          issues.push(
            issue('error', 'INCOMPLETE_MATCHING', `Left item ${leftId} has no valid match`, path),
          );
        }
      }
      const usedRight = Object.values(matches);
      if (new Set(usedRight).size !== usedRight.length) {
        issues.push(
          issue('warning', 'NON_UNIQUE_MATCHING', 'A right-side item is matched more than once', path),
        );
      }
      break;
    }
    case 'listening':
    case 'image_question':
    case 'scenario': {
      const optionIds = new Set((data.options as Array<{ id: string }>).map(o => o.id));
      if (!optionIds.has(data.correctOptionId)) {
        issues.push(
          issue('error', 'UNKNOWN_CORRECT_OPTION', 'Correct option is not in options', path),
        );
      }
      break;
    }
    case 'fill_blank': {
      const blanks = (data.parts as Array<Record<string, any>>).filter(
        part => part.kind === 'blank',
      );
      if (blanks.length === 0) {
        issues.push(issue('error', 'NO_BLANKS', 'Fill-in-the-blank activity needs at least one blank', path));
      }
      const blankIds = blanks.map(blank => blank.id);
      if (new Set(blankIds).size !== blankIds.length) {
        issues.push(issue('error', 'DUPLICATE_BLANK_ID', 'Blank IDs must be unique', path));
      }
      break;
    }
    case 'ordering': {
      const itemIds = (data.items as Array<{ id: string }>).map(item => item.id);
      const order = data.correctOrderIds as string[];
      if (
        order.length !== itemIds.length ||
        !order.every(id => itemIds.includes(id)) ||
        new Set(order).size !== itemIds.length
      ) {
        issues.push(
          issue('error', 'INVALID_ORDER', 'Correct order must contain every item exactly once', path),
        );
      }
      break;
    }
    case 'diagram': {
      const nodeIds = new Set((data.nodes as Array<{ id: string }>).map(node => node.id));
      for (const node of data.nodes as Array<{ parentId?: string | null; id: string }>) {
        if (node.parentId && !nodeIds.has(node.parentId)) {
          issues.push(
            issue('error', 'UNKNOWN_DIAGRAM_PARENT', `Diagram node ${node.id} references a missing parent`, path),
          );
        }
      }
      break;
    }
  }

  if (activity.origin === 'ai_draft') {
    issues.push(
      issue('warning', 'AI_DRAFT_CONTENT', 'Activity was AI-drafted and requires human review before publishing', path),
    );
  }
  return issues;
}

export function validateLessonVersionDefinition(
  definition: LessonVersionDefinition,
  options: { requireReviewForAi?: boolean } = {},
): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (definition.nodes.length === 0) {
    errors.push(issue('error', 'NO_NODES', 'Lesson must contain at least one flow node'));
  }

  const sectionIds = new Set<string>();
  for (const section of definition.sections) {
    if (sectionIds.has(section.id)) {
      errors.push(issue('error', 'DUPLICATE_SECTION_ID', `Duplicate section id ${section.id}`));
    }
    sectionIds.add(section.id);
    if (Object.keys(section.title).length === 0) {
      errors.push(issue('error', 'MISSING_SECTION_TITLE', `Section ${section.key} needs a title`));
    }
  }

  const nodeIds = new Set<string>();
  for (const node of definition.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(issue('error', 'DUPLICATE_NODE_ID', `Duplicate node id ${node.id}`));
    }
    nodeIds.add(node.id);
    if (node.sectionId && !sectionIds.has(node.sectionId)) {
      errors.push(
        issue('error', 'UNKNOWN_SECTION', `Node ${node.key} references missing section ${node.sectionId}`, `nodes.${node.id}`),
      );
    }
    if (node.kind === 'assessment') {
      const threshold =
        (node.config.passThreshold as number | undefined);
      if (threshold !== undefined && (threshold < 0 || threshold > 1)) {
        errors.push(issue('error', 'INVALID_PASS_THRESHOLD', 'Pass threshold must be between 0 and 1', `nodes.${node.id}`));
      }
    }
  }

  const activityIds = new Set<string>();
  const activitiesByNode = new Map<string, ActivityInput[]>();
  for (const activity of definition.activities) {
    const id = activity.id ?? `${activity.nodeId}:${activity.key ?? activity.position}`;
    if (activityIds.has(id)) {
      errors.push(issue('error', 'DUPLICATE_ACTIVITY_ID', `Duplicate activity id ${id}`));
    }
    activityIds.add(id);
    if (!nodeIds.has(activity.nodeId)) {
      errors.push(
        issue('error', 'UNKNOWN_ACTIVITY_NODE', `Activity ${activity.key ?? id} references missing node ${activity.nodeId}`),
      );
    }
    const node = definition.nodes.find(item => item.id === activity.nodeId);
    if (node?.kind === 'result') {
      errors.push(issue('error', 'RESULT_NODE_HAS_ACTIVITY', `Result node ${node.key} cannot contain activities`));
    }
    const list = activitiesByNode.get(activity.nodeId) ?? [];
    list.push(activity);
    activitiesByNode.set(activity.nodeId, list);
    const hintIds = new Set<string>();
    for (const hint of activity.hints) {
      if (hintIds.has(hint.id)) {
        errors.push(issue('error', 'DUPLICATE_HINT_ID', `Duplicate hint id ${hint.id}`, `activities.${id}`));
      }
      hintIds.add(hint.id);
    }
    for (const item of validateActivity(activity)) {
      if (item.severity === 'error') {
        errors.push(item);
      } else {
        warnings.push(item);
      }
    }
    if (activity.origin === 'ai_draft' && options.requireReviewForAi) {
      warnings.push(
        issue('warning', 'AI_REVIEW_REQUIRED', 'AI-generated activity needs human review before publishing', `activities.${id}`),
      );
    }
  }

  for (const node of definition.nodes) {
    const nodeActivities = activitiesByNode.get(node.id) ?? [];
    if ((node.kind === 'activity' || node.kind === 'assessment') && nodeActivities.length === 0) {
      errors.push(
        issue('error', 'NODE_WITHOUT_ACTIVITIES', `Node ${node.key} has no activities`, `nodes.${node.id}`),
      );
    }
  }

  const transitionsByFrom = new Map<string, typeof definition.transitions>();
  for (const transition of definition.transitions) {
    if (!nodeIds.has(transition.fromNodeId)) {
      errors.push(
        issue('error', 'TRANSITION_MISSING_SOURCE', `Transition ${transition.id} has missing source node`),
      );
    }
    if (!nodeIds.has(transition.toNodeId)) {
      errors.push(
        issue('error', 'TRANSITION_MISSING_TARGET', `Transition ${transition.id} has missing target node`),
      );
    }
    const list = transitionsByFrom.get(transition.fromNodeId) ?? [];
    list.push(transition);
    transitionsByFrom.set(transition.fromNodeId, list);
  }

  for (const node of definition.nodes) {
    if (node.kind === 'result') {
      continue;
    }
    const outgoing = transitionsByFrom.get(node.id) ?? [];
    if (outgoing.length === 0) {
      errors.push(
        issue('error', 'DEAD_END_NODE', `Node ${node.key} has no outgoing transition`, `nodes.${node.id}`),
      );
    } else if (!outgoing.some(transition => transition.condition === null)) {
      warnings.push(
        issue('warning', 'NO_FALLBACK_TRANSITION', `Node ${node.key} has no unconditional fallback transition`, `nodes.${node.id}`),
      );
    }
  }

  const entryNodeId =
    definition.entryNodeId ??
    [...definition.nodes].sort((a, b) => a.position - b.position)[0]?.id;
  if (!entryNodeId || !nodeIds.has(entryNodeId)) {
    errors.push(issue('error', 'MISSING_ENTRY_NODE', 'Lesson entry node is not valid'));
  } else {
    // Reachability check
    const reachable = new Set<string>();
    const queue = [entryNodeId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (reachable.has(current)) {
        continue;
      }
      reachable.add(current);
      for (const transition of transitionsByFrom.get(current) ?? []) {
        queue.push(transition.toNodeId);
      }
    }
    for (const node of definition.nodes) {
      if (!reachable.has(node.id)) {
        warnings.push(
          issue('warning', 'UNREACHABLE_NODE', `Node ${node.key} is not reachable from the entry node`, `nodes.${node.id}`),
        );
      }
    }
  }

  const resultNodes = definition.nodes.filter(node => node.kind === 'result');
  if (resultNodes.length === 0) {
    warnings.push(issue('warning', 'NO_RESULT_NODE', 'No result node is defined for this lesson'));
  }

  for (const node of definition.nodes) {
    const previewFacts = {
      attempt: { correct: true, attemptCount: 1, score: 1 },
      hint: { used: 0 },
      gate: { passed: true, score: 1, accuracy: 1 },
    };
    // ensure conditional schema evaluator runs cleanly
    for (const transition of transitionsByFrom.get(node.id) ?? []) {
      try {
        evaluateCondition(transition.condition, previewFacts);
      } catch (error) {
        errors.push(
          issue('error', 'INVALID_CONDITION', `Transition ${transition.id} has an invalid condition`),
        );
      }
    }
  }
  if (definition.nodes.length > 0) {
    resolveNextNode(
      {
        nodes: definition.nodes.map(node => ({
          id: node.id,
          key: node.key,
          sectionId: node.sectionId ?? null,
          kind: node.kind,
          title: node.title,
          position: node.position,
          config: node.config,
        })),
        transitions: definition.transitions.map(t => ({
          ...t,
          condition: t.condition,
        })),
      },
      entryNodeId ?? definition.nodes[0].id,
      {},
    );
  }

  if (definition.sections.length === 0) {
    warnings.push(issue('warning', 'NO_SECTIONS', 'No sections defined; milestones will not appear on the course path'));
  }

  return { errors, warnings };
}

import { and, asc, eq } from 'drizzle-orm';
import type {
  ActivityType,
  FlowCondition,
  LessonVersionDefinition,
} from '@loq/contracts';
import type { CompiledSnapshot, NodeSnapshot } from '../../db/schema';

export interface TransitionFactMap {
  [key: string]: unknown;
}

export function getFact(facts: TransitionFactMap, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (current && typeof current === 'object' && key in (current as Record<string, unknown>)) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, facts);
}

export function evaluateCondition(
  condition: FlowCondition | null | undefined,
  facts: TransitionFactMap,
): boolean {
  if (!condition) {
    return true;
  }
  if ('all' in condition) {
    return condition.all.every(item => evaluateCondition(item, facts));
  }
  if ('any' in condition) {
    return condition.any.some(item => evaluateCondition(item, facts));
  }
  const actual = getFact(facts, condition.fact);
  switch (condition.op) {
    case 'eq':
      return actual === condition.value;
    case 'neq':
      return actual !== condition.value;
    case 'gt':
      return typeof actual === 'number' && actual > Number(condition.value);
    case 'gte':
      return typeof actual === 'number' && actual >= Number(condition.value);
    case 'lt':
      return typeof actual === 'number' && actual < Number(condition.value);
    case 'lte':
      return typeof actual === 'number' && actual <= Number(condition.value);
    case 'in':
      return Array.isArray(condition.value) && condition.value.includes(actual);
    case 'contains':
      return (
        (typeof actual === 'string' &&
          typeof condition.value === 'string' &&
          actual.includes(condition.value)) ||
        (Array.isArray(actual) && actual.includes(condition.value))
      );
    default:
      return false;
  }
}

export function resolveNextNode(
  snapshot: Pick<CompiledSnapshot, 'transitions' | 'nodes'>,
  fromNodeId: string,
  facts: TransitionFactMap,
): string | null {
  const transitions = snapshot.transitions
    .filter(transition => transition.fromNodeId === fromNodeId)
    .sort((a, b) => a.priority - b.priority);
  for (const transition of transitions) {
    if (evaluateCondition(transition.condition, facts)) {
      return transition.toNodeId;
    }
  }
  return null;
}

export function getEntryNodeId(
  snapshot: Pick<CompiledSnapshot, 'nodes' | 'sections' | 'entryNodeId'>,
): string | null {
  if (snapshot.entryNodeId) {
    return snapshot.entryNodeId;
  }
  const sectionPosition = new Map(
    snapshot.sections.map(section => [section.id, section.position]),
  );
  const ordered = [...snapshot.nodes].sort((a, b) => {
    const sectionDelta =
      (sectionPosition.get(a.sectionId ?? '') ?? 0) -
      (sectionPosition.get(b.sectionId ?? '') ?? 0);
    return sectionDelta !== 0 ? sectionDelta : a.position - b.position;
  });
  return ordered[0]?.id ?? null;
}

export function getNodeActivities(
  snapshot: Pick<CompiledSnapshot, 'activities'>,
  nodeId: string,
) {
  return snapshot.activities
    .filter(activity => activity.nodeId === nodeId)
    .sort((a, b) => a.position - b.position);
}

export function getNode(
  snapshot: Pick<CompiledSnapshot, 'nodes'>,
  nodeId: string,
): NodeSnapshot | undefined {
  return snapshot.nodes.find(node => node.id === nodeId);
}

export interface GateScore {
  correct: number;
  total: number;
  accuracy: number;
  weightedScore: number;
}

export function computeGateResult(
  snapshot: Pick<CompiledSnapshot, 'activities'>,
  node: NodeSnapshot,
  activityScores: Array<{ activityId: string; score: number; correct: boolean }>,
): GateScore {
  const activities = getNodeActivities(snapshot, node.id);
  const correct = activityScores.filter(item => item.correct).length;
  const total = activities.length;
  const totalWeight = activities.reduce(
    (sum, activity) => sum + (activity.scoring?.weight ?? 1),
    0,
  );
  const weighted = activityScores.reduce((sum, item) => {
    const activity = activities.find(candidate => candidate.id === item.activityId);
    return sum + item.score * (activity?.scoring?.weight ?? 1);
  }, 0);
  return {
    correct,
    total,
    accuracy: total === 0 ? 0 : correct / total,
    weightedScore: totalWeight === 0 ? 0 : weighted / totalWeight,
  };
}

export function definitionToSnapshotBase(
  definition: LessonVersionDefinition,
): Pick<
  CompiledSnapshot,
  'sections' | 'nodes' | 'activities' | 'transitions' | 'entryNodeId'
> {
  return {
    entryNodeId: definition.entryNodeId ?? '',
    sections: definition.sections.map(section => ({
      id: section.id,
      key: section.key,
      title: section.title,
      icon: section.icon,
      kind: section.kind,
      position: section.position,
    })),
    nodes: definition.nodes.map(node => ({
      id: node.id,
      key: node.key,
      sectionId: node.sectionId ?? null,
      kind: node.kind,
      title: node.title,
      position: node.position,
      config: node.config,
    })),
    activities: definition.activities.map(activity => ({
      id: activity.id ?? `${activity.nodeId}-${activity.key ?? Math.random()}`,
      nodeId: activity.nodeId,
      key: activity.key ?? activity.id ?? 'activity',
      position: activity.position,
      activityType: activity.activityType as ActivityType,
      schemaVersion: activity.schemaVersion,
      prompt: activity.prompt,
      instructions: activity.instructions ?? null,
      payload: activity.payload,
      hints: activity.hints,
      feedback: activity.feedback,
      cognitiveStage: activity.cognitiveStage,
      communicationModes: activity.communicationModes,
      difficulty: activity.difficulty,
      estimatedSeconds: activity.estimatedSeconds,
      scoring: {
        weight: activity.scoring?.weight ?? 1,
        masteryWeight: activity.scoring?.masteryWeight ?? 1,
      },
      origin: activity.origin,
      conceptIds: activity.conceptIds,
      objectiveIds: activity.objectiveIds,
    })),
    transitions: definition.transitions.map(transition => ({
      id: transition.id,
      fromNodeId: transition.fromNodeId,
      toNodeId: transition.toNodeId,
      priority: transition.priority,
      condition: transition.condition,
      label: transition.label ?? null,
    })),
  };
}

export function assertTransitionIntegrity(
  definition: Pick<LessonVersionDefinition, 'nodes' | 'transitions'>,
): string[] {
  const errors: string[] = [];
  const nodeIds = new Set(definition.nodes.map(node => node.id));
  for (const transition of definition.transitions) {
    if (!nodeIds.has(transition.fromNodeId)) {
      errors.push(`Transition ${transition.id} references missing source node ${transition.fromNodeId}`);
    }
    if (!nodeIds.has(transition.toNodeId)) {
      errors.push(`Transition ${transition.id} references missing target node ${transition.toNodeId}`);
    }
  }
  return errors;
}

export function sortByPosition<T extends { position: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position);
}

import { randomUUID } from 'node:crypto';
import { and, asc, eq, inArray, notInArray } from 'drizzle-orm';
import type {
  ActivityInput,
  ActivityType,
  CognitiveStage,
  FlowCondition,
  LessonSettings,
  LessonVersionDefinition,
  LocalizedText,
  RichTextDoc,
} from '@loq/contracts';
import {
  DEFAULT_LESSON_SETTINGS,
  lessonVersionDefinitionSchema,
} from '@loq/contracts';
import { config } from '../../config';
import type { Database } from '../../db/client';
import {
  activities,
  activityConcepts,
  activityObjectives,
  assets,
  conceptPrerequisites,
  concepts,
  contentItems,
  courses,
  learningObjectives,
  lessonNodes,
  lessonSections,
  lessonTransitions,
  lessonVersions,
  lessons,
  modules,
  topics,
  type ActivitySnapshot,
  type CompiledSnapshot,
  type ConceptSnapshot,
  type NodeSnapshot,
  type ObjectiveSnapshot,
  type SectionSnapshot,
  type TransitionSnapshot,
} from '../../db/schema';

export interface LoadedVersionBundle {
  version: typeof lessonVersions.$inferSelect;
  lesson: typeof lessons.$inferSelect;
  topic: typeof topics.$inferSelect;
  module: typeof modules.$inferSelect;
  course: typeof courses.$inferSelect;
}

export async function loadLessonVersionBundle(
  db: Database,
  versionId: string,
): Promise<LoadedVersionBundle | null> {
  const [version] = await db
    .select()
    .from(lessonVersions)
    .where(eq(lessonVersions.id, versionId))
    .limit(1);
  if (!version) {
    return null;
  }
  const [lesson] = await db
    .select()
    .from(lessons)
    .where(eq(lessons.id, version.lessonId))
    .limit(1);
  if (!lesson) {
    return null;
  }
  const [topic] = await db
    .select()
    .from(topics)
    .where(eq(topics.id, lesson.topicId))
    .limit(1);
  if (!topic) {
    return null;
  }
  const [module] = await db
    .select()
    .from(modules)
    .where(eq(modules.id, topic.moduleId))
    .limit(1);
  if (!module) {
    return null;
  }
  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, module.courseId))
    .limit(1);
  if (!course) {
    return null;
  }
  return { version, lesson, topic, module, course };
}

export async function loadDefinition(
  db: Database,
  versionId: string,
): Promise<LessonVersionDefinition> {
  const [version] = await db
    .select()
    .from(lessonVersions)
    .where(eq(lessonVersions.id, versionId))
    .limit(1);
  if (!version) {
    throw new Error(`Lesson version ${versionId} not found`);
  }

  const [sections, nodes, activityRows, transitionRows] = await Promise.all([
    db
      .select()
      .from(lessonSections)
      .where(eq(lessonSections.lessonVersionId, versionId))
      .orderBy(asc(lessonSections.position)),
    db
      .select()
      .from(lessonNodes)
      .where(eq(lessonNodes.lessonVersionId, versionId))
      .orderBy(asc(lessonNodes.position)),
    db
      .select()
      .from(activities)
      .where(eq(activities.lessonVersionId, versionId))
      .orderBy(asc(activities.position)),
    db
      .select()
      .from(lessonTransitions)
      .where(eq(lessonTransitions.lessonVersionId, versionId))
      .orderBy(asc(lessonTransitions.priority)),
  ]);

  const activityIds = activityRows.map(row => row.id);
  const [conceptLinks, objectiveLinks] = await Promise.all([
    activityIds.length > 0
      ? db
          .select()
          .from(activityConcepts)
          .where(inArray(activityConcepts.activityId, activityIds))
      : Promise.resolve([]),
    activityIds.length > 0
      ? db
          .select()
          .from(activityObjectives)
          .where(inArray(activityObjectives.activityId, activityIds))
      : Promise.resolve([]),
  ]);

  const definition: LessonVersionDefinition = {
    entryNodeId: version.entryNodeId,
    settings: version.settings ?? DEFAULT_LESSON_SETTINGS,
    sections: sections.map(section => ({
      id: section.id,
      key: section.key,
      title: section.title,
      icon: section.icon,
      kind: section.kind,
      position: section.position,
    })),
    nodes: nodes.map(node => ({
      id: node.id,
      sectionId: node.sectionId,
      key: node.key,
      kind: node.kind,
      title: node.title,
      position: node.position,
      config: node.config ?? {},
    })),
    activities: activityRows.map(activity => ({
      id: activity.id,
      key: activity.key,
      nodeId: activity.nodeId,
      position: activity.position,
      activityType: activity.activityType as ActivityType,
      schemaVersion: activity.schemaVersion,
      prompt: activity.prompt,
      instructions: activity.instructions ?? undefined,
      payload: activity.payload,
      hints: activity.hints ?? [],
      feedback: activity.feedback ?? {},
      cognitiveStage: activity.cognitiveStage,
      communicationModes: activity.communicationModes as ActivityInput['communicationModes'],
      difficulty: activity.difficulty,
      estimatedSeconds: activity.estimatedSeconds,
      scoring: activity.scoring,
      conceptIds: conceptLinks
        .filter(link => link.activityId === activity.id)
        .map(link => link.conceptId),
      objectiveIds: objectiveLinks
        .filter(link => link.activityId === activity.id)
        .map(link => link.objectiveId),
      origin: activity.origin,
    })),
    transitions: transitionRows.map(transition => ({
      id: transition.id,
      fromNodeId: transition.fromNodeId,
      toNodeId: transition.toNodeId,
      priority: transition.priority,
      condition: transition.condition ?? null,
      label: transition.label ?? undefined,
    })),
  };

  return lessonVersionDefinitionSchema.parse(definition);
}

function withGeneratedIds(definition: LessonVersionDefinition): LessonVersionDefinition {
  return {
    ...definition,
    activities: definition.activities.map((activity, index) => ({
      ...activity,
      id: activity.id ?? randomUUID(),
      key: activity.key ?? `activity-${index + 1}`,
    })),
  };
}

/**
 * Replaces the draft definition of a version. IDs are preserved so external
 * links (for example activity alternatives) survive routine saves.
 */
export async function saveDefinition(
  db: Database,
  versionId: string,
  rawDefinition: LessonVersionDefinition,
): Promise<LessonVersionDefinition> {
  const definition = withGeneratedIds(
    lessonVersionDefinitionSchema.parse(rawDefinition),
  );

  await db.transaction(async tx => {
    const sectionIds = definition.sections.map(section => section.id);
    const nodeIds = definition.nodes.map(node => node.id);
    const activityIds = definition.activities.map(activity => activity.id!) as string[];

    await tx
      .delete(lessonTransitions)
      .where(eq(lessonTransitions.lessonVersionId, versionId));

    // Remove links for activities that are being replaced/removed.
    if (activityIds.length > 0) {
      await tx
        .delete(activityConcepts)
        .where(inArray(activityConcepts.activityId, activityIds));
      await tx
        .delete(activityObjectives)
        .where(inArray(activityObjectives.activityId, activityIds));
    }

    if (activityIds.length === 0) {
      await tx.delete(activities).where(eq(activities.lessonVersionId, versionId));
    } else {
      await tx
        .delete(activities)
        .where(
          and(
            eq(activities.lessonVersionId, versionId),
            notInArray(activities.id, activityIds),
          ),
        );
    }
    if (nodeIds.length === 0) {
      await tx.delete(lessonNodes).where(eq(lessonNodes.lessonVersionId, versionId));
    } else {
      await tx
        .delete(lessonNodes)
        .where(
          and(
            eq(lessonNodes.lessonVersionId, versionId),
            notInArray(lessonNodes.id, nodeIds),
          ),
        );
    }
    if (sectionIds.length === 0) {
      await tx
        .delete(lessonSections)
        .where(eq(lessonSections.lessonVersionId, versionId));
    } else {
      await tx
        .delete(lessonSections)
        .where(
          and(
            eq(lessonSections.lessonVersionId, versionId),
            notInArray(lessonSections.id, sectionIds),
          ),
        );
    }

    for (const section of definition.sections) {
      await tx
        .insert(lessonSections)
        .values({
          id: section.id,
          lessonVersionId: versionId,
          key: section.key,
          title: section.title,
          icon: section.icon,
          kind: section.kind,
          position: section.position,
        })
        .onConflictDoUpdate({
          target: lessonSections.id,
          set: {
            key: section.key,
            title: section.title,
            icon: section.icon,
            kind: section.kind,
            position: section.position,
          },
        });
    }

    for (const node of definition.nodes) {
      await tx
        .insert(lessonNodes)
        .values({
          id: node.id,
          lessonVersionId: versionId,
          sectionId: node.sectionId ?? null,
          key: node.key,
          kind: node.kind,
          title: node.title,
          position: node.position,
          config: node.config,
        })
        .onConflictDoUpdate({
          target: lessonNodes.id,
          set: {
            sectionId: node.sectionId ?? null,
            key: node.key,
            kind: node.kind,
            title: node.title,
            position: node.position,
            config: node.config,
          },
        });
    }

    for (const activity of definition.activities) {
      const id = activity.id!;
      await tx
        .insert(activities)
        .values({
          id,
          lessonVersionId: versionId,
          nodeId: activity.nodeId,
          key: activity.key ?? id,
          activityType: activity.activityType,
          schemaVersion: activity.schemaVersion,
          prompt: activity.prompt,
          instructions: activity.instructions ?? null,
          payload: activity.payload,
          hints: activity.hints,
          feedback: activity.feedback,
          cognitiveStage: activity.cognitiveStage as CognitiveStage,
          communicationModes: activity.communicationModes,
          difficulty: activity.difficulty,
          estimatedSeconds: activity.estimatedSeconds,
          scoring: {
            weight: activity.scoring?.weight ?? 1,
            masteryWeight: activity.scoring?.masteryWeight ?? 1,
          },
          origin: activity.origin,
          position: activity.position,
        })
        .onConflictDoUpdate({
          target: activities.id,
          set: {
            nodeId: activity.nodeId,
            key: activity.key ?? id,
            activityType: activity.activityType,
            schemaVersion: activity.schemaVersion,
            prompt: activity.prompt,
            instructions: activity.instructions ?? null,
            payload: activity.payload,
            hints: activity.hints,
            feedback: activity.feedback,
            cognitiveStage: activity.cognitiveStage as CognitiveStage,
            communicationModes: activity.communicationModes,
            difficulty: activity.difficulty,
            estimatedSeconds: activity.estimatedSeconds,
            scoring: {
              weight: activity.scoring?.weight ?? 1,
              masteryWeight: activity.scoring?.masteryWeight ?? 1,
            },
            origin: activity.origin,
            position: activity.position,
            updatedAt: new Date(),
          },
        });

      if (activity.conceptIds.length > 0) {
        await tx
          .insert(activityConcepts)
          .values(
            activity.conceptIds.map(conceptId => ({
              activityId: id,
              conceptId,
            })),
          )
          .onConflictDoNothing();
      }
      if (activity.objectiveIds.length > 0) {
        await tx
          .insert(activityObjectives)
          .values(
            activity.objectiveIds.map(objectiveId => ({
              activityId: id,
              objectiveId,
            })),
          )
          .onConflictDoNothing();
      }
    }

    for (const transition of definition.transitions) {
      await tx.insert(lessonTransitions).values({
        id: transition.id,
        lessonVersionId: versionId,
        fromNodeId: transition.fromNodeId,
        toNodeId: transition.toNodeId,
        priority: transition.priority,
        condition: transition.condition,
        label: transition.label ?? null,
      });
    }

    await tx
      .update(lessonVersions)
      .set({
        entryNodeId: definition.entryNodeId ?? null,
        settings: definition.settings,
        updatedAt: new Date(),
      })
      .where(eq(lessonVersions.id, versionId));
  });

  return loadDefinition(db, versionId);
}

/**
 * Copies a source definition into a new version, regenerating every row ID so
 * IDs stay globally unique across versions. References are rewritten.
 */
export async function cloneDefinitionIntoSchema(
  source: LessonVersionDefinition,
): Promise<LessonVersionDefinition> {
  const sectionMap = new Map<string, string>();
  const nodeMap = new Map<string, string>();
  const activityMap = new Map<string, string>();

  for (const section of source.sections) {
    sectionMap.set(section.id, randomUUID());
  }
  for (const node of source.nodes) {
    nodeMap.set(node.id, randomUUID());
  }
  for (const activity of source.activities) {
    activityMap.set(activity.id ?? '', randomUUID());
  }

  return {
    entryNodeId: source.entryNodeId ? nodeMap.get(source.entryNodeId) ?? null : null,
    settings: source.settings,
    sections: source.sections.map(section => ({
      ...section,
      id: sectionMap.get(section.id)!,
    })),
    nodes: source.nodes.map(node => ({
      ...node,
      id: nodeMap.get(node.id)!,
      sectionId: node.sectionId ? sectionMap.get(node.sectionId) ?? null : null,
    })),
    activities: source.activities.map((activity, index) => ({
      ...activity,
      id: activityMap.get(activity.id ?? '') ?? randomUUID(),
      key: activity.key ?? `activity-${index + 1}`,
      nodeId: nodeMap.get(activity.nodeId) ?? activity.nodeId,
    })),
    transitions: source.transitions.map(transition => ({
      ...transition,
      id: randomUUID(),
      fromNodeId: nodeMap.get(transition.fromNodeId) ?? transition.fromNodeId,
      toNodeId: nodeMap.get(transition.toNodeId) ?? transition.toNodeId,
    })),
  };
}

function collectIds(value: unknown, keyMatcher: (key: string) => boolean, out: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectIds(item, keyMatcher, out);
    }
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (keyMatcher(key) && typeof nested === 'string' && nested.length > 0) {
        out.add(nested);
      } else {
        collectIds(nested, keyMatcher, out);
      }
    }
  }
}

export function collectReferencedAssetIds(value: unknown): string[] {
  const ids = new Set<string>();
  collectIds(value, key => key === 'assetId' || key.endsWith('AssetId'), ids);
  return [...ids];
}

export function collectReferencedContentItemIds(value: unknown): string[] {
  const ids = new Set<string>();
  collectIds(value, key => key === 'contentItemId' || key.endsWith('ContentItemId'), ids);
  return [...ids];
}

/**
 * Compiles a version's normalized rows into an immutable, self-contained
 * snapshot. Published sessions are pinned to this snapshot so later edits
 * never mutate an in-flight lesson.
 */
export async function compileLessonVersion(
  db: Database,
  versionId: string,
): Promise<CompiledSnapshot | null> {
  const bundle = await loadLessonVersionBundle(db, versionId);
  if (!bundle) {
    return null;
  }
  const { version, lesson, topic, module, course } = bundle;
  const definition = await loadDefinition(db, versionId);

  const [allNodes, allSections] = await Promise.all([
    db
      .select()
      .from(lessonNodes)
      .where(eq(lessonNodes.lessonVersionId, versionId))
      .orderBy(asc(lessonNodes.position)),
    db
      .select()
      .from(lessonSections)
      .where(eq(lessonSections.lessonVersionId, versionId))
      .orderBy(asc(lessonSections.position)),
  ]);

  const sectionPosition = new Map(allSections.map(section => [section.id, section.position]));
  const orderedNodes = [...allNodes].sort((a, b) => {
    const sectionDelta =
      (sectionPosition.get(a.sectionId ?? '') ?? 0) -
      (sectionPosition.get(b.sectionId ?? '') ?? 0);
    return sectionDelta !== 0 ? sectionDelta : a.position - b.position;
  });
  const entryNodeId =
    version.entryNodeId && orderedNodes.some(node => node.id === version.entryNodeId)
      ? version.entryNodeId
      : orderedNodes[0]?.id ?? '';

  const snapshotSections: SectionSnapshot[] = definition.sections.map(section => ({
    id: section.id,
    key: section.key,
    title: section.title,
    icon: section.icon,
    kind: section.kind,
    position: section.position,
  }));

  const snapshotNodes: NodeSnapshot[] = definition.nodes.map(node => ({
    id: node.id,
    key: node.key,
    sectionId: node.sectionId ?? null,
    kind: node.kind,
    title: node.title,
    position: node.position,
    config: node.config as Record<string, unknown>,
  }));

  const snapshotActivities: ActivitySnapshot[] = definition.activities.map(activity => ({
    id: activity.id!,
    nodeId: activity.nodeId,
    key: activity.key ?? activity.id!,
    position: activity.position,
    activityType: activity.activityType as ActivityType,
    schemaVersion: activity.schemaVersion,
    prompt: activity.prompt,
    instructions: activity.instructions ?? null,
    payload: activity.payload,
    hints: activity.hints,
    feedback: activity.feedback,
    cognitiveStage: activity.cognitiveStage as CognitiveStage,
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
  }));

  const snapshotTransitions: TransitionSnapshot[] = definition.transitions.map(transition => ({
    id: transition.id,
    fromNodeId: transition.fromNodeId,
    toNodeId: transition.toNodeId,
    priority: transition.priority,
    condition: transition.condition as FlowCondition | null,
    label: transition.label ?? null,
  }));

  // Concept closure (referenced concepts + their prerequisite chains).
  const conceptIdSet = new Set<string>();
  for (const activity of definition.activities) {
    for (const id of activity.conceptIds) {
      conceptIdSet.add(id);
    }
  }
  let frontier = new Set(conceptIdSet);
  while (frontier.size > 0) {
    const prerequisites = await db
      .select()
      .from(conceptPrerequisites)
      .where(inArray(conceptPrerequisites.conceptId, [...frontier]));
    const next = new Set<string>();
    for (const prerequisite of prerequisites) {
      if (!conceptIdSet.has(prerequisite.prerequisiteConceptId)) {
        conceptIdSet.add(prerequisite.prerequisiteConceptId);
        next.add(prerequisite.prerequisiteConceptId);
      }
    }
    frontier = next;
  }

  const conceptRows =
    conceptIdSet.size > 0
      ? await db
          .select()
          .from(concepts)
          .where(inArray(concepts.id, [...conceptIdSet]))
      : [];
  const prerequisiteRows =
    conceptRows.length > 0
      ? await db
          .select()
          .from(conceptPrerequisites)
          .where(inArray(conceptPrerequisites.conceptId, conceptRows.map(row => row.id)))
      : [];
  const conceptSnapshots: ConceptSnapshot[] = conceptRows.map(concept => ({
    id: concept.id,
    slug: concept.slug,
    title: concept.title,
    description: concept.description ?? null,
    tags: concept.tags ?? [],
    prerequisites: prerequisiteRows
      .filter(row => row.conceptId === concept.id)
      .map(row => ({
        prerequisiteConceptId: row.prerequisiteConceptId,
        minMastery: row.minMastery,
        isHard: row.isHard,
      })),
  }));

  // Objectives.
  const objectiveIdSet = new Set<string>();
  for (const activity of definition.activities) {
    for (const id of activity.objectiveIds) {
      objectiveIdSet.add(id);
    }
  }
  const objectiveRows =
    objectiveIdSet.size > 0
      ? await db
          .select()
          .from(learningObjectives)
          .where(inArray(learningObjectives.id, [...objectiveIdSet]))
      : [];
  const objectiveSnapshots: ObjectiveSnapshot[] = objectiveRows.map(row => ({
    id: row.id,
    statement: row.statement,
    conceptId: row.conceptId,
    cognitiveLevel: row.cognitiveLevel,
  }));

  // Assets referenced by activities.
  const assetIdSet = new Set<string>();
  const contentItemIdSet = new Set<string>();
  for (const activity of definition.activities) {
    for (const id of collectReferencedAssetIds(activity.payload)) {
      assetIdSet.add(id);
    }
    for (const id of collectReferencedContentItemIds(activity.payload)) {
      contentItemIdSet.add(id);
    }
    for (const id of collectReferencedAssetIds(activity.hints)) {
      assetIdSet.add(id);
    }
    for (const id of collectReferencedAssetIds(activity.feedback)) {
      assetIdSet.add(id);
    }
  }
  const assetRows =
    assetIdSet.size > 0
      ? await db.select().from(assets).where(inArray(assets.id, [...assetIdSet]))
      : [];
  const contentItemRows =
    contentItemIdSet.size > 0
      ? await db
          .select()
          .from(contentItems)
          .where(inArray(contentItems.id, [...contentItemIdSet]))
      : [];

  const snapshot: CompiledSnapshot = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    course: {
      id: course.id,
      slug: course.slug,
      title: course.title,
      settings: course.settings,
    },
    module: { id: module.id, title: module.title },
    topic: {
      id: topic.id,
      title: topic.title,
      description: topic.description,
    },
    lesson: {
      id: lesson.id,
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      versionId: version.id,
      versionNumber: version.versionNumber,
    },
    entryNodeId,
    concepts: conceptSnapshots,
    objectives: objectiveSnapshots,
    sections: snapshotSections,
    nodes: snapshotNodes,
    activities: snapshotActivities,
    transitions: snapshotTransitions,
    settings: definition.settings,
    contentItems: contentItemRows.map(row => ({
      id: row.id,
      slug: row.slug,
      kind: row.kind,
      version: row.version,
      data: row.data,
    })),
    assets: assetRows.map(row => ({
      id: row.id,
      kind: row.kind,
      mimeType: row.mimeType,
      url: `${config.publicBaseUrl.replace(/\/$/, '')}/uploads/${row.storageKey}`,
      alt: row.alt ?? null,
      caption: row.caption ?? null,
      metadata: row.metadata ?? {},
    })),
  };

  return snapshot;
}

// Re-exported for convenience in services that only need the localized type.
export type { LocalizedText, RichTextDoc };

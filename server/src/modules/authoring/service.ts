import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { and, asc, count, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import type { z } from 'zod';
import {
  DEFAULT_COURSE_SETTINGS,
  DEFAULT_LESSON_SETTINGS,
  courseSettingsSchema,
  lessonVersionDefinitionSchema,
  validateLessonVersionRequestSchema,
  type CourseSettings,
  type LessonVersionDefinition,
  type ValidationIssue,
} from '@loq/contracts';
import { config } from '../../config';
import type { Database } from '../../db/client';
import {
  activities,
  activityAlternatives,
  adminUsers,
  assets,
  auditLogs,
  conceptPrerequisites,
  concepts,
  contentItems,
  courses,
  learningObjectives,
  lessonSections,
  lessonVersions,
  lessons,
  modules,
  topics,
} from '../../db/schema';
import { badRequest, conflict, notFound, unprocessable } from '../../lib/errors';
import {
  cloneDefinitionIntoSchema,
  compileLessonVersion,
  loadDefinition,
  loadLessonVersionBundle,
  saveDefinition,
} from './repository';
import { validateLessonVersionDefinition } from './validation';
import { getLessonAnalytics } from '../analytics/service';
import { resolvePathway } from '../pathway/service';

export interface Actor {
  id: string;
  role: 'admin' | 'author' | 'reviewer' | 'learner';
}

export function isEditableStatus(status: string): boolean {
  return status === 'draft';
}

async function logAudit(
  db: Database,
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  await db.insert(auditLogs).values({
    actorId,
    action,
    entityType,
    entityId,
    metadata,
  });
}

// ---------------------------------------------------------------------------
// Pathway, modules, topics, lessons
// ---------------------------------------------------------------------------

export async function listPathwayModules(db: Database) {
  const pathway = await resolvePathway(db);
  const structure = await getPathwayStructure(db, pathway.id);
  return {
    pathway: {
      id: pathway.id,
      slug: pathway.slug,
      title: pathway.title,
      subtitle: pathway.subtitle,
      objective: pathway.objective,
      settings: pathway.settings,
      updatedAt: pathway.updatedAt,
    },
    modules: structure.modules.map(module => {
      const lessonsList = module.topics.flatMap(topic => topic.lessons);
      return {
        id: module.id,
        slug: module.slug,
        title: module.title,
        region: module.region,
        tagline: module.tagline,
        description: module.description,
        symbol: module.symbol,
        position: module.position,
        topicsCount: module.topics.length,
        lessonsCount: lessonsList.length,
        publishedLessonsCount: lessonsList.filter(
          lesson => lesson.publishedVersionId !== null,
        ).length,
        draftVersionsCount: lessonsList.reduce(
          (sum, lesson) =>
            sum + lesson.versions.filter(version => version.status === 'draft').length,
          0,
        ),
        inReviewVersionsCount: lessonsList.reduce(
          (sum, lesson) =>
            sum + lesson.versions.filter(version => version.status === 'in_review').length,
          0,
        ),
        updatedAt: module.updatedAt,
      };
    }),
  };
}

export async function getModuleWorkspace(db: Database, moduleId: string) {
  const pathway = await resolvePathway(db);
  const structure = await getPathwayStructure(db, pathway.id);
  const module = structure.modules.find(candidate => candidate.id === moduleId);
  if (!module) {
    throw notFound('Module not found');
  }
  return {
    pathway: {
      id: pathway.id,
      slug: pathway.slug,
      title: pathway.title,
      subtitle: pathway.subtitle,
      objective: pathway.objective,
      settings: pathway.settings,
      updatedAt: pathway.updatedAt,
    },
    module,
  };
}

export async function createPathway(
  db: Database,
  input: pathwayCreateInput,
  actor: Actor,
) {
  const settings: CourseSettings = courseSettingsSchema.parse(input.settings ?? {});
  const [pathway] = await db
    .insert(courses)
    .values({
      slug: input.slug,
      title: input.title,
      subtitle: input.subtitle ?? input.title,
      objective: input.objective ?? input.title,
      settings,
      createdBy: actor.id,
    })
    .returning();
  await logAudit(db, actor.id, 'pathway.created', 'pathway', pathway.id, {
    slug: pathway.slug,
  });
  return pathway;
}

// Local input type keeps the service decoupled from request-only schema details.
interface pathwayCreateInput {
  slug: string;
  title: Record<string, string>;
  subtitle?: Record<string, string>;
  objective?: Record<string, string>;
  settings?: Partial<CourseSettings>;
}

export async function createPathwayModule(
  db: Database,
  input: createModuleSchemaRef,
  actor: Actor,
) {
  const pathway = await resolvePathway(db);
  return createModule(db, pathway.id, input, actor);
}

export async function getPathwayStructure(db: Database, pathwayId: string) {
  const [pathway] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, pathwayId))
    .limit(1);
  if (!pathway) {
    throw notFound('Pathway not found');
  }
  const moduleRows = await db
    .select()
    .from(modules)
    .where(eq(modules.courseId, pathwayId))
    .orderBy(asc(modules.position), asc(modules.createdAt));
  const moduleIds = moduleRows.map(m => m.id);
  const topicRows =
    moduleIds.length > 0
      ? await db
          .select()
          .from(topics)
          .where(inArray(topics.moduleId, moduleIds))
          .orderBy(asc(topics.position), asc(topics.createdAt))
      : [];
  const topicIds = topicRows.map(t => t.id);
  const [objectiveRows, lessonRows] = await Promise.all([
    topicIds.length > 0
      ? db
          .select()
          .from(learningObjectives)
          .where(inArray(learningObjectives.topicId, topicIds))
          .orderBy(asc(learningObjectives.position))
      : Promise.resolve([]),
    topicIds.length > 0
      ? db
          .select()
          .from(lessons)
          .where(inArray(lessons.topicId, topicIds))
          .orderBy(asc(lessons.position), asc(lessons.createdAt))
      : Promise.resolve([]),
  ]);
  const lessonIds = lessonRows.map(l => l.id);
  const versionRows =
    lessonIds.length > 0
      ? await db
          .select({
            id: lessonVersions.id,
            lessonId: lessonVersions.lessonId,
            versionNumber: lessonVersions.versionNumber,
            status: lessonVersions.status,
            reviewedBy: lessonVersions.reviewedBy,
            reviewNote: lessonVersions.reviewNote,
            updatedAt: lessonVersions.updatedAt,
            publishedAt: lessonVersions.publishedAt,
          })
          .from(lessonVersions)
          .where(inArray(lessonVersions.lessonId, lessonIds))
          .orderBy(desc(lessonVersions.versionNumber))
      : [];

  return {
    pathway: {
      id: pathway.id,
      slug: pathway.slug,
      title: pathway.title,
      subtitle: pathway.subtitle,
      objective: pathway.objective,
      settings: pathway.settings,
      createdAt: pathway.createdAt,
      updatedAt: pathway.updatedAt,
    },
    modules: moduleRows.map(module => ({
      id: module.id,
      courseId: module.courseId,
      slug: module.slug,
      title: module.title,
      region: module.region,
      tagline: module.tagline,
      description: module.description,
      symbol: module.symbol,
      position: module.position,
      createdAt: module.createdAt,
      updatedAt: module.updatedAt,
      topics: topicRows
        .filter(topic => topic.moduleId === module.id)
        .map(topic => ({
          id: topic.id,
          moduleId: topic.moduleId,
          slug: topic.slug,
          parentId: topic.parentId,
          title: topic.title,
          description: topic.description,
          difficulty: topic.difficulty,
          estimatedMinutes: topic.estimatedMinutes,
          keywords: topic.keywords,
          position: topic.position,
          objectives: objectiveRows.filter(o => o.topicId === topic.id),
          lessons: lessonRows
            .filter(lesson => lesson.topicId === topic.id)
            .map(lesson => {
              const versions = versionRows.filter(v => v.lessonId === lesson.id);
              const latest = versions[0] ?? null;
              const published = versions.find(v => v.id === lesson.publishedVersionId) ?? null;
              const draft =
                versions.find(v => v.status === 'draft') ??
                versions.find(v => v.status === 'in_review') ??
                null;
              return {
                id: lesson.id,
                topicId: lesson.topicId,
                slug: lesson.slug,
                title: lesson.title,
                summary: lesson.summary,
                position: lesson.position,
                createdAt: lesson.createdAt,
                publishedVersionId: lesson.publishedVersionId,
                publishedVersionNumber: published?.versionNumber ?? null,
                latestVersionNumber: latest?.versionNumber ?? null,
                draftVersionId: draft?.id ?? null,
                versions,
              };
            }),
        })),
    })),
  };
}

export async function updatePathwayModule(
  db: Database,
  moduleId: string,
  input: {
    slug?: string;
    title?: Record<string, string>;
    region?: Record<string, string>;
    tagline?: Record<string, string>;
    description?: Record<string, string>;
    symbol?: string;
    position?: number;
  },
  actor: Actor,
) {
  const pathway = await resolvePathway(db);
  const [existing] = await db
    .select()
    .from(modules)
    .where(eq(modules.id, moduleId))
    .limit(1);
  if (!existing || existing.courseId !== pathway.id) {
    throw notFound('Module not found');
  }
  const [updated] = await db
    .update(modules)
    .set({
      slug: input.slug ?? existing.slug,
      title: input.title ?? existing.title,
      region: input.region ?? existing.region,
      tagline: input.tagline ?? existing.tagline,
      description: input.description ?? existing.description,
      symbol: input.symbol ?? existing.symbol,
      position: input.position ?? existing.position,
      updatedAt: new Date(),
    })
    .where(eq(modules.id, moduleId))
    .returning();
  await logAudit(db, actor.id, 'module.updated', 'module', moduleId, {
    pathwayId: pathway.id,
  });
  return updated;
}

export async function deletePathwayModule(
  db: Database,
  moduleId: string,
  actor: Actor,
) {
  const pathway = await resolvePathway(db);
  const [existing] = await db
    .select()
    .from(modules)
    .where(eq(modules.id, moduleId))
    .limit(1);
  if (!existing || existing.courseId !== pathway.id) {
    throw notFound('Module not found');
  }
  await db.delete(modules).where(eq(modules.id, moduleId));
  await logAudit(db, actor.id, 'module.deleted', 'module', moduleId, {
    pathwayId: pathway.id,
    slug: existing.slug,
  });
  return { deleted: true };
}

export async function createModule(
  db: Database,
  pathwayId: string,
  input: createModuleSchemaRef,
  actor: Actor,
) {
  const [pathway] = await db.select().from(courses).where(eq(courses.id, pathwayId)).limit(1);
  if (!pathway) {
    throw notFound('Pathway not found');
  }
  const [module] = await db
    .insert(modules)
    .values({
      courseId: pathwayId,
      slug: input.slug,
      title: input.title,
      region: input.region,
      tagline: input.tagline,
      description: input.description,
      symbol: input.symbol,
      position: input.position,
    })
    .returning();
  await logAudit(db, actor.id, 'module.created', 'module', module.id, {
    pathwayId,
  });
  return module;
}

interface createModuleSchemaRef {
  slug: string;
  title: Record<string, string>;
  region: Record<string, string>;
  tagline: Record<string, string>;
  description: Record<string, string>;
  symbol: string;
  position: number;
}

export async function createTopic(
  db: Database,
  moduleId: string,
  input: {
    slug: string;
    parentId?: string | null;
    title: Record<string, string>;
    description: Record<string, string>;
    difficulty?: 'beginner' | 'intermediate' | 'advanced';
    estimatedMinutes?: number;
    keywords?: string[];
    position?: number;
  },
  actor: Actor,
) {
  const [module] = await db.select().from(modules).where(eq(modules.id, moduleId)).limit(1);
  if (!module) {
    throw notFound('Module not found');
  }
  const [topic] = await db
    .insert(topics)
    .values({
      moduleId,
      parentId: input.parentId ?? null,
      slug: input.slug,
      title: input.title,
      description: input.description,
      difficulty: input.difficulty ?? 'beginner',
      estimatedMinutes: input.estimatedMinutes ?? 10,
      keywords: input.keywords ?? [],
      position: input.position ?? 0,
    })
    .returning();
  await logAudit(db, actor.id, 'topic.created', 'topic', topic.id, { moduleId });
  return topic;
}

export async function updateTopic(
  db: Database,
  topicId: string,
  input: Partial<{
    slug: string;
    parentId: string | null;
    title: Record<string, string>;
    description: Record<string, string>;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    estimatedMinutes: number;
    keywords: string[];
    position: number;
  }>,
  actor: Actor,
) {
  const [existing] = await db.select().from(topics).where(eq(topics.id, topicId)).limit(1);
  if (!existing) {
    throw notFound('Topic not found');
  }
  const [updated] = await db
    .update(topics)
    .set({
      slug: input.slug ?? existing.slug,
      parentId: input.parentId === undefined ? existing.parentId : input.parentId,
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      difficulty: input.difficulty ?? existing.difficulty,
      estimatedMinutes: input.estimatedMinutes ?? existing.estimatedMinutes,
      keywords: input.keywords ?? existing.keywords,
      position: input.position ?? existing.position,
      updatedAt: new Date(),
    })
    .where(eq(topics.id, topicId))
    .returning();
  await logAudit(db, actor.id, 'topic.updated', 'topic', topicId);
  return updated;
}

export async function createObjective(
  db: Database,
  topicId: string,
  input: {
    conceptId?: string | null;
    statement: Record<string, string>;
    cognitiveLevel?: string;
    position?: number;
  },
  actor: Actor,
) {
  const [topic] = await db.select().from(topics).where(eq(topics.id, topicId)).limit(1);
  if (!topic) {
    throw notFound('Topic not found');
  }
  const [objective] = await db
    .insert(learningObjectives)
    .values({
      topicId,
      conceptId: input.conceptId ?? null,
      statement: input.statement,
      cognitiveLevel: input.cognitiveLevel ?? 'understand',
      position: input.position ?? 0,
    })
    .returning();
  await logAudit(db, actor.id, 'objective.created', 'learning_objective', objective.id, {
    topicId,
  });
  return objective;
}

export async function createLesson(
  db: Database,
  topicId: string,
  input: {
    slug: string;
    title: Record<string, string>;
    position?: number;
    summary?: Record<string, string>;
  },
  actor: Actor,
) {
  const [topic] = await db.select().from(topics).where(eq(topics.id, topicId)).limit(1);
  if (!topic) {
    throw notFound('Topic not found');
  }
  const [lesson] = await db
    .insert(lessons)
    .values({
      topicId,
      slug: input.slug,
      title: input.title,
      summary: input.summary ?? input.title,
      position: input.position ?? 0,
    })
    .returning();
  const [version] = await db
    .insert(lessonVersions)
    .values({
      lessonId: lesson.id,
      versionNumber: 1,
      status: 'draft',
      settings: DEFAULT_LESSON_SETTINGS,
      createdBy: actor.id,
    })
    .returning();
  await logAudit(db, actor.id, 'lesson.created', 'lesson', lesson.id, {
    topicId,
    versionId: version.id,
  });
  return { lesson, version };
}

// ---------------------------------------------------------------------------
// Concepts, content library, assets
// ---------------------------------------------------------------------------

export async function listConcepts(db: Database) {
  const conceptRows = await db.select().from(concepts).orderBy(asc(concepts.slug));
  const prerequisiteRows = await db.select().from(conceptPrerequisites);
  return conceptRows.map(concept => ({
    ...concept,
    prerequisites: prerequisiteRows
      .filter(row => row.conceptId === concept.id)
      .map(row => ({
        prerequisiteConceptId: row.prerequisiteConceptId,
        minMastery: row.minMastery,
        isHard: row.isHard,
      })),
  }));
}

export async function createConcept(
  db: Database,
  input: {
    slug: string;
    title: Record<string, string>;
    description?: Record<string, string>;
    tags?: string[];
  },
  actor: Actor,
) {
  const [concept] = await db
    .insert(concepts)
    .values({
      slug: input.slug,
      title: input.title,
      description: input.description ?? null,
      tags: input.tags ?? [],
    })
    .returning();
  await logAudit(db, actor.id, 'concept.created', 'concept', concept.id, {
    slug: concept.slug,
  });
  return concept;
}

export async function addPrerequisite(
  db: Database,
  conceptId: string,
  input: { prerequisiteConceptId: string; minMastery?: number; isHard?: boolean },
  actor: Actor,
) {
  if (conceptId === input.prerequisiteConceptId) {
    throw badRequest('SELF_PREREQUISITE', 'A concept cannot be its own prerequisite');
  }
  const ids = [conceptId, input.prerequisiteConceptId];
  const found = await db
    .select({ id: concepts.id })
    .from(concepts)
    .where(inArray(concepts.id, ids));
  if (found.length !== 2) {
    throw notFound('Concept or prerequisite concept not found');
  }
  // Reject cycles by walking the existing prerequisite graph from the proposed prerequisite.
  const allEdges = await db.select().from(conceptPrerequisites);
  const stack = [input.prerequisiteConceptId];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === conceptId) {
      throw unprocessable(
        'PREREQUISITE_CYCLE',
        'Adding this prerequisite would create a cycle',
      );
    }
    if (seen.has(current)) {
      continue;
    }
    seen.add(current);
    for (const edge of allEdges) {
      if (edge.conceptId === current) {
        stack.push(edge.prerequisiteConceptId);
      }
    }
  }
  const [row] = await db
    .insert(conceptPrerequisites)
    .values({
      conceptId,
      prerequisiteConceptId: input.prerequisiteConceptId,
      minMastery: input.minMastery ?? 0.6,
      isHard: input.isHard ?? false,
    })
    .onConflictDoUpdate({
      target: [conceptPrerequisites.conceptId, conceptPrerequisites.prerequisiteConceptId],
      set: {
        minMastery: input.minMastery ?? 0.6,
        isHard: input.isHard ?? false,
      },
    })
    .returning();
  await logAudit(db, actor.id, 'concept.prerequisite_added', 'concept', conceptId, {
    prerequisiteConceptId: input.prerequisiteConceptId,
  });
  return row;
}

export async function listContentItems(db: Database) {
  return db.select().from(contentItems).orderBy(desc(contentItems.updatedAt));
}

export async function createContentItem(
  db: Database,
  input: {
    slug: string;
    kind: 'term' | 'definition' | 'example' | 'rule' | 'sentence';
    data: Record<string, unknown>;
  },
  actor: Actor,
) {
  const [item] = await db
    .insert(contentItems)
    .values({
      slug: input.slug,
      kind: input.kind,
      data: input.data,
      createdBy: actor.id,
    })
    .returning();
  await logAudit(db, actor.id, 'content_item.created', 'content_item', item.id, {
    slug: item.slug,
    kind: item.kind,
  });
  return item;
}

export async function listAssets(db: Database) {
  const rows = await db.select().from(assets).orderBy(desc(assets.createdAt));
  return rows.map(asset => ({
    ...asset,
    url: `${config.publicBaseUrl.replace(/\/$/, '')}/uploads/${asset.storageKey}`,
  }));
}

export async function createAsset(
  db: Database,
  input: {
    filename: string;
    mimeType: string;
    kind: 'audio' | 'image' | 'diagram' | 'document';
    dataBase64: string;
    alt?: Record<string, string>;
    caption?: Record<string, string>;
    metadata?: Record<string, unknown>;
  },
  actor: Actor,
) {
  const base64 = input.dataBase64.replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length === 0) {
    throw badRequest('EMPTY_ASSET', 'Asset data must not be empty');
  }
  if (buffer.length > 25 * 1024 * 1024) {
    throw badRequest('ASSET_TOO_LARGE', 'Assets must be smaller than 25 MB');
  }
  const safeExt = path
    .extname(input.filename)
    .toLowerCase()
    .replace(/[^.a-z0-9]/g, '')
    .slice(0, 12);
  const storageKey = `${randomUUID()}${safeExt}`;
  const directory = path.resolve(process.cwd(), config.uploadsDir);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, storageKey), buffer);
  const [asset] = await db
    .insert(assets)
    .values({
      filename: input.filename,
      mimeType: input.mimeType,
      kind: input.kind,
      sizeBytes: buffer.length,
      storageKey,
      alt: input.alt ?? null,
      caption: input.caption ?? null,
      metadata: input.metadata ?? {},
    })
    .returning();
  await logAudit(db, actor.id, 'asset.uploaded', 'asset', asset.id, {
    filename: asset.filename,
    kind: asset.kind,
  });
  return {
    ...asset,
    url: `${config.publicBaseUrl.replace(/\/$/, '')}/uploads/${asset.storageKey}`,
  };
}

// ---------------------------------------------------------------------------
// Versioning, validation and workflow
// ---------------------------------------------------------------------------

export async function getVersionDetail(db: Database, versionId: string) {
  const bundle = await loadLessonVersionBundle(db, versionId);
  if (!bundle) {
    throw notFound('Lesson version not found');
  }
  const definition = await loadDefinition(db, versionId);
  const validation = validateLessonVersionDefinition(definition, {
    requireReviewForAi: bundle.version.status !== 'draft',
  });
  const alternativeRows = await listAlternativesForVersion(db, versionId);
  const versions = await db
    .select({
      id: lessonVersions.id,
      versionNumber: lessonVersions.versionNumber,
      status: lessonVersions.status,
      updatedAt: lessonVersions.updatedAt,
      publishedAt: lessonVersions.publishedAt,
    })
    .from(lessonVersions)
    .where(eq(lessonVersions.lessonId, bundle.version.lessonId))
    .orderBy(desc(lessonVersions.versionNumber));

  return {
    version: {
      id: bundle.version.id,
      lessonId: bundle.version.lessonId,
      versionNumber: bundle.version.versionNumber,
      status: bundle.version.status,
      reviewedBy: bundle.version.reviewedBy,
      reviewNote: bundle.version.reviewNote,
      publishedAt: bundle.version.publishedAt,
      createdAt: bundle.version.createdAt,
      updatedAt: bundle.version.updatedAt,
      settings: bundle.version.settings,
    },
    lesson: {
      id: bundle.lesson.id,
      slug: bundle.lesson.slug,
      title: bundle.lesson.title,
      summary: bundle.lesson.summary,
      publishedVersionId: bundle.lesson.publishedVersionId,
      topicId: bundle.topic.id,
      moduleId: bundle.module.id,
      pathwayId: bundle.course.id,
    },
    context: {
      pathwayTitle: bundle.course.title,
      moduleTitle: bundle.module.title,
      topicTitle: bundle.topic.title,
      pathwaySettings: bundle.course.settings,
    },
    definition,
    validation,
    alternatives: alternativeRows,
    versions,
  };
}

export async function listAlternativesForVersion(db: Database, versionId: string) {
  const rows = await db
    .select({
      sourceActivityId: activityAlternatives.sourceActivityId,
      targetActivityId: activityAlternatives.targetActivityId,
      kind: activityAlternatives.kind,
      conceptId: activityAlternatives.conceptId,
      targetNodeId: activities.nodeId,
    })
    .from(activityAlternatives)
    .innerJoin(activities, eq(activities.id, activityAlternatives.targetActivityId))
    .where(eq(activities.lessonVersionId, versionId));
  return rows;
}

export async function createVersion(
  db: Database,
  lessonId: string,
  cloneFromVersionId: string | undefined,
  actor: Actor,
) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
  if (!lesson) {
    throw notFound('Lesson not found');
  }
  const [maxRow] = await db
    .select({ max: sql<number>`coalesce(max(${lessonVersions.versionNumber}), 0)` })
    .from(lessonVersions)
    .where(eq(lessonVersions.lessonId, lessonId));
  const nextNumber = Number(maxRow?.max ?? 0) + 1;

  let baseSettings = DEFAULT_LESSON_SETTINGS;
  if (cloneFromVersionId) {
    const sourceBundle = await loadLessonVersionBundle(db, cloneFromVersionId);
    if (!sourceBundle || sourceBundle.version.lessonId !== lessonId) {
      throw notFound('Source version not found for this lesson');
    }
    baseSettings = sourceBundle.version.settings;
  }

  const [version] = await db
    .insert(lessonVersions)
    .values({
      lessonId,
      versionNumber: nextNumber,
      status: 'draft',
      settings: baseSettings,
      createdBy: actor.id,
    })
    .returning();

  if (cloneFromVersionId) {
    const sourceDefinition = await loadDefinition(db, cloneFromVersionId);
    const cloned = await cloneDefinitionIntoSchema(sourceDefinition);
    await saveDefinition(db, version.id, cloned);
  }
  await logAudit(db, actor.id, 'lesson_version.created', 'lesson_version', version.id, {
    lessonId,
    versionNumber: nextNumber,
    clonedFrom: cloneFromVersionId ?? null,
  });
  return getVersionDetail(db, version.id);
}

export async function saveVersionDefinition(
  db: Database,
  versionId: string,
  rawDefinition: unknown,
  actor: Actor,
) {
  const bundle = await loadLessonVersionBundle(db, versionId);
  if (!bundle) {
    throw notFound('Lesson version not found');
  }
  if (!isEditableStatus(bundle.version.status)) {
    throw conflict(
      `Version is ${bundle.version.status} and immutable. Create a new draft version to edit.`,
      'VERSION_IMMUTABLE',
    );
  }
  const parsed = lessonVersionDefinitionSchema.safeParse(rawDefinition);
  if (!parsed.success) {
    throw unprocessable('INVALID_DEFINITION', 'Definition does not match schema', parsed.error.issues);
  }
  const saved = await saveDefinition(db, versionId, parsed.data);
  await logAudit(db, actor.id, 'lesson_version.saved', 'lesson_version', versionId, {
    nodes: saved.nodes.length,
    activities: saved.activities.length,
  });
  return getVersionDetail(db, versionId);
}

export async function validateVersion(
  db: Database,
  versionId: string,
  body: unknown,
) {
  const bundle = await loadLessonVersionBundle(db, versionId);
  if (!bundle) {
    throw notFound('Lesson version not found');
  }
  const parsed = validateLessonVersionRequestSchema.safeParse(body ?? {});
  if (!parsed.success) {
    throw badRequest('INVALID_REQUEST', parsed.error.message);
  }
  const definition = parsed.data.definition ?? (await loadDefinition(db, versionId));
  const validation = validateLessonVersionDefinition(definition);
  return {
    validation,
    counts: {
      sections: definition.sections.length,
      nodes: definition.nodes.length,
      activities: definition.activities.length,
      transitions: definition.transitions.length,
    },
  };
}

export async function submitForReview(
  db: Database,
  versionId: string,
  note: string | undefined,
  actor: Actor,
) {
  const bundle = await loadLessonVersionBundle(db, versionId);
  if (!bundle) {
    throw notFound('Lesson version not found');
  }
  if (bundle.version.status !== 'draft') {
    throw conflict(
      `Only draft versions can be submitted for review (current: ${bundle.version.status})`,
      'INVALID_WORKFLOW_STATE',
    );
  }
  const definition = await loadDefinition(db, versionId);
  const validation = validateLessonVersionDefinition(definition, {
    requireReviewForAi: true,
  });
  if (validation.errors.length > 0) {
    throw unprocessable(
      'VALIDATION_FAILED',
      'Fix validation errors before submitting for review',
      validation,
    );
  }
  const [updated] = await db
    .update(lessonVersions)
    .set({
      status: 'in_review',
      reviewNote: note ?? null,
      updatedAt: new Date(),
    })
    .where(eq(lessonVersions.id, versionId))
    .returning();
  await logAudit(db, actor.id, 'lesson_version.submitted', 'lesson_version', versionId, {
    note: note ?? null,
    warnings: validation.warnings.length,
  });
  return getVersionDetail(db, updated.id);
}

export async function reviewVersion(
  db: Database,
  versionId: string,
  input: { decision: 'approve' | 'request_changes'; note?: string },
  actor: Actor,
) {
  const bundle = await loadLessonVersionBundle(db, versionId);
  if (!bundle) {
    throw notFound('Lesson version not found');
  }
  if (bundle.version.status !== 'in_review') {
    throw conflict(
      `Only versions in review can be reviewed (current: ${bundle.version.status})`,
      'INVALID_WORKFLOW_STATE',
    );
  }
  if (input.decision === 'request_changes') {
    const [updated] = await db
      .update(lessonVersions)
      .set({
        status: 'draft',
        reviewNote: input.note ?? null,
        reviewedBy: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(lessonVersions.id, versionId))
      .returning();
    await logAudit(db, actor.id, 'lesson_version.changes_requested', 'lesson_version', versionId, {
      note: input.note ?? null,
    });
    return getVersionDetail(db, updated.id);
  }
  const [updated] = await db
    .update(lessonVersions)
    .set({
      reviewedBy: actor.id,
      reviewNote: input.note ?? bundle.version.reviewNote,
      updatedAt: new Date(),
    })
    .where(eq(lessonVersions.id, versionId))
    .returning();
  await logAudit(db, actor.id, 'lesson_version.approved', 'lesson_version', versionId, {
    note: input.note ?? null,
  });
  return getVersionDetail(db, updated.id);
}

export async function publishVersion(
  db: Database,
  versionId: string,
  note: string | undefined,
  actor: Actor,
) {
  const bundle = await loadLessonVersionBundle(db, versionId);
  if (!bundle) {
    throw notFound('Lesson version not found');
  }
  if (bundle.version.status !== 'in_review') {
    throw conflict(
      `Only versions in review can be published (current: ${bundle.version.status})`,
      'INVALID_WORKFLOW_STATE',
    );
  }
  if (!bundle.version.reviewedBy) {
    throw unprocessable(
      'REVIEW_REQUIRED',
      'A reviewer must approve this version before it can be published',
    );
  }
  const definition = await loadDefinition(db, versionId);
  const validation = validateLessonVersionDefinition(definition, {
    requireReviewForAi: true,
  });
  if (validation.errors.length > 0) {
    throw unprocessable(
      'VALIDATION_FAILED',
      'Fix validation errors before publishing',
      validation,
    );
  }
  const hasAiDraft = definition.activities.some(activity => activity.origin === 'ai_draft');
  const reviewNote = note ?? bundle.version.reviewNote ?? '';
  if (hasAiDraft && bundle.course.settings.aiReviewRequired && reviewNote.trim().length === 0) {
    throw unprocessable(
      'AI_REVIEW_NOTE_REQUIRED',
      'This version contains AI-drafted activities. Add a human review note before publishing.',
    );
  }

  const snapshot = await compileLessonVersion(db, versionId);
  if (!snapshot) {
    throw notFound('Unable to compile lesson snapshot');
  }

  const now = new Date();
  await db.transaction(async tx => {
    // Archive the previously published version (if any).
    await tx
      .update(lessonVersions)
      .set({ status: 'archived', updatedAt: now })
      .where(
        and(
          eq(lessonVersions.lessonId, bundle.version.lessonId),
          eq(lessonVersions.status, 'published'),
          ne(lessonVersions.id, versionId),
        ),
      );
    await tx
      .update(lessonVersions)
      .set({
        status: 'published',
        compiledSnapshot: snapshot,
        publishedAt: now,
        reviewNote: reviewNote || bundle.version.reviewNote,
        updatedAt: now,
      })
      .where(eq(lessonVersions.id, versionId));
    await tx
      .update(lessons)
      .set({ publishedVersionId: versionId, updatedAt: now })
      .where(eq(lessons.id, bundle.version.lessonId));
  });

  await logAudit(db, actor.id, 'lesson_version.published', 'lesson_version', versionId, {
    lessonId: bundle.version.lessonId,
    versionNumber: bundle.version.versionNumber,
    activities: snapshot.activities.length,
    assets: snapshot.assets.length,
    hasAiDraft,
  });

  return getVersionDetail(db, versionId);
}

export async function listLessonVersions(db: Database, lessonId: string) {
  return db
    .select({
      id: lessonVersions.id,
      lessonId: lessonVersions.lessonId,
      versionNumber: lessonVersions.versionNumber,
      status: lessonVersions.status,
      reviewNote: lessonVersions.reviewNote,
      reviewedBy: lessonVersions.reviewedBy,
      createdAt: lessonVersions.createdAt,
      updatedAt: lessonVersions.updatedAt,
      publishedAt: lessonVersions.publishedAt,
    })
    .from(lessonVersions)
    .where(eq(lessonVersions.lessonId, lessonId))
    .orderBy(desc(lessonVersions.versionNumber));
}

export async function addActivityAlternative(
  db: Database,
  sourceActivityId: string,
  input: {
    alternativeActivityId: string;
    kind:
      | 'simpler_activity'
      | 'alternative_explanation'
      | 'extra_example'
      | 'harder_activity';
  },
  conceptId: string | null,
  actor: Actor,
) {
  if (sourceActivityId === input.alternativeActivityId) {
    throw badRequest('SELF_ALTERNATIVE', 'An activity cannot be its own alternative');
  }
  const rows = await db
    .select()
    .from(activities)
    .where(inArray(activities.id, [sourceActivityId, input.alternativeActivityId]));
  if (rows.length !== 2) {
    throw notFound('Source or alternative activity not found');
  }
  const [source, target] = [
    rows.find(r => r.id === sourceActivityId)!,
    rows.find(r => r.id === input.alternativeActivityId)!,
  ];
  if (source.lessonVersionId !== target.lessonVersionId) {
    throw badRequest(
      'CROSS_VERSION_ALTERNATIVE',
      'Alternatives must belong to the same lesson version',
    );
  }
  const [row] = await db
    .insert(activityAlternatives)
    .values({
      sourceActivityId,
      targetActivityId: input.alternativeActivityId,
      kind: input.kind,
      conceptId,
    })
    .onConflictDoNothing()
    .returning();
  await logAudit(db, actor.id, 'activity.alternative_added', 'activity', sourceActivityId, {
    targetActivityId: input.alternativeActivityId,
    kind: input.kind,
  });
  return (
    row ?? {
      sourceActivityId,
      targetActivityId: input.alternativeActivityId,
      kind: input.kind,
      conceptId,
    }
  );
}

export async function removeActivityAlternative(
  db: Database,
  sourceActivityId: string,
  targetActivityId: string,
  kind:
    | 'simpler_activity'
    | 'alternative_explanation'
    | 'extra_example'
    | 'harder_activity',
  actor: Actor,
) {
  await db
    .delete(activityAlternatives)
    .where(
      and(
        eq(activityAlternatives.sourceActivityId, sourceActivityId),
        eq(activityAlternatives.targetActivityId, targetActivityId),
        eq(activityAlternatives.kind, kind),
      ),
    );
  await logAudit(db, actor.id, 'activity.alternative_removed', 'activity', sourceActivityId, {
    targetActivityId,
    kind,
  });
  return { removed: true };
}

// ---------------------------------------------------------------------------
// Admin dashboard / analytics / audit
// ---------------------------------------------------------------------------

export async function getAdminOverview(db: Database) {
  const [[moduleCount], [lessonCount], [publishedCount], [inReviewCount], [learnerCount], [attemptCount]] =
    await Promise.all([
      db.select({ value: count() }).from(modules),
      db.select({ value: count() }).from(lessons),
      db
        .select({ value: count() })
        .from(lessonVersions)
        .where(eq(lessonVersions.status, 'published')),
      db
        .select({ value: count() })
        .from(lessonVersions)
        .where(eq(lessonVersions.status, 'in_review')),
      db.select({ value: count() }).from(adminUsers),
      db.select({ value: count() }).from(auditLogs),
    ]);
  const recentAudit = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
      actorEmail: adminUsers.email,
      actorName: adminUsers.displayName,
    })
    .from(auditLogs)
    .leftJoin(adminUsers, eq(adminUsers.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(15);
  return {
    counts: {
      modules: Number(moduleCount?.value ?? 0),
      lessons: Number(lessonCount?.value ?? 0),
      publishedVersions: Number(publishedCount?.value ?? 0),
      inReviewVersions: Number(inReviewCount?.value ?? 0),
      staffAccounts: Number(learnerCount?.value ?? 0),
      auditEvents: Number(attemptCount?.value ?? 0),
    },
    recentAudit,
  };
}

export async function listAuditLogs(db: Database, limit = 50) {
  return db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
      actorEmail: adminUsers.email,
      actorName: adminUsers.displayName,
    })
    .from(auditLogs)
    .leftJoin(adminUsers, eq(adminUsers.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

export async function getLessonAnalyticsForAdmin(db: Database, lessonId: string) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
  if (!lesson) {
    throw notFound('Lesson not found');
  }
  return getLessonAnalytics(db, lessonId);
}

export { DEFAULT_COURSE_SETTINGS, DEFAULT_LESSON_SETTINGS };

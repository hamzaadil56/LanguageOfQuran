import { asc, eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { courses, modules } from '../../db/schema';
import { notFound } from '../../lib/errors';

export const PATHWAY_METADATA = {
  slug: 'language-of-quran',
  title: { ur: 'زبانِ قرآن', en: 'Language of Quran' },
  subtitle: { ur: 'قرآن سمجھنے کا سفر', en: 'A journey to understanding the Quran' },
  objective: { ur: 'قرآن کی زبان سمجھیں', en: 'Understand the language of the Quran' },
};

export async function resolvePathway(db: Database) {
  const [pathway] = await db
    .select()
    .from(courses)
    .orderBy(asc(courses.createdAt))
    .limit(1);
  if (!pathway) {
    throw notFound('Pathway not found');
  }
  return pathway;
}

export async function backfillPathway(db: Database): Promise<void> {
  await db.transaction(async tx => {
    const courseRows = await tx
      .select()
      .from(courses)
      .orderBy(asc(courses.createdAt));
    if (courseRows.length === 0) {
      return;
    }

    const root =
      courseRows.find(course => course.slug === PATHWAY_METADATA.slug) ?? courseRows[0];
    const otherCourses = courseRows.filter(course => course.id !== root.id);
    const existingModules = await tx
      .select({ slug: modules.slug })
      .from(modules)
      .where(eq(modules.courseId, root.id));
    const usedSlugs = new Set(existingModules.map(module => module.slug));
    const now = new Date();

    for (const other of otherCourses) {
      const otherModules = await tx
        .select()
        .from(modules)
        .where(eq(modules.courseId, other.id))
        .orderBy(asc(modules.createdAt));
      for (const module of otherModules) {
        let nextSlug = module.slug;
        if (usedSlugs.has(nextSlug)) {
          nextSlug = `${module.slug}-${other.slug}`;
          let suffix = 2;
          while (usedSlugs.has(nextSlug)) {
            nextSlug = `${module.slug}-${other.slug}-${suffix}`;
            suffix += 1;
          }
        }
        usedSlugs.add(nextSlug);
        await tx
          .update(modules)
          .set({
            courseId: root.id,
            slug: nextSlug,
            updatedAt: now,
          })
          .where(eq(modules.id, module.id));
      }
    }

    await tx
      .update(courses)
      .set({
        slug: PATHWAY_METADATA.slug,
        title: PATHWAY_METADATA.title,
        subtitle: PATHWAY_METADATA.subtitle,
        objective: PATHWAY_METADATA.objective,
        updatedAt: now,
      })
      .where(eq(courses.id, root.id));

    for (const other of otherCourses) {
      await tx.delete(courses).where(eq(courses.id, other.id));
    }
  });
}

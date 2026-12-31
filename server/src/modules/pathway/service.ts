import { asc } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { courses } from '../../db/schema';
import { notFound } from '../../lib/errors';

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

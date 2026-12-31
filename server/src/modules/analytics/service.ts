import { sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { resolvePathway } from '../pathway/service';

async function queryRows<T>(db: Database, query: SQL): Promise<T[]> {
  const result = await db.execute(query);
  return ((result as unknown as { rows?: T[] }).rows ?? []) as T[];
}

export interface ActivityAnalyticsRow {
  activityId: string;
  activityType: string | null;
  prompt: unknown;
  key: string | null;
  difficulty: number | null;
  attempts: number;
  sessions: number;
  learners: number;
  accuracy: number;
  avgResponseMs: number;
  avgAttempts: number;
  hints: number;
}

export interface LessonAnalytics {
  lessonId: string;
  sessions: {
    started: number;
    completed: number;
    active: number;
    staleActive: number;
    abandoned: number;
    completionRate: number;
    avgScore: number;
  };
  activities: ActivityAnalyticsRow[];
  concepts: Array<{
    conceptId: string;
    conceptTitle: Record<string, string>;
    avgMastery: number;
    masteredLearners: number;
    learners: number;
    avgEvidence: number;
  }>;
  adaptiveDecisions: Array<{
    action: string;
    reasonCode: string;
    count: number;
  }>;
}

export async function getLessonAnalytics(
  db: Database,
  lessonId: string,
): Promise<LessonAnalytics> {
  const [sessionStats] = await queryRows<{
    started: number;
    completed: number;
    active: number;
    stale_active: number;
    abandoned: number;
    avg_score: number;
  }>(
    db,
    sql`
      SELECT
        count(*)::int AS started,
        count(*) FILTER (WHERE status = 'completed')::int AS completed,
        count(*) FILTER (WHERE status = 'active')::int AS active,
        count(*) FILTER (
          WHERE status = 'active' AND updated_at < now() - interval '24 hours'
        )::int AS stale_active,
        count(*) FILTER (WHERE status = 'abandoned')::int AS abandoned,
        coalesce(
          avg(
            CASE WHEN status = 'completed'
              THEN (state -> 'result' ->> 'percentage')::numeric
            END
          ),
          0
        )::float AS avg_score
      FROM learning_sessions
      WHERE lesson_id = ${lessonId} AND is_preview = false
    `,
  );

  const activityRows = await queryRows<{
    activity_id: string;
    attempts: number;
    sessions: number;
    learners: number;
    accuracy: number;
    avg_response_ms: number;
    avg_attempts: number;
    hints: number;
  }>(
    db,
    sql`
      SELECT
        a.activity_id,
        count(*)::int AS attempts,
        count(DISTINCT a.session_id)::int AS sessions,
        count(DISTINCT s.learner_id)::int AS learners,
        avg(CASE WHEN a.is_correct THEN 1.0 ELSE 0.0 END)::float AS accuracy,
        coalesce(avg(a.response_time_ms), 0)::float AS avg_response_ms,
        coalesce(avg(a.attempt_number), 0)::float AS avg_attempts,
        coalesce(sum(a.hint_count), 0)::int AS hints
      FROM activity_attempts a
      JOIN learning_sessions s ON s.id = a.session_id
      WHERE s.lesson_id = ${lessonId} AND s.is_preview = false
      GROUP BY a.activity_id
      ORDER BY attempts DESC
    `,
  );

  const labelRows = await queryRows<{
    id: string;
    key: string;
    activity_type: string;
    prompt: Record<string, string>;
    difficulty: number;
  }>(
    db,
    sql`
      SELECT DISTINCT ON (act.id)
        act.id, act.key, act.activity_type, act.prompt, act.difficulty
      FROM activities act
      JOIN lesson_versions lv ON lv.id = act.lesson_version_id
      WHERE lv.lesson_id = ${lessonId}
      ORDER BY act.id, lv.version_number DESC
    `,
  );
  const labels = new Map(labelRows.map(row => [row.id, row]));

  const conceptRows = await queryRows<{
    concept_id: string;
    concept_title: Record<string, string>;
    avg_mastery: number;
    mastered_learners: number;
    learners: number;
    avg_evidence: number;
  }>(
    db,
    sql`
      SELECT
        cm.concept_id,
        c.title AS concept_title,
        avg(cm.mastery_score)::float AS avg_mastery,
        count(*) FILTER (WHERE cm.mastery_level = 'mastered')::int AS mastered_learners,
        count(*)::int AS learners,
        coalesce(avg(cm.evidence_count), 0)::float AS avg_evidence
      FROM concept_mastery cm
      JOIN concepts c ON c.id = cm.concept_id
      WHERE cm.learner_id IN (
        SELECT DISTINCT learner_id
        FROM learning_sessions
        WHERE lesson_id = ${lessonId} AND is_preview = false
      )
      GROUP BY cm.concept_id, c.title
      ORDER BY avg_mastery ASC
    `,
  );

  const adaptiveRows = await queryRows<{
    action: string;
    reason_code: string;
    count: number;
  }>(
    db,
    sql`
      SELECT ad.action, ad.reason_code, count(*)::int AS count
      FROM adaptive_decisions ad
      JOIN learning_sessions s ON s.id = ad.session_id
      WHERE s.lesson_id = ${lessonId} AND s.is_preview = false
      GROUP BY ad.action, ad.reason_code
      ORDER BY count DESC
    `,
  );

  const started = sessionStats?.started ?? 0;
  const completed = sessionStats?.completed ?? 0;

  return {
    lessonId,
    sessions: {
      started,
      completed,
      active: sessionStats?.active ?? 0,
      staleActive: sessionStats?.stale_active ?? 0,
      abandoned: sessionStats?.abandoned ?? 0,
      completionRate: started === 0 ? 0 : completed / started,
      avgScore: sessionStats?.avg_score ?? 0,
    },
    activities: activityRows.map(row => {
      const label = labels.get(row.activity_id);
      return {
        activityId: row.activity_id,
        activityType: label?.activity_type ?? null,
        prompt: label?.prompt ?? null,
        key: label?.key ?? null,
        difficulty: label?.difficulty ?? null,
        attempts: row.attempts,
        sessions: row.sessions,
        learners: row.learners,
        accuracy: row.accuracy,
        avgResponseMs: row.avg_response_ms,
        avgAttempts: row.avg_attempts,
        hints: row.hints,
      };
    }),
    concepts: conceptRows.map(row => ({
      conceptId: row.concept_id,
      conceptTitle: row.concept_title,
      avgMastery: row.avg_mastery,
      masteredLearners: row.mastered_learners,
      learners: row.learners,
      avgEvidence: row.avg_evidence,
    })),
    adaptiveDecisions: adaptiveRows.map(row => ({
      action: row.action,
      reasonCode: row.reason_code,
      count: row.count,
    })),
  };
}

export async function getPathwayAnalytics(db: Database) {
  const pathway = await resolvePathway(db);
  const pathwayId = pathway.id;
  const lessonRows = await queryRows<{
    lesson_id: string;
    title: Record<string, string>;
    sessions: number;
    completions: number;
    avg_score: number;
  }>(
    db,
    sql`
      SELECT
        l.id AS lesson_id,
        l.title,
        count(s.id)::int AS sessions,
        count(s.id) FILTER (WHERE s.status = 'completed')::int AS completions,
        coalesce(
          avg(
            CASE WHEN s.status = 'completed'
              THEN (s.state -> 'result' ->> 'percentage')::numeric
            END
          ),
          0
        )::float AS avg_score
      FROM lessons l
      JOIN topics t ON t.id = l.topic_id
      JOIN modules m ON m.id = t.module_id
      LEFT JOIN learning_sessions s
        ON s.lesson_id = l.id AND s.is_preview = false
      WHERE m.course_id = ${pathwayId}
      GROUP BY l.id, l.title, m.position, t.position, l.position
      ORDER BY m.position, t.position, l.position
    `,
  );

  const difficultConcepts = await queryRows<{
    concept_id: string;
    title: Record<string, string>;
    avg_mastery: number;
    learners: number;
  }>(
    db,
    sql`
      SELECT
        c.id AS concept_id,
        c.title,
        avg(cm.mastery_score)::float AS avg_mastery,
        count(*)::int AS learners
      FROM concept_mastery cm
      JOIN concepts c ON c.id = cm.concept_id
      WHERE cm.learner_id IN (
        SELECT DISTINCT s.learner_id
        FROM learning_sessions s
        JOIN lessons l ON l.id = s.lesson_id
        JOIN topics t ON t.id = l.topic_id
        JOIN modules m ON m.id = t.module_id
        WHERE m.course_id = ${pathwayId} AND s.is_preview = false
      )
      GROUP BY c.id, c.title
      HAVING avg(cm.mastery_score) < 0.65
      ORDER BY avg_mastery ASC
      LIMIT 10
    `,
  );

  const adaptiveRows = await queryRows<{
    action: string;
    reason_code: string;
    count: number;
  }>(
    db,
    sql`
      SELECT ad.action, ad.reason_code, count(*)::int AS count
      FROM adaptive_decisions ad
      JOIN learning_sessions s ON s.id = ad.session_id
      JOIN lessons l ON l.id = s.lesson_id
      JOIN topics t ON t.id = l.topic_id
      JOIN modules m ON m.id = t.module_id
      WHERE m.course_id = ${pathwayId} AND s.is_preview = false
      GROUP BY ad.action, ad.reason_code
      ORDER BY count DESC
    `,
  );

  return {
    pathwayId,
    pathwayTitle: pathway.title,
    lessons: lessonRows.map(row => ({
      lessonId: row.lesson_id,
      title: row.title,
      sessions: row.sessions,
      completions: row.completions,
      completionRate: row.sessions === 0 ? 0 : row.completions / row.sessions,
      avgScore: row.avg_score,
    })),
    difficultConcepts: difficultConcepts.map(row => ({
      conceptId: row.concept_id,
      title: row.title,
      avgMastery: row.avg_mastery,
      learners: row.learners,
    })),
    adaptiveDecisions: adaptiveRows.map(row => ({
      action: row.action,
      reasonCode: row.reason_code,
      count: row.count,
    })),
  };
}

export async function getPlatformLearningMetrics(db: Database) {
  const [totals] = await queryRows<{
    learners: number;
    sessions: number;
    completed_sessions: number;
    attempts: number;
    avg_accuracy: number;
    xp_awarded: number;
    due_reviews: number;
  }>(
    db,
    sql`
      SELECT
        (
          SELECT count(*)::int FROM learners l
          WHERE NOT EXISTS (
            SELECT 1 FROM learning_sessions s
            WHERE s.learner_id = l.id AND s.is_preview = true
          )
          OR EXISTS (
            SELECT 1 FROM learning_sessions s
            WHERE s.learner_id = l.id AND s.is_preview = false
          )
        ) AS learners,
        (SELECT count(*)::int FROM learning_sessions WHERE is_preview = false) AS sessions,
        (
          SELECT count(*)::int FROM learning_sessions
          WHERE is_preview = false AND status = 'completed'
        ) AS completed_sessions,
        (
          SELECT count(*)::int FROM activity_attempts a
          JOIN learning_sessions s ON s.id = a.session_id
          WHERE s.is_preview = false
        ) AS attempts,
        (
          SELECT coalesce(avg(CASE WHEN a.is_correct THEN 1.0 ELSE 0.0 END), 0)::float
          FROM activity_attempts a
          JOIN learning_sessions s ON s.id = a.session_id
          WHERE s.is_preview = false
        ) AS avg_accuracy,
        (
          SELECT coalesce(sum(x.amount), 0)::int FROM xp_ledger x
          WHERE NOT EXISTS (
            SELECT 1 FROM learning_sessions s2
            WHERE s2.learner_id = x.learner_id AND s2.is_preview = true
          )
          OR EXISTS (
            SELECT 1 FROM learning_sessions s2
            WHERE s2.learner_id = x.learner_id AND s2.is_preview = false
          )
        ) AS xp_awarded,
        (
          SELECT count(*)::int FROM review_items r
          WHERE r.status = 'active' AND r.due_at <= now()
            AND (
              NOT EXISTS (
                SELECT 1 FROM learning_sessions s3
                WHERE s3.learner_id = r.learner_id AND s3.is_preview = true
              )
              OR EXISTS (
                SELECT 1 FROM learning_sessions s3
                WHERE s3.learner_id = r.learner_id AND s3.is_preview = false
              )
            )
        ) AS due_reviews
    `,
  );

  const lessonStats = await queryRows<{
    lesson_id: string;
    title: Record<string, string>;
    sessions: number;
    completions: number;
  }>(
    db,
    sql`
      SELECT
        l.id AS lesson_id,
        l.title,
        count(s.id)::int AS sessions,
        count(s.id) FILTER (WHERE s.status = 'completed')::int AS completions
      FROM lessons l
      LEFT JOIN learning_sessions s ON s.lesson_id = l.id AND s.is_preview = false
      GROUP BY l.id, l.title
      HAVING count(s.id) > 0
      ORDER BY sessions DESC
      LIMIT 10
    `,
  );

  return {
    learners: totals?.learners ?? 0,
    sessions: totals?.sessions ?? 0,
    completedSessions: totals?.completed_sessions ?? 0,
    completionRate:
      totals && totals.sessions > 0 ? totals.completed_sessions / totals.sessions : 0,
    attempts: totals?.attempts ?? 0,
    avgAccuracy: totals?.avg_accuracy ?? 0,
    xpAwarded: totals?.xp_awarded ?? 0,
    dueReviews: totals?.due_reviews ?? 0,
    lessonStats: lessonStats.map(row => ({
      lessonId: row.lesson_id,
      title: row.title,
      sessions: row.sessions,
      completions: row.completions,
    })),
  };
}

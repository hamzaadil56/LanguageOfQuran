type Op = {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  path: string;
  summary: string;
  tag: string;
  security?: boolean;
  requestBody?: string;
  params?: string[];
  query?: string[];
};

const errorResponse = {
  description: 'Error envelope',
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ErrorResponse' },
    },
  },
};

function ok(description: string) {
  return {
    description,
    content: { 'application/json': { schema: { type: 'object' } } },
  };
}

const ops: Op[] = [
  // Auth & health
  { method: 'get', path: '/api/v1/health', summary: 'Service health check', tag: 'Auth & Health' },
  {
    method: 'post',
    path: '/api/v1/auth/admin/login',
    summary: 'Staff login (admin, author, reviewer) returning a JWT',
    tag: 'Auth & Health',
    requestBody: 'AdminLogin { email, password }',
  },
  {
    method: 'get',
    path: '/api/v1/auth/me',
    summary: 'Resolve the authenticated staff account',
    tag: 'Auth & Health',
    security: true,
  },
  {
    method: 'post',
    path: '/api/v1/auth/learner/guest',
    summary: 'Create a guest learner and return a learner JWT',
    tag: 'Auth & Health',
    requestBody: 'GuestAuth { displayName?, locale? }',
  },

  // Admin overview
  {
    method: 'get',
    path: '/api/v1/admin/overview',
    summary: 'Platform counts, learning metrics and recent audit events',
    tag: 'Admin Overview',
    security: true,
  },
  {
    method: 'get',
    path: '/api/v1/admin/audit-logs',
    summary: 'List audit log entries',
    tag: 'Admin Overview',
    security: true,
    query: ['limit'],
  },

  // Courses / structure
  {
    method: 'get',
    path: '/api/v1/admin/courses',
    summary: 'List courses with workflow counts',
    tag: 'Admin Courses',
    security: true,
  },
  {
    method: 'post',
    path: '/api/v1/admin/courses',
    summary: 'Create a course',
    tag: 'Admin Courses',
    security: true,
    requestBody: 'CreateCourse { slug, title, subtitle?, objective?, settings? }',
  },
  {
    method: 'get',
    path: '/api/v1/admin/courses/{courseId}',
    summary: 'Course structure tree: modules → topics → objectives & lessons → versions',
    tag: 'Admin Courses',
    security: true,
    params: ['courseId'],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/courses/{courseId}',
    summary: 'Update course metadata or settings (review policy, mastery model, gamification)',
    tag: 'Admin Courses',
    security: true,
    params: ['courseId'],
    requestBody: 'UpdateCourse { title?, subtitle?, objective?, settings? }',
  },
  {
    method: 'get',
    path: '/api/v1/admin/courses/{courseId}/analytics',
    summary: 'Course analytics: lesson completion, weak concepts, adaptive decisions',
    tag: 'Admin Analytics',
    security: true,
    params: ['courseId'],
  },
  {
    method: 'post',
    path: '/api/v1/admin/courses/{courseId}/modules',
    summary: 'Create a module in a course',
    tag: 'Admin Courses',
    security: true,
    params: ['courseId'],
    requestBody: 'CreateModule { slug, title, region, tagline, description, symbol, position }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/modules/{moduleId}/topics',
    summary: 'Create a topic inside a module',
    tag: 'Admin Courses',
    security: true,
    params: ['moduleId'],
    requestBody: 'CreateTopic { slug, title, description, difficulty, estimatedMinutes, keywords, position }',
  },
  {
    method: 'patch',
    path: '/api/v1/admin/topics/{topicId}',
    summary: 'Update topic metadata',
    tag: 'Admin Courses',
    security: true,
    params: ['topicId'],
    requestBody: 'UpdateTopic (partial of CreateTopic)',
  },
  {
    method: 'post',
    path: '/api/v1/admin/topics/{topicId}/objectives',
    summary: 'Add a learning objective to a topic',
    tag: 'Admin Courses',
    security: true,
    params: ['topicId'],
    requestBody: 'CreateObjective { statement, conceptId?, cognitiveLevel?, position? }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/topics/{topicId}/lessons',
    summary: 'Create a lesson and its initial empty draft version (v1)',
    tag: 'Admin Courses',
    security: true,
    params: ['topicId'],
    requestBody: 'CreateLesson { slug, title, summary?, position? }',
  },

  // Concepts, content, assets
  {
    method: 'get',
    path: '/api/v1/admin/concepts',
    summary: 'List concepts with prerequisite edges',
    tag: 'Content Library',
    security: true,
  },
  {
    method: 'post',
    path: '/api/v1/admin/concepts',
    summary: 'Create a concept',
    tag: 'Content Library',
    security: true,
    requestBody: 'CreateConcept { slug, title, description?, tags? }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/concepts/{conceptId}/prerequisites',
    summary: 'Add a prerequisite concept (rejects self-loops and cycles)',
    tag: 'Content Library',
    security: true,
    params: ['conceptId'],
    requestBody: 'AddPrerequisite { prerequisiteConceptId, minMastery?, isHard? }',
  },
  {
    method: 'get',
    path: '/api/v1/admin/content-items',
    summary: 'List reusable content library items',
    tag: 'Content Library',
    security: true,
  },
  {
    method: 'post',
    path: '/api/v1/admin/content-items',
    summary: 'Create a reusable content item (term, definition, example, rule, sentence)',
    tag: 'Content Library',
    security: true,
    requestBody: 'CreateContentItem { slug, kind, data }',
  },
  {
    method: 'get',
    path: '/api/v1/admin/assets',
    summary: 'List uploaded assets with public URLs',
    tag: 'Content Library',
    security: true,
  },
  {
    method: 'post',
    path: '/api/v1/admin/assets',
    summary: 'Upload an asset (base64 payload; max 25 MB)',
    tag: 'Content Library',
    security: true,
    requestBody: 'CreateAsset { filename, mimeType, kind, dataBase64, alt?, caption?, metadata? }',
  },
  {
    method: 'get',
    path: '/uploads/{key}',
    summary: 'Serve an uploaded asset',
    tag: 'Content Library',
    params: ['key'],
  },

  // Authoring / workflow
  {
    method: 'get',
    path: '/api/v1/admin/lessons/{lessonId}/versions',
    summary: 'List all versions of a lesson',
    tag: 'Lesson Authoring',
    security: true,
    params: ['lessonId'],
  },
  {
    method: 'post',
    path: '/api/v1/admin/lessons/{lessonId}/versions',
    summary: 'Create a new draft version (optionally cloned from an existing version)',
    tag: 'Lesson Authoring',
    security: true,
    params: ['lessonId'],
    requestBody: 'CreateVersion { cloneFromVersionId? }',
  },
  {
    method: 'get',
    path: '/api/v1/admin/versions/{versionId}',
    summary: 'Full version bundle: lesson context, definition, validation, alternatives, versions',
    tag: 'Lesson Authoring',
    security: true,
    params: ['versionId'],
  },
  {
    method: 'put',
    path: '/api/v1/admin/versions/{versionId}/definition',
    summary: 'Save sections, nodes, activities and transitions of a draft version (returns validation)',
    tag: 'Lesson Authoring',
    security: true,
    params: ['versionId'],
    requestBody: 'SaveDefinition { definition: LessonVersionDefinition }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/versions/{versionId}/validate',
    summary: 'Validate the saved definition or a proposed definition without saving',
    tag: 'Lesson Authoring',
    security: true,
    params: ['versionId'],
    requestBody: 'ValidateVersion { definition? }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/versions/{versionId}/submit-review',
    summary: 'Submit draft for review (blocked while validation errors exist)',
    tag: 'Lesson Workflow',
    security: true,
    params: ['versionId'],
    requestBody: 'WorkflowAction { note? }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/versions/{versionId}/review',
    summary: 'Reviewer approves or requests changes',
    tag: 'Lesson Workflow',
    security: true,
    params: ['versionId'],
    requestBody: 'Review { decision: approve | request_changes, note? }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/versions/{versionId}/publish',
    summary: 'Publish an approved version; archives previous version and compiles immutable snapshot',
    tag: 'Lesson Workflow',
    security: true,
    params: ['versionId'],
    requestBody: 'WorkflowAction { note? }',
  },
  {
    method: 'post',
    path: '/api/v1/admin/activities/{activityId}/alternatives',
    summary: 'Link an alternative/remediation activity for adaptive routing',
    tag: 'Lesson Authoring',
    security: true,
    params: ['activityId'],
    requestBody: 'ActivityAlternative { alternativeActivityId, kind, conceptId? }',
  },
  {
    method: 'delete',
    path: '/api/v1/admin/activities/{activityId}/alternatives/{targetActivityId}',
    summary: 'Remove an adaptive alternative link',
    tag: 'Lesson Authoring',
    security: true,
    params: ['activityId', 'targetActivityId'],
    query: ['kind'],
  },
  {
    method: 'get',
    path: '/api/v1/admin/lessons/{lessonId}/analytics',
    summary: 'Per-lesson analytics: sessions, completion, per-activity accuracy/time/hints, concept mastery, adaptive decisions',
    tag: 'Admin Analytics',
    security: true,
    params: ['lessonId'],
  },

  // Learner delivery
  {
    method: 'get',
    path: '/api/v1/learners/me',
    summary: 'Learner progress: XP, level, streak, completed lessons, concept mastery',
    tag: 'Learner Delivery',
    security: true,
  },
  {
    method: 'get',
    path: '/api/v1/learners/me/review-items',
    summary: 'Spaced-repetition review queue ordered by due date',
    tag: 'Learner Delivery',
    security: true,
  },
  {
    method: 'get',
    path: '/api/v1/learners/me/recommendations',
    summary: 'Explainable recommendations (due reviews, weak concepts with target lesson)',
    tag: 'Learner Delivery',
    security: true,
  },
  {
    method: 'post',
    path: '/api/v1/learners/me/events',
    summary: 'Batch ingest learner analytics events (idempotent by clientEventId)',
    tag: 'Learner Delivery',
    security: true,
    requestBody: 'LearningEventBatch { events[] }',
  },
  {
    method: 'get',
    path: '/api/v1/courses/{slug}/path',
    summary: 'Adaptive course path for the authenticated learner (slug "default" = first course)',
    tag: 'Learner Delivery',
    security: true,
    params: ['slug'],
  },
  {
    method: 'post',
    path: '/api/v1/lessons/{lessonId}/sessions',
    summary: 'Launch or resume a learning session (preview=true for staff draft preview, pinned to latest draft/in-review version)',
    tag: 'Learner Delivery',
    security: true,
    params: ['lessonId'],
    requestBody: 'LaunchSession { preview?: boolean }',
  },
  {
    method: 'get',
    path: '/api/v1/sessions/{sessionId}',
    summary: 'Get the active session with its current activity DTO, or final result',
    tag: 'Learner Delivery',
    security: true,
    params: ['sessionId'],
  },
  {
    method: 'post',
    path: '/api/v1/sessions/{sessionId}/hint',
    summary: 'Reveal the next progressive hint for the active item',
    tag: 'Learner Delivery',
    security: true,
    params: ['sessionId'],
    requestBody: 'HintRequest { itemId }',
  },
  {
    method: 'post',
    path: '/api/v1/sessions/{sessionId}/attempts',
    summary: 'Submit an answer; returns evaluation, feedback, mastery updates, adaptive decision and next item/result',
    tag: 'Learner Delivery',
    security: true,
    params: ['sessionId'],
    requestBody: 'AttemptRequest { itemId, response, responseTimeMs?, idempotencyKey? }',
  },
  {
    method: 'post',
    path: '/api/v1/sessions/{sessionId}/preview/auto-answer',
    summary: 'Staff-only preview simulator: submit a correct or wrong answer generated from the activity schema',
    tag: 'Learner Delivery',
    security: true,
    params: ['sessionId'],
    requestBody: 'PreviewAutoAnswer { itemId, mode: correct | wrong, responseTimeMs?, idempotencyKey? }',
  },
  {
    method: 'post',
    path: '/api/v1/sessions/{sessionId}/events',
    summary: 'Record session telemetry events for the authenticated learner',
    tag: 'Learner Delivery',
    security: true,
    params: ['sessionId'],
    requestBody: 'SessionEvents { events[] }',
  },
];

const paths: Record<string, Record<string, unknown>> = {};
for (const op of ops) {
  const parameters: Array<Record<string, unknown>> = [];
  for (const name of op.params ?? []) {
    parameters.push({ name, in: 'path', required: true, schema: { type: 'string' } });
  }
  for (const name of op.query ?? []) {
    parameters.push({ name, in: 'query', required: false, schema: { type: 'string' } });
  }
  const operation: Record<string, unknown> = {
    tags: [op.tag],
    summary: op.summary,
    ...(op.security ? { security: [{ bearerAuth: [] }] } : {}),
    ...(parameters.length > 0 ? { parameters } : {}),
    ...(op.requestBody
      ? {
          requestBody: {
            required: true,
            description: `JSON body validated by shared Zod contract: ${op.requestBody}`,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
        }
      : {}),
    responses: {
      '200': ok('Successful response'),
      '400': errorResponse,
      '401': errorResponse,
      '403': errorResponse,
      '404': errorResponse,
      '409': errorResponse,
      '422': errorResponse,
      default: errorResponse,
    },
  };
  paths[op.path] = { ...(paths[op.path] ?? {}), [op.method]: operation };
}

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Language of Quran — Learning Content Engine API',
    version: '1.0.0',
    description:
      'Adaptive, data-driven content engine. Admin portal authors courses, lessons, activities, policies and publishes immutable lesson snapshots. The mobile app consumes published snapshots and submits attempts; the deterministic engine returns evaluation, mastery evidence, review schedules, XP and explainable adaptive recommendations. Request bodies are validated by the shared Zod contracts in packages/contracts.',
  },
  servers: [{ url: 'http://localhost:4000', description: 'Local development' }],
  tags: [
    { name: 'Auth & Health' },
    { name: 'Admin Overview' },
    { name: 'Admin Courses' },
    { name: 'Content Library' },
    { name: 'Lesson Authoring' },
    { name: 'Lesson Workflow' },
    { name: 'Admin Analytics' },
    { name: 'Learner Delivery' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: {},
            },
          },
        },
      },
      LocalizedText: {
        type: 'object',
        additionalProperties: { type: 'string' },
        description: 'Locale-keyed text, e.g. { "ur": "…", "en": "…" }',
      },
    },
  },
  paths,
};

export const swaggerHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>LOQ Learning Engine API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
    <style>body { margin: 0; background: #f7f6f1; } .topbar { display: none; }</style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = function () {
        window.SwaggerUIBundle({
          url: '/api/openapi.json',
          dom_id: '#swagger-ui',
          deepLinking: true,
          presets: [SwaggerUIBundle.presets.apis],
        });
      };
    </script>
  </body>
</html>`;

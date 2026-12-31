# Language of Quran Pathway + Modules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Language of Quran a single fixed pathway whose top-level authoring units are modules, removing course creation and course wording from admin, mobile, server, contracts, and docs.

**Architecture:** Keep the existing `courses` table as an internal singleton pathway root (selected by `resolvePathway`, no migration), promote the existing `modules` endpoints/UI to top level, replace the learner path route with `/api/v1/pathway/path`, and update the admin/mobile clients and their tests. Contracts rename the delivery DTO field `course` → `pathway`.

**Tech Stack:** TypeScript, Zod 4 contracts, Fastify 5 + Drizzle + Vitest server, Next.js 16 admin, React Native + Jest mobile, PostgreSQL.

**Spec:** `docs/superpowers/specs/2026-12-31-modules-pathway-design.md`

## Global Constraints

- Keep the `courses` and `modules` database tables/columns unchanged; no migration.
- One pathway only. Remove all `/api/v1/admin/courses*` routes, the "New course" UI, and `/courses` admin pages.
- Pathway seed values: slug `language-of-quran`; title `{ ur: 'زبانِ قرآن', en: 'Language of Quran' }`; subtitle `{ ur: 'قرآن سمجھنے کا سفر', en: 'A journey to understanding the Quran' }`; objective `{ ur: 'قرآن کی زبان سمجھیں', en: 'Understand the language of the Quran' }`.
- New API paths: `GET/POST /api/v1/admin/modules`, `GET/PATCH/DELETE /api/v1/admin/modules/:moduleId`, `GET /api/v1/admin/pathway/analytics`, `GET /api/v1/pathway/path`.
- Module delete cascades via the existing schema FKs and must require admin UI confirmation; module edit/delete require the `editors` role (admin or author), not reviewer.
- New admin paths: `/modules`, `/modules/[moduleId]`; sidebar label `Modules`.
- Mobile Urdu copy: error fallback `نقشہ لوڈ نہیں ہو سکا`, empty state `زبانِ قرآن میں ابھی کوئی ماڈیول شائع نہیں ہوا`, completed dock title `زبانِ قرآن مکمل`, lesson back actions `نقشے پر واپس`; footer testID `pathway-map-footer`.
- Do not rename portal frames/IDs or mobile file paths (`mobile/src/pages/course/CourseMapPage.tsx`, `mobile/src/components/course/*`).
- After each task run the listed verification commands and commit with the given message; keep contracts built before server/mobile typecheck (`npm run build:contracts`).

## Review Focus

- **Stale course endpoints:** `GET /api/v1/admin/courses`, `POST /api/v1/admin/courses`, and `GET /api/v1/courses/default/path` must return 404. Tested in Task 1 integration test.
- **Unknown/malformed module ID:** `GET/PATCH/DELETE /api/v1/admin/modules/{randomUUID}` returns 404 `Module not found`; `GET /api/v1/admin/modules/not-a-uuid` returns 400. Tested in Task 1 integration test.
- **Module edit/delete permissions and persistence:** reviewer PATCH/DELETE returns 403; an edited module title/symbol/position persists in the workspace; a deleted module disappears from the list and returns 404 afterwards. Tested in Task 1 integration test; confirmation/modal UI verified in Task 3.
- **Role boundaries:** learner `GET /api/v1/admin/modules` returns 403; staff `GET /api/v1/pathway/path` returns 400 `LEARNER_REQUIRED`. Tested in Task 1 integration tests.
- **Missing pathway row:** `resolvePathway` rejects with 404 `Pathway not found` instead of creating a row. Tested in Task 1 unit test.
- **Old Urdu/UI terminology:** mobile tests pin the new copy and a final grep in Task 2 rejects `کورس`; Task 3 verification grep rejects `/courses`, `courseId`, `courseTitle`, `courseSettings`, and `Course` wording in admin source.

---

### Task 1: Contracts and server single-pathway API

**Files:**
- Modify: `packages/contracts/src/delivery.ts`, `packages/contracts/src/content.ts`
- Create: `server/src/modules/pathway/service.ts`, `server/test/pathway.test.ts`
- Modify: `server/src/modules/learning/service.ts`, `server/src/modules/learning/routes.ts`
- Modify: `server/src/modules/authoring/service.ts`, `server/src/modules/authoring/routes.ts`
- Modify: `server/src/modules/analytics/service.ts`, `server/src/openapi.ts`, `server/src/db/seed.ts`
- Test: `server/test/integration.test.ts`

**Interfaces:**
- Consumes existing Drizzle tables `courses`, `modules`, `topics`, `lessons`, `lessonVersions`.
- Produces:
  - `pathwaySchema` and `type PathwayDTO` in `@loq/contracts` with top-level fields `learner`, `pathway`, `modules`, `activeModuleId`, `nextLessonId`, `completedLessons`, `totalLessons`.
  - `updateModuleSchema` in `@loq/contracts` with optional `slug`, `title`, `region`, `tagline`, `description`, `symbol`, `position`.
  - `resolvePathway(db: Database)` in `server/src/modules/pathway/service.ts` returning the oldest `courses` row or throwing `notFound('Pathway not found')`.
  - `getPathwayPath(db: Database, learnerId: string): Promise<PathwayDTO>` in learning service.
  - Authoring service exports: `createPathway`, `listPathwayModules`, `getModuleWorkspace`, `createPathwayModule`, `updatePathwayModule(db, moduleId, input, actor)`, `deletePathwayModule(db, moduleId, actor)`, `getPathwayStructure` (renamed from `getCourseStructure`), `getAdminOverview` returning `counts.modules`. `updatePathwayModule` returns the updated module row and audits `module.updated`; `deletePathwayModule` returns `{ deleted: true }` and audits `module.deleted`.
  - Analytics service export `getPathwayAnalytics(db: Database)` returning `{ pathwayId, pathwayTitle, lessons, difficultConcepts, adaptiveDecisions }`.
  - Routes listed in Global Constraints, including `PATCH /api/v1/admin/modules/:moduleId` (`editors`, body `updateModuleSchema`, returns `{ module }`) and `DELETE /api/v1/admin/modules/:moduleId` (`editors`, returns `{ deleted: true }`); module list response shape:
    ```ts
    {
      pathway: { id, slug, title, subtitle, objective, settings, updatedAt },
      modules: Array<{
        id, slug, title, region, tagline, description, symbol, position,
        topicsCount, lessonsCount, publishedLessonsCount,
        draftVersionsCount, inReviewVersionsCount, updatedAt,
      }>,
    }
    ```
  - `GET /api/v1/admin/modules/:moduleId` returns `{ pathway, module }` where `module` matches the existing structure tree item (metadata + `topics` with `objectives`, `lessons`, `versions`).
  - Lesson version detail (`getVersionDetail`) returns `lesson.pathwayId` and `context.pathwayTitle`, `context.moduleTitle`, `context.topicTitle`, `context.pathwaySettings`.

- [ ] **Step 1: Write the failing server tests**

Create `server/test/pathway.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type { Database } from '../src/db/client';
import { resolvePathway } from '../src/modules/pathway/service';

describe('resolvePathway', () => {
  it('throws 404 when no pathway row exists', async () => {
    const db = {
      select: () => ({
        from: () => ({
          orderBy: () => ({
            limit: async () => [],
          }),
        }),
      }),
    } as unknown as Database;

    await expect(resolvePathway(db)).rejects.toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Pathway not found',
    });
  });
});
```

Update `server/test/integration.test.ts`:

1. `beforeAll`: replace the course lookup with the module lookup and assert seed module counts:
   ```ts
   const seedModules = await api('GET', '/api/v1/admin/modules', adminToken);
   expect(seedModules.status).toBe(200);
   expect(seedModules.body.pathway.slug).toBe('language-of-quran');
   const seedModule = seedModules.body.modules.find((m: any) => m.slug === 'first-step');
   expect(seedModule).toMatchObject({
     slug: 'first-step',
     topicsCount: 1,
     lessonsCount: 3,
     publishedLessonsCount: 2,
   });
   const structure = await api('GET', `/api/v1/admin/modules/${seedModule.id}`, adminToken);
   expect(structure.status).toBe(200);
   const seedLessons = structure.body.module.topics.flatMap((m: any) =>
     m.lessons,
   );
   ```
2. Remove the `seedCourseId` global. In the RBAC test expect `staffOverview.body.counts.modules` to be `>= 1`, and add:
   ```ts
   const learnerModules = await api('GET', '/api/v1/admin/modules', learner.token);
   expect(learnerModules.status).toBe(403);
   ```
3. Add a test in the auth/RBAC describe:
   ```ts
   it('removes legacy course endpoints and validates module lookups', async () => {
     expect((await api('GET', '/api/v1/admin/courses', adminToken)).status).toBe(404);
     expect((await api('POST', '/api/v1/admin/courses', adminToken, {
       slug: 'legacy-course', title: localized('کورس', 'Legacy Course'),
     })).status).toBe(404);
     expect((await api('GET', '/api/v1/courses/default/path', adminToken)).status).toBe(404);
     const missing = await api('GET', `/api/v1/admin/modules/${randomUUID()}`, adminToken);
     expect(missing.status).toBe(404);
     expect(missing.body.error.message).toBe('Module not found');
     expect((await api('PATCH', `/api/v1/admin/modules/${randomUUID()}`, authorToken, {
       symbol: '✎',
     })).status).toBe(404);
     expect((await api('DELETE', `/api/v1/admin/modules/${randomUUID()}`, authorToken)).status).toBe(404);
     const invalid = await api('GET', '/api/v1/admin/modules/not-a-uuid', adminToken);
     expect(invalid.status).toBe(400);
   });
   ```
4. Replace learner path URLs `/api/v1/courses/default/path` with `/api/v1/pathway/path` (all occurrences). In the first path test:
   - rename test to `returns a locked/available pathway from backend data`
   - expect `pathRes.body.pathway.title.en` to be `'Language of Quran'` and `pathRes.body.pathway.title.ur` to be `'زبانِ قرآن'`
   - keep the rest and the staff `LEARNER_REQUIRED` check on the new URL.
5. Replace the analytics test's `GET /api/v1/admin/courses/${seedCourseId}/analytics` with `GET /api/v1/admin/pathway/analytics`; assert `courseAnalytics.body.pathwayId` is truthy; keep the `lessons`, `difficultConcepts`, `adaptiveDecisions` assertions.
6. In the authoring workflow describe (`lines ~850-1190`):
   - remove `courseId` and `courseSlug`; keep `moduleId`.
   - replace the create-course call in `rejects saving invalid definitions...` with:
     ```ts
     const moduleRes = await api('POST', '/api/v1/admin/modules', authorToken, {
       slug: `aaa-workflow-module-${Date.now()}`,
       title: localized('ماڈیول', 'Workflow Module'),
       region: localized('علاقہ', 'Region'),
       tagline: localized('ٹیگ لائن', 'Tagline'),
       description: localized('تفصیل', 'Description'),
       symbol: '◉',
       position: 0,
     });
     expect(moduleRes.status).toBe(200);
     moduleId = moduleRes.body.module.id;
     ```
   - in the published-lesson test use `GET /api/v1/pathway/path`; assert the module with `id === moduleId` has first topic/lesson id `lessonId` and status `'available'` (the `aaa-` slug sorts before `first-step` at position 0).
   - in the clone/analytics test use `GET /api/v1/admin/pathway/analytics`.
7. In the adaptive enforcement describe:
   - remove the course creation and `courseId`; create the module with `POST /api/v1/admin/modules` using slug `aaa-enforce-module-${suffix}`, the same module body shape, and `position: 0`.
   - replace the final path fetch with `GET /api/v1/pathway/path`.
8. Add a `module editing and deletion` describe before the authoring workflow describe:
   ```ts
   describe('module editing and deletion', () => {
     it('updates and deletes a module with editor-only permissions', async () => {
       const created = await api('POST', '/api/v1/admin/modules', authorToken, {
         slug: `zzz-edit-module-${Date.now()}`,
         title: localized('ترمیم ماڈیول', 'Editable Module'),
         region: localized('علاقہ', 'Region'),
         tagline: localized('ٹیگ', 'Tagline'),
         description: localized('تفصیل', 'Description'),
         symbol: '◈',
         position: 99,
       });
       expect(created.status).toBe(200);
       const moduleId = created.body.module.id;

       expect((await api('PATCH', `/api/v1/admin/modules/${moduleId}`, reviewerToken, {
         title: localized('نہیں', 'No'),
       })).status).toBe(403);
       expect((await api('DELETE', `/api/v1/admin/modules/${moduleId}`, reviewerToken)).status).toBe(403);

       const updated = await api('PATCH', `/api/v1/admin/modules/${moduleId}`, authorToken, {
         title: localized('ترمیم شدہ', 'Edited Module'),
         symbol: '✎',
         position: 5,
       });
       expect(updated.status).toBe(200);
       expect(updated.body.module.title.en).toBe('Edited Module');
       expect(updated.body.module.symbol).toBe('✎');
       expect(updated.body.module.position).toBe(5);

       const workspace = await api('GET', `/api/v1/admin/modules/${moduleId}`, authorToken);
       expect(workspace.status).toBe(200);
       expect(workspace.body.module.title.en).toBe('Edited Module');

       const removed = await api('DELETE', `/api/v1/admin/modules/${moduleId}`, authorToken);
       expect(removed.status).toBe(200);
       expect(removed.body.deleted).toBe(true);
       expect((await api('GET', `/api/v1/admin/modules/${moduleId}`, authorToken)).status).toBe(404);
       const list = await api('GET', '/api/v1/admin/modules', authorToken);
       expect(list.body.modules.some((m: any) => m.id === moduleId)).toBe(false);
     });
   });
   ```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run build:contracts && npm run test:server`
Expected: FAIL because `/api/v1/admin/modules` and `/api/v1/pathway/path` do not exist, `PathwayDTO`/`pathwaySchema` are missing, and `resolvePathway` is not defined.

- [ ] **Step 3: Implement contracts and server changes**

1. `packages/contracts/src/delivery.ts`: rename `coursePathSchema` to `pathwaySchema`, rename `course:` inside it to `pathway:`, and rename the exported type to `PathwayDTO`.
2. `packages/contracts/src/content.ts`: delete the `courseSettingsSchema` import and `createCourseSchema` export; add:
   ```ts
   export const updateModuleSchema = z.object({
     slug: z.string().min(2).max(120).optional(),
     title: localizedTextSchema.optional(),
     region: localizedTextSchema.optional(),
     tagline: localizedTextSchema.optional(),
     description: localizedTextSchema.optional(),
     symbol: z.string().min(1).max(8).optional(),
     position: z.number().int().min(0).optional(),
   });
   ```
3. Create `server/src/modules/pathway/service.ts`:
   ```ts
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
   ```
4. `server/src/modules/learning/service.ts`: import `PathwayDTO` and `resolvePathway`; remove the `courses` table import; replace `getCoursePath` with `getPathwayPath(db, learnerId)` that calls `resolvePathway(db)`, uses `getPathwayStructure`, and returns `pathway: { id, title, subtitle, objective }` in the DTO. Update the internal call at line ~954 to `getPathwayPath(db, learnerId)`.
5. `server/src/modules/learning/routes.ts`: replace the course-path route with `app.get('/api/v1/pathway/path', anyAuth, ...)`; keep the learner-role check with message `The pathway path is a learner endpoint` and call `service.getPathwayPath(getDb(), actor.id)`.
6. `server/src/modules/authoring/service.ts`:
   - rename `getCourseStructure` → `getPathwayStructure`, error message `Pathway not found`; add `createdAt` and `updatedAt` to each returned module (from the module row).
   - rename `createCourse` → `createPathway`, audit action/entity to `pathway.created`/`pathway`; update its input interface name to `pathwayCreateInput`.
   - remove `updateCourse` and `listCourses`.
   - add `listPathwayModules`, `getModuleWorkspace`, `createPathwayModule` matching the Interfaces block. `createPathwayModule` calls `resolvePathway` then `createModule(db, pathway.id, input, actor)`.
   - add `updatePathwayModule(db, moduleId, input, actor)`: resolve the pathway, load the module and verify `module.courseId === pathway.id` (else `notFound('Module not found')`), update only provided fields (`input.slug ?? existing.slug`, etc.) plus `updatedAt: new Date()`, audit `module.updated` entity `module` with `{ pathwayId: pathway.id }`, return the updated row.
   - add `deletePathwayModule(db, moduleId, actor)`: resolve the pathway, load and verify the module belongs to it (else `notFound('Module not found')`), delete `modules` row by id (FK cascade handles children), audit `module.deleted` entity `module` with `{ pathwayId: pathway.id, slug: existing.slug }`, return `{ deleted: true }`.
   - in `createModule` audit metadata use `{ pathwayId: courseId }`.
   - in `getVersionDetail` rename output fields per Interfaces.
   - in `getAdminOverview` count `modules` instead of `courses` and return `counts.modules`.
7. `server/src/modules/authoring/routes.ts`:
   - remove `createCourseSchema`/`courseSettingsSchema` imports, `updateCourseSchema`, and all `/api/v1/admin/courses*` routes and the `getCourseAnalytics` import.
   - import `getPathwayAnalytics`.
   - register `GET /api/v1/admin/modules`, `POST /api/v1/admin/modules`, `GET /api/v1/admin/modules/:moduleId` (UUID param validation), `PATCH /api/v1/admin/modules/:moduleId` (editors, `updateModuleSchema`, returns `{ module }`), `DELETE /api/v1/admin/modules/:moduleId` (editors, returns `{ deleted: true }`), and `GET /api/v1/admin/pathway/analytics`; keep the existing topic/objective/lesson routes.
8. `server/src/modules/analytics/service.ts`: import `resolvePathway`; rename `getCourseAnalytics(db, courseId)` → `getPathwayAnalytics(db)`, resolve the pathway, use `pathway.id` in the three SQL queries, and return `{ pathwayId, pathwayTitle: pathway.title, lessons, difficultConcepts, adaptiveDecisions }`.
9. `server/src/db/seed.ts`:
   - existence check: `const [existingCourse] = await db.select().from(courses).limit(1);` and log `'Seed data already present. Set SEED_RESET=true to rebuild the demo pathway.'`
   - replace `createCourse` call with `createPathway` and the exact pathway metadata from Global Constraints; rename local `course` to `pathway`, pass `pathway.id` to `createModule`.
   - final log line `Pathway:   ${pathway.slug} (${pathway.id})`.
10. `server/src/openapi.ts`: remove the six `/api/v1/admin/courses*` ops and `/api/v1/courses/{slug}/path`; add the new admin modules ops including `PATCH /api/v1/admin/modules/{moduleId}` (`UpdateModule (partial CreateModule)`) and `DELETE /api/v1/admin/modules/{moduleId}`, plus pathway analytics/pathway path ops; change tags `Admin Courses` → `Admin Modules`; update description wording from courses to the pathway and modules.

- [ ] **Step 4: Run verification**

Run: `npm run build:contracts && npm run typecheck:server && npm run test:server`
Expected: PASS (typecheck both server configs, all Vitest unit/integration tests).

- [ ] **Step 5: Commit**

```bash
git add packages/contracts server docs/superpowers/specs/2026-12-31-modules-pathway-design.md
git commit -m "feat: model the single Language of Quran pathway and module API"
```

---

### Task 2: Mobile pathway client, model, and copy

**Files:**
- Modify: `mobile/src/shared/api/config.ts`, `mobile/src/shared/api/engineApi.ts`, `mobile/src/shared/query/queryClient.ts`
- Modify: `mobile/src/viewmodels/course/useJourneyMapViewModel.ts`, `mobile/src/models/journey/journeyMap.ts`, `mobile/src/models/engine/types.ts`
- Modify: `mobile/src/components/course/CoursePathHeader.tsx`, `mobile/src/pages/course/CourseMapPage.tsx`, `mobile/src/pages/engine/EngineLessonPage.tsx`
- Test: `mobile/__tests__/fixtures/journeyPath.ts`, `mobile/__tests__/journeyMap.test.ts`, `mobile/__tests__/engine.test.ts`, `mobile/__tests__/App.test.tsx`, `mobile/__tests__/courseMapPage.test.tsx`

**Interfaces:**
- Consumes `PathwayDTO` from `@loq/contracts` (built in Task 1) and `GET /api/v1/pathway/path`.
- Produces:
  - `fetchPathway(options?: { displayName?: string; locale?: string }): Promise<PathwayDTO>` in `engineApi.ts`.
  - `queryKeys.pathway(displayName?: string, locale = 'ur')`.
  - `JourneyMap.pathway: { title: string; subtitle: string; objective: string }` (replaces `course`).
  - Screen strings/testID from Global Constraints.

- [ ] **Step 1: Write/update the failing mobile tests**

Update the tests to the new public API and copy:

1. `mobile/__tests__/fixtures/journeyPath.ts`: import `PathwayDTO`, type `JOURNEY_PATH_FIXTURE: PathwayDTO`, rename `course:` → `pathway:`.
2. `mobile/__tests__/journeyMap.test.ts`: `map.course.title` → `map.pathway.title`; completed dock assertion title `'زبانِ قرآن مکمل'`; rename test descriptions to pathway wording.
3. `mobile/__tests__/engine.test.ts`:
   - import `fetchPathway` instead of `fetchCoursePath`.
   - mock path response has `pathway: { id: 'p1', title: { ur: 'زبانِ قرآن' }, subtitle: { ur: '' }, objective: { ur: '' } }`.
   - call `await fetchPathway()` and assert `path.pathway.id === 'p1'` and the second request URL contains `/api/v1/pathway/path`.
   - update the error test to `await expect(fetchPathway()).rejects.toMatchObject(...)`.
4. `mobile/__tests__/App.test.tsx`: replace `fetchCoursePath` with `fetchPathway` (import, jest mock key, `mockFetchPathway`, calls). Keep the visible title assertion `'زبانِ قرآن'`.
5. `mobile/__tests__/courseMapPage.test.tsx`:
   - import/mock `fetchPathway`, rename `mockFetchPathway` and all calls.
   - footer testID `pathway-map-footer`.
   - test names use "pathway" instead of "course".
   - empty-state assertion uses `'زبانِ قرآن میں ابھی کوئی ماڈیول شائع نہیں ہوا'`.
   - add an assertion that the rendered screen has no `'کورس'` copy, e.g.:
     ```ts
     expect(
       tree.root.findAll(node => node.children.includes('کورس')).length,
     ).toBe(0);
     ```

- [ ] **Step 2: Run mobile tests to verify they fail**

Run: `npm run test:mobile`
Expected: FAIL because `fetchPathway`, `PathwayDTO`, `queryKeys.pathway`, `JourneyMap.pathway`, and the new copy/testID are not implemented.

- [ ] **Step 3: Implement mobile changes**

1. `mobile/src/shared/api/config.ts`: delete `DEFAULT_COURSE_SLUG` and `DEFAULT_ENGINE_COURSE_SLUG`.
2. `mobile/src/shared/api/engineApi.ts`: replace `CoursePathDTO` with `PathwayDTO` everywhere; replace `fetchCoursePath` with:
   ```ts
   export async function fetchPathway(
     options: { displayName?: string; locale?: string } = {},
   ): Promise<PathwayDTO> {
     if (!readToken()) {
       await ensureEngineLearnerToken({
         displayName: options.displayName,
         locale: options.locale,
       });
     }
     return withLearnerToken(token =>
       apiRequest<PathwayDTO>('/api/v1/pathway/path', { token }),
     );
   }
   ```
   Re-export `PathwayDTO` in the type block.
3. `mobile/src/shared/query/queryClient.ts`: replace `coursePath` with `pathway: (displayName?: string, locale = 'ur') => ['pathway', displayName ?? null, locale] as const`.
4. `mobile/src/viewmodels/course/useJourneyMapViewModel.ts`: import `PathwayDTO` and `fetchPathway`; remove config import; rename query variable to `pathwayQuery`; `useQuery({ queryKey: queryKeys.pathway(displayName, 'ur'), queryFn: () => fetchPathway({ displayName, locale: 'ur' }), staleTime: 0 })`; type path as `PathwayDTO | null`; update `isError/isFetching/refetch`.
5. `mobile/src/models/journey/journeyMap.ts`: use `PathwayDTO`; change `JourneyMap.course` to `JourneyMap.pathway`; return `pathway: { title: pickLocalized(path.pathway.title, 'ur'), subtitle: pickLocalized(path.pathway.subtitle, 'ur'), objective: pickLocalized(path.pathway.objective, 'ur') }`; completed dock `title: 'زبانِ قرآن مکمل'`.
6. `mobile/src/models/engine/types.ts`: replace `CoursePathDTO` with `PathwayDTO` in import/export.
7. `mobile/src/components/course/CoursePathHeader.tsx`: render `model.pathway.title`.
8. `mobile/src/pages/course/CourseMapPage.tsx`: error fallback `'نقشہ لوڈ نہیں ہو سکا'`; empty text `'زبانِ قرآن میں ابھی کوئی ماڈیول شائع نہیں ہوا'`; footer testID `pathway-map-footer`.
9. `mobile/src/pages/engine/EngineLessonPage.tsx`: change both `کورس پر واپس` labels to `نقشے پر واپس`.

- [ ] **Step 4: Run verification**

Run:
```bash
npm run test:mobile && npm run typecheck:mobile
! grep -rn "کورس" mobile/src mobile/__tests__
! grep -rnE "CoursePathDTO|fetchCoursePath|DEFAULT_ENGINE_COURSE_SLUG" mobile/src mobile/__tests__
```
Expected: tests/typecheck PASS; both greps produce no output.

- [ ] **Step 5: Commit**

```bash
git add mobile
git commit -m "feat(mobile): present the single pathway and remove course copy"
```

---

### Task 3: Admin Modules UI and pathway analytics

**Files:**
- Modify: `admin/src/lib/types.ts`
- Create: `admin/src/app/(portal)/modules/page.tsx`, `admin/src/app/(portal)/modules/[moduleId]/page.tsx`
- Delete: `admin/src/app/(portal)/courses/page.tsx`, `admin/src/app/(portal)/courses/[courseId]/page.tsx`
- Modify: `admin/src/app/(portal)/layout.tsx`, `admin/src/app/(portal)/overview/page.tsx`, `admin/src/app/(portal)/analytics/page.tsx`, `admin/src/app/(portal)/lessons/[lessonId]/page.tsx`

**Interfaces:**
- Consumes Task 1 routes `GET/POST /api/v1/admin/modules`, `GET/PATCH/DELETE /api/v1/admin/modules/:moduleId`, `GET /api/v1/admin/pathway/analytics`, `GET /api/v1/admin/overview` with `counts.modules`, and lesson detail context `pathwaySettings`/`moduleTitle`/`pathwayId`.
- Produces shared types in `admin/src/lib/types.ts`:
  ```ts
  export interface PathwaySummary {
    id: string; slug: string; title: LocalizedText;
    subtitle?: LocalizedText | null; objective?: LocalizedText | null;
    settings: any; updatedAt: string;
  }
  export interface ModuleSummary {
    id: string; slug: string; title: LocalizedText;
    region?: LocalizedText | null; tagline?: LocalizedText | null;
    description?: LocalizedText | null; symbol: string; position: number;
    topicsCount: number; lessonsCount: number; publishedLessonsCount: number;
    draftVersionsCount: number; inReviewVersionsCount: number; updatedAt: string;
  }
  export interface ModulesResponse { pathway: PathwaySummary; modules: ModuleSummary[]; }
  ```
  Update `VersionDetail.lesson` field `courseId` → `pathwayId` and `context` fields `courseTitle`/`courseSettings` → `pathwayTitle`/`pathwaySettings`.

- [ ] **Step 1: Update shared admin types and create the Modules pages**

1. Edit `admin/src/lib/types.ts` with the interfaces above and the `VersionDetail` renames.
2. Create `admin/src/app/(portal)/modules/page.tsx` (`ModulesPage`):
   - fetch `GET /api/v1/admin/modules`; loading label `Loading modules…`.
   - header: eyebrow `Language of Quran pathway`, title `Modules`, subtitle `Modules of the Language of Quran pathway. Each module contains topics → lessons. Each lesson owns versioned flow graphs; only the published version is shipped to learners.`; button `+ New module` when `canEdit`.
   - cards link `/modules/${module.id}` and show module slug, title (English + Urdu), description, `topicsCount` topics, `lessonsCount` lessons, `publishedLessonsCount` published, draft/in-review badges, `Updated {formatDate(module.updatedAt)}`.
   - empty state title `No modules yet`, body `Create a module or run the seed script to load the Language of Quran pathway.`
   - `+ New module` modal: fields Slug (hint `Lowercase identifier, unique within the pathway.`), Title, Region / theme, Symbol, Tagline, Description; defaults for region/tagline/description from the old module modal; POST `/api/v1/admin/modules` with `{ slug, title, region, tagline, description, symbol, position: 0 }`; modal title/button `Add module`; form id `create-module-form`.
   - bottom `Pathway defaults` card rendered from `pathway.settings` (adaptive mode, review intervals/growth/max, gamification XP/activity and XP/lesson, `Last updated {formatDate(pathway.updatedAt)}`).
3. Create `admin/src/app/(portal)/modules/[moduleId]/page.tsx` (`ModuleWorkspacePage`):
   - `const params = useParams<{ moduleId: string }>();` fetch `GET /api/v1/admin/modules/${moduleId}` returning `{ pathway: PathwaySummary; module: ModuleWorkspace }` (local `VersionRow`, `LessonRow`, `TopicRow`, `ModuleWorkspace` interfaces as in the old course workspace, `module.topics` at top level).
   - breadcrumb `Modules` → `/modules` then module slug; title `pickEn(module.title)`; subtitle `pickEn(module.description) || 'Module workspace: organise topics, objectives, and lessons.'`; show region/tagline as small metadata.
   - header actions when `canEdit`: `Edit module` (opens `ModuleEditModal`) and `Delete module` (danger button); also keep `+ Add topic` as a separate action on the topics area.
   - `Delete module` handler:
     ```ts
     const router = useRouter();
     const deleteModule = async () => {
       if (!window.confirm(`Delete "${pickEn(module.title)}" and all its topics, lessons, versions and learner progress? This cannot be undone.`)) return;
       try {
         await api(`/api/v1/admin/modules/${moduleId}`, { method: 'DELETE' });
         router.push('/modules');
       } catch (err) {
         setActionError(errorMessage(err));
       }
     };
     ```
     Render `actionError` as `<div className="alert alert-error">⚠ {actionError}</div>` in the page body.
   - `ModuleEditModal`: prefilled from `module` (`slug`, `title`, `region`, `tagline`, `description`, `symbol`, and `position` as a number field); fields match the create-module modal; modal title `Edit module`, submit button `Save changes`, form id `edit-module-form`; submit `PATCH /api/v1/admin/modules/${moduleId}` with the edited values, then close and call `load()`. Keep slug editable (same validation as create: required, lowercase, 2–120 chars).
   - `+ Add topic` button posts `/api/v1/admin/modules/${moduleId}/topics`; stats Topics / Lessons / Published lessons / In review with hint `Current pathway defaults: {pathway.settings?.adaptivePolicy?.mode ?? '—'} adaptive`.
   - empty state `This module has no topics yet` / `Add a topic to start structuring lessons.`
   - reuse the old topic cards and TopicModal/LessonModal/ObjectiveModal posting to `/api/v1/admin/modules/${moduleId}/topics`, `/api/v1/admin/topics/${topicId}/lessons`, `/api/v1/admin/topics/${topicId}/objectives`; remove the module creation modal and pathway defaults card from this page.

- [ ] **Step 2: Rewire the remaining admin pages and navigation**

1. `admin/src/app/(portal)/layout.tsx`: nav item `{ href: '/modules', label: 'Modules', icon: '▤' }`.
2. `admin/src/app/(portal)/overview/page.tsx`:
   - `Overview.counts.modules` replaces `courses`; import `ModuleSummary`, `ModulesResponse` from `@/lib/types`.
   - fetch `Promise.all([api<Overview>('/api/v1/admin/overview'), api<ModulesResponse>('/api/v1/admin/modules')])`; store `moduleList.modules`.
   - button `Open modules →` href `/modules`; card title `Modules`; table headers `Module | Topics | Lessons | Published | Work in progress`; link `/modules/${module.id}`; empty text `No modules yet. Create your first module from the Modules page.`
3. `admin/src/app/(portal)/analytics/page.tsx`:
   - remove `CourseSummary`, `courseId`, selector, and two-step effect; fetch overview + `GET /api/v1/admin/pathway/analytics` together.
   - `PathwayAnalytics` interface `{ pathwayId: string; pathwayTitle: Record<string,string>; lessons: ...; difficultConcepts: ...; adaptiveDecisions: ... }`; `Overview.counts.modules`.
   - header subtitle `Completion, accuracy, concept mastery and adaptive decisions across the Language of Quran pathway. Preview sessions are excluded everywhere.`
   - render analytics directly; loading `Loading pathway analytics…`; empty rows `This pathway has no lessons yet.` and `No adaptive decisions recorded for this pathway yet.`; snapshot `Platform snapshot · {overview.counts.modules} modules · {overview.counts.lessons} lessons · ...`.
4. `admin/src/app/(portal)/lessons/[lessonId]/page.tsx`:
   - breadcrumb `Modules` → `/modules`, then `detail.context.moduleTitle` → `/modules/${lesson.moduleId}`, then lesson slug.
   - hints: `0–1; defaults to pathway/assessment node config.` and `Leave blank to use pathway gamification.`
   - review policy label: `Pathway-level review policy:` using `detail.context.pathwaySettings`.

- [ ] **Step 3: Delete the old courses pages**

Delete `admin/src/app/(portal)/courses/page.tsx` and `admin/src/app/(portal)/courses/[courseId]/page.tsx` (and the empty `courses` directory).

- [ ] **Step 4: Verify admin**

Run:
```bash
npm run typecheck:admin && npm run build:admin
! grep -rnE "/courses|courseId|courseTitle|courseSettings|Course workspace|Create course|New course|Open courses|>Courses<" admin/src
grep -rnE "Edit module|Delete module|PATCH|DELETE" 'admin/src/app/(portal)/modules/[moduleId]/page.tsx'
```
Expected: typecheck/build PASS; first grep produces no output; second grep shows the Edit module and Delete module UI and the PATCH/DELETE API calls.

- [ ] **Step 5: Commit**

```bash
git add admin
git commit -m "feat(admin): manage modules of the Language of Quran pathway"
```

---

### Task 4: Documentation and whole-workspace verification

**Files:**
- Modify: `README.md`, `docs/LEARNING_CONTENT_ENGINE.md`

- [ ] **Step 1: Update documentation references**

1. `README.md`: change the admin tree comment `courses` → `modules`.
2. `docs/LEARNING_CONTENT_ENGINE.md`: update the architecture overview, admin tree paths (`modules/page.tsx`, `modules/[moduleId]/page.tsx`), admin workspace section (Modules list/workspace copy, no create-course modal, module Edit/Delete actions including cascade warning), admin API table (`GET/POST /api/v1/admin/modules`, `GET/PATCH/DELETE /api/v1/admin/modules/:moduleId`, `GET /api/v1/admin/pathway/analytics`), learner endpoint table (`GET /api/v1/pathway/path`), and seed description (pathway title `زبانِ قرآن` / `Language of Quran`, slug `language-of-quran`). Keep mentions of the internal `courses` table only where discussing the DB singleton root.

- [ ] **Step 2: Run full verification**

Run:
```bash
npm run build:contracts
npm run typecheck:server
npm run test:server
npm run typecheck:admin
npm run build:admin
npm run test:mobile
npm run typecheck:mobile
```
Expected: all commands PASS.

- [ ] **Step 3: Commit**

```bash
git add README.md docs/LEARNING_CONTENT_ENGINE.md
git commit -m "docs: document modules of the Language of Quran pathway"
```

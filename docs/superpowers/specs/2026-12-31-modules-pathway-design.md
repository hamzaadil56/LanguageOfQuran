# Language of Quran Pathway + Modules — Design

- **Date:** 2026-12-31
- **Status:** Approved approach (Option 1 chosen by user)
- **Project:** Language of Quran (LOQ)

## Intent and why

The product offers exactly one complete learning pathway, **Language of Quran**. Admin currently exposes a Courses page where staff can create any number of courses, and both admin and mobile use "course" as a user-facing concept. That creates a misleading mental model: the items authors create are actually **modules** of the one Language of Quran pathway.

This change replaces the user-facing course concept with the fixed Language of Quran pathway and promotes the existing module level to the top-level authoring unit.

## Goals

- Admin manages **Modules** of the single Language of Quran pathway, with no "New course" option and no course listing.
- Authors can create, edit, and delete modules. Deleting a module cascades to its topics, lessons, versions, and learner progress after confirmation.
- A module workspace manages the module's metadata and its topics → objectives → lessons.
- Analytics and overview operate on the single pathway and report modules.
- Mobile presents the Language of Quran pathway and its modules without "course" wording.
- Shared contracts, server endpoints, admin pages, mobile code, tests, and main docs use pathway/module terminology.
- Existing database tables remain unchanged: one seeded `courses` row is retained as the internal pathway root.

## Non-goals

- No database migration or rename of `courses` / `modules` tables or columns.
- No support for multiple pathways.
- No admin UI for editing pathway title/settings (pathway metadata is seeded; defaults are display-only).
- No renaming of the design portal (`portal/`) screen/frame IDs such as `course-map`, and no renaming of mobile file paths/components such as `mobile/src/pages/course/CourseMapPage.tsx` (kept to avoid breaking portal handoff/source references).
- No changes to lesson authoring, workflow, content library, or activity engine semantics.

## Approaches considered

1. **Fixed pathway → modules (chosen).** One seeded `courses` row acts as the hidden pathway root; existing `modules` become the top-level items authored in admin. Matches product reality and keeps mobile navigation structure intact.
2. **Rename both levels (rejected).** Current course becomes module, current module becomes chapter/unit. Preserves four editable levels but forces a double rename and adds a new mobile module-selection layer.
3. **Labels only (rejected).** Leaves the multiple-course data model and creation affordance in place, which is the original misconception.

## Decisions

### Data and seed

- Keep the `courses` table as a singleton internal pathway root. No schema migration.
- `resolvePathway(db)` selects the oldest course row (`ORDER BY created_at ASC LIMIT 1`) and throws `notFound('Pathway not found')` when none exists. It is the only way services resolve the pathway.
- Seed the pathway as:
  - slug: `language-of-quran`
  - title: `{ ur: 'زبانِ قرآن', en: 'Language of Quran' }`
  - subtitle: `{ ur: 'قرآن سمجھنے کا سفر', en: 'A journey to understanding the Quran' }`
  - objective: `{ ur: 'قرآن کی زبان سمجھیں', en: 'Understand the language of the Quran' }`
- Seed existence check tests for any `courses` row (not the old slug) so rerunning seed without reset never creates a second pathway.
- The existing module `first-step`, its topic, and lessons remain seeded under the pathway.

### Contracts

- `packages/contracts/src/delivery.ts`: rename `coursePathSchema` → `pathwaySchema`, `CoursePathDTO` → `PathwayDTO`, and response field `course` → `pathway`.
- `packages/contracts/src/content.ts`: remove `createCourseSchema`; add `updateModuleSchema` with optional `slug`, `title`, `region`, `tagline`, `description`, `symbol`, `position`; courses are no longer creatable through contracts.

### Server API

- Remove all `/api/v1/admin/courses*` endpoints and the course-creation flow.
- Admin endpoints:
  - `GET /api/v1/admin/modules` → `{ pathway, modules }` where `pathway` has `id, slug, title, subtitle, objective, settings, updatedAt`, and each module has `id, slug, title, region, tagline, description, symbol, position, topicsCount, lessonsCount, publishedLessonsCount, draftVersionsCount, inReviewVersionsCount, updatedAt`.
  - `POST /api/v1/admin/modules` → creates a module under the resolved pathway; body is `createModuleSchema`; returns `{ module }`.
  - `GET /api/v1/admin/modules/:moduleId` → `{ pathway, module }` where `module` is the existing structure tree entry (metadata + topics → objectives & lessons → versions); unknown module is 404 `Module not found`; non-UUID is 400.
  - `PATCH /api/v1/admin/modules/:moduleId` → editors only; body is `updateModuleSchema`; updates title/region/tagline/description/symbol/slug/position; returns `{ module }`; audits `module.updated`; unknown module is 404 `Module not found`.
  - `DELETE /api/v1/admin/modules/:moduleId` → editors only; deletes the module (DB cascade removes topics, lessons, versions, sessions/progress); returns `{ deleted: true }`; audits `module.deleted`; unknown module is 404 `Module not found`.
  - `GET /api/v1/admin/pathway/analytics` → `{ pathwayId, pathwayTitle, lessons, difficultConcepts, adaptiveDecisions }`.
- Learner endpoint: replace `GET /api/v1/courses/:slug/path` with `GET /api/v1/pathway/path`; staff calls return 400 `LEARNER_REQUIRED`; returns `PathwayDTO`.
- `GET /api/v1/admin/overview` reports `counts.modules` instead of `counts.courses`.
- Lesson version detail context uses `pathwayTitle` / `pathwaySettings` and lesson uses `pathwayId`.
- OpenAPI document lists the new endpoints and `Admin Modules` tag.

### Admin UI

- Sidebar nav: `Modules` → `/modules`.
- `/modules` lists modules with counts/badges and a `+ New module` modal; shows a read-only "Pathway defaults" card from `pathway.settings`.
- `/modules/[moduleId]` is the module workspace with topics, objectives, and lessons; it keeps the existing add-topic/lesson/objective modals.
- The module workspace header has `Edit module` (modal prefilled with current module fields, PATCH, reload) and `Delete module` (confirmation warning that topics/lessons/versions/progress will be deleted, DELETE, then redirect to `/modules`); both are visible only to `canEdit` users.
- Delete the old `/courses` and `/courses/[courseId]` pages.
- Overview shows modules (not courses); Analytics has no selector and shows pathway analytics; Lesson builder breadcrumb uses Modules → module → lesson.

### Mobile

- `fetchPathway(options)` calls `GET /api/v1/pathway/path`; query key is `queryKeys.pathway(displayName?, locale)`.
- `JourneyMap.pathway` replaces `JourneyMap.course`; `CoursePathHeader` reads `model.pathway.title`.
- User-facing Urdu copy:
  - load error fallback: `نقشہ لوڈ نہیں ہو سکا`
  - empty state: `زبانِ قرآن میں ابھی کوئی ماڈیول شائع نہیں ہوا`
  - completed dock title: `زبانِ قرآن مکمل`
  - lesson screen back actions: `نقشے پر واپس`
- Footer testID: `pathway-map-footer`.

## Constraints

- No DB migration; existing `courses`/`modules` table and FK names stay.
- Internal historical mobile paths and portal frame IDs stay unchanged.
- Admin has no unit-test runner; verification is `npm run typecheck:admin`, `npm run build:admin`, and static grep for leftover course UI/API references.
- Server verification uses the existing Vitest integration suite against `language_of_quran_test`; mobile uses Jest.

## Review Focus

- **Stale course endpoints** (`/api/v1/admin/courses*`, `/api/v1/courses/default/path`) must be gone (404), not silently kept.
- **Unknown/malformed module IDs** must return 404 `Module not found` / 400 validation, never leak another module or crash, including on PATCH and DELETE.
- **Module edit/delete permissions and persistence:** reviewers get 403 on PATCH/DELETE; edits persist in the module workspace/list; a deleted module disappears from the list and returns 404 afterwards.
- **Role boundaries** must remain enforced: learners get 403 on admin module APIs; staff get 400 `LEARNER_REQUIRED` on the learner pathway endpoint.
- **Missing pathway root**: `resolvePathway` must return 404 rather than creating a row or throwing a raw error.
- **Old Urdu "کورس" copy or old client field names** must not remain in mobile source/tests; admin source must not reference `/courses` or `courseId`/`courseTitle`/`courseSettings`.

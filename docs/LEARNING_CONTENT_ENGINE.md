# Learning Content Engine & Admin Content Studio

> Backend-controlled, adaptive learning content platform for **Language of Quran**.
> The mobile app no longer needs hardcoded lessons, questions, answer options, or lesson sequences:
> authors design modules of the Language of Quran pathway in the Admin Content Studio, reviewers
> approve them, and the backend serves immutable published version snapshots to learners and
> explains every adaptive decision.

---

## Table of contents

1. [What was built](#1-what-was-built)
2. [Repository map](#2-repository-map)
3. [Quick start](#3-quick-start)
4. [Architecture](#4-architecture)
5. [Data model](#5-data-model)
6. [Content contracts & activity framework](#6-content-contracts--activity-framework)
7. [Lesson flow runtime](#7-lesson-flow-runtime)
8. [Adaptive learning](#8-adaptive-learning)
9. [Mastery model](#9-mastery-model)
10. [Spaced repetition (review scheduling)](#10-spaced-repetition-review-scheduling)
11. [Gamification, progress & analytics](#11-gamification-progress--analytics)
12. [Authoring workflow, validation & RBAC](#12-authoring-workflow-validation--rbac)
13. [Admin Content Studio guide](#13-admin-content-studio-guide)
14. [API reference](#14-api-reference)
15. [Mobile app integration](#15-mobile-app-integration)
16. [Seeded demo content & worked example](#16-seeded-demo-content--worked-example)
17. [Testing & verification](#17-testing--verification)
18. [Known limitations & next steps](#18-known-limitations--next-steps)

---

## 1. What was built

A production-shaped vertical slice of a data-driven learning platform, delivered as npm workspaces:

| Piece | Location | Stack | Purpose |
| --- | --- | --- | --- |
| Shared contracts | `packages/contracts` | TypeScript + Zod 4 | Single source of truth for content, flow, delivery, validation, and API payload schemas |
| Learning API | `server` | Fastify 5, Drizzle ORM, node-postgres, `@fastify/jwt`, scrypt | Auth, authoring, versioning, publishing, session runtime, adaptive engine, mastery, reviews, analytics, OpenAPI docs |
| Admin Content Studio | `admin` | Next.js 16 App Router, React 19, hand-written CSS | Pathway module workspace, lesson flow builder, 14 activity builders, alternatives, validation, workflow, preview simulator, analytics, library, audit log |
| Mobile learner | `mobile` (`@loq/mobile`) | React Native, Expo modules | Backend-driven Language of Quran pathway journey map and lesson player (published lessons, 14 activity renderers, RTL Arabic) |

Key guarantees implemented:

- **No hardcoded lesson content in the mobile app.** Pathway structure, lesson flow, prompts, options, hints, feedback, and answers are delivered by the API. The mobile app ships only generic renderers and presentation strings.
- **Immutable published snapshots.** Publishing compiles the lesson definition into a `compiled_snapshot` JSON blob on the version row; each `learning_sessions` row pins both the snapshot and its own runtime state, so later edits never mutate an in-flight or historical session.
- **Human review before publishing.** Draft → `in_review` → `published` → `archived`; reviewer approval is mandatory before publish; any `origin: "ai_draft"` activity additionally requires a non-empty human review note at publish time.
- **Deterministic adaptive logic.** Mastery, review scheduling, and adaptive recommendations are pure, explainable functions with reason codes — no generative AI in the core loop.
- **Typed, validated content.** Zod schemas validate every definition and every activity payload; semantic validation catches unreachable flows, missing answer keys, broken targets, etc.
- **RBAC + audit trail.** `admin`, `author`, `reviewer`, and `learner` tokens; every authoring/review/publish/preview action is written to `audit_logs`.
- **Multilingual content.** `LocalizedText = Record<locale, string>` (`ur`, `en`, `ar` supported in authoring UI); mobile prefers Urdu, then English, then any available locale; Arabic example blocks use RTL styling and Arabic fonts.

---

## 2. Repository map

```
.
├── packages/contracts/            # @loq/contracts — Zod schemas + inferred TS types
│   └── src/
│       ├── common.ts              # LocalizedText, RichTextBlock, enums, errors
│       ├── activities.ts          # 14 activity payload schemas, inputs, alternatives
│       ├── flow.ts                # sections/nodes/activities/transitions, settings, defaults
│       ├── content.ts             # pathway/module/topic/lesson/concept/asset inputs
│       ├── delivery.ts            # learner DTOs (path, session, attempt, hint, validation)
│       └── index.ts
├── server/
│   ├── drizzle/0000_*.sql         # generated migration
│   ├── src/
│   │   ├── app.ts                 # Fastify bootstrap, CORS, JWT, error mapping, /api/docs, /uploads
│   │   ├── index.ts               # HTTP entry point
│   │   ├── config.ts              # env configuration
│   │   ├── db/{schema,client,migrate,seed}.ts
│   │   ├── lib/{auth,password,errors}.ts
│   │   ├── modules/
│   │   │   ├── auth/routes.ts
│   │   │   ├── activities/registry.ts   # payload sanitisation + evaluation + feedback
│   │   │   ├── authoring/{routes,service,validation,repository}.ts
│   │   │   ├── learning/{routes,service,flowEngine,adaptive,mastery,review}.ts
│   │   │   └── analytics/service.ts
│   │   └── openapi.ts             # OpenAPI 3.0 document + Swagger UI page
│   └── test/{setup,unit.test,integration.test}.ts
├── admin/                         # @loq/admin — Next.js Content Studio (port 3000)
│   └── src/
│       ├── app/
│       │   ├── login/page.tsx
│       │   └── (portal)/
│       │       ├── overview/page.tsx
│       │       ├── modules/page.tsx
│       │       ├── modules/[moduleId]/page.tsx
│       │       ├── lessons/[lessonId]/page.tsx
│       │       ├── library/page.tsx
│       │       ├── analytics/page.tsx
│       │       └── audit/page.tsx
│       ├── components/
│       │   ├── ActivityEditor.tsx      # type-specific builders for all 14 types
│       │   ├── FlowPanel.tsx, NodeEditor.tsx
│       │   ├── AlternativesPanel.tsx
│       │   ├── ValidationWorkflow.tsx
│       │   ├── PreviewSimulator.tsx
│       │   ├── LessonAnalyticsPanel.tsx
│       │   └── ui.tsx
│       └── lib/{api,auth,format,activityDefaults,types}.ts
├── mobile/                        # @loq/mobile — React Native learner app
│   ├── src/
│   │   ├── shared/api/{config,client,engineApi}.ts
│   │   ├── shared/query/queryClient.ts
│   │   ├── models/engine/{types,reveal,sectionNotice}.ts
│   │   ├── models/journey/journeyMap.ts  # PathwayDTO → JourneyMap view model
│   │   ├── viewmodels/course/useJourneyMapViewModel.ts
│   │   ├── viewmodels/engine/useEngineLessonViewModel.ts
│   │   ├── components/engine/{ActivityRenderer,CompletionToast,ResultCelebration}.tsx
│   │   ├── pages/engine/EngineLessonPage.tsx
│   │   ├── pages/course/CourseMapPage.tsx  # pathway journey map (historical path kept)
│   │   ├── viewmodels/app/useAppViewModel.ts
│   │   └── app/AppNavigator.tsx
│   ├── android/, ios/             # native Android / iOS projects
│   ├── __tests__/                 # Jest tests (incl. engine.test.ts)
│   ├── App.tsx, index.js, app.json, babel.config.js, metro.config.js, jest.config.js
│   └── package.json
├── docs/LEARNING_CONTENT_ENGINE.md    # this document
├── README.md                      # monorepo overview + quick start
└── package.json                   # npm workspaces + root scripts
```

---

## 3. Quick start

### Prerequisites

- Node.js ≥ 22.11
- PostgreSQL 14+ (local or Docker)
- iOS Simulator / Android Emulator for the mobile app (optional)

### 1. Install dependencies

```bash
npm install
```

### 2. Start PostgreSQL and create databases

```bash
# macOS Homebrew example
pg_ctl -D /opt/homebrew/var/postgresql@14 -l /tmp/pg.log start
createdb language_of_quran
createdb language_of_quran_test
```

Default connection string: `postgres://localhost:5432/language_of_quran`.
Copy `server/.env.example` to `server/.env` to override `PORT`, `DATABASE_URL`, `JWT_SECRET`,
`PUBLIC_BASE_URL`, `UPLOADS_DIR`, or seed credentials.

### 3. Build contracts, migrate, and seed

```bash
npm run build:contracts     # emits packages/contracts/dist (types + JS used by server/admin)
npm run db:migrate          # applies server/drizzle/*.sql
SEED_RESET=true npm run db:seed
```

The seed command truncates learning/content tables (staff accounts are re-created) and loads the
Language of Quran pathway described in [section 16](#16-seeded-demo-content--worked-example).

Seeded staff accounts:

| Role | Email | Password | Capabilities |
| --- | --- | --- | --- |
| Admin | `admin@loq.local` | `admin123` | Everything: authoring, module management, review, publish, overview, audit |
| Author | `author@loq.local` | `author123` | Create/edit/delete modules, edit drafts, upload assets, submit for review, preview |
| Reviewer | `reviewer@loq.local` | `reviewer123` | Review, approve/request changes, publish, preview, analytics |

### 4. Run the API and Admin Studio

```bash
npm run dev:server          # Fastify on http://localhost:4000
npm run dev:admin           # Next.js on http://localhost:3000
```

- Admin Studio: <http://localhost:3000> (`admin@loq.local` / `admin123`; login page has one-click demo account fill buttons)
- API docs: <http://localhost:4000/api/docs> (also `/api/openapi.json`, `/api/v1/health`)

Production-style admin build:

```bash
npm run build:admin
npm run start -w @loq/admin
```

### 5. Run the mobile app

The React Native app is the `mobile/` workspace (`@loq/mobile`); root commands delegate to it.

```bash
npm start                   # Metro bundler (runs in mobile/)
npm run ios                 # or: npm run android
```

After moving the mobile project into `mobile/` (or on a fresh clone), refresh native dependencies
once: `cd mobile/ios && pod install` for iOS, and let Gradle sync/build in `mobile/android` for
Android. The native projects reference the hoisted root `node_modules` explicitly.

The app defaults to `http://localhost:4000` on iOS and `http://10.0.2.2:4000` on Android.
Override at runtime by setting `globalThis.__LOQ_API_URL__ = 'http://<your-lan-ip>:4000'` before
the app mounts (physical devices cannot reach `localhost`).

### Root scripts

| Script | Description |
| --- | --- |
| `npm run build:contracts` | Build `@loq/contracts` |
| `npm run db:migrate` / `npm run db:seed` / `npm run db:generate` | Drizzle migration and seed |
| `npm run dev:server` / `npm run typecheck:server` / `npm run test:server` | API dev, typecheck, Vitest |
| `npm run dev:admin` / `npm run typecheck:admin` / `npm run build:admin` | Admin dev, typecheck, Next build |
| `npm run typecheck` / `npm test` | Mobile TypeScript + Jest (aliases: `typecheck:mobile`, `test:mobile`) |
| `npm start` / `npm run ios` / `npm run android` / `npm run lint` | Mobile Metro, native run, lint |

---

## 4. Architecture

The system is split into five clear concerns that only communicate through typed contracts:

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Admin Content Studio       │        │  Mobile Learner App          │
│  (Next.js, port 3000)       │        │  (React Native)              │
│  module / flow / activity   │        │  guest auth → path → session │
│  builders, review, preview  │        │  generic activity renderer   │
└──────────────┬──────────────┘        └───────────────┬──────────────┘
               │ staff JWT                             │ learner JWT
               ▼                                       ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Fastify API  (/api/v1, OpenAPI at /api/docs)                         │
│                                                                       │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────┐  │
│  │ Content mgmt    │  │ Delivery         │  │ Learning progression│  │
│  │ authoring/*     │  │ learning/routes  │  │ flowEngine, mastery │  │
│  │ validation      │  │ session runtime  │  │ review, adaptive    │  │
│  └────────┬────────┘  └────────┬─────────┘  └──────────┬──────────┘  │
│           │                    │                       │             │
│           ▼                    ▼                       ▼             │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────┐  │
│  │ Activity registry│ │ Analytics service│ │ Audit log           │  │
│  │ sanitize/evaluate│ │ lesson/pathway/  │ │ every mutation      │  │
│  │ 14 types         │ │ platform metrics │ │                     │  │
│  └─────────────────┘  └──────────────────┘  └─────────────────────┘  │
└───────────────────────────────────┬──────────────────────────────────┘
                                    ▼
                        PostgreSQL (Drizzle ORM)
```

- **Content management** owns the single Language of Quran pathway → modules → topics → lessons,
  concepts/prerequisites, reusable content items, assets, and versioned lesson definitions.
  Nothing is served to learners from draft state.
- **Delivery** compiles a published version into a snapshot, creates a learner session pinned to
  that snapshot, and returns public activity items with answers stripped.
- **Learning progression** runs the session state machine (nodes, retries, gates, transitions),
  scores attempts, updates mastery/reviews/XP, and writes adaptive decisions.
- **Analytics** aggregates non-preview sessions only: lesson completion/accuracy/activity stats,
  concept mastery, adaptive decision counts, pathway rollups, and platform totals.
- **Adaptive learning** is a pure rule engine invoked after each attempt; it can only explain
  (`suggest`) or route (`enforce`) to activities/nodes that the author explicitly wired.

---

## 5. Data model

All tables live in `server/src/db/schema.ts`; the migration is
`server/drizzle/0000_freezing_blue_marvel.sql`.

### Content hierarchy & authoring

| Table | Notes |
| --- | --- |
| `admin_users` | Staff accounts (`admin`, `author`, `reviewer`), scrypt password hash, display name |
| `courses` | Internal singleton pathway root (one row): slug, localized title/subtitle/objective, `settings` JSON (locale list, review policy, mastery model, gamification, `aiReviewRequired`). No new rows are created through the API. |
| `modules`, `topics`, `learning_objectives` | Pathway structure; modules belong to the pathway root (`modules.course_id`); objectives link a concept and cognitive level |
| `lessons` | Belongs to topic; tracks `published_version_id` |
| `lesson_versions` | `version_number`, `status` (`draft`/`in_review`/`published`/`archived`), `settings`, reviewer fields, `compiled_snapshot` |
| `lesson_sections` | Ordered sections (`key`, localized title, icon, kind: lesson/practice/assessment/review) |
| `lesson_nodes` | Flow nodes: `kind` (`activity`/`assessment`/`result`), section, `key`, title, `config` JSON, position |
| `activities` | One row per version activity: type, prompt, instructions, `payload` JSON, hints, feedback, cognitive stage, difficulty, timing, scoring, origin (`human`/`ai_draft`), position |
| `activity_concepts`, `activity_objectives` | Many-to-many links driving mastery and objective coverage |
| `activity_alternatives` | Adaptive links: source activity → alternative activity (`simpler_activity`, `alternative_explanation`, `extra_example`, `harder_activity`), optional `concept_id` |
| `lesson_transitions` | Directed edges between nodes: priority, condition JSON, optional localized label |
| `concepts`, `concept_prerequisites` | Mastery concepts with weighted prerequisites (`min_mastery`, `is_hard`) |
| `content_items` | Reusable content library entries (`term`, `definition`, `example`, `rule`, `sentence`) with JSON data |
| `assets` | Uploaded audio/image/diagram/document metadata + `storage_key`; served from `/uploads/:key` |
| `audit_logs` | Actor, action, entity type/id, metadata JSON, timestamp |

### Learner state & history

| Table | Notes |
| --- | --- |
| `learners` | Guest/app learners (display name, locale, `is_guest`) |
| `lesson_progress` | Per learner + lesson status, best score, completion timestamps, XP |
| `learning_sessions` | Pinned `lesson_id`, `lesson_version_id`, `snapshot` JSON, `state` JSON, `status`, `is_preview`, timestamps |
| `session_items` | Per-session item instances with attempt count and status |
| `activity_attempts` | Response JSON, correctness, score, response time, hint count, idempotency key, feedback JSON |
| `hint_events` | Each hint revealed per session item |
| `mastery_evidence` | Per-attempt concept evidence (score, independence, transfer, stage, difficulty) |
| `concept_mastery` | Current mastery score/level/confidence/evidence count/breakdown per learner + concept |
| `review_items` | Spaced-repetition schedule (`due_at`, interval, ease factor, review counts, last outcome, status) |
| `xp_ledger` | XP awards with source and reference |
| `achievement_definitions`, `learner_achievements` | Achievement catalogue and unlocks |
| `adaptive_decisions` | Recorded decisions with action, reason code, explanation, inputs JSON |
| `learning_events` | Client event batch log (for future analytics/telemetry) |

Design notes:

- Lesson versions duplicate content rows (nodes/activities/transitions) per version, so editing a
  new draft never mutates the published version or any pinned session snapshot. Publishing archives
  the previously published version; its rows remain for audit.
- Session `state` JSON stores runtime progress (current node/item, attempt counters, gate results,
  totals, hints on current item, result payload) so the flow engine is resumable.
- Every preview session sets `is_preview = true` and uses a throwaway preview learner; all learner
  analytics, mastery/review queries, XP totals, and platform metrics exclude preview data.

---

## 6. Content contracts & activity framework

`@loq/contracts` defines every input and DTO with Zod; the same inferred types are used by server,
admin, and mobile (mobile uses `import type` only and a few local helpers so it has no runtime
dependency on the package build).

### Localized text & rich text

- `LocalizedText = Record<string, string>` with at least one non-empty locale key (typically `ur`, `en`; `ar` supported).
- `RichTextBlock` union: `paragraph`, `heading` (level 1–3), `bullet_list`, `callout` (`info`/`success`/`warning`), `example` (`arabic` + optional `translation`/`note`), `image`, `audio`, `table`.
- Explanation activities use `{ blocks: { version: 1, blocks: RichTextBlock[] } }`.

### Supported activity types

Each activity has a typed payload schema in `packages/contracts/src/activities.ts`, a dedicated
builder in `admin/src/components/ActivityEditor.tsx`, a public-payload sanitiser and evaluator in
`server/src/modules/activities/registry.ts`, and a renderer in
`mobile/src/components/engine/ActivityRenderer.tsx`.

| Type | Payload (authoring) | Delivered public payload (answers stripped) | Correct response shape |
| --- | --- | --- | --- |
| `explanation` | `blocks` rich-text doc | full blocks | `{ acknowledged: true }` (always correct) |
| `explore_collection` | `layout`, `caption?`, `items[{id, primary, secondary?, detail?}]` | full | `{ acknowledged: true }` |
| `mcq` | `options`, `selectionMode: single\|multiple`, `correctOptionIds` | `options`, `selectionMode` | `{ selectedOptionIds: string[] }` |
| `classification` | `items[{id, text, correctCategoryId}]`, `categories[{id, label}]` | `categories`, `items[{id, text}]` | `{ answers: Record<itemId, categoryId> }` |
| `matching` | `left[]`, `right[]`, `correctMatches: Record<leftId, rightId>` | `left`, `right` | `{ matches: Record<leftId, rightId> }` |
| `listening` | `audioAssetId?`, `replayLimit?`, `transcript?`, `options`, `correctOptionId` | `audioAssetId`, `replayLimit`, `hasTranscript`, `options` | `{ selectedOptionId }` |
| `speaking` | `targetText`, `targetTransliteration?`, `note?`, `maxSeconds`, `provider: manual\|external`, `passScore` | full (self/manual assessment by default) | `{ recorded: true, selfAssessment: 'good' \| 'again' }` |
| `fill_blank` | `parts` of text or `blank{id, acceptedAnswers, inputMode: text\|arabic, wordBank?}` | text parts + blank `id`/`inputMode`/`wordBank` (answers removed) | `{ answers: Record<blankId, string> }` |
| `ordering` | `items[]`, `correctOrderIds` | `items` | `{ order: string[] }` |
| `diagram` | `layout`, `interactive`, `nodes[{id, label, detail?, parentId?}]`, `edges?` | full | `{ acknowledged: true }` |
| `image_question` | `imageAssetId`, `alt`, `caption?`, `options`, `correctOptionId` | image fields + `options` | `{ selectedOptionId }` |
| `word_selection` | `tokens[{id, text, correct}]`, `instruction?` | `instruction`, `tokens[{id, text}]` | `{ selectedTokenIds: string[] }` |
| `comparison` | `columns`, `rows[{id, label, cells}]`, `footnote?` | full | `{ acknowledged: true }` |
| `scenario` | `scenario`, `passageArabic?`, `options`, `correctOptionId` | scenario/passage + `options` | `{ selectedOptionId }` |

Common activity fields (`activityInputSchema`): `key`, `nodeId`, `position`, `prompt`,
`instructions?`, `hints[]`, `feedback{correct, incorrect, byOption?, explanation?}`,
`cognitiveStage` (`attention`, `prior_knowledge`, `comprehension`, `encoding`, `retrieval`,
`application`), `communicationModes`, `difficulty` 1–5, `estimatedSeconds`, `scoring{weight,
masteryWeight}`, `conceptIds[]`, `objectiveIds[]`, `origin: human|ai_draft`.

Evaluation details (`registry.ts`):

- MCQ requires an exact set match; multi-select compares sets.
- Fill-blank trims/collapses whitespace; Arabic inputs are case-sensitive, Latin inputs
  case-insensitive; partial score = correct blanks / total blanks; all blanks must be correct.
- Speaking is manual by default: recorded and not self-assessed `again` counts as correct.
- `resolveFeedback` picks per-option feedback when present, otherwise correct/incorrect message,
  plus explanation and a `correctAnswerReveal` object (used by the mobile feedback card to show the
  correct option(s)/answers/matches/order/tokens).

---

## 7. Lesson flow runtime

### Definition shape (`lessonVersionDefinitionSchema`)

```jsonc
{
  "entryNodeId": "uuid | null",
  "sections": [{ "id": "uuid", "key": "attention", "title": { "ur": "…", "en": "…" }, "icon": "◈", "kind": "lesson", "position": 0 }],
  "nodes": [
    { "id": "uuid", "sectionId": "uuid | null", "key": "warmup", "kind": "activity | assessment | result", "title": {…}, "position": 0,
      "config": { "maxAttemptsPerItem": 2 } }
  ],
  "activities": [ /* activityInput, nodeId references nodes[].id */ ],
  "transitions": [
    { "id": "uuid", "fromNodeId": "uuid", "toNodeId": "uuid", "priority": 0, "condition": null, "label": {…} }
  ],
  "settings": {
    "feedbackPolicy": "immediate | end_of_node",
    "adaptivePolicy": { "mode": "off | suggest | enforce" },
    "reviewPolicy": { /* optional lesson override */ },
    "xp": 25,
    "gatePassThreshold": 0.8
  }
}
```

All ids in a definition must be UUIDs (enforced by contracts and the `PUT definition` endpoint).

### Node kinds

- **`activity`** — activities play sequentially; each item is retried on the same item until
  `node.config.maxAttemptsPerItem` (default 2). Once every activity in the node is completed, the
  node resolves its outgoing transitions using facts.
- **`assessment` (gate)** — activities are delivered sequentially with `maxAttemptsPerItem`
  defaulting to 1. After the last activity, the gate score is computed:
  - `scoringMode: "accuracy"` (default) → `correct / total`
  - `scoringMode: "weighted"` → Σ(score × activity weight) / Σ(weight)
  - `passThreshold` comes from `node.config.passThreshold`, falling back to
    `settings.gatePassThreshold`, then `0.8`.
  - Facts exposed: `gate.passed`, `gate.score` (the mode score), `gate.accuracy`,
    `gate.weightedScore`, `gate.correct`, `gate.total`, plus the final `attempt.*` facts.
- **`result`** — terminal node; reads `config.title` and `config.subtitle` (localized), computes
  lesson totals, awards XP, updates lesson progress/achievements, and completes the session.
  `config.nextLessonId` hints the next lesson on the result screen.

### Transitions & conditions

Transitions from a node are sorted by ascending `priority`; the first whose condition evaluates
truthy is taken. If none match, the engine completes with a synthesized result. Conditions:

```jsonc
null                                                     // unconditional
{ "fact": "gate.passed", "op": "eq", "value": true }     // op: eq | neq | gt | gte | lt | lte | in | contains
{ "all": [ /* conditions */ ] }                           // logical AND
{ "any": [ /* conditions */ ] }                           // logical OR
```

Facts available when leaving activity nodes: `attempt.correct`, `attempt.score`,
`attempt.attempts`, `attempt.hintsUsed`, `hint.used`, `session.totalAnswered`,
`session.totalCorrect`. Gate nodes also expose `gate.*` as above. Dots navigate nested objects.

### Retries, feedback & hints

- A wrong answer before the attempt limit keeps the learner on the same item and increments
  `attemptNumber`; the item is marked completed after a correct answer or when attempts reach the
  node limit.
- `settings.feedbackPolicy` is stored on the lesson (`immediate` shows feedback per attempt;
  `end_of_node` is available for future gate-end reveal; mobile currently renders attempt feedback
  returned by the API).
- Hints are requested one at a time (`POST /sessions/:id/hint`); each request logs a `hint_events`
  row, increments `hintsUsed`, and marks evidence as non-independent (score × 0.6 for mastery).
  `NO_MORE_HINTS` is returned when the list is exhausted.
- Attempts accept an optional `idempotencyKey` (unique per session) to protect against double
  submission.

### Snapshot pinning

On publish, `compileLessonVersion` resolves all referenced assets (URLs, alt/caption) and stores a
compiled snapshot on `lesson_versions.compiled_snapshot`. Launching a session copies that snapshot
into `learning_sessions.snapshot` and initialises `state`; the session endpoint builds
`publicPayload` through `sanitizeActivityPayload` on every read, so answers never leave the server
before evaluation. Resuming a session (`GET /sessions/:id`) returns the same current item or the
result.

---

## 8. Adaptive learning

Implemented in `server/src/modules/learning/adaptive.ts` as a deterministic decision tree; recorded
in `adaptive_decisions` with `action`, `reason_code`, `explanation` (Urdu + English), and `inputs`.

Policy modes (`lesson.settings.adaptivePolicy.mode`, default `suggest`):

- **`off`** — no decision is produced or routed.
- **`suggest`** — decisions are attached to the attempt result as an explainable recommendation;
  the learner stays on the authored flow.
- **`enforce`** — when a decision carries a `targetNodeId` (e.g. remediation alternative or harder
  activity), the engine routes the session to that node after the current item completes.

Decision order:

1. Wrong answer and `attemptNumber < maxAttempts`:
   - `repeat_activity` / `RETRY_WITH_HINT_AVAILABLE` when hints remain, else `RETRY_SAME_ACTIVITY`.
2. Wrong answer after attempts are exhausted:
   - If an alternative is configured for the activity's primary concept (or any alternative):
     map its kind to `simpler_activity` / `show_alternative_explanation` / `additional_example` /
     `increase_difficulty` with reason code `ALTERNATIVE_SIMPLER_ACTIVITY`,
     `ALTERNATIVE_EXPLANATION`, `ALTERNATIVE_EXTRA_EXAMPLE`, `ALTERNATIVE_HARDER_ACTIVITY`, and
     `targetNodeId` / `targetActivityId`.
   - Else if a hard prerequisite concept is below its required mastery: `review_prerequisite` /
     `PREREQUISITE_GAP`.
   - Else if concept mastery score < 0.4: `repeat_activity` / `LOW_MASTERY_REPEAT`.
   - Else: `schedule_review` / `SCHEDULE_REMEDIAL_REVIEW`.
3. Correct answer:
   - If concept is `mastered`, first attempt, no hints, activity difficulty ≥ 3, and a
     `harder_activity` alternative exists: `increase_difficulty` /
     `READY_FOR_HIGHER_DIFFICULTY` with a target node.
   - Else if concept is `mastered` and activity stage is `application`: `schedule_review` /
     `MAINTENANCE_REVIEW_SCHEDULED`.
   - Otherwise no recommendation (`null`).

Alternatives are author-managed per source activity through `POST/DELETE
/api/v1/admin/activities/:activityId/alternatives` and surfaced in the lesson builder's
**Adaptive alternatives** tab.

---

## 9. Mastery model

`computeMastery(evidences, model, reviewStats)` in `server/src/modules/learning/mastery.ts` is a
pure function over the latest 20 evidence items. Defaults live in `pathway.settings.masteryModel`:

- Weights: accuracy `0.35`, independence `0.20`, transfer `0.15`, retention `0.15`,
  consistency `0.15`.
- Levels: `developing ≥ 0.40`, `proficient ≥ 0.65`, `mastered ≥ 0.85` (below = `emerging`).
- `minEvidenceForMastery = 4`.

Components:

- **accuracy** — mean score of recent evidence.
- **independence** — mean score × 1.0 when first attempt with no hints, else × 0.6.
- **transfer** — mean score on transfer evidence (cognitive stage `application` or difficulty ≥ 4);
  with no transfer evidence, 60% of accuracy, so recognition alone cannot reach mastery.
- **retention** — with review history: 50% review success ratio + 50% accuracy; without: 50% of accuracy.
- **consistency** — `min(1, evidenceCount / minEvidenceForMastery)`.
- `masteryScore = clamp01(weightedAverage × confidence)` where
  `confidence = min(1, evidenceCount / minEvidenceForMastery)`. A single correct answer therefore
  yields a low score (~21% in the seeded demo) and never mastery.

Evidence is written only when an item completes (correct or attempts exhausted); a row is stored
per linked concept with score, stage, difficulty, independence and transfer flags. Mastery is
recomputed immediately and returned in `attempt.masteryUpdates` (score, level, confidence,
evidence count, breakdown).

---

## 10. Spaced repetition (review scheduling)

`server/src/modules/learning/review.ts` implements a deterministic ladder driven by
`pathway.settings.reviewPolicy` (lesson `reviewPolicy` can override intervals):

- Defaults: `initialIntervalHours: 24`, `intervalsDays: [1, 3, 7, 14, 30]`, `growthFactor: 1.5`,
  `lapseFactor: 0.5`, `maxIntervalDays: 120`.
- First review: success uses `min(ladder[0], initialIntervalHours/24)` (clamped ≥ 0.25 day);
  failure uses that interval × `lapseFactor`.
- Subsequent success: next ladder index interval, grown interval = current × `growthFactor`,
  clamped to `maxIntervalDays`; ease +0.05; review count +1.
- Failure (lapse): interval = max(0.5, current × `lapseFactor`) (clamped to max), index resets
  to 0, ease −0.2 (floor 1.3), review count +1.

Each completed activity attempt with linked concepts updates/creates `review_items` for the
learner-concept pair. Learners can list due reviews via `GET /api/v1/learners/me/review-items`;
the platform metric `dueReviews` counts active items with `due_at <= now()`.

---

## 11. Gamification, progress & analytics

- **XP**: `gamification.xpPerActivity` (default 10) is credited to the ledger for each completed
  activity item (not preview); `xpPerLesson` (default 25) is added on lesson completion. Result
  payload exposes `xpEarned`.
- **Levels**: `level = floor(xp / 100) + 1` (pathway learner summary).
- **Progress/unlocks**: completing a lesson updates `lesson_progress`; the pathway path exposes
  lesson status `locked`/`available`/`in_progress`/`completed`, unlocks the next lesson according
  to sequence (previous lesson completed), and returns module/topic status, milestones from lesson
  sections, `nextLessonId`, `completedLessons`, `totalLessons`.
- **Achievements**: seeded definitions `first_lesson`, `concept_mastered`, `xp_100`; unlocking is
  evaluated at lesson completion and stored in `learner_achievements`.
- **Streaks**: consecutive active days are computed from completion history and returned in learner
  progress (`getStreak`); dedicated streak/achievement UI is future work.
- **Analytics** (`server/src/modules/analytics/service.ts`):
  - Lesson: sessions started/completed/active/stale active/abandoned, completion rate, average
    score, per-activity attempts/learners/accuracy/average attempts/hints/average response time,
    concept mastery averages, adaptive decision counts by action/reason.
  - Pathway: per-lesson sessions/completions/completion rate/average score, difficult concepts
    (average mastery < 0.65, top 10), adaptive decision counts.
  - Platform: active learners, sessions, completions, attempts, average accuracy, XP awarded, due
    reviews (all excluding preview-only learners/sessions), plus top lessons.
  - Preview sessions and preview learners are excluded from every analytics query.

---

## 12. Authoring workflow, validation & RBAC

### Lifecycle

```
draft ──submit-review──▶ in_review ──approve──▶ in_review (reviewedBy set) ──publish──▶ published
  ▲                          │                                                              │
  └────request_changes───────┘                                         new publish archives ─▶ archived
```

- **Draft** is the only editable state (`PUT .../definition`, alternatives add/remove, cloning).
  In-review, published, and archived versions reject edits with `409 VERSION_IMMUTABLE`.
- **Submit for review** validates first; validation errors block submission (`422
  VALIDATION_FAILED`).
- **Review** (`POST .../review` with `decision: approve | request_changes`): approve records
  `reviewedBy`/`reviewNote` but keeps the version `in_review`; request changes returns it to
  `draft` with the note.
- **Publish** requires `in_review` + `reviewedBy` (else `422 REVIEW_REQUIRED`). Any activity with
  `origin: "ai_draft"` requires a non-empty review/publish note when `pathway.settings.aiReviewRequired`
  is true (else `422 AI_REVIEW_NOTE_REQUIRED`). Publishing compiles the snapshot, archives the
  previous published version, updates the lesson's `publishedVersionId`, and writes audit logs.
- Creating a new version (`POST /api/v1/admin/lessons/:lessonId/versions` with optional
  `cloneFromVersionId`) copies the definition into `max(versionNumber)+1` as a draft.
- Lessons with a published version are visible/unlockable on the learner path; lessons without one
  are shown as locked/unpublished drafts only in the admin workspace.

### Validation rules (`server/src/modules/authoring/validation.ts`)

Errors block publish/submit; warnings inform authors.

- Definition: at least one node (`NO_NODES`); unique section/node/activity/transition ids; section
  title present; valid entry node (`MISSING_ENTRY_NODE`); activity `nodeId` must reference a node
  in the definition; result nodes cannot contain activities (`RESULT_NODE_HAS_ACTIVITY`);
  assessment threshold 0–1 (`INVALID_PASS_THRESHOLD`).
- Activities: payload validated against its type schema (all Zod issues reported); unique hint ids;
  MCQ option ids unique and all `correctOptionIds` exist; accepted answers non-empty; blank ids
  unique and at least one blank; ordering `correctOrderIds` must cover all items; matching
  `correctMatches` must cover every left id with valid right ids; listening/image/scenario
  `correctOptionId` must be a valid option id; classification `correctCategoryId` must exist in
  categories.
- Transitions: endpoints must exist; no self loops; priorities non-negative; every non-result node
  should have a reachable path to a result node.
- Reachability: nodes unreachable from the entry node produce warnings; missing result node
  produces `NO_RESULT_NODE`; no sections produces `NO_SECTIONS`; AI-draft activities without
  recorded human review produce a validation error when `requireReviewForAi` is set (in_review /
  published checks).
- `POST .../validate` accepts `{ definition? }` to validate unsaved edits; the builder calls save
  first so stored validation matches.

### RBAC

| Action | admin | author | reviewer | learner |
| --- | --- | --- | --- | --- |
| Read admin endpoints (overview, modules, versions, library, analytics, audit) | ✅ | ✅ | ✅ | ❌ |
| Create/edit/delete modules and pathway structure, concepts, content items, assets, draft definitions, alternatives, clone versions | ✅ | ✅ | ❌ | ❌ |
| Submit for review | ✅ | ✅ | ❌ | ❌ |
| Approve / request changes / publish | ✅ | ❌ | ✅ | ❌ |
| Preview sessions (`preview: true`) & auto-answer | ✅ | ✅ | ✅ | ❌ |
| Learner path, sessions, attempts, hints, own progress | ❌ | ❌ | ❌ | ✅ |

Tokens: JWT signed by `@fastify/jwt` with `{ sub, role, type: 'admin' | 'learner', email? }`.
Staff login uses scrypt-hashed passwords; learners use `POST /api/v1/auth/learner/guest` with a
display name and locale.

---

## 13. Admin Content Studio guide

Runs at <http://localhost:3000>. Auth token and user are stored in `localStorage`
(`loq_admin_token`, `loq_admin_user`); `NEXT_PUBLIC_API_URL` defaults to `http://localhost:4000`.

### Sign in (`/login`)

- Email/password form plus clickable demo accounts (Admin, Author, Reviewer) that fill the form.
- Role-aware navigation: authors see authoring actions; reviewers see review/publish actions; the
  audit log link is visible to all staff (endpoint is staff-readable).

### Overview (`/overview`)

- KPI cards: published versions (with in-review count), learners and sessions, lesson completion,
  and average accuracy (with attempts and XP awarded).
- Modules table (topics, lessons, published lessons, draft/in-review badges) linking to module
  workspaces, plus recent audit entries.

### Modules (`/modules`, `/modules/[moduleId]`)

- Module cards show slug, localized title/description, topics count, published lessons, draft and
  in-review badges, total lessons, and updated date.
- Editors get a **+ New module** modal (slug, localized title/region/tagline/description, symbol,
  position); position defaults to the next integer after the current modules' highest position.
  Modules are ordered by `position` ascending, then `slug` ascending, in both the admin structure
  and the learner pathway. There is no pathway creation UI because the Language of Quran pathway
  is fixed and seeded.
- A read-only **Pathway defaults** card summarises adaptive default, review intervals, and
  gamification defaults from pathway settings.
- Module workspace (`/modules/[moduleId]`): breadcrumb back to Modules, module stat cards (topics,
  lessons, published lessons, in-review lessons), and a tree of topics → objectives and lessons
  with modals to add topics, lessons, and objectives.
- Editors get **Edit module** (prefilled modal for slug/title/region/symbol/tagline/description/
  position, `PATCH`) and **Delete module** (confirmation warning that topics, lessons, versions,
  and learner progress will be deleted, then `DELETE` and redirect to `/modules`).
- Each lesson row shows published/unpublished status, latest and draft version badges, and links to
  the lesson builder.

### Lesson builder (`/lessons/[lessonId]`)

Header shows a Modules → module → lesson breadcrumb, status badge, version selector context,
unsaved-changes badge, and **Save draft** (persists the whole definition with
`PUT /admin/versions/:versionId/definition`).
Also supports version switching and creating a new draft from published/archived versions in the
workflow tab.

Tabs:

1. **Flow builder**
   - Left outline (`FlowPanel`): entry node selector, sections with nodes, node buttons showing kind,
     start badge, activity count and outgoing transition summaries; add-node controls (activity /
     assessment / result, section picker).
   - Sections modal: add/remove/reorder sections, edit key/title/icon/kind; deleting a section moves
     its nodes to unsectioned.
   - Center panel when no node selected: **Lesson settings** (feedback policy, adaptive policy
     mode, gate pass threshold, lesson XP override, review intervals ladder, pathway review policy
     summary), flow-at-a-glance counts, quick guide.
   - Node editor (`NodeEditor`): localized node title, kind, section, key; per-kind config
     (`maxAttemptsPerItem` for activity; `passThreshold`, `scoringMode`, `maxAttempts` for
     assessment; result title/subtitle); activity list with add (14 types), reorder, edit, delete;
     transitions editor with target node, priority, localized label, condition builder (fact/op/value
     with autocomplete suggestions, simple/compound JSON mode, `all`/`any` support), remove.
   - Activity editor (`ActivityEditor`): type-specific builders for every activity type:
     - explanation: rich-text block editor (paragraph, heading, bullet list, callout, example,
       image, audio, table)
     - explore_collection / diagram / comparison tables and item lists
     - mcq / listening / image_question / scenario options with correct selection
     - classification categories + items with category mapping
     - matching left/right lists with correct match mapping
     - fill_blank inline parts with accepted answers, input mode and word bank
     - ordering items with correct order selection
     - word_selection tokens with correct flag
     - speaking target text/transliteration/note/duration/provider
     - common sections: prompt/instructions (ur/en), hints, feedback (correct/incorrect/byOption/
       explanation), cognitive stage, communication modes, difficulty, estimated seconds, scoring
       weight/mastery weight, concept and objective checkboxes, origin (`human`/`ai_draft`), and a
       raw payload JSON editor with **Apply JSON** for advanced edits/validation.
2. **Adaptive alternatives**
   - Explains suggest vs enforce modes; lists configured alternatives (source activity, kind,
     alternative activity, target node, concept) with remove action; add form links a source and
     target activity from the same saved draft. Activities must exist in the database, so save the
     draft before adding alternatives.
3. **Validation & workflow**
   - Re-validate, error/warning badges and issue list with paths.
   - Workflow panel: step badges, version dates, AI-draft warning, recorded reviewer approval,
     blockers (unsaved changes, validation errors), submit for review (author/admin), review
     approve / request changes (reviewer/admin), publish (reviewer/admin), create new draft /
     clone from published/archived.
   - Versions table with open action.
4. **Learner preview**
   - Launches `POST /lessons/:id/sessions { preview: true }` against the latest draft (or published)
     snapshot using a throwaway preview learner. Simulates the learner screen (prompt, payload
     preview, assets, meta badges, progress), buttons to **Simulate correct answer** / **Simulate
     wrong answer** (`POST /sessions/:id/preview/auto-answer`), feedback/recommendation/mastery
     updates, and an **Engine trace** panel of each step, decision, reason code and mastery delta.
     Previews are excluded from learner analytics, path progress, XP, mastery, and reviews.
5. **Analytics**
   - Preview-excluded lesson metrics: sessions started/completed/active/abandoned, completion rate,
     average score, activity performance table (attempts, learners, accuracy, avg attempts, hints,
     avg response time), concept mastery table, adaptive decisions table. Refreshes when the tab
     is opened.

### Content Library (`/library`)

- **Concepts**: cards with localized titles/tags, prerequisite badges; add prerequisite form
  (concept, min mastery, hard gate). Create concept modal (slug auto-derived from English title,
  localized title/description, tags).
- **Content items**: table of reusable terms/definitions/examples/rules/sentences; create modal
  with kind templates and editable JSON data.
- **Assets**: table of uploaded media with previews, URLs, kind, mime type/size, alt/caption and
  upload modal (base64 upload; audio/image/diagram/document; 25 MB limit).

### Analytics (`/analytics`)

- Pathway analytics for the single Language of Quran pathway (no selector): KPI cards for
  learners/sessions, completion rate, average accuracy, XP awarded and due reviews.
- Lesson performance table linking to builders; difficult concepts (average mastery < 65%);
  adaptive decision counts.

### Audit Log (`/audit`)

- Latest 200 entries with timestamp, actor name/email, action badge, entity type/id and metadata
  JSON; client-side filter across action, entity, actor, and metadata.

---

## 14. API reference

Base URL: `http://localhost:4000`. Interactive docs: `GET /api/docs`; machine-readable spec:
`GET /api/openapi.json`. Errors use `{ "error": { "code", "message", "details?" } }` with
appropriate 4xx/5xx status.

### Auth & health

| Method & path | Auth | Description |
| --- | --- | --- |
| `GET /api/v1/health` | — | Liveness (`{status, service, time}`) |
| `POST /api/v1/auth/admin/login` | — | `{email, password}` → `{token, user}` |
| `GET /api/v1/auth/me` | any token | Current admin/learner user |
| `POST /api/v1/auth/learner/guest` | — | `{displayName?, locale?}` → `{token, user}` |

### Admin authoring & governance

| Method & path | Role | Description |
| --- | --- | --- |
| `GET /api/v1/admin/overview` | staff | Counts (including `modules`), recent audit, platform learning metrics |
| `GET /api/v1/admin/modules` | staff | `{ pathway, modules }`: pathway metadata + module summaries (topics/lessons/published/draft/in-review counts) |
| `POST /api/v1/admin/modules` | editor | Create module in the pathway (`slug`, localized title/region/tagline/description, symbol, position) |
| `GET /api/v1/admin/modules/:moduleId` | staff | `{ pathway, module }` workspace tree: topics → objectives & lessons → versions |
| `PATCH /api/v1/admin/modules/:moduleId` | editor | Update module metadata (`updateModuleSchema` optional fields) |
| `DELETE /api/v1/admin/modules/:moduleId` | editor | Delete module; DB cascade removes topics, lessons, versions, and learner progress |
| `GET /api/v1/admin/pathway/analytics` | staff | Pathway analytics: lessons, difficult concepts, adaptive decisions |
| `POST /api/v1/admin/modules/:moduleId/topics` | editor | Add topic |
| `PATCH /api/v1/admin/topics/:topicId` | editor | Update topic |
| `POST /api/v1/admin/topics/:topicId/objectives` | editor | Add learning objective linked to a concept |
| `POST /api/v1/admin/topics/:topicId/lessons` | editor | Create lesson + initial draft version |
| `GET /api/v1/admin/concepts` | staff | Concepts with prerequisites |
| `POST /api/v1/admin/concepts` | editor | Create concept |
| `POST /api/v1/admin/concepts/:conceptId/prerequisites` | editor | Link prerequisite (`prerequisiteConceptId`, `minMastery`, `isHard`) |
| `GET /api/v1/admin/content-items` | staff | List reusable content items |
| `POST /api/v1/admin/content-items` | editor | Create content item |
| `GET /api/v1/admin/assets` | staff | List assets with public URLs |
| `POST /api/v1/admin/assets` | editor | Upload asset (`filename`, `mimeType`, `kind`, `dataBase64`, `alt?`, `caption?`) |
| `GET /api/v1/admin/lessons/:lessonId/versions` | staff | `{versions: [...]}` |
| `POST /api/v1/admin/lessons/:lessonId/versions` | editor | Create draft (optionally `{cloneFromVersionId}`) → version detail |
| `GET /api/v1/admin/versions/:versionId` | staff | Version detail (version, lesson, context, definition, validation, alternatives, versions) |
| `PUT /api/v1/admin/versions/:versionId/definition` | editor | Validate + save full definition (draft only) → version detail |
| `POST /api/v1/admin/versions/:versionId/validate` | staff | `{definition?}` → `{validation:{errors,warnings}, counts}` |
| `POST /api/v1/admin/versions/:versionId/submit-review` | editor | `{note?}`; requires zero validation errors |
| `POST /api/v1/admin/versions/:versionId/review` | reviewer | `{decision: 'approve' \| 'request_changes', note?}` |
| `POST /api/v1/admin/versions/:versionId/publish` | reviewer | `{note?}`; requires approval; AI drafts require note |
| `POST /api/v1/admin/activities/:activityId/alternatives` | editor | `{alternativeActivityId, kind, conceptId?}` |
| `DELETE /api/v1/admin/activities/:activityId/alternatives/:targetActivityId?kind=` | editor | Remove alternative |
| `GET /api/v1/admin/lessons/:lessonId/analytics` | staff | Lesson analytics |
| `GET /api/v1/admin/audit-logs?limit=50` | staff | Latest audit entries (max 200) |

### Learner delivery & progression

| Method & path | Auth | Description |
| --- | --- | --- |
| `GET /api/v1/learners/me` | learner | XP, level, streak, completions, mastery |
| `GET /api/v1/learners/me/review-items` | learner | Due/active review items |
| `GET /api/v1/learners/me/recommendations` | learner | Deterministic recommendations from mastery/reviews/prerequisites |
| `POST /api/v1/learners/me/events` | learner | Batch learning events (max 100) |
| `GET /api/v1/pathway/path` | learner | Single Language of Quran pathway (`PathwayDTO`); staff tokens receive 400 `LEARNER_REQUIRED` |
| `POST /api/v1/lessons/:lessonId/sessions` | learner or staff (preview) | Resume active session or launch new session pinned to published (or draft for preview) snapshot |
| `GET /api/v1/sessions/:sessionId` | owner / staff preview | Session view with current public item or result |
| `POST /api/v1/sessions/:sessionId/hint` | owner / staff preview | `{itemId}` → next hint |
| `POST /api/v1/sessions/:sessionId/attempts` | owner | `{itemId, response, responseTimeMs?, idempotencyKey?}` → `AttemptResult` |
| `POST /api/v1/sessions/:sessionId/preview/auto-answer` | staff | `{itemId, mode:'correct'\|'wrong', responseTimeMs?}` → `AttemptResult` |
| `POST /api/v1/sessions/:sessionId/events` | learner | Session-scoped event batch |

#### Example: learner flow

```bash
# 1. Guest learner
curl -s -X POST http://localhost:4000/api/v1/auth/learner/guest \
  -H 'content-type: application/json' \
  -d '{"displayName":"Ali","locale":"ur"}'
# → {"token":"…","user":{"id":"…","role":"learner","displayName":"Ali","locale":"ur"}}

# 2. Pathway path
curl -s http://localhost:4000/api/v1/pathway/path \
  -H "authorization: Bearer $TOKEN"

# 3. Launch / resume a lesson session
curl -s -X POST http://localhost:4000/api/v1/lessons/<lessonId>/sessions \
  -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' -d '{}'

# 4. Submit an attempt
curl -s -X POST http://localhost:4000/api/v1/sessions/<sessionId>/attempts \
  -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"itemId":"<itemId>","response":{"selectedOptionIds":["letters"]},"responseTimeMs":1200}'
```

`AttemptResult` shape: `{ attemptId, itemId, correct, score, maxScore, attemptNumber, feedback:
{kind, message?, explanation?, correctAnswerReveal?}, masteryUpdates[{conceptId, conceptTitle,
masteryScore, masteryLevel, confidence, breakdown, evidenceCount}], recommendation: {action,
reasonCode, explanation, conceptId?, targetNodeId?, targetActivityId?} | null, sessionStatus,
nextItem, result }`.

`LearningSessionDTO` shape: `{ id, lessonId, lessonVersionId, status, isPreview, lessonTitle,
currentItem | null, result | null, startedAt }`; `currentItem` includes `itemId, activityId,
sessionId, nodeId, nodeKind, section, activityType, schemaVersion, prompt, instructions?,
publicPayload, assets[], hintsAvailable, hintsUsed, attemptNumber, meta{cognitiveStage,
communicationModes, difficulty, estimatedSeconds, conceptIds}, progress{current,total,percent}`.

---

## 15. Mobile app integration

### Backend client (`mobile/src/shared/api`)

- `config.ts`: resolves `API_BASE_URL` (`globalThis.__LOQ_API_URL__` → platform default
  `http://localhost:4000` / `http://10.0.2.2:4000`) and exposes `isBackendEnabled()` (false under
  Jest unless `globalThis.__LOQ_ENABLE_BACKEND__` is set).
- `client.ts`: fetch wrapper with JSON parsing, bearer token, `EngineApiError` (status + code) and
  Urdu error descriptions (`describeEngineError`).
- `engineApi.ts`: caches a guest learner token in memory/localStorage, auto-registers a guest on
  demand, retries once on 401 (e.g. after DB reset), and exposes `fetchPathway`,
  `launchLessonSession`, `fetchLessonSession`, `submitLessonAttempt`, `requestLessonHint`.
  `fetchPathway(options)` calls `GET /api/v1/pathway/path` and returns `PathwayDTO`.
- `queryClient.ts`: shared React Query keys — `queryKeys.pathway(displayName?, locale)` for the
  pathway map and `queryKeys.lessonSession(lessonId)` for lesson sessions.

### Screens & wiring

- **Journey map** (`mobile/src/pages/course/CourseMapPage.tsx` + `useJourneyMapViewModel` +
  `mobile/src/models/journey/journeyMap.ts`): the default screen after onboarding. React Query
  loads `fetchPathway({ displayName, locale: 'ur' })` under `queryKeys.pathway(displayName, 'ur')`;
  `buildJourneyMap` maps the `PathwayDTO` into `JourneyMap` (`pathway` metadata, modules as
  chapters, topics, lesson nodes, and the next-lesson dock). `CoursePathHeader` reads
  `model.pathway.title` and renders the active module banner; `LearningPath` renders the selected
  module's topic banners and concentric lesson nodes. The footer dock
  (`testID="pathway-map-footer"`) starts the next lesson when one is available; a completed
  pathway shows the disabled button and title `زبانِ قرآن مکمل` with `تمام اسباق مکمل`. Empty and
  mastery-blocked pathways show their own disabled status copy (`دستیاب نہیں`) instead of the
  completion copy. Loading, error (`نقشہ لوڈ نہیں ہو سکا` fallback with retry) and empty
  (`زبانِ قرآن میں ابھی کوئی ماڈیول شائع نہیں ہوا`) states are handled on the map itself.
  Tapping a lesson opens `EngineLessonPage`; returning refreshes the pathway.
- **Lesson player** (`mobile/src/pages/engine/EngineLessonPage.tsx` +
  `useEngineLessonViewModel`): launches/resumes a session, renders the learner screen (progress
  header with Urdu digits, section label, type badge, attempt badge, difficulty, prompt,
  instructions), delegates the activity to `ActivityRenderer`, collects responses, shows server
  feedback (correct/incorrect message, explanation, readable correct-answer reveal, adaptive
  recommendation/reason code, mastery updates), hint button (`POST .../hint`) with remaining count
  and hint card, next/retry action (`advance`), and a result screen with title/subtitle, score,
  XP, concept mastery bars, restart, and back-to-map action (`نقشے پر واپس`).
- **Navigation** (`mobile/src/viewmodels/app/useAppViewModel.ts`, `mobile/src/app/AppNavigator.tsx`): new route
  `engine-lesson` with `activeEngineLesson`; `openEngineLesson(lessonId, title)` from the journey
  map; `returnToCourse` clears the active lesson and returns to the map (historical action name
  kept).
- **Activity renderer** (`mobile/src/components/engine/ActivityRenderer.tsx`): generic, data-driven
  renderers for all 14 types with shared visuals and RTL Arabic styling (`writingDirection: 'rtl'`,
  `textAlign: 'right'`, Noto Naskh/Sans Arabic fonts):
  - explanation blocks (paragraph, heading, bullet list, callout, example, image/audio placeholders,
    table), explore collection cards, MCQ single/multiple selection, classification item→category
    chips, matching tap-left-then-right pairs with match markers, listening audio card + options,
    speaking record + self-assessment, fill-blank inline inputs + word bank, ordering with up/down
    controls, diagram tree with indented child nodes and edge list, image question with remote
    image from delivered assets, word selection token chips, comparison table, scenario passage +
    options. Non-graded types submit `{ acknowledged: true }` via their continue button.
- **Reveal helper** (`mobile/src/models/engine/reveal.ts`): converts `correctAnswerReveal` ids into
  readable Urdu/Arabic lines using only the delivered public payload (options, blanks, matches,
  order, tokens, categories).
- **Localized text**: mobile prefers `ur`, then `en`, then `ar`/first available
  (`pickLocalized`).

### Mobile tests

`mobile/__tests__/engine.test.ts` covers locale preference, reveal formatting for MCQ/fill-blank/
matching/ordering/classification/word selection, guest-token caching and auth header,
`fetchPathway`/attempt envelope, and API error wrapping. Other suites cover onboarding, the
pathway journey map/model (`journeyMap.test.ts`, `courseMapPage.test.tsx`), lesson experience,
journey chrome, level nodes, and design tokens. `mobile/jest.config.js` ignores `node_modules` and
test fixtures; root `npm test` / `npm run test:mobile` delegates to `@loq/mobile`. Mobile tests
import `@loq/contracts` only as erased TypeScript types, so Jest has no runtime dependency on the
contracts build.

---

## 16. Seeded demo content & worked example

The seed (`server/src/db/seed.ts`) reuses the repository's existing Huruf al-Hijja / Harakat
lesson material as backend data — no new Arabic grammar was invented. It creates:

- Staff accounts (`admin@loq.local`, `author@loq.local`, `reviewer@loq.local`).
- **Concepts** (5): `huruf-al-hijja` (root), `harakat` (prerequisite: huruf ≥ 0.5), and
  `harakat-fatha` / `harakat-kasra` / `harakat-damma` (each prerequisite: harakat ≥ 0.5).
- **Content items** (3): `huruf-al-hijja-definition` (definition), `harakat-definition`
  (definition), and `example-baa-harakat` (example: `بَ بِ بُ` with explanation).
- **Assets** (8): audio files copied from the existing prototype audio set
  (`letter-01.wav`…`letter-05.wav`, `haraka-01.wav`…`haraka-03.wav`) into the uploads directory and
  registered with metadata.
- **Achievement definitions**: `first_lesson`, `concept_mastered`, `xp_100`.
- **Pathway** `language-of-quran` (`زبانِ قرآن` / "Language of Quran", subtitle `قرآن سمجھنے کا
  سفر` / "A journey to understanding the Quran", objective `قرآن کی زبان سمجھیں` / "Understand the
  language of the Quran"), stored as the singleton internal `courses` row, with module
  `first-step` ("پہلا قدم" / "The First Step"), topic `huruf-wa-harakat`, three topic objectives,
  and three lessons:
  1. `huruf-al-hijja` — **published v1**: 4 sections (توجہ / سمجھ / مشق / امتحان), 12 nodes
     (warm-up MCQ, explanation, explore collection, harakat explanation, classification, extra
     example, matching, practice quiz MCQs, ordering, word selection, listening, assessment gate,
     remediation, result), 18 activities, 14 transitions.
     - Worked flow: `warmup → explain-letters → explore-letters → explain-harakat → classify`.
       From `classify`, if `attempt.correct == false` transition priority 0 goes to `extra-example`
       (the configured adaptive alternative, `kind: extra_example`, concept `harakat`), otherwise
       priority 1 goes to `matching`; `extra-example → matching`. Then `practice-quiz → listening →
       gate`.
     - Gate (`passThreshold 0.8`, accuracy mode, max 1 attempt per item) exposes `gate.passed`;
       transition priority 0 routes to `result` when passed, otherwise priority 1/2 routes to
       `remediation`, which loops back to `gate`. `result` title: "شاباش! حروف اور حرکات کا سبق مکمل
       ہو گیا".
     - Includes one alternative link: `act-classify → act-extra-example` (`extra_example`,
       concept `harakat`); adaptive policy mode is `suggest`.
  2. `huruf-order-practice` — **published v1**: sections practice/assessment; nodes `match-names`
     (matching), `order-letters` (ordering), `result`; 2 activities; gives learners a second
     unlocked lesson after lesson 1 completes.
  3. `harakat-draft-practice` — **draft v1**: section practice; nodes `practice-harakat` (one MCQ
     on damma) and `result`. Not yet published; ideal for trying the builder, editing, validation,
     preview simulator, and review/publish workflow.
- Pathway review policy, mastery model, and gamification use contract defaults (XP 10/activity,
  25/lesson, 4-evidence mastery, 1/3/7/14/30-day ladder, AI review required), with default locale
  `ur` and locales `ur`, `en`, `ar`.

Seed reset truncates learning/content tables (including audit logs, sessions, learners, versions)
then rebuilds everything; it never leaves partial demo data. Non-reset seed and `npm run db:migrate`
run `backfillPathway`: any legacy metadata or extra pathway roots are non-destructively consolidated
into the single `language-of-quran` root by moving their modules (renaming slug conflicts) and
deleting the now-empty extra root rows.

---

## 17. Testing & verification

Commands and expected results:

```bash
npm run build:contracts     # contracts compile to dist
npm run typecheck:server    # src tsconfig + test tsconfig
npm run test:server         # Vitest: 49 tests (3 files) passing
npm run typecheck:admin     # next/tsc --noEmit
npm run build:admin         # production build
npm run test:mobile         # Jest: 9 suites, 44 tests passing
npm run typecheck:mobile    # mobile tsc --noEmit
```

- **Server unit tests** (`server/test/unit.test.ts`, `server/test/pathway.test.ts`): contracts
  defaults/schemas, activity payload validation and evaluation (all types), adaptive
  decisions/reason codes, mastery model, review scheduler, flow condition evaluation and gate
  scoring, password hashing, and pathway resolution (404 when no pathway row exists).
- **Server integration tests** (`server/test/integration.test.ts`): run against
  `language_of_quran_test` (Vitest config sets `DATABASE_URL` and `UPLOADS_DIR=uploads-test`);
  migrate, reset-seed, then exercise auth/RBAC, removal of legacy API endpoints (they now return
  404), module create/edit/delete and editor-only permissions, shared position-then-slug module
  ordering, legacy-root backfill on non-reset seed, pathway/module structure CRUD, definition validation and immutability, alternatives, full draft → review → publish workflow,
  AI-draft review note, learner pathway/session/attempt/hint/retry flow, gate pass/fail
  remediation routing, mastery/review/XP updates, preview mode isolation, pathway analytics
  excluding previews, and audit logging.
- **Mobile tests**: Jest suites cover onboarding, the backend pathway journey map/model
  (`journeyMap.test.ts`, `courseMapPage.test.tsx`), lesson experience, journey chrome, level
  nodes, design tokens, and engine helpers/API client (`engine.test.ts`). `mobile/jest.config.js`
  ignores `node_modules` and fixtures.
- **Manual smoke checks** performed against live services: guest auth → pathway path → session
  launch → wrong attempt retry with reason code; admin login and seeded API endpoints; all admin
  screens loaded in a browser with zero console errors; lesson builder node/activity editors;
  preview simulator auto-answer completing the draft lesson with mastery/XP result; lesson
  analytics endpoint after server restart.

---

## 18. Known limitations & next steps

- **Audio playback on mobile**: the listening renderer shows the audio card, replay limit, and
  transcript, but remote asset playback via `expo-audio` is not wired yet; the seed's audio assets
  are served from the API. Planned: stream `assets[].url` with `expo-audio`.
- **Speaking evaluation**: uses the deterministic manual self-assessment path (`provider:
  manual`); external speech scoring is left as a future provider integration.
- **Images in explanation blocks**: authoring supports `image` blocks with `assetId`; the mobile
  rich-text renderer currently shows a labelled placeholder because public explanation payloads do
  not include the asset lookup metadata inside blocks — wire resolved asset URLs when extending
  the sanitiser.
- **Lesson settings not all consumed yet**: `feedbackPolicy: end_of_node`, lesson-level
  `reviewPolicy` overrides, lesson `settings.xp` overrides, and assessment `maxAttempts` (separate
  from `maxAttemptsPerItem`) are stored and validated in authoring, but the session runtime
  currently delivers immediate attempt feedback, uses the pathway review policy and gamification
  XP, and enforces `maxAttemptsPerItem`. Wiring these into the runtime and the mobile player is a
  follow-up.
- **Backend-only pathway map**: the journey map loads the Language of Quran pathway from
  `GET /api/v1/pathway/path`; there is no offline static lesson data. If the API is unreachable
  the map shows an error with retry, and offline caching is not implemented.
- **Guest-only learner auth on mobile**: learner identity is a cached guest token; account login,
  cross-device progress, and push review reminders are future work (server tokens already support
  a learner `sub`).
- **Visibility/unlock policy**: lessons unlock sequentially after the previous lesson is
  completed; the `unlockRequires: mastery` setting is stored but not yet enforced by the path
  builder.
- **Postgres in CI**: tests expect a reachable Postgres instance and run migrations/seed in
  `beforeAll`; containerizing the test DB is recommended for CI.
- **Admin drag-and-drop**: node/activity/section ordering uses up/down controls rather than pointer
  drag-and-drop to stay dependency-free.

---

*Document generated as part of the Learning Content Engine implementation. For setup commands and
troubleshooting see [section 3](#3-quick-start) and [section 17](#17-testing--verification).*

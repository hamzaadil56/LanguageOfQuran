# LOQ Mobile Design Portal — Design

- **Date:** 2026-12-27
- **Status:** Approved (decisions confirmed in session)
- **Project:** Language of Quran (LOQ)
- **Related:** `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `mobile/src/shared/theme/tokens.ts`

## Intent and why

Developers need one local web portal to review the current mobile screens, brief the
UI/UX agent for changes or new screens, and run click-through navigation prototypes
without launching the React Native app or editing `mobile/`.

The portal is a **design surface**, not the product. It shows web recreations of the
current mobile screens using the same LOQ tokens, lets developers wire screens into
flows and play them in a phone frame, and writes structured design requests into the
repository so a normal OpenCode session can pick them up. Mobile code stays untouched
unless a developer explicitly asks for implementation later.

## Goals

- Copy every current mobile screen and its styling into the portal as accessible web
  phone frames using the real LOQ design system.
- Browse screens and flows; play any flow as a click-through prototype in a phone frame.
- Edit flow connections visually (add/replace/remove edges, add screens to a flow,
  drag node positions) and save them as JSON.
- Compose design requests with referenced screen IDs and an exact attach point
  (flow + source screen + hotspot), written under `design/requests/`.
- Export a mobile handoff document per screen under `design/handoffs/<screen-id>/`.
- Run locally with `npm run dev:portal`; no backend service, database, auth, or cloud.

## Non-goals

- No stateful prototype logic, conditional branching, variables, smart-animate
  transitions, or interactive form behavior. Activity controls inside copied screens
  are visual-only; navigation happens through declared hotspots.
- No freeform drag-and-drop screen/component editor. Screens are agent-authored React
  + Tailwind frame components; only the flow graph and node positions are editable.
- No automatic React Native code generation and no edits to `mobile/`, `admin/`,
  `server/`, or `packages/`.
- No embedded OpenCode chat/API integration. Option B from the discussion is deferred;
  the file-based contracts are designed so it can be added later.

## Anti-goals / failure modes to prevent

- Flow edges or handoffs silently drifting from screens: validate every manifest,
  flow, edge, and hotspot with tests.
- Losing the context of a request: store reference IDs, flow ID, and attach point in
  the request file instead of prose only.
- Writing outside `portal/src/flows`, `design/requests`, and `design/handoffs` via
  unsafe IDs or path traversal.
- Crashing or doing nothing silently on missing screens, invalid flows, API failures,
  or unconnected hotspots; show an explicit error or notice.

## Constraints

- New workspace `portal/` using Vite 8, React 19, TypeScript, Tailwind CSS 4,
  React Router 7, and Zod 4. Tests use Vitest 5 and Testing Library (jsdom); server
  tests run in the Node environment.
- Only add `portal/**`, `design/requests/**`, `design/handoffs/**`,
  `docs/superpowers/**`; modify root `package.json` workspaces/scripts and docs.
- Brand tokens come from `docs/DESIGN.md`, `mobile/tokens.json`, and
  `mobile/src/shared/theme/tokens.ts`. Copy every light/dark semantic color exactly.
- Urdu-first RTL layouts; Inter for Latin, Noto Naskh Arabic for Urdu/Arabic, Noto Sans
  Arabic for compact Arabic labels; Arabic line-height multiplier 1.9, body 1.5;
  8pt spacing with 4px half step; radii 8/12/16/24; soft shadows.
- Primary CTA is Orange `#FCA311` with Prussian Blue `#14213D` text; never white on
  Orange. In dark mode brand headers stay `#14213D` while canvases use `#081425`.
- Accessibility: semantic buttons, visible focus, >= 44px targets, decorative SVG
  `aria-hidden`, meaningful SVG labelled, `prefers-reduced-motion` respected.
  Replace emoji glyph icons found in the mobile UI (warning, lock, hint, celebration)
  with inline SVG in the portal.
- Sample content is demo/reference data and is labelled as such in manifest
  descriptions; copy grounded in mobile/seed files is used wherever it exists.
- File API runs only inside the Vite dev server; every ID is validated against
  `^[a-z0-9]+(?:-[a-z0-9]+)*$` and every write stays under the allowed directories.

## Approaches considered

1. **Prompt-only / static HTML export.** Rejected: no screen gallery, flow playback, or
   file loop; the developer still copies prompts by hand.
2. **File-based local portal (chosen).** React app with agent-authored screen frames,
   JSON flows, a Vite dev-server file API, and request/handoff files. No API keys or
   backend; works with ordinary OpenCode sessions.
3. **Embedded OpenCode chat/API portal.** Deferred: smoothest chat experience but adds
   server/runtime coupling, session management, and streaming complexity.
4. **Extend the Next.js admin Content Studio.** Rejected: different audience and auth
   model; couples design tooling to content authoring.

## Design

### 1. Workspace and scripts

```text
portal/
  package.json                 @loq/portal
  vite.config.ts               React + Tailwind + portalApiPlugin(repoRoot)
  vitest.config.ts             jsdom + Testing Library setup
  index.html                   Google Fonts (Inter, Noto Naskh/Sans Arabic), #root
  docs/mobile-handoff.md       Tailwind -> React Native mapping and checklist
  server/
    fileStore.ts               filesystem reads/writes + validation
    api.ts                     /api/* middleware
    vitePlugin.ts              wires createApiMiddleware into Vite dev server
  src/
    main.tsx, App.tsx          router + routes
    styles.css                 @import "tailwindcss"; @theme inline; LOQ tokens
    test/setup.ts
    lib/
      types.ts                 ScreenProps, ScreenEntry, PreviewTheme
      schemas.ts               Zod schemas for manifest, flow, request
      screens.ts               import.meta.glob registry + buildScreenRegistry
      flowGraph.ts             pure flow helpers + validation
      api.ts                   fetch wrappers for /api/*
      requests.ts              buildAgentPrompt
    components/
      AppShell.tsx             sidebar: Screens, Flows, Requests
      PhoneFrame.tsx           375x812 device frame with data-theme
      PhoneThumbnail.tsx       inert scaled preview for gallery cards
      loq/...                  shared LOQ primitives, course, lesson components
      flow/FlowCanvas.tsx, FlowPlayer.tsx
    pages/
      ScreensPage.tsx, ScreenDetailPage.tsx
      FlowsPage.tsx, FlowCanvasPage.tsx, FlowPlayPage.tsx
      RequestsPage.tsx
    screens/
      fixtures/...             demo data for copied screens
      frames/<screen-id>/screen.tsx + manifest.json
    flows/
      onboarding.json, lesson-huruf.json, activity-tour.json
```

Root scripts: `dev:portal`, `build:portal`, `test:portal`, `typecheck:portal`
(port 4100 for Vite dev/preview). Root workspaces gain `"portal"`.

### 2. Screen protocol and registry

Every screen frame folder matches regex `^[a-z0-9]+(?:-[a-z0-9]+)*$` and contains:

- `screen.tsx` exporting a default component typed with `ScreenProps`:

```ts
export interface ScreenProps {
  onHotspot: (hotspotId: string) => void;
}
```

- `manifest.json` validated by `screenManifestSchema`:

```ts
{
  id: string;                 // must equal folder name
  title: string;
  group: 'onboarding' | 'course' | 'lesson' | 'new';
  description: string;
  source: string | null;      // path relative to repo root for copied screens; null for new
  hotspots: { id: string; label: string }[];
}
```

Rules for frames:

- Any element that represents a flow action carries `data-hotspot="<hotspot-id>"` and
  calls `onHotspot("<hotspot-id>")`. Only hotspot elements are interactive; inputs,
  choice rows, and activity controls are static/read-only visual state.
- Every manifest hotspot ID must have a matching `data-hotspot="<id>"` literal in that
  screen's `screen.tsx` or rendered children supplied by it.
- Frames render inside a 375x812 phone viewport with `dir="rtl"` unless a subsection
  needs LTR (e.g. `Language of Quran` subtitle, Latin numerals).
- Every frame uses LOQ token utilities (`bg-canvas`, `text-on-canvas`,
  `font-arabic`, `leading-arabic`, `rounded-xl`, etc.), never raw hex values.
- Mobile content is copied from the `source` file; demo values fill static inputs.
  Manifest descriptions note when visible data is sample/reference data.

`loadScreens()` uses `import.meta.glob` for `frames/*/screen.tsx` and
`frames/*/manifest.json`, validates each manifest, checks the ID against the folder,
and throws an Error naming the offending file. `buildScreenRegistry(components,
manifests)` is exported for unit tests.

### 3. Theme and token mapping

`src/styles.css` mirrors `mobile/src/shared/theme/tokens.ts`:

- `--loq-*` variables for every `lightColors`/`darkColors` key (kebab-case). Light
  values live on `:root`; `[data-theme='dark']` overrides all dark values.
- `@theme inline` maps `--color-<name>: var(--loq-<name>)` so utilities such as
  `bg-canvas`, `bg-canvas-surface`, `text-on-canvas`, `text-on-canvas-muted`,
  `bg-brand`, `bg-accent`, `text-on-accent`, `border-canvas-border`,
  `bg-accent-soft-strong`, `text-correct`, `bg-node-completed-face`,
  `bg-connector-locked`, etc. resolve inside the scoped phone frame.
- Fonts: `--font-sans`, `--font-arabic`, `--font-arabic-label`; sizes `--text-12`
  through `--text-36`; leading `--leading-body` (1.5) and `--leading-arabic` (1.9);
  radii `--radius-sm/md/lg/xl` = 8/12/16/24px; shadows `--shadow-sm/md`.
- Key values: brand `#14213D`, accent `#FCA311`, light canvas `#F7F4EC`, dark canvas
  `#081425`; cards `canvasSurface` light `#FFFFFF` / dark `#13223C`.
- `.focus-visible` styles use Prussian Blue/orange ring; global
  `[data-show-hotspots='true'] [data-hotspot]` adds a dashed accent outline.
- `@media (prefers-reduced-motion: reduce)` removes non-essential transitions and
  animations. Portal chrome uses neutral studio colors; previews carry `data-theme`.

### 4. Screen inventory (34 screens)

All sources are relative to the repository root. `—` means no hotspots.

| ID | Title | Group | Source | Hotspots |
| --- | --- | --- | --- | --- |
| splash | Splash | onboarding | mobile/src/pages/onboarding/SplashPage.tsx | continue |
| language | Language selection | onboarding | mobile/src/pages/onboarding/LanguageSelectionPage.tsx | continue |
| ustad | Ustad intro | onboarding | mobile/src/pages/onboarding/UstadIntroPage.tsx | back, continue |
| question-name | Name question | onboarding | mobile/src/pages/onboarding/QuestionsPage.tsx | back, continue |
| question-age | Age question | onboarding | mobile/src/pages/onboarding/QuestionsPage.tsx | back, continue |
| question-education | Education question | onboarding | mobile/src/pages/onboarding/QuestionsPage.tsx | back, continue |
| question-profession | Profession question | onboarding | mobile/src/pages/onboarding/QuestionsPage.tsx | back, continue |
| question-reason | Reason question | onboarding | mobile/src/pages/onboarding/QuestionsPage.tsx | back, continue |
| plan | Daily plan | onboarding | mobile/src/pages/onboarding/DailyPlanPage.tsx | back, continue |
| dua | Dua | onboarding | mobile/src/pages/onboarding/DuaPage.tsx | continue |
| course-map | Course map (ready) | course | mobile/src/pages/course/CourseMapPage.tsx | start |
| course-map-loading | Course map loading | course | mobile/src/pages/course/CourseMapPage.tsx | — |
| course-map-error | Course map error | course | mobile/src/pages/course/CourseMapPage.tsx | retry |
| course-map-empty | Course map empty | course | mobile/src/pages/course/CourseMapPage.tsx | — |
| lesson-loading | Lesson loading | lesson | mobile/src/pages/engine/EngineLessonPage.tsx | exit |
| lesson-error | Lesson error | lesson | mobile/src/pages/engine/EngineLessonPage.tsx | retry, exit |
| lesson-explanation | Explanation | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-explore-collection | Explore collection | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-mcq | Multiple choice | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-classification | Classification | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-matching | Matching | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-listening | Listening | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-speaking | Speaking | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-fill-blank | Fill blank | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-ordering | Ordering | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-diagram | Diagram | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-image-question | Image question | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-word-selection | Word selection | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-comparison | Comparison | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-scenario | Scenario | lesson | mobile/src/components/engine/ActivityRenderer.tsx | exit, submit |
| lesson-feedback-correct | Feedback: correct | lesson | mobile/src/pages/engine/EngineLessonPage.tsx | next, exit |
| lesson-feedback-incorrect | Feedback: incorrect | lesson | mobile/src/pages/engine/EngineLessonPage.tsx | retry, exit |
| lesson-toast | Completion toast | lesson | mobile/src/components/engine/CompletionToast.tsx | next, exit |
| lesson-result | Lesson result | lesson | mobile/src/pages/engine/EngineLessonPage.tsx | restart, exit |

Copy notes:

- Onboarding frames mirror the six step pages and five questions in
  `ONBOARDING_QUESTIONS`; sample answers are pre-filled so buttons are active:
  name, age `۲۵`, education, profession, reason, and 15 minutes for the daily plan.
  The splash `.continue` hotspot covers the whole screen to stand in for its
  auto-advance timer.
- The language selection frame shows Urdu selected and English disabled with its
  "جلد آ رہا ہے" badge, matching `LanguageSelectionPage`.
- The course map ports `CoursePathHeader`, `ModuleChapterRail`, `LearningPath`,
  `LevelNode`, `TopicBanner`/`LessonSignboard`, and `LessonActionDock`. Demo data uses
  the seeded course `عربی زبان کی بنیادیں` (`arabic-foundations`), module `پہلا قدم`,
  topic `حروف و حرکات`, lessons `حروفِ ہجاء اور بنیادی حرکات` and
  `مشق: حروف کے نام اور ترتیب`, learner display name `سیکھنے والے`. Both the dock
  Start button and the topic signboard Start button carry `data-hotspot="start"`.
  Loading/error/empty frames port the matching `CourseMapPage` states; error uses an
  inline SVG warning icon instead of the emoji.
- Lesson frames port the selected lesson shell from `EngineLessonPage` (ProgressHeader
  with lesson title, back -> `exit`, section row, type badge, difficulty, prompt,
  activity card) and each `ActivityRenderer` variant as a static pre-filled state with
  one submit button -> `submit`. `lesson-loading` keeps the ProgressHeader back arrow
  as its `exit` hotspot, matching the mobile player shell. Use the seeded `buildLettersLesson` content for explanation,
  explore_collection, mcq, classification, matching, listening, ordering, and
  word_selection. For speaking, fill_blank, diagram, image_question, comparison, and
  scenario (supported by the renderer but absent from the seed lesson), use short
  Arabic-letter demo content (e.g. `بَ بِ بُ`). No internal activity logic is
  implemented.
- Feedback frames reuse the shell with the selected answer, a feedback card
  (correct/incorrect title, message, explanation, reveal box), and the primary action
  hotspot (`next` or `retry`), with the header back -> `exit`.
- `lesson-toast` shows a lesson activity behind the `CompletionToast` overlay; the toast
  itself is the click-through hotspot `next` (prototype affordance), and the header
  back is `exit`.
- `lesson-result` ports `ResultCelebration` and the mastery card/actions from
  `EngineLessonPage`; celebration emoji/confetti icons become inline SVG/CSS shapes;
  buttons are `restart` and `exit`.
- `lesson-loading`, `lesson-error`, `course-map-loading`, `course-map-error`,
  `course-map-empty`, and `lesson-feedback-incorrect` start unconnected in the initial
  flows but are present in the gallery and can be added to flows in the builder.

### 5. Flow model and initial flows

Schema (`flowDefinitionSchema`):

```ts
{
  id: string;
  name: string;
  description: string;
  startScreenId: string;
  screenIds: string[];
  edges: { id: string; from: string; hotspot: string; to: string; label?: string }[];
  layout?: Record<string, { x: number; y: number }>;
}
```

Helpers in `flowGraph.ts`:

- `edgeId(from, hotspot) = `${from}::${hotspot}``.
- `upsertEdge(flow, { from, hotspot, to, label? })`: removes any existing edge with the
  same `edgeId`, then appends the new edge (one target per screen hotspot per flow).
- `removeEdge(flow, id)`; `resolveEdge(flow, from, hotspot)`.
- `addScreenToFlow(flow, screenId)`; `withNodePosition(flow, screenId, position)`.
- `getLayout(flow)` returns stored `layout` merged over deterministic `autoLayout`
  (4 columns: `x = 32 + (index % 4) * 220`, `y = 32 + Math.floor(index / 4) * 180`).
- `validateFlow(flow, screens)` returns error strings for: missing/unknown start,
  unknown node IDs, unknown edge endpoints, unknown hotspot IDs, duplicate
  `(from, hotspot)` edges, edge IDs not equal to `edgeId(from, hotspot)`, and empty
  screen list. `validateFlowData(flow, manifestsById)` is the component-free version
  used by the server.

Initial flows live in `portal/src/flows/`:

**onboarding** — start `splash`; screens: splash, language, ustad, question-name,
question-age, question-education, question-profession, question-reason, plan, dua,
course-map.

- splash.continue -> language
- language.continue -> ustad
- ustad.back -> language; ustad.continue -> question-name
- question-name.back -> ustad; question-name.continue -> question-age
- question-age.back -> question-name; question-age.continue -> question-education
- question-education.back -> question-age; question-education.continue -> question-profession
- question-profession.back -> question-education; question-profession.continue -> question-reason
- question-reason.back -> question-profession; question-reason.continue -> plan
- plan.back -> question-reason; plan.continue -> dua
- dua.continue -> course-map

**lesson-huruf** — start `lesson-mcq`; screens: course-map, lesson-mcq,
lesson-feedback-correct, lesson-explanation, lesson-explore-collection,
lesson-classification, lesson-matching, lesson-ordering, lesson-word-selection,
lesson-listening, lesson-toast, lesson-result.

- course-map.start -> lesson-mcq
- lesson-mcq.submit -> lesson-feedback-correct
- lesson-feedback-correct.next -> lesson-explanation
- lesson-explanation.submit -> lesson-explore-collection
- lesson-explore-collection.submit -> lesson-classification
- lesson-classification.submit -> lesson-matching
- lesson-matching.submit -> lesson-ordering
- lesson-ordering.submit -> lesson-word-selection
- lesson-word-selection.submit -> lesson-listening
- lesson-listening.submit -> lesson-toast
- lesson-toast.next -> lesson-result
- lesson-result.restart -> lesson-mcq; lesson-result.exit -> course-map
- `exit` from lesson-mcq, lesson-feedback-correct, lesson-explanation,
  lesson-explore-collection, lesson-classification, lesson-matching, lesson-ordering,
  lesson-word-selection, lesson-listening, lesson-toast -> course-map

**activity-tour** — start `lesson-explanation`; screens: course-map, all 14
`lesson-<activity>` frames, lesson-feedback-correct, lesson-toast, lesson-result.

- course-map.start -> lesson-explanation
- chain of `submit` edges:
  lesson-explanation -> lesson-explore-collection -> lesson-mcq ->
  lesson-feedback-correct (via mcq.submit, then feedback-correct.next ->
  lesson-classification) -> lesson-classification -> lesson-matching ->
  lesson-listening -> lesson-speaking -> lesson-fill-blank -> lesson-ordering ->
  lesson-diagram -> lesson-image-question -> lesson-word-selection ->
  lesson-comparison -> lesson-scenario -> lesson-toast
- lesson-toast.next -> lesson-result
- lesson-result.restart -> lesson-explanation; lesson-result.exit -> course-map
- `exit` from every activity frame, lesson-feedback-correct, and lesson-toast ->
  course-map

### 6. Portal views

- **Shell:** sidebar with LOQ wordmark and links Screens (`/`), Flows (`/flows`),
  Requests (`/requests`); content area on a neutral studio background.
- **Screens gallery (`/`):** screens grouped by group order (onboarding, course,
  lesson, new), each card showing an inert `PhoneThumbnail`, title, ID, hotspot count,
  and source marker; links to `/screens/:screenId`.
- **Screen detail (`/screens/:screenId`):** live `PhoneFrame` preview with light/dark
  toggle, description, source path, hotspots, flows containing the screen (from
  `/api/flows`), links "Request change" (`/requests?refs=<id>`) and "New screen from
  this" (same), and "Export handoff" calling `POST /api/handoffs`. Missing screen shows
  a clear not-found state.
- **Flows list (`/flows`):** cards from `/api/flows` with name, description, start
  screen, node count, Edit (`/flows/:flowId`) and Run (`/flows/:flowId/play`).
- **Flow canvas (`/flows/:flowId`):** nodes placed from `getLayout` with SVG arrows;
  nodes are draggable (persist on pointer-up); inspector lists connections with remove
  actions; "Add connection" chooses source screen, hotspot from source manifest, and
  target screen inside the flow (upsert); "Add screen to flow" adds a gallery screen;
  save status and API errors shown inline; links to Run.
- **Play mode (`/flows/:flowId/play`):** toolbar with Back (history stack), Restart,
  Hotspot outline toggle, light/dark toggle, start screen label; phone frame renders
  the current screen. Clicking a hotspot follows its edge. If no edge exists, stay on
  the screen and announce "No connection for "<label>" in this flow." via
  `role="status"`. Supports `?screen=<id>` to start at a chosen node. Missing flow or
  screen shows an error state.
- **Requests (`/requests`):** form (Title, Requirements, reference screens checkboxes,
  optional flow, optional source screen + hotspot) prefillable from query parameters
  `refs`, `flow`, `from`, `hotspot`; submitting calls `POST /api/requests`. List shows
  requests from `GET /api/requests` with a "Copy agent prompt" action. Validation:
  title and requirements required; attach point requires flow + screen + hotspot; no
  attach point is valid for a new flow/screen.

### 7. Request and handoff contracts

`design/requests/<id>.json`:

```ts
{
  id: string;                 // req-<base36 timestamp>-<4 random chars>
  title: string;
  requirements: string;
  references: string[];       // screen IDs
  flowId: string | null;
  attachTo: { screenId: string; hotspotId: string } | null;
  createdAt: string;          // ISO timestamp
  status: 'pending' | 'in_progress' | 'done'; // created as pending
}
```

Agent prompt: `Pick up design request <id> from design/requests/<id>.json.`

`design/handoffs/<screen-id>/HANDOFF.md` sections: screen title/ID/group, manifest
JSON, hotspots, source path(s), flows containing the screen with outgoing/incoming
edges per flow, reference to `portal/docs/mobile-handoff.md`, and a checklist of
implementation inputs still needed (target feature/module, route, data source, copy/
asset finality). The mapping doc contains the Tailwind-to-React-Native token and
primitive table (`div -> View`, `button -> Pressable`, `bg-canvas -> colors.canvas`,
`spacing[4]`, `radii.xl`, `fontStyles.arabic.semibold`, `arabicLineHeight`, etc.),
target file layout per `docs/ARCHITECTURE.md`, and acceptance checks.

### 8. File API (Vite dev server only)

| Method | Path | Body / response | File effect |
| --- | --- | --- | --- |
| GET | `/api/flows` | `{ flows: FlowDefinition[] }` | reads `portal/src/flows/*.json` |
| PUT | `/api/flows/:id` | body `FlowDefinition`, response `{ flow }` | validates schema, safe ID, manifests/flow; writes `portal/src/flows/<id>.json` |
| GET | `/api/requests` | `{ requests: DesignRequest[] }` (newest first) | reads `design/requests/*.json` |
| POST | `/api/requests` | `CreateDesignRequest`, response `{ request }` | writes `design/requests/<id>.json` |
| POST | `/api/handoffs` | `{ screenId }`, response `{ path }` | writes `design/handoffs/<screenId>/HANDOFF.md` |

All endpoints return `{ error: string }` with status 400/404/500 on failure. The store
ensures directories exist. `PUT /api/flows/:id` rejects body ID mismatch, invalid
schema, unsafe IDs, and any flow validation error against current screen manifests,
leaving existing files untouched. Requests accept empty `references`; invalid
`attachTo`/`flowId` combinations fail schema validation. The middleware forwards
non-`/api/` requests by calling `next()`. Tests spin a Node `http` server around the
middleware and use a temporary repo root.

### 9. Verification

- `npm run test:portal`, `npm run typecheck:portal`, `npm run build:portal` pass.
- Content test keeps the 34 expected screens, manifests, hotspot markers, source
  paths, and flows consistent; adding a new screen requires a matching manifest and
  marker.
- Play mode test covers navigation, Back, Restart, unconnected hotspot notice, theme.
- API tests cover request/flow writes, handoff export, validation failures, and path
  traversal rejection.
- Visual check at 375px, 768px, 1440px for gallery/screen detail/flow canvas/play, plus
  light and dark phone previews; no horizontal overflow in the portal, keyboard focus
  visible, Urdu/Arabic shaping and RTL intact, 44px targets, reduced motion honored.
- End-to-end manual check: submit a request (file appears), export handoff (file
  appears), edit a flow edge (JSON updates), play from a screen and navigate.

## Files to create

- `docs/superpowers/specs/2026-12-27-mobile-design-portal-design.md` (this file)
- `docs/superpowers/plans/2026-12-27-mobile-design-portal.md`
- `portal/**` as mapped above
- `design/requests/.gitkeep`, `design/handoffs/.gitkeep`
- Root `package.json` and `README.md` updates

## What is left to the builder

- Exact Tailwind markup for each screen frame, faithfully translating the referenced
  mobile styles and content.
- Demo fixture content for the six activity types absent from the seed lesson.
- Visual polish and fixes from the screenshot pass.
- The handoff mapping document prose and root README run instructions.

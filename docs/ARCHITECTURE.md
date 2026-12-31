# Frontend Architecture

The mobile app follows **MVVM (Model–View–ViewModel)** with feature-first
grouping inside each layer. Server state is owned by **TanStack Query**, and
global client state is owned by **Zustand**.

```text
View (pages/components)
          ↓ reads state, sends user intents
ViewModel (viewmodels)  ──→  TanStack Query (API reads, mutations, cache)
          ↓                 Zustand (global client state)
Model (models + data)
```

Views never implement lesson rules or domain transitions. View models contain
no JSX. Models contain no React Native UI code.

> Paths in this document are relative to the `mobile/` workspace (the React Native app).

## Directory Map

```text
src/
├── app/                         App-level composition and navigation
│   └── AppNavigator.tsx
├── pages/                       Route/screen-level views
│   ├── course/
│   │   └── CourseMapPage.tsx
│   ├── onboarding/
│   │   ├── OnboardingPage.tsx
│   │   ├── SplashPage.tsx
│   │   ├── LanguageSelectionPage.tsx
│   │   ├── UstadIntroPage.tsx
│   │   ├── QuestionsPage.tsx
│   │   ├── DailyPlanPage.tsx
│   │   ├── DuaPage.tsx
│   │   └── JourneyRoadmapPage.tsx
│   └── mission/
│       ├── MissionPage.tsx
│       ├── ConceptLessonPage.tsx
│       ├── AssessmentPage.tsx
│       └── MissionResultPage.tsx
├── components/                  Feature-specific, reusable UI
│   ├── course/
│   │   ├── CoursePathHeader.tsx
│   │   ├── LevelNode.tsx
│   │   ├── LearningPath.tsx
│   │   └── LessonActionDock.tsx
│   ├── onboarding/
│   │   ├── LanguageOptionCard.tsx
│   │   ├── UstadAvatar.tsx
│   │   ├── JourneyTimeline.tsx
│   │   └── EffortTierList.tsx
│   └── mission/
│       ├── ConceptIntro.tsx
│       ├── LetterGridLesson.tsx
│       ├── HarakatLesson.tsx
│       ├── PracticeCard.tsx
│       ├── RemediationView.tsx
│       ├── CompletionToast.tsx
│       └── MissionAudioButton.tsx
├── shared/
│   ├── components/              Cross-feature, generic UI primitives
│   │   ├── PrimaryButton.tsx
│   │   ├── SecondaryButton.tsx
│   │   ├── ProgressHeader.tsx
│   │   ├── ScreenFooter.tsx
│   │   ├── ChoiceRow.tsx
│   │   ├── AudioButton.tsx
│   │   ├── HorizontalReveal.tsx
│   │   └── LogoMark.tsx
│   ├── theme/                   Design tokens and font assets
│   │   ├── ThemeProvider.tsx     System light/dark theme context
│   │   ├── tokens.ts             Semantic palettes and design scales
│   │   └── fonts.ts
│   ├── query/                   TanStack Query client, defaults, and keys
│   │   └── queryClient.ts
│   ├── api/                     HTTP client and endpoint functions
│   └── utils/                   Pure shared helpers
├── stores/                      Global client state (Zustand)
│   ├── appStore.ts               Route, profile, active engine lesson
│   ├── onboardingStore.ts        Onboarding state backed by the domain reducer
│   └── index.ts
├── viewmodels/                  Hooks that adapt models and stores for the views
│   ├── app/
│   ├── audio/
│   ├── course/
│   ├── onboarding/
│   └── mission/
├── models/                      Pure TypeScript domain models
│   ├── course/
│   │   ├── types.ts
│   │   ├── selectors.ts
│   │   └── index.ts
│   ├── onboarding/
│   │   ├── types.ts
│   │   ├── content.ts
│   │   ├── state.ts
│   │   ├── selectors.ts
│   │   └── index.ts
│   └── mission/
│       ├── types.ts
│       ├── state.ts
│       ├── selectors.ts
│       └── index.ts
├── data/                        JSON content, catalogs, and asset maps
│   ├── courseCatalog.ts
│   ├── missionCatalog.ts
│   ├── audioSources.ts
│   └── missions/
└── assets/                      Bundled media
```

## Layer Responsibilities

### Server state — TanStack Query

- `App.tsx` creates the query client and wraps the app in `QueryClientProvider`.
- `shared/query/queryClient.ts` defines query defaults and the shared query key
  factory.
- `shared/api/` contains transport-only functions. They do not cache or manage
  React state.
- View models use `useQuery` for API reads and `useMutation` for writes. They
  update cached data with `queryClient.setQueryData`, invalidate stale data, or
  reset a query when the user retries or restarts a flow.
- Do not copy server responses into Zustand or duplicate fetch/loading/error
  state in component `useEffect` code.

### Global client state — Zustand

- `stores/appStore.ts` owns navigation route, onboarding profile, and the active
  engine lesson.
- `stores/onboardingStore.ts` owns onboarding state and delegates transitions
  to the pure onboarding reducer in `models/onboarding`.
- Components and view models read stores through selectors and call store
  actions. Stores contain no JSX and make no API calls.
- Feature-local UI state that does not need to be shared (for example the
  selected module or a transient lesson attempt) stays in React hooks.

### Model

- `models/**/types.ts` defines domain data and action contracts.
- `models/**/state.ts` contains pure initializers, guards, and reducers.
- `models/**/selectors.ts` derives domain values such as progress and score.
- `models/**/content.ts` contains static model-owned definitions.
- `data/` loads versioned content and maps model keys to bundled assets.

Business rules such as unlock order, XP awards, gate scoring, remediation, and
onboarding validation stay in `models/`. The course hierarchy and progression
from modules to topics, missions, and sublevels live in `models/course/`.

### ViewModel

- `use-onboarding-view-model` reads onboarding state from the Zustand store,
  dispatches domain actions, and owns the splash timer, progress labels,
  formatted options, and user actions.
- `use-engine-lesson-view-model` uses TanStack Query to launch a lesson session,
  submit attempts, request hints, refresh the session, and update the cached
  session; it also owns transient attempt/hint UI state.
- `use-journey-map-view-model` uses TanStack Query to load the course path and
  converts it into the active unit banner, winding sublevel path, current
  lesson dock, and next-module endpoint.
- `use-app-view-model` reads top-level navigation state between onboarding, the
  course map, and an active lesson from the Zustand app store and exposes its
  actions.

Hooks expose view-ready values and callbacks. They do not render UI.

### View

- `pages/` contains route-level screens. A page composes feature components,
  reads one view model, and connects callbacks.
- `components/<feature>/` contains UI that belongs to one feature and can be
  reused across pages in that feature.
- `shared/components/` contains feature-agnostic UI primitives. Shared
  components accept generic props and do not import feature models, data, or
  feature components.
- `shared/theme/` is the only source of colors, typography, spacing, radii, and
  shadows.
- `shared/theme/ThemeProvider.tsx` follows the device light/dark appearance and
  supplies semantic colors and shadows to every screen.

## Dependency Rules

1. Pages and components may read from view models and shared UI.
2. View models may use models, data catalogs, and shared utilities.
3. Models must remain independent of React, React Native, Expo, and assets.
4. Data modules may import model types, but never UI code.
5. Shared components must not import from `pages/`, `components/`, `data/`, or
   feature view models.
6. Keep feature files under `pages/<feature>`, `components/<feature>`, and
   `viewmodels/<feature>` with the same feature name.
7. Prefer moving duplicated UI into `shared/components/` only after its API is
   feature-agnostic.
8. API calls live in `shared/api/` and are consumed from view models through
   TanStack Query hooks. Stores never call API modules directly.
9. Server responses and cache belong in TanStack Query. Global client state
   belongs in Zustand; transient screen state belongs in local React hooks.
10. Models must not depend on React, React Native, Expo, TanStack Query, or
    Zustand.

## Adding Work

### A new page

1. Add the screen in `pages/<feature>/`.
2. Put screen state and callbacks in `viewmodels/<feature>/`.
3. Add API reads/writes to the view model with TanStack Query hooks and add any
   new query keys to `shared/query/queryClient.ts`.
4. Add global state to a Zustand store only when it must be shared across
   screens; keep transient state local.
5. Compose existing feature/shared components before creating new ones.
6. Add presentation-only components to `components/<feature>/`.

### A new API call or cached resource

1. Add the transport function to `shared/api/`.
2. Add a query key to `shared/query/queryClient.ts`.
3. Call it from the relevant view model with `useQuery` or `useMutation`.
4. Update the cache from the view model on success, invalidation, or reset.

### A new shared component

1. Confirm it is reused by multiple features.
2. Keep its props generic and free of feature domain types.
3. Place it in `shared/components/` and consume theme tokens only.

### New mission content

1. Add a versioned JSON definition under `data/missions/`.
2. Register it in `data/missionCatalog.ts`.
3. Reuse the existing mission runtime when its blueprint matches.
4. Extend model types and renderers only when a new blueprint/template is
   required.

### Course progression changes

1. Update `data/courseCatalog.ts` for new modules, topics, missions, or
   sublevels.
2. Keep unlock and progress rules in `models/course/selectors.ts`.
3. Keep labels and responsive presentation mapping in
   `viewmodels/course/useCourseMapViewModel.ts`.
4. Reuse `CoursePathHeader`, `LearningPath`, and `LessonActionDock` instead of
   creating a separate screen for each module.

- Reuse `LevelNode` for every lesson state; keep its layered face, extrusion,
  shadow, press interaction, and SVG progress arcs centralized.

## Testing

- Model tests cover reducers and selectors without rendering React.
- App tests cover page composition and user navigation.
- Course tests cover module/topic/mission/sublevel progression and unlocks.
- View model hooks remain independently testable because they contain no JSX.
- Tests that render components using TanStack Query wrap them in a fresh
  `QueryClientProvider` (with retries disabled) and reset Zustand stores between
  tests so cached data and global state do not leak.
- API modules are mocked at the `shared/api/` boundary; query/mutation behavior
  is exercised through the view models.

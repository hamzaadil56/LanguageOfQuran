# Phase 0 Prototype — Huruf al-Hijja (2D)

This prototype validates the launch-focused 2D learning experience with the first Urdu mission for Huruf al-Hijja.

> Paths in this document are relative to the `mobile/` workspace (the React Native app).

## Implemented

- Entering a mission starts the first lesson immediately; there is no second roadmap inside the mission
- One continuous concept → concept → Mission Gate flow until the mission result
- Short completion reward toast between concepts and persistent XP state
- Focused lesson flow: intro/tap-to-listen → explore/listen/tap → two practice exercises → Next directly into the following concept
- RTL horizontal step transitions, mode labels (`تعارف`, `سیکھیں`, `مشق`), step counter, progress bar, and fixed primary action
- Scroll reset on each step so the next activity always starts from the top
- Urdu-first 28-letter Huruf al-Hijja grid; tapping a letter selects it and plays pronunciation immediately
- Fathah, kasrah, and dammah cards; tapping a card selects it and plays pronunciation immediately
- Letter/haraka inspectors with names, rules, and replay audio
- LOQ design system applied across roadmap, lessons, feedback, rewards, and results: Prussian Blue brand surfaces, controlled Orange CTAs/rewards, Alabaster borders, and soft tokenized shadows
- Loaded Inter, Noto Naskh Arabic, and Noto Sans Arabic fonts with RTL-aware line height and direction
- Shared color, typography, spacing, radius, and shadow tokens consumed from `tokens.json` through `src/shared/theme/tokens.ts`
- Five-question Mission Gate with immediate feedback
- 80% passing threshold, remediation view, and retry
- Completion result with XP, score, learned concepts, and next unlock
- Renderer-independent mission engine with Jest coverage
- Versioned mission JSON loaded from a content catalog
- First-run onboarding: splash → Urdu language selection (English blocked for a later phase) → Ustad mentor introduction → name/age/education/profession/reason questions → daily time plan → animated "Rabbi yassir wa la tu'assir" du'a → learning roadmap (stages + effort tiers) → course world map
- Post-onboarding course world map: one active unit banner, a vertical winding sublevel path with completed/current/locked states, a locked next-module endpoint, and a persistent bottom lesson dock with one Start action
- Selection options use border, tint, and weight changes without visible radio circles or checkboxes

## Technology

- React Native `0.88.1`
- React `19.3.0`
- TypeScript
- Expo Audio `58.0.12`
- Expo Font `58.0.12`
- `@expo-google-fonts/inter`, `@expo-google-fonts/noto-naskh-arabic`, and `@expo-google-fonts/noto-sans-arabic`
- React Native Safe Area Context
- Jest and ESLint

Removed dependencies:

- `@react-three/fiber`
- `three`
- `@types/three`
- `expo-gl`
- `expo-file-system`
- `react-dom`
- `@react-native/new-app-screen`

## Content

Mission definition:

```text
src/data/missions/huruf-al-hijja-v1.json
```

Course world definition:

```text
src/data/courseCatalog.ts
```

State machine:

```text
src/models/mission/
```

Main 2D experience:

```text
src/pages/mission/
src/components/mission/
src/viewmodels/mission/
```

Design system:

```text
docs/DESIGN.md
tokens.json
src/shared/theme/tokens.ts
src/shared/theme/fonts.ts
```

The 31 prototype pronunciation clips in `src/assets/audio/` were generated with the macOS Arabic system voice. They validate the audio interaction and asset pipeline only; reviewed human recordings are required before launch.

## UX Flow

```text
Launch
  → Splash screen with the LOQ logo
  → Language selection (Urdu only; English is blocked)
  → Ustad introduction (mentor and guide)
  → Onboarding questions (name, age, education, profession, reason)
  → Daily time commitment
  → Animated du'a (رَبِّ يَسِّرْ وَلَا تُعَسِّرْ)
  → Learning roadmap (five skill stages and effort/time tiers)
  → Course world map
      Focused active module path with completed, current, and locked sublevel nodes
      Persistent bottom dock: next mission + Start
  → Open the active mission
      Mission starts immediately
      Intro / tap-to-listen
      → Explore grid / tap letter to listen
      → Practice 1 with immediate feedback
      → Practice 2 with immediate feedback
      → Continue directly into Harakat
      → Harakat intro, exploration, and practice
      → Continue directly into the Mission Gate
      5 practical questions with immediate feedback
      ├── Pass at 80%+ → Result screen (45 XP total)
      └── Fail → Remediation and retry
```

## Verification

Passing checks:

```text
npm run typecheck
npm run lint
npm test -- --runInBand
```

Current Jest result: **3 suites, 13 tests passed**.

Native verification:

- Android debug APK builds successfully with the 2D-only dependency set.
- iOS Simulator Debug builds successfully.
- Android and iOS production JavaScript bundles include all 31 audio assets and the 9 required Inter/Noto font files (40 assets total).
- Android emulator full flow verified end-to-end: roadmap → Huruf topic → two practices → reward/map unlock → Harakat topic → two practices → Mission Gate unlock → five-question gate → result screen → mission reset. Android audio logs confirm pronunciation playback on tap.
- iOS Simulator renders the latest circular roadmap and streamlined topic intro from the shared JavaScript bundle; iOS audio logs confirm tap-to-listen playback starts without runtime errors.
- Full touch-through automation on iOS was not available in this environment, so physical-device and small-screen interaction QA remains before launch.

## Development Cache Note

If Android shows the previous lesson UI after source edits, restart Metro with a clean cache and clear the development app data:

```sh
npm start -- --reset-cache
adb shell pm clear com.languageofquran
```

This clears only the prototype's local development cache. Progress is already in-memory and resets on restart in Phase 0.

## Current Limitations

- The prototype is a single mission.
- Audio uses synthesized placeholder recordings.
- Content is bundled locally rather than delivered from the backend.
- Progress resets when the app process restarts.
- English explanations are planned but the prototype is Urdu-first.
- Admin Mission Studio and persistence APIs are not implemented yet.
- Automated end-to-end UI tests are not yet wired into CI.

## Product Decision

The product is **2D-first**. The 3D world, React Three Fiber, Expo GL, avatar movement, and procedural 3D scene were removed. They added platform complexity without improving the core learning objective.

The next implementation phase should focus on reviewed content, the versioned content API, Admin Mission Studio, persistence, and launching the first multi-mission module.

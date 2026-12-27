# Language of Quran — Mobile App

> Learn Classical and Quranic Arabic through focused, rewarding mobile game missions—designed for English and Urdu speakers.

> **Monorepo note:** This React Native app lives in `mobile/`. The Fastify API is in [`server/`](../server), the Next.js Content Studio in [`admin/`](../admin), shared contract types in [`packages/contracts/`](../packages/contracts), and workspace setup instructions in the root [`README.md`](../README.md) and [`docs/LEARNING_CONTENT_ENGINE.md`](../docs/LEARNING_CONTENT_ENGINE.md).

**Status:** The 2D mission engine and Huruf al-Hijja prototype are implemented in React Native (`mobile/`), with a backend-driven adaptive lesson player fed by the learning API and Admin Content Studio in the same monorepo.

## Overview

Language of Quran is a mobile learning game that helps learners understand the Arabic of the Qur'an rather than only recite or transliterate it. The experience combines a structured Classical Arabic curriculum, short interactive lessons, pronunciation support, mastery gates, feedback, and visible rewards.

The product direction is intentionally **2D-first**. A clear, polished learning experience is more valuable—and faster to launch—than a 3D simulation. The 2D game can still feel playful and spatial through a visual journey map, tactile cards, progress paths, unlocks, and meaningful rewards.

The central product rule is:

> **Learning is the game. Every visual and interaction must make Arabic easier to understand.**

## The Problem

Many English- and Urdu-speaking Muslims can read Arabic script or recite portions of the Qur'an without understanding the grammar and meaning of what they read. Learning Classical Arabic is difficult because:

- Existing resources are often text-heavy, grammar-first, and difficult to follow without a teacher.
- Courses are fragmented across books, videos, PDFs, and lectures rather than organized into one guided path.
- Learners lack immediate feedback, frequent recall practice, and a clear sense of progress.
- Most products do not serve English and Urdu speakers equally well.
- General Arabic courses often emphasize modern dialects instead of the patterns most useful for understanding the Qur'an.
- Static lesson content is expensive to improve and cannot adapt to learner performance.

## The Solution

Language of Quran turns Quranic Arabic study into a guided 2D learning game:

1. The learner follows a visual vertical journey map of lessons and mastery gates.
2. Each lesson introduces one concept through focused explanation and an interactive teaching surface.
3. The learner selects, listens, matches, builds, and applies concepts through short exercises.
4. A practical Mission Gate verifies understanding before progression.
5. Failed gates create targeted remediation and an alternate retake instead of a hard failure.
6. Completing a gate awards XP, updates mastery, and visibly unlocks the next node.
7. Content editors create and update missions through structured lesson definitions without changing app code.

The goal is **durable, healthy motivation**. XP, streaks, badges, and unlocks reinforce demonstrated learning. The product avoids manipulative dark patterns, pay-to-win progression, hearts that block learning, and mandatory timers.

## Product Principles

- **Learning before decoration:** Remove any visual or interaction that does not improve comprehension.
- **One mission, one primary objective:** Each lesson teaches a focused skill and proves it through application.
- **Active learning:** Learners select, listen, trace, build, match, and translate instead of only reading.
- **Immediate feedback:** Every answer explains why it is right or wrong.
- **Mastery gates:** New lessons unlock through demonstrated understanding.
- **Mistakes create remediation:** Errors lead to targeted practice and a fresh assessment opportunity.
- **Clear progression:** The learner always sees what they completed, what is active, and what unlocks next.
- **Bilingual instruction:** English and Urdu explanations support a shared Quranic Arabic curriculum.
- **Content is data:** Missions are versioned definitions interpreted by a generic 2D lesson runtime.
- **Respectful accuracy:** Quranic examples are referenced and reviewed before publication.

## Design System

The LOQ visual system is defined in [DESIGN.md](../docs/DESIGN.md) and [tokens.json](tokens.json), then consumed in TypeScript through `src/shared/theme/tokens.ts` and `src/shared/theme/fonts.ts`.

- **Prussian Blue `#14213D`** carries the brand, headers, completed states, and high-contrast text.
- **Warm Orange `#FCA311`** is reserved for primary CTAs, active/topic highlights, progress fills, audio actions, and rewards.
- **White, Alabaster Grey `#E5E5E5`, Neutral 500 `#737373`, Neutral 700 `#404040`, and Black** provide the neutral surface and text system.
- **Inter** is used for English and Latin labels, **Noto Naskh Arabic** for Urdu/Arabic content, and **Noto Sans Arabic** for compact Arabic labels. All three families are bundled through Expo Font.
- Selection cards use white with an Alabaster border; selected states use an Orange border, soft Orange tint, and stronger label weight without radio circles or checkboxes.
- Light and dark palettes follow the device appearance automatically through the shared theme provider.
- The learning path uses grounded 3D lesson buttons with soft shadows and natural curved connectors.
- Level buttons are built by a reusable state-driven `LevelNode`; only the active node renders SVG progress arcs.
- Arabic and Urdu content uses a `1.9` line-height multiplier; English and numeric UI uses `1.5`.
- Primary CTAs are Orange with Prussian Blue text. White text is never placed on Orange.
- Mission screens consume semantic tokens and loaded font families rather than raw hex values.

## Mobile App Architecture

The React Native frontend follows MVVM and is documented in
[ARCHITECTURE.md](../docs/ARCHITECTURE.md).

- `src/pages/` contains screen-level composition.
- `src/components/` contains feature-specific reusable UI.
- `src/shared/components/` contains cross-feature UI primitives.
- `src/shared/query/` configures TanStack Query (client defaults and query keys).
- `src/shared/api/` contains transport-only API functions.
- `src/stores/` contains global client state managed with Zustand.
- `src/viewmodels/` connects views to TanStack Query, Zustand, and user actions.
- `src/models/` contains pure domain types, rules, reducers, and selectors.
- `src/data/` loads mission content and maps audio keys to bundled assets.
- `src/models/course/` and `src/data/courseCatalog.ts` model the game world, modules, topics, missions, and sublevels.

Server state (API reads, mutations, caching, and cache invalidation) lives in
TanStack Query, not in Zustand. Zustand stores hold only shared client state
such as the active route, onboarding profile/progress, and active lesson.
Transient screen state stays in React hooks.

Pages do not contain reducer logic, and models do not depend on React Native.
This keeps screens small, business rules testable, and future pages and
components reusable.

## Target Audience

| Audience                      | Primary need                                                              |
| ----------------------------- | ------------------------------------------------------------------------- |
| English-speaking learners     | Learn Quranic Arabic with English explanations and a clear beginner path. |
| Native Urdu-speaking learners | Use familiar Urdu explanations while learning Classical Arabic patterns.  |
| Returning learners            | Refresh grammar and vocabulary through review and mastery checks.         |
| Content editors               | Create and organize lessons without engineering support.                  |
| Arabic/Quran reviewers        | Verify linguistic accuracy, references, and respectful presentation.      |
| Administrators and analysts   | Manage publishing, roles, and learning-performance reporting.             |

## Course Structure

The following vocabulary is used consistently across mobile, admin, API, and database:

```text
Course (the game world)
└── Module (a stage or region of the map)
    └── Topic (a focused learning goal)
        └── Mission (the playable level for that topic)
            └── Sublevels (lesson, practice, and assessment steps)
```

| Unit             | Definition                                                | Example                              |
| ---------------- | --------------------------------------------------------- | ------------------------------------ |
| **Course**       | The complete learning world                               | قرآن کی دنیا                         |
| **Module**       | A major game stage or map region                          | حروفِ ہجاء کی وادی                   |
| **Topic**        | A focused skill inside a module                           | حروف کو پہچانیں                      |
| **Mission**      | The playable level that completes a topic                 | پہلا مشن: حروفِ ہجاء                 |
| **Sublevel**     | One lesson, practice, or assessment step inside a mission | حروفِ ہجاء، حرکات، دروازۂ امتحان     |
| **Exercise**     | One interaction inside a sublevel                         | Listen and select the correct letter |
| **Mission Gate** | Practical assessment that verifies a mission              | 3–5 questions                        |

## 2D Experience Model

### Course World Map

After onboarding, the learner lands on the course world map rather than being dropped directly into one mission.

- A compact top bar shows the learner's greeting, level, XP, and the current module.
- One prominent unit banner identifies the active module, its purpose, and module progress.
- The main canvas shows only the active module's learning path: a clean, winding sequence of sublevel nodes.
- Completed nodes use a reward color and check; the current node has a halo and “start here” callout; locked nodes stay quiet and muted.
- A persistent bottom lesson dock shows the current mission and sublevel with one clear Start action.
- The next module appears only as a locked endpoint, keeping the screen focused while still showing where the learner is going.
- Completing a mission updates the path, awards XP, and makes the next mission available.

### Linear Mission Flow

There is no second roadmap inside a mission. Tapping the current course-path node starts the mission immediately in one continuous Duolingo-style flow.

- The mission opens directly on its first lesson; the learner never has to choose a station from another map.
- Learning, exploration, listening, practice, and assessment advance through Next or Continue actions.
- Completing one concept immediately opens the next concept in the same mission shell.
- After the final concept, the Mission Gate opens directly in the same flow.
- Back navigation exits to the course path without creating an intermediate mission map.
- A compact reward toast confirms each concept transition without interrupting the lesson.
- Passing the Mission Gate shows the result and unlocks the next mission on the course path.
- Failing opens remediation and retry inside the Gate flow.

For the Huruf al-Hijja prototype, the continuous flow is:

1. **Huruf al-Hijja** — introduction, 28-letter exploration, and two practice steps.
2. **Harakat** — introduction, interactive harakat cards, and two practice steps.
3. **Mission Gate** — five-question assessment, remediation when needed, and result.

### Topic Learning Flow

Every topic is completed as one linear, horizontal step flow inside a focused lesson shell. Learning, reading, listening, and practice are not split across tabs or separate pages.

1. **Learn (`تعارف`)** — one focused explanation with a single large concept disc. Tapping the disc plays the first pronunciation.
2. **Explore (`سیکھیں`)** — the learner taps letters or harakat directly. A tap selects the item, plays its pronunciation immediately, and updates the inspector with its name and rule; the replay button remains available.
3. **Practice (`مشق`)** — two short checks sit in the same flow. Each answer receives immediate visual feedback and a concise explanation.
4. **Complete** — the final primary action awards XP and opens the next concept directly, or the Mission Gate after the last concept.

The lesson shell keeps the interaction predictable:

- The top bar shows the topic, current mode (`تعارف`, `سیکھیں`, or `مشق`), step count, and progress bar.
- The primary action stays fixed at the bottom so the learner always knows how to continue.
- Steps slide in horizontally in the RTL forward direction and reset scroll position, keeping the next action visible.
- The interface avoids extra cards, 3D controls, delay animations, and competing actions.

### Huruf al-Hijja Teaching Flow

- Present the topic introduction and a tappable `ا` concept disc.
- Present all 28 letters in a stable right-to-left grid.
- Tapping any letter selects it and plays its pronunciation immediately.
- Show the selected Arabic letter, its Urdu name, and a replay button.
- Complete two practical checks inside the same topic flow.
- Reward completion with XP and continue directly into Harakat.

### Harakat Teaching Flow

- Present fathah, kasrah, and dammah as three clear visual cards.
- Show an example form such as `بَ`, `بِ`, and `بُ`.
- Tapping any card selects it and plays its pronunciation immediately.
- Include the Urdu name, Arabic name, adjective, and rule:
  - زبر / فتحہ → مفتوح
  - زیر / کسرہ → مکسور
  - پیش / ضمہ → مضموم
- Complete two practical checks inside the same topic flow.
- Reward completion with XP and continue directly into the Mission Gate.

### Mission Gate

- The prototype contains five practical questions.
- Questions use recognition, discrimination, and application.
- The pass threshold is 80% (4 of 5).
- Answers receive immediate feedback and a short explanation.
- The result screen shows XP, score, mastered concepts, and the next unlock.
- A failed gate shows missed concepts, a short review, and a retry action.

## Gamification and Rewards

| Mechanic               | Purpose                               | Guardrail                                   |
| ---------------------- | ------------------------------------- | ------------------------------------------- |
| **XP**                 | Immediate recognition for completion  | Server-authoritative in production          |
| **Journey map**        | Makes progress and next steps visible | Core knowledge is never paywalled           |
| **Mastery checkmarks** | Shows completed learning objectives   | Requires gate performance                   |
| **Unlocks**            | Gives the learner a clear next goal   | Failed gates always provide remediation     |
| **Streaks**            | Encourages consistent practice        | Flexible goals and break-friendly messaging |
| **Badges**             | Celebrates meaningful milestones      | Rewards learning outcomes, not empty taps   |
| **Review queue**       | Revisits difficult concepts           | Integrated into the daily learning path     |

The initial prototype keeps the economy simple: `10 XP` per concept and `25 XP` for passing the Mission Gate, for a total of `45 XP`.

## Dynamic Mission Architecture

Lessons remain dynamic even though the experience is 2D. A mission is a validated, versioned content definition interpreted by a generic lesson runtime.

### 2D Mission Blueprints

| Blueprint              | Structure                                                                         |
| ---------------------- | --------------------------------------------------------------------------------- |
| **Concept Topic Flow** | Intro / tap-to-listen → Explore / tap-to-listen → Practice ×2 → Complete & unlock |
| **Practice Lesson**    | Warm-up → Mixed Review → Application → Summary                                    |
| **Mission Gate**       | Questions → Feedback → Result → Remediation when needed                           |
| **Review Session**     | Due concepts → Mixed Retrieval → Result                                           |

### Reusable 2D Exercise Templates

- Letter/word showcase
- Listen and select
- Multiple choice
- Shape or symbol discrimination
- Matching pairs
- Word-bank ordering
- Fill in the blank
- Select in context
- Choose translation
- Compare examples
- Explain the pattern

Each template has:

- Localized prompt and instructions
- Arabic content and optional audio
- Answer key and validation rules
- Hints and feedback
- Concept tags for mastery and remediation
- Analytics event names

### Mission Definition

The prototype mission is stored as:

```text
src/data/missions/huruf-al-hijja-v1.json
```

It is loaded through `src/data/missionCatalog.ts` and interpreted by the renderer-independent state machine in `src/models/mission/`. The mission uses `mission_flow_v1`: ordered `concept` stations (each with a display template and practice bank) and an `assessment` station. Screens do not hardcode lesson questions, sequence, or roadmap nodes.

The same definition can later be delivered by a content API/CDN.

### Admin Mission Studio

The planned admin portal will let editors:

- Create and reorder courses, modules, topics, missions, sublevels, and exercises.
- Choose a blueprint and fill required teaching/practice/assessment slots.
- Configure prompts, options, answer keys, hints, and explanations.
- Provide English and Urdu instructional content.
- Add pronunciation audio from an approved library.
- Configure passing score, remediation mapping, rewards, and unlock target.
- Preview the exact mobile lesson experience.
- Validate, review, publish, archive, and version content.

Published versions remain immutable. Progress points to stable IDs so content corrections do not erase learner history.

## Proposed System Architecture

| Surface      | Proposed technology         | Responsibility                                              |
| ------------ | --------------------------- | ----------------------------------------------------------- |
| Mobile app   | React Native + TypeScript   | Journey map, lessons, gate, review, progress                |
| Admin portal | Next.js + TypeScript        | Curriculum, lesson builder, review, publishing              |
| API          | Node.js + TypeScript        | Content delivery, attempts, scoring, progress, rewards      |
| Database     | PostgreSQL                  | Versioned content, users, attempts, mastery, rewards, audit |
| Media        | Object storage + CDN        | Reviewed audio and future images                            |
| Analytics    | Event pipeline + dashboards | Learning quality, retention, content performance            |

### Architecture Rules

- The API is the source of truth for published content, attempts, scoring, unlocks, and rewards.
- Mission definitions contain data and template references, never arbitrary executable code.
- Practice validation may run locally for instant feedback; gate finalization and rewards are server-authoritative in production.
- Published content is versioned; corrections create a new version.
- Arabic content is stored separately from English and Urdu instructional translations.
- All user-facing strings are localized from the start.

## Core Data Model

Key entities:

- `courses`, `modules`, `levels`, `topics`, `missions`
- `mission_versions`: immutable versioned lesson definitions
- `exercises`: typed exercise payloads and answer rules
- `assessment_banks` and `assessment_items`
- `content_translations`: English and Urdu fields
- `prerequisites`: unlock rules
- `users`: locale, time zone, and preferences
- `mission_attempts` and `interaction_responses`
- `gate_attempts`: score, pass state, remediation, retake linkage
- `topic_mastery`, `review_items`, `reward_ledger`, `achievements`
- `audit_logs`: editorial, review, and publishing history

## MVP Scope

### Learner App

- 2D journey map and mission progress
- Concept lesson renderer
- Huruf al-Hijja 28-letter grid and pronunciation
- Harakat cards and pronunciation
- Immediate feedback, hints, and explanations
- Mission Gate with 80% threshold
- Remediation and retry
- XP, completion, and unlock states
- English and Urdu interface/content foundation
- Accessible touch targets, RTL layout, and scalable text

### Admin and Platform

- Versioned mission and exercise definitions
- 2D blueprint/template registry
- Admin lesson builder, validation, preview, review, and publish
- Content API, PostgreSQL, CDN audio delivery
- Server-authoritative gate scoring and rewards
- Learning and content analytics

### Planned After MVP

- Placement and onboarding
- Expanded curriculum and advanced grammar
- Typed Arabic production exercises
- Adaptive difficulty and personalized review
- Offline mission bundles
- Streaks, quests, leagues, and social/study-circle features
- Teacher or parent reporting

### Not in Scope

- 3D worlds, avatars, or real-time simulation
- Open-world exploration
- Replacing qualified teachers
- Full tafsir, legal rulings, or theology instruction
- Modern spoken Arabic dialects
- User-generated public content

## Content Accuracy and Review

- A qualified Classical Arabic and Qur'an reviewer approves published missions.
- Quranic quotations include verified surah and ayah references.
- Direct Quranic quotations are distinguished from constructed teaching examples.
- Arabic orthography and diacritics remain consistent.
- English and Urdu translations are reviewed together.
- Reported audio is reviewed before replacing prototype pronunciation clips.

## Success Metrics

North-star metric: **weekly learners who pass a mastery gate or correctly recall a concept in review**.

Supporting metrics:

- Activation: first mission completion
- Learning: gate pass rate, delayed review accuracy, remediation recovery
- Progression: lesson completion and drop-off by stage
- Content quality: repeated errors and hint usage by exercise
- Habit: weekly goal completion and D1/D7/D30 retention
- Reliability: crash-free sessions and mission-start time

## Delivery Roadmap

### Phase 0 — 2D Product Prototype

- Finalize 2D journey and lesson UX.
- Build Huruf al-Hijja mission and Mission Gate.
- Verify Android and iOS parity.
- Validate Urdu typography and pronunciation interaction.
- Establish mission-definition and state-machine contracts.

### Phase 1 — MVP Vertical Slice

- Add authentication and persistence.
- Build backend content delivery and attempt APIs.
- Build Admin Mission Studio for the 2D template catalog.
- Add one reviewed module with multiple levels and missions.
- Add analytics and operational monitoring.

### Phase 2 — Launch MVP

- Complete the foundational curriculum.
- Add review scheduling, mastery, streaks, and notifications.
- Run closed beta with English- and Urdu-speaking learners.
- Improve lessons using analytics and interviews before public launch.

### Phase 3 — Scale

- Add richer exercise templates and audio.
- Expand advanced Quranic grammar.
- Add optional social/study-circle tools.
- Optimize content operations and personalization.

## Current Repository

The mobile application uses:

- React Native `0.88.1`
- React `19.3.0`
- TypeScript
- Expo Audio for pronunciation playback
- Expo Font with Inter, Noto Naskh Arabic, and Noto Sans Arabic
- React Native Safe Area Context
- Jest and ESLint
- LOQ design tokens in `tokens.json`, `docs/DESIGN.md`, and `src/shared/theme/`
- MVVM frontend organization documented in `docs/ARCHITECTURE.md`

The 3D renderer and 3D dependencies have been removed.

## Local Development

### Prerequisites

- Node.js `22.11.0` or newer
- npm
- Android Studio and an Android emulator/device
- Xcode, Ruby, Bundler, and CocoaPods for iOS

### Install

```sh
npm install
```

For iOS:

```sh
bundle install
cd ios
bundle exec pod install
cd ..
```

### Run

Start Metro:

```sh
npm start
```

Android:

```sh
npm run android
```

iOS:

```sh
npm run ios
```

Xcode 27 uses the `DeviceHub` application rather than the older standalone `Simulator` app.

### Quality Checks

```sh
npm run typecheck
npm run lint
npm test -- --runInBand
```

## Immediate Next Steps

1. Complete physical-device and small-screen QA and add automated end-to-end UI coverage for the roadmap and topic flows.
2. Review the Urdu microcopy and Arabic content with the subject reviewer.
3. Replace prototype audio with reviewed human recordings.
4. Define and implement the content API and versioned mission contract.
5. Build Admin Mission Studio and the first multi-mission vertical slice.

## Contributing

- Keep the hierarchy and naming aligned with this README.
- Keep missions and exercises data-driven.
- Add tests for runtime transitions, scoring, remediation, and rewards.
- Localize all learner-facing strings in English and Urdu.
- Treat Quranic text, translations, explanations, and audio as reviewed content changes.

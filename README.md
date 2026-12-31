# Language of Quran

Monorepo for the Language of Quran learning platform: a React Native learner app, a Fastify adaptive learning backend, a Next.js Admin Content Studio, shared Zod/TypeScript contracts, and a local Mobile Design Portal for mirroring screens, editing flows, and handing design requests to the agent.

## Repository structure

```
.
├── mobile/                    # @loq/mobile — React Native learner app
│   ├── src/                   # screens, viewmodels, models, API client, engine renderers
│   ├── android/               # native Android project
│   ├── ios/                   # native iOS project
│   ├── __tests__/             # Jest tests
│   ├── App.tsx, index.js      # app entry point
│   └── package.json
├── server/                    # @loq/server — Fastify 5 + Drizzle ORM API
│   ├── src/                   # auth, authoring, delivery, flow engine, analytics
│   ├── drizzle/               # SQL migrations
│   ├── test/                  # Vitest unit + integration tests
│   └── package.json
├── admin/                     # @loq/admin — Next.js Content Studio
│   ├── src/app/               # login, overview, modules, lesson builder, library, analytics, audit
│   ├── src/components/        # flow/activity editors, preview simulator, workflow panels
│   └── package.json
├── packages/contracts/        # @loq/contracts — shared Zod schemas & TypeScript types
├── portal/                    # @loq/portal — Vite design portal: screen frames, flows, requests, handoffs
│   ├── src/screens/frames/    # 34 mirrored screens (screen.tsx + manifest.json each)
│   ├── src/flows/             # click-through flow JSON
│   └── server/                # dev-only file API (flows, requests, handoffs)
├── docs/                      # architecture, design, prototype notes, engine documentation
├── package.json               # npm workspaces + root scripts
└── package-lock.json
```

Each workspace has its own `package.json`, source tree, and tests. Dependencies are installed once at the root and hoisted by npm workspaces.

## Tech stack

- **Mobile:** React Native 0.88, React 19, Expo modules, TypeScript, Jest
- **Backend:** Fastify 5, Drizzle ORM, PostgreSQL, Zod 4, JWT, Vitest
- **Admin:** Next.js 16 App Router, React 19, TypeScript
- **Contracts:** Zod 4 schemas and inferred types shared across all workspaces
- **Portal:** Vite 8, React 19, Tailwind CSS 4, React Router 7, Zod 4, Vitest

## Quick start

### Prerequisites

- Node.js ≥ 22.11
- PostgreSQL 14+

### Install, migrate, and seed

```bash
npm install

# Optional: copy server environment template
cp server/.env.example server/.env

createdb language_of_quran
createdb language_of_quran_test

npm run build:contracts     # build @loq/contracts first
npm run db:migrate          # apply server/drizzle migrations
SEED_RESET=true npm run db:seed
```

Default database URL: `postgres://localhost:5432/language_of_quran`.

### Run the apps

```bash
npm run dev:server          # API at http://localhost:4000 (docs at /api/docs)
npm run dev:admin           # Admin Studio at http://localhost:3000
npm run dev:portal          # Mobile Design Portal at http://localhost:4100 (dev-only file API)
npm start                   # Metro bundler for the mobile app
npm run ios                 # or: npm run android
```

`npm run android` uses an already-connected device/emulator if there is one; otherwise it boots the `Pixel_7` AVD before installing (override with `LOQ_ANDROID_AVD=Pixel_10 npm run android`).

The mobile app defaults to `http://localhost:4000` on iOS and `http://10.0.2.2:4000` on Android.
After moving the mobile project into `mobile/`, native dependency setup may need to be refreshed:
`cd mobile/ios && pod install` and a Gradle sync/build for Android.

### Seeded accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@loq.local` | `admin123` |
| Author | `author@loq.local` | `author123` |
| Reviewer | `reviewer@loq.local` | `reviewer123` |

## Root scripts

All commands can be run from the repository root:

| Script | Description |
| --- | --- |
| `npm start` / `npm run ios` / `npm run android` | Mobile Metro bundler / native run |
| `npm run test:mobile` / `npm run typecheck:mobile` | Mobile Jest tests / TypeScript check |
| `npm test` / `npm run typecheck` | Shortcuts for the mobile workspace |
| `npm run dev:server` / `npm run test:server` / `npm run typecheck:server` | API dev server / Vitest / TypeScript check |
| `npm run dev:admin` / `npm run build:admin` / `npm run typecheck:admin` | Admin dev server / build / TypeScript check |
| `npm run dev:portal` / `npm run build:portal` / `npm run test:portal` / `npm run typecheck:portal` | Design portal dev server (port 4100) / build / Vitest / TypeScript check |
| `npm run build:contracts` | Build shared contracts |
| `npm run db:generate` / `npm run db:migrate` / `npm run db:seed` | Drizzle migration + seed commands |
| `npm run lint` | Lint the mobile workspace |

Workspace commands can also be run directly, e.g. `npm run test -w @loq/mobile`, `npm run dev -w @loq/server`.

## Documentation

- [Learning Content Engine & Admin Studio](docs/LEARNING_CONTENT_ENGINE.md) — architecture, activity contracts, adaptive/mastery/review logic, API reference, authoring workflow, mobile integration, seeds, testing
- [Architecture](docs/ARCHITECTURE.md) — mobile app MVVM architecture notes
- [Design](docs/DESIGN.md) — visual system, tokens, and UX principles
- [Prototype notes](docs/PROTOTYPE.md) — early prototype scope and decisions
- [Mobile app README](mobile/README.md) — detailed mobile prototype and product overview
- [Mobile Design Portal](portal/README.md) — running the portal, screen/hotspot protocol, flow JSON contract, file API, and the design request and handoff loop
- [Mobile handoff guide](portal/docs/mobile-handoff.md) — mapping portal frames (Tailwind) to the React Native mobile app, with target files and checklist

API reference: <http://localhost:4000/api/docs> (OpenAPI JSON at `/api/openapi.json`).

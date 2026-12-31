# LOQ Mobile Design Portal

`@loq/portal` is a local design workspace for the LOQ learner app. It mirrors the current mobile screens as phone-frame components in LOQ styling, lets you play and edit click-through flows, and writes structured design requests and handoff files that an agent picks up and implements in `mobile/`.

The portal does not change any mobile, admin, server, or contracts code. Its only writes are to `portal/src/flows/`, `design/requests/`, and `design/handoffs/`.

## Run it

From the repository root:

```bash
npm install
npm run dev:portal
```

Open <http://localhost:4100>. The dev server uses `strictPort`, so port 4100 must be free.

The file API (flows, requests, handoffs) runs inside the Vite dev server only. `npm run preview` serves the built client without the API, so saving flows, submitting requests, and exporting handoffs will fail there.

## Routes

| Route | View |
| --- | --- |
| `/` | Screen gallery: all 34 screens grouped by onboarding, course map, lesson, and new screens, with a filter box. |
| `/screens/:screenId` | Screen detail: phone preview with light/dark toggle, source file, hotspots, containing flows, **Request change**, **New screen from this**, and **Export handoff**. |
| `/flows` | Flow list. |
| `/flows/:flowId` | Flow canvas editor: drag screens to position them, add screens to the flow, add or remove connections, save through the file API. |
| `/flows/:flowId/play` | Play mode: click through the flow in a phone frame, with back, restart, hotspot outlines, and light/dark preview. |
| `/requests` | Design request composer (title, requirements, reference screens, optional flow and attach point), list of saved requests, and **Copy agent prompt**. |

`/requests?refs=<screenId>` pre-selects a reference screen. `/requests?flow=<flowId>` pre-selects a flow.

## Workspace layout

```
portal/
├── docs/mobile-handoff.md        Tailwind to React Native mapping and mobile checklist
├── index.html, vite.config.ts    Vite + React + Tailwind setup; registers the dev file API
├── server/
│   ├── api.ts                    HTTP routing, JSON body parsing, error mapping
│   ├── fileStore.ts              Validated reads/writes for flows, requests, handoffs
│   ├── vitePlugin.ts             Mounts the API on the Vite dev server
│   └── api.test.ts               API tests (including unsafe-path rejection)
└── src/
    ├── App.tsx                   Router
    ├── styles.css                --loq-* tokens (light on :root, dark on [data-theme='dark'])
    ├── components/               AppShell, PhoneFrame, PhoneThumbnail, flow canvas and player, LOQ UI pieces
    ├── flows/*.json              Saved flows (activity-tour, lesson-huruf, onboarding)
    ├── lib/                      API client, Zod schemas, flow graph rules, screen registry, request helpers
    ├── pages/                    Route views
    ├── screens/
    │   ├── frames/<id>/          One folder per screen: screen.tsx + manifest.json
    │   ├── fixtures/             Sample data used by screen frames
    │   └── *.test.tsx            Screen rendering tests (lesson, onboarding, course)
    └── test/                     Vitest setup and token tests (tokens.test.ts)
```

## Screens and the hotspot protocol

Each screen is a folder `portal/src/screens/frames/<screen-id>/` with two files:

- `screen.tsx`: a default-exported React component with props `ScreenProps = { onHotspot: (hotspotId: string) => void }`. The root is RTL (`dir="rtl"`), sized to a 375×812 phone viewport, and uses token utilities (`bg-canvas`, `text-on-canvas`, ...) rather than hex values.
- `manifest.json`: the screen contract.

```json
{
  "id": "splash",
  "title": "Splash",
  "group": "onboarding",
  "description": "Brand splash with the LOQ logo ... no sample data.",
  "source": "mobile/src/pages/onboarding/SplashPage.tsx",
  "hotspots": [{ "id": "continue", "label": "Tap anywhere to continue" }]
}
```

Rules:

- `id` must match the folder name and match `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- `group` is one of `onboarding`, `course`, `lesson`, `new`.
- `source` is the mobile file the frame mirrors, or `null` for a new screen.
- `description` labels sample data. Say so when a screen uses fixtures.
- Every interactive control in the frame has `data-hotspot="<id>"` and calls `onHotspot("<id>")`. Every hotspot ID in the manifest must exist in the rendered DOM. Non-hotspot controls are static or read-only.

Screen folders are discovered with `import.meta.glob`, so adding a folder is enough for the gallery and the flow editor to see it. The content tests fail and name the offending screen if a manifest is missing, its ID does not match the folder, a hotspot is missing from the DOM, or a source path is wrong.

## Flow JSON contract

Flows live in `portal/src/flows/<flow-id>.json`:

```json
{
  "id": "lesson-huruf",
  "name": "Lesson: Huruf",
  "description": "Letters lesson flow ...",
  "startScreenId": "lesson-mcq",
  "screenIds": ["course-map", "lesson-mcq", "lesson-feedback-correct"],
  "edges": [
    { "id": "course-map::start", "from": "course-map", "hotspot": "start", "to": "lesson-mcq" }
  ],
  "layout": { "course-map": { "x": 40, "y": 40 } }
}
```

- `id`: matches `^[a-z0-9]+(?:-[a-z0-9]+)*$` and the file name.
- `startScreenId` and `screenIds` must reference existing screens; `screenIds` must be non-empty.
- `edges[]`: `id` is always `<from>::<hotspot>`. `from` and `to` must be screens in the flow, and `hotspot` must be a hotspot of `from`. Each `(from, hotspot)` pair appears at most once, so adding a connection for an existing pair replaces it.
- `label` (optional) is a display label for the edge.
- `layout` (optional) stores canvas positions per screen.

Validation runs on every read and write. `PUT` rejects invalid flows with 400 and leaves the existing file untouched.

## File API

All endpoints are JSON and exist only under the Vite dev server.

| Method | Path | Body | Success | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/flows` | — | `200 { flows }` | Reads and validates every flow file, sorted by ID. |
| `PUT` | `/api/flows/:id` | Full flow object | `200 { flow }` | `:id` must match the body `id`. Writes `portal/src/flows/<id>.json`. |
| `GET` | `/api/requests` | — | `200 { requests }` | Newest first. |
| `POST` | `/api/requests` | `{ title, requirements, references?, flowId?, attachTo? }` | `201 { request }` | Writes `design/requests/<req-id>.json` with `status: "pending"`. |
| `POST` | `/api/handoffs` | `{ screenId }` | `200 { path }` | Writes `design/handoffs/<screen-id>/HANDOFF.md`. |

Errors:

- `400 { error }` for invalid JSON (`Invalid JSON body.`), bodies over 1 MB, schema failures, unsafe IDs, or `attachTo` without a `flowId`.
- `404 { error }` for an unknown screen on handoff export.
- `500 { error }` for unexpected failures.

Safety: every ID that becomes part of a path (flow ID, screen ID, reference IDs, hotspot IDs, request IDs) must match the ID pattern. Path segments such as `../`, slashes, spaces, or encoded traversal are rejected with 400 before anything is written. Writes only go to `portal/src/flows`, `design/requests`, and `design/handoffs`.

## Design requests

`POST /api/requests` (or the composer on `/requests`) writes one file per request:

```json
{
  "id": "req-my61ys0z-6c05",
  "title": "Tighten lesson feedback spacing",
  "requirements": "Add more space between the feedback card and the next button on small phones.",
  "references": ["splash"],
  "flowId": "lesson-huruf",
  "attachTo": { "screenId": "lesson-mcq", "hotspotId": "submit" },
  "createdAt": "2026-12-27T16:18:28.835Z",
  "status": "pending"
}
```

- `references` are screen IDs the agent should look at.
- `flowId` is optional. `attachTo` is optional but requires a `flowId`; it names the screen and hotspot where the requested change belongs.
- `status` is `pending`, `in_progress`, or `done`. The agent updates it when it picks the request up.
- The list on `/requests` shows each request with a **Copy agent prompt** button.

The agent prompt is:

```text
Pick up design request <id> from design/requests/<id>.json.
```

## Handoffs

**Export handoff** on a screen page writes `design/handoffs/<screen-id>/HANDOFF.md`. It contains the manifest, hotspots, flow connections (outgoing and incoming edges for every flow that includes the screen), a link to `portal/docs/mobile-handoff.md`, and the pre-implementation checklist. The mapping and mobile target-file rules are in [docs/mobile-handoff.md](docs/mobile-handoff.md).

## Working with an agent

Typical loop:

1. Find the screen at `/screens/<id>` or the flow at `/flows/<id>/play`.
2. Use **Request change** (or **New screen from this**) to open the composer with the screen pre-selected as a reference. Pick the flow and the attach point if the change belongs to a specific hotspot.
3. Click **Send design request**. The file appears in `design/requests/`.
4. Click **Copy agent prompt** and give it to the agent. The agent reads the request, edits `portal/src/screens/frames/...` or `portal/src/flows/...` as needed, and updates the request status.
5. For mobile work, click **Export handoff** and have the agent implement from `design/handoffs/<id>/HANDOFF.md` and `portal/docs/mobile-handoff.md`.

To add a screen by hand: create `portal/src/screens/frames/<id>/` with `screen.tsx` and `manifest.json`, add the sample fixture if needed, then run `npm run test:portal`. The new screen appears in the gallery automatically.

To add or edit a flow: use the canvas at `/flows/<id>`. The canvas saves through `PUT /api/flows/:id`. You can also edit `portal/src/flows/<id>.json` directly; the next load validates it.

## Tests, typecheck, and build

Run from the repository root:

```bash
npm run test:portal        # Vitest + Testing Library + jsdom (API, file store, screens, flows, pages)
npm run typecheck:portal   # tsc --noEmit
npm run build:portal       # typecheck + production Vite build into portal/dist
```

Or inside `portal/`: `npm run test`, `npm run typecheck`, `npm run build`.

`src/lib/content.test.ts` checks the 34-screen inventory, that every manifest source exists, that every declared hotspot renders and no undeclared hotspot does, and that shipped flows are valid. `src/lib/flowGraph.test.ts` covers edge upsert/removal and flow validation. `server/api.test.ts` covers invalid bodies, unsafe path segments, and the no-write guarantees.

## Scope

- The portal is a dev-only tool. Its frames are design references, not production code; the mobile app is implemented separately from the handoff.
- The mobile app, admin, server, and `packages/` are not modified by the portal and are not imported by it.
- Screen copies and sample data are illustrative. Each manifest description says whether a screen uses sample data.

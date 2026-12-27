# Mobile Design Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local web portal that mirrors all current LOQ mobile screens in LOQ styling, lets developers play and edit click-through flows, and writes structured design requests and handoff files for the agent.

**Architecture:** A new `portal/` Vite + React + Tailwind workspace renders agent-authored phone-frame components discovered by `import.meta.glob`, stores flows as JSON read/written through a dev-server file API, and renders a click-through flow player. Requests and handoffs are written to `design/requests/` and `design/handoffs/`; no mobile/admin/server code is touched.

**Tech Stack:** Vite 8.4.6, React 19.3.0, TypeScript, Tailwind CSS 4.3.5 (`@tailwindcss/vite`), React Router 7.18.8, Zod 4, Vitest 5.1.2, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-12-27-mobile-design-portal-design.md`

## Global Constraints

- Never edit `mobile/`, `admin/`, `server/`, or `packages/`. Only add `portal/**`, `design/requests/**`, `design/handoffs/**`, `docs/superpowers/**`, and root `package.json`/`README.md` edits.
- Portal scripts: `dev:portal` (Vite port 4100), `build:portal`, `test:portal`, `typecheck:portal`; workspace name `@loq/portal`.
- Copy every `lightColors` and `darkColors` entry from `mobile/src/shared/theme/tokens.ts` into `--loq-*` CSS variables (kebab-case). Light values on `:root`, dark values on `[data-theme='dark']`. Never hardcode hex in screen frame markup; use token utilities.
- Key values: brand `#14213D`, accent `#FCA311`, light canvas `#F7F4EC`, dark canvas `#081425`, light canvas surface `#FFFFFF`, dark canvas surface `#13223C`. Never white text on Orange.
- Typography: `Inter`, `Noto Naskh Arabic`, `Noto Sans Arabic` via Google Fonts; Arabic line-height multiplier 1.9, body 1.5; font sizes 12–36; spacing 4px base; radii 8/12/16/24px.
- Every screen frame is RTL (`dir="rtl"` on its root, adjusting LTR for Latin text) and uses a 375×812 phone viewport.
- No emoji icons in the portal; use inline SVG (`aria-hidden="true"` when decorative).
- Hotspot protocol: `ScreenProps = { onHotspot: (hotspotId: string) => void }`; every interactive flow action has `data-hotspot="<id>"` and calls `onHotspot("<id>")`. Non-hotspot controls are static/read-only.
- Screen folders and flow/handoff IDs match `^[a-z0-9]+(?:-[a-z0-9]+)*$`; the file API never writes outside `portal/src/flows`, `design/requests`, `design/handoffs`.
- Copy all 34 screens listed in Spec §4; manifests match folder IDs; sample data is labeled in manifest descriptions.
- Commit after every task; keep `npm run test:portal`, `npm run typecheck:portal`, and `npm run build:portal` green.

## Review Focus

- **Unsafe path segments in API inputs** (`../`, slashes, spaces, encoded traversal in flow ID, screen ID, request reference IDs): MUST return 400 and write nothing outside the allowed folders. Tested in Task 3.
- **Flow edges that reference a missing screen/hotspot, duplicate a hotspot, or carry a mismatched edge ID:** validation must report them, `upsertEdge` must replace rather than duplicate, and `PUT /api/flows/:id` must reject and leave the existing file untouched. Tested in Tasks 2 and 3.
- **Screen/manifest drift** (missing manifest, manifest ID not matching folder, hotspot missing from rendered DOM, source path not existing): the content test must fail with the offending screen named. Tested in Task 9.
- **Unconnected hotspot or unregistered current screen in play mode:** must not crash; stay on screen and show an accessible `role="status"` notice or error. Tested in Task 12.
- **API failure or invalid body on save/create:** forms and canvas must surface an inline error instead of falsely showing success, and invalid JSON bodies must return 400 with no file write. Tested in Task 3 (server) with UI error handling in Tasks 11 and 13.

---

### Task 1: Portal workspace, scripts, and LOQ tokens

**Files:**
- Create: `portal/package.json`, `portal/index.html`, `portal/tsconfig.json`, `portal/vite.config.ts`, `portal/vitest.config.ts`, `portal/src/main.tsx`, `portal/src/App.tsx`, `portal/src/styles.css`, `portal/src/test/setup.ts`, `portal/src/test/tokens.test.ts`
- Modify: `package.json` (root workspaces + scripts)

**Interfaces:**
- Produces: workspace `@loq/portal`; root scripts `dev:portal`, `build:portal`, `test:portal`, `typecheck:portal`; Tailwind utilities `bg-*`, `text-*`, `border-*` mapped to `--loq-*` tokens; font/radius/leading/type-scale tokens in `portal/src/styles.css`.

- [ ] **Step 1: Create workspace scaffolding**

Write `portal/package.json` with scripts `dev: "vite --port 4100"`, `preview: "vite preview --port 4100"`, `build: "tsc --noEmit && vite build"`, `typecheck: "tsc --noEmit"`, `test: "vitest run"`, and dependencies/devDependencies pinned to: `react`/`react-dom` `19.3.0`, `react-router-dom` `7.18.8`, `zod` `^4.6.7`, `vite` `8.4.6`, `@vitejs/plugin-react` `6.4.0`, `tailwindcss`/`@tailwindcss/vite` `4.3.5`, `vitest` `5.1.2`, `@testing-library/react` `16.3.3`, `@testing-library/jest-dom` `8.0.0`, `jsdom` `31.3.0`, `typescript` `^5.6.3`, `@types/node` `^24.0.0`, `@types/react` `^19.2.0`, `@types/react-dom` `^19.2.0`.

Update root `package.json`: add `"portal"` to `workspaces` and add root scripts:

```json
"dev:portal": "npm run dev -w @loq/portal",
"build:portal": "npm run build -w @loq/portal",
"test:portal": "npm run test -w @loq/portal",
"typecheck:portal": "npm run typecheck -w @loq/portal"
```

Write `portal/tsconfig.json` with `strict: true`, `jsx: "react-jsx"`, `moduleResolution: "bundler"`, `esModuleInterop: true`, `noEmit: true`, `types: ["vite/client", "node", "vitest/globals", "@testing-library/jest-dom"]`, include `["src", "server", "vite.config.ts", "vitest.config.ts"]`. Write `vite.config.ts` with `react()` and `tailwindcss()` plugins and `server: { port: 4100, strictPort: true }`. Write `vitest.config.ts` with `environment: 'jsdom'`, `globals: true`, `setupFiles: './src/test/setup.ts'`, `include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts']` (globals enable Testing Library auto-cleanup). Write `portal/src/test/setup.ts` importing `@testing-library/jest-dom/vitest`.

- [ ] **Step 2: Write the failing token test**

Create `portal/src/test/tokens.test.ts`:

```ts
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('../styles.css', import.meta.url)), 'utf8');
const compact = css.replace(/\s+/g, '');

describe('LOQ portal tokens', () => {
  it('defines light and dark semantic tokens', () => {
    for (const pair of ['--loq-brand:#14213D', '--loq-accent:#FCA311', '--loq-canvas:#F7F4EC']) {
      expect(compact).toContain(pair);
    }
    expect(css).toContain("[data-theme='dark']");
    expect(compact).toContain('--loq-canvas:#081425');
  });

  it('maps Tailwind utilities to the scoped LOQ variables', () => {
    expect(css).toContain('@theme inline');
    expect(css).toContain('--color-canvas: var(--loq-canvas)');
    expect(css).toContain('--color-accent: var(--loq-accent)');
    expect(css).toContain('--font-arabic:');
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm install && npm run test:portal -- src/test/tokens.test.ts`
Expected: FAIL because `portal/src/styles.css` does not exist.

- [ ] **Step 4: Implement styles, entry files, and HTML shell**

Write `portal/src/styles.css` starting with `@import "tailwindcss";`, followed by:

- `:root` with every `lightColors` key from `mobile/src/shared/theme/tokens.ts` as `--loq-<kebab-case>`, exact values (e.g. `--loq-brand: #14213D`, `--loq-accent: #FCA311`, `--loq-canvas: #F7F4EC`, `--loq-canvas-surface: #FFFFFF`, `--loq-on-canvas: #14213D`, node/connector colors, correct/wrong pairs, etc.).
- `[data-theme='dark']` with every `darkColors` key as overrides (e.g. `--loq-canvas: #081425`, `--loq-canvas-surface: #13223C`, `--loq-on-canvas: #F6F8FC`).
- `@theme inline` block mapping: `--color-<name>: var(--loq-<name>)` for all color tokens, `--font-sans: "Inter", ui-sans-serif, system-ui, sans-serif`, `--font-arabic: "Noto Naskh Arabic", serif`, `--font-arabic-label: "Noto Sans Arabic", sans-serif`, `--text-12`…`--text-36` (12,13,14,15,16,18,20,22,24,26,28,32,36 px), `--leading-body: 1.5`, `--leading-arabic: 1.9`, `--radius-sm: 8px`, `--radius-md: 12px`, `--radius-lg: 16px`, `--radius-xl: 24px`, `--shadow-sm: var(--loq-shadow-sm)`, `--shadow-md: var(--loq-shadow-md)`. Define light/dark shadow variables too (light `0 1px 3px rgba(20,33,61,.08)` / `0 4px 12px rgba(20,33,61,.12)`, dark `0 2px 4px rgba(0,0,0,.28)` / `0 6px 14px rgba(0,0,0,.4)`).
- Base body styles: system studio background (`#f2efe8`), `color-scheme: light`, font smoothing, `* { box-sizing: border-box }`.

Write `portal/index.html` with `<html lang="en">`, viewport meta, title `LOQ Design Portal`, Google Fonts link for Inter (400;600;700), Noto Naskh Arabic (400;600;700), Noto Sans Arabic (400;600;700), `#root`, and module script `/src/main.tsx`. Write `portal/src/main.tsx` importing `./styles.css`, rendering `<App />` inside `StrictMode`. Write a temporary `portal/src/App.tsx` with `<main><h1>LOQ Design Portal</h1></main>`.

- [ ] **Step 5: Verify tests, typecheck, and build pass**

Run: `npm run test:portal -- src/test/tokens.test.ts && npm run typecheck:portal && npm run build:portal`
Expected: PASS; Vite build writes `portal/dist`.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json portal
git commit -m "scaffold portal workspace with LOQ tokens"
```

---

### Task 2: Screen, flow, and request contracts plus flow graph helpers

**Files:**
- Create: `portal/src/lib/types.ts`, `portal/src/lib/schemas.ts`, `portal/src/lib/screens.ts`, `portal/src/lib/flowGraph.ts`
- Test: `portal/src/lib/flowGraph.test.ts`, `portal/src/lib/contracts.test.ts`

**Interfaces:**
- Consumes: `ScreenProps`, `PreviewTheme` types; Zod 4.
- Produces:
  - `types.ts`: `PreviewTheme = 'light' | 'dark'`; `ScreenProps`; `ScreenEntry = { manifest: ScreenManifest; Component: ComponentType<ScreenProps> }`.
  - `schemas.ts`: `ScreenManifest`, `FlowEdge`, `FlowDefinition`, `DesignRequest`, `CreateDesignRequest` types and schemas `screenManifestSchema`, `flowEdgeSchema`, `flowDefinitionSchema`, `designRequestSchema`, `createDesignRequestSchema`.
  - `screens.ts`: `loadScreens(): Record<string, ScreenEntry>`; `buildScreenRegistry(components, manifests): Record<string, ScreenEntry>`; `screenList(screens): ScreenEntry[]`.
  - `flowGraph.ts`: `edgeId`, `upsertEdge`, `removeEdge`, `resolveEdge`, `addScreenToFlow`, `withNodePosition`, `autoLayout`, `getLayout`, `validateFlow`, `validateFlowData`.

- [ ] **Step 1: Write the failing flow graph test**

Create `portal/src/lib/flowGraph.test.ts` with fixtures:

```ts
const Empty = () => null;
const screens: Record<string, ScreenEntry> = {
  a: { manifest: { id: 'a', title: 'A', group: 'new', description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }] }, Component: Empty },
  b: { manifest: { id: 'b', title: 'B', group: 'new', description: '', source: null, hotspots: [] }, Component: Empty },
};
const base: FlowDefinition = {
  id: 'demo', name: 'Demo', description: '', startScreenId: 'a',
  screenIds: ['a', 'b'], edges: [],
};
```

Assertions (exact values pinned):

```ts
expect(edgeId('a', 'go')).toBe('a::go');
const once = upsertEdge(base, { from: 'a', hotspot: 'go', to: 'b' });
expect(once.edges).toEqual([{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b' }]);
expect(upsertEdge(once, { from: 'a', hotspot: 'go', to: 'a' }).edges).toEqual([
  { id: 'a::go', from: 'a', hotspot: 'go', to: 'a' },
]);
expect(resolveEdge(once, 'a', 'go')?.to).toBe('b');
expect(removeEdge(once, 'a::go').edges).toEqual([]);
expect(addScreenToFlow(base, 'b').screenIds).toEqual(['a', 'b']);
expect(addScreenToFlow(base, 'c').screenIds).toEqual(['a', 'b', 'c']);
expect(withNodePosition(base, 'b', { x: 10, y: 20 }).layout).toEqual({ b: { x: 10, y: 20 } });
expect(autoLayout({ ...base, screenIds: ['a', 'b', 'c', 'd', 'e'] })).toEqual({
  a: { x: 32, y: 32 }, b: { x: 252, y: 32 }, c: { x: 472, y: 32 },
  d: { x: 692, y: 32 }, e: { x: 32, y: 212 },
});
expect(validateFlow(base, screens)).toEqual([]);
expect(validateFlow({ ...base, startScreenId: 'missing' }, screens)).toContain('Unknown start screen "missing".');
expect(validateFlow({ ...base, screenIds: ['a', 'b', 'x'] }, screens)).toContain('Unknown screen "x" in screenIds.');
expect(validateFlow({ ...base, edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'x' }] }, screens)).toContain('Edge "a::go" references unknown screen "x".');
expect(validateFlow({ ...base, edges: [{ id: 'a::nope', from: 'a', hotspot: 'nope', to: 'b' }] }, screens)).toContain('Edge "a::nope" references unknown hotspot "nope" on "a".');
expect(validateFlow({ ...base, edges: [once.edges[0], once.edges[0]] }, screens)).toContain('Duplicate edge for hotspot "a::go".');
expect(validateFlow({ ...base, edges: [{ id: 'wrong', from: 'a', hotspot: 'go', to: 'b' }] }, screens)).toContain('Edge id "wrong" does not match "a::go".');
```

- [ ] **Step 2: Write the failing contracts/registry test**

Create `portal/src/lib/contracts.test.ts`:

```ts
import { expect, it } from 'vitest';
import { buildScreenRegistry } from './screens';
import { createDesignRequestSchema, screenManifestSchema } from './schemas';

it('rejects malformed manifests and accepts a valid request', () => {
  expect(screenManifestSchema.safeParse({ id: 'Bad ID', title: 'x', group: 'new', description: 'x', source: null, hotspots: [] }).success).toBe(false);
  expect(createDesignRequestSchema.parse({ title: 'T', requirements: 'R' })).toEqual({ title: 'T', requirements: 'R', references: [], flowId: null, attachTo: null });
  expect(createDesignRequestSchema.safeParse({ title: 'T', requirements: 'R', flowId: null, attachTo: { screenId: 'a', hotspotId: 'go' } }).success).toBe(false);
  expect(createDesignRequestSchema.safeParse({ title: ' ', requirements: 'R' }).success).toBe(false);
});

it('throws when a screen manifest is missing or has the wrong id', () => {
  const Component = () => null;
  expect(() => buildScreenRegistry({ './frames/splash/screen.tsx': { default: Component } }, {}))
    .toThrow('Missing manifest for screen folder "splash".');
  expect(() => buildScreenRegistry(
    { './frames/splash/screen.tsx': { default: Component } },
    { './frames/splash/manifest.json': { id: 'other', title: 'Splash', group: 'onboarding', description: 'x', source: null, hotspots: [] } },
  )).toThrow('Manifest id "other" does not match folder "splash".');
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm run test:portal -- src/lib/flowGraph.test.ts src/lib/contracts.test.ts`
Expected: FAIL because the modules do not exist.

- [ ] **Step 4: Implement the contracts, registry, and graph helpers**

`portal/src/lib/schemas.ts`:

- `screenManifestSchema`: `id` regex `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`, `title` trimmed min 1, `group` enum `onboarding|course|lesson|new`, `description` min 1, `source` string or null, `hotspots` array of `{ id: string, label: string }` (both trimmed min 1). Export inferred types.
- `flowEdgeSchema`: `id`, `from`, `hotspot`, `to` min 1; `label` optional. `flowDefinitionSchema`: id regex, name/description min 1, `startScreenId` min 1, `screenIds` array of valid IDs min 1, `edges` array of `flowEdgeSchema`, `layout` optional record of `{ x: number; y: number }`. Note Zod 4 record signature is `z.record(z.string(), valueSchema)`.
- `designRequestSchema`: `id` regex `/^req-[a-z0-9]+(?:-[a-z0-9]+)*$/`, `title`/`requirements` min 1, `references` array of ID strings, `flowId` string or null, `attachTo` object `{ screenId, hotspotId }` or null, `createdAt` min 1, `status` enum `pending|in_progress|done`.
- `createDesignRequestSchema`: omit id/createdAt/status; defaults `references: []`, `flowId: null`, `attachTo: null`; trim title/requirements; refine that `attachTo == null || flowId != null` (message `'Attach point requires a flow'`, path `['flowId']`).

`portal/src/lib/screens.ts`:

- Implement `buildScreenRegistry(components, manifests)` using folder extraction regex `/\/frames\/([^/]+)\/screen\.tsx$/` and `.../manifest.json$/` (also accept keys without leading `./`). Error strings exactly as tests (`Missing manifest for screen folder "<id>".`, `Missing screen component for folder "<id>".`, `Manifest id "<id>" does not match folder "<folder>".`); parse manifests with `screenManifestSchema` and throw `Invalid manifest for "<path>": ...` on failure. Use `manifests[key].default ?? manifests[key]` to tolerate JSON module shapes.
- `loadScreens()`: eager `import.meta.glob('../screens/frames/*/screen.tsx', { eager: true })` and `import.meta.glob('../screens/frames/*/manifest.json', { eager: true, import: 'default' })`, pass to `buildScreenRegistry`.
- `screenList(screens)`: values sorted by group order `onboarding`, `course`, `lesson`, `new`, then title ascending.

`portal/src/lib/flowGraph.ts`:

- Implement helpers exactly as tested. `validateFlowData(flow, manifestsById)` validates in this order: non-empty `screenIds` (`Screen list is empty.`), start present in `screenIds` and manifest (`Unknown start screen "<id>".`), each registered screen exists (`Unknown screen "<id>" in screenIds.`), each edge endpoint exists in `screenIds` and manifests (`Edge "<id>" references unknown screen "<id>".`), hotspot exists in source manifest (`Edge "<id>" references unknown hotspot "<hotspot>" on "<from>".`), duplicate `${from}::${hotspot}`, edge id mismatch. `validateFlow(flow, screens)` maps entries to manifests and delegates. `getLayout` returns `{ ...autoLayout(flow), ...(flow.layout ?? {}) }` restricted to current `screenIds`.

- [ ] **Step 5: Run tests and typecheck**

Run: `npm run test:portal -- src/lib/flowGraph.test.ts src/lib/contracts.test.ts && npm run typecheck:portal`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add portal/src/lib portal/src/test
git commit -m "add portal screen and flow contracts"
```

---

### Task 3: File API store, Vite plugin, and handoff export

**Files:**
- Create: `portal/server/fileStore.ts`, `portal/server/api.ts`, `portal/server/vitePlugin.ts`, `portal/server/api.test.ts`, `design/requests/.gitkeep`, `design/handoffs/.gitkeep`
- Modify: `portal/vite.config.ts`

**Interfaces:**
- Consumes: `flowDefinitionSchema`, `designRequestSchema`, `createDesignRequestSchema`, `screenManifestSchema`, `validateFlowData` from Task 2.
- Produces:
  - `createFileStore(repoRoot: string): FileStore` with `listFlows()`, `saveFlow(flow)`, `listRequests()`, `createRequest(input)`, `exportHandoff(screenId)`.
  - `createApiMiddleware(store: FileStore)` handling `GET /api/flows`, `PUT /api/flows/:id`, `GET /api/requests`, `POST /api/requests`, `POST /api/handoffs`; calls `next()` for non-`/api/` paths.
  - `portalApiPlugin(repoRoot: string): Plugin` wiring the middleware into Vite dev server (`configureServer`).

- [ ] **Step 1: Write failing API tests**

Create `portal/server/api.test.ts` with `// @vitest-environment node`, using `mkdtemp`, `mkdir`, `readFile`, `writeFile` under `os.tmpdir()` and an HTTP server around the middleware:

```ts
const server = createServer((req, res) => void middleware(req, res, () => { res.statusCode = 404; res.end('not found'); }));
await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
```

Before each test create a temp repo with `portal/src/flows/`, `portal/src/screens/frames/a/manifest.json` (id `a`, title `A`, group `new`, `source: null`, hotspot `{ id: 'go', label: 'Go' }`), `portal/src/screens/frames/a/screen.tsx`, `design/requests/`, `design/handoffs/`. Use a valid demo flow `{ id: 'demo', name: 'Demo', description: 'Demo flow', startScreenId: 'a', screenIds: ['a'], edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'a' }] }`.

Tests (assert exact outcomes):

1. `GET /api/flows` returns `{ flows: [] }` initially (or saved flow after PUT).
2. `PUT /api/flows/demo` with valid flow returns 200 `{ flow }` and writes `portal/src/flows/demo.json`; then `PUT /api/flows/demo` with edge hotspot `nope` returns 400 and the file content is unchanged; `PUT /api/flows/demo` with body `id: 'other'` returns 400; `PUT /api/flows/bad%20id` or `/api/flows/%2e%2e%2fevil` returns 400 and no file is created under `design/` or repo parent.
3. `POST /api/requests` with `{ title: 'Add reminder step', requirements: 'Ask for reminder time.', references: ['a'], flowId: 'demo', attachTo: { screenId: 'a', hotspotId: 'go' } }` returns 201, `request.id` matches `/^req-/`, status `pending`, and `design/requests/<id>.json` exists; `GET /api/requests` returns it; invalid body `{ title: 'x', requirements: 'y', flowId: null, attachTo: { screenId: 'a', hotspotId: 'go' } }` returns 400 and no extra file.
4. `POST /api/handoffs` with `{ screenId: 'a' }` returns 200 `{ path: 'design/handoffs/a/HANDOFF.md' }`; file starts with `# Mobile Handoff — A`, includes `## Hotspots`, `## Flow connections`, `## Mapping`, and `## Before mobile implementation`; requesting `{ screenId: '../x' }` returns 400.
5. Invalid JSON body returns 400 `{ error: string }`; non-API request hits the fallback 404.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test:portal -- server/api.test.ts`
Expected: FAIL because `server/api.ts` does not exist.

- [ ] **Step 3: Implement store, middleware, and plugin**

`portal/server/fileStore.ts`:

- Paths: flows `portal/src/flows`, screens `portal/src/screens/frames`, requests `design/requests`, handoffs `design/handoffs`, all joined under `repoRoot`.
- `assertSafeId(id, label)`: match `^[a-z0-9]+(?:-[a-z0-9]+)*$`; throw `Error(\`Invalid ${label} "${id}".\`)` otherwise. Use before any path join for flow IDs, screen IDs, and request reference IDs.
- `readManifests()`: read every `frames/*/manifest.json`, parse with `screenManifestSchema`, return map by id.
- `saveFlow(flow)`: parse with `flowDefinitionSchema`, validate against manifests via `validateFlowData`; throw with messages joined if errors; `mkdir` flows dir recursive; write pretty JSON + trailing newline to `flows/<id>.json`.
- `listFlows()`: read `*.json` sorted by ID, parse and validate; `listRequests()`: read `*.json` sorted by `createdAt` descending; ignore dotfiles.
- `createRequest(input)`: parse with `createDesignRequestSchema` (trimmed); generate id `req-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`; `createdAt = new Date().toISOString()`, `status = 'pending'`; validate references and flowId/attach screen IDs with safe regex but do not require files to exist; write `design/requests/<id>.json`; return full request.
- `exportHandoff(screenId)`: safe ID; read manifest and `screen.tsx`; throw `Screen "<id>" was not found.` if missing; read all flows via `listFlows`; select flows containing the screen and collect outgoing/incoming edges; write markdown to `design/handoffs/<screenId>/HANDOFF.md` with `# Mobile Handoff — ${manifest.title}`, manifest JSON fence, `## Hotspots` table, `## Flow connections` per flow listing `from.hotspot → to`, `## Mapping` pointing to `portal/docs/mobile-handoff.md`, `## Before mobile implementation` checklist (target feature/module, route entry/exit, data source, copy/assets final). Return `{ path: 'design/handoffs/<id>/HANDOFF.md' }`.

`portal/server/api.ts`:

- Middleware parses `new URL(req.url ?? '/', 'http://local')`; when pathname doesn't start with `/api/`, call `next()`.
- `readJson(req)` with 1 MB limit; return 400 for parse/size errors. `sendJson(res, status, body)` sets `content-type: application/json`.
- Routes: `GET /api/flows`, `PUT /api/flows/:id` (decode segment, check equals body.id and safe), `GET /api/requests`, `POST /api/requests`, `POST /api/handoffs`. Wrap store errors: validation errors → 400, not found → 404, unexpected → 500 with `{ error: message }`. Do not write on validation failure.

`portal/server/vitePlugin.ts`: export `portalApiPlugin(repoRoot)` returning `{ name: 'loq-portal-api', configureServer(server) { server.middlewares.use(createApiMiddleware(createFileStore(repoRoot))); } }`.

Update `portal/vite.config.ts`: compute `portalDir = fileURLToPath(new URL('.', import.meta.url))`, `repoRoot = path.resolve(portalDir, '..')`, add `portalApiPlugin(repoRoot)` after tailwind plugin.

- [ ] **Step 4: Verify API tests, all tests, typecheck, build**

Run: `npm run test:portal && npm run typecheck:portal && npm run build:portal`
Expected: PASS (skip tests for other tasks if files absent; API tests green).

- [ ] **Step 5: Commit**

```bash
git add portal/server portal/vite.config.ts design
git commit -m "add portal file API and handoff export"
```

---

### Task 4: Portal shell, phone frames, and LOQ primitives

**Files:**
- Create: `portal/src/components/AppShell.tsx`, `portal/src/components/PhoneFrame.tsx`, `portal/src/components/PhoneThumbnail.tsx`, `portal/src/components/loq/ProgressHeader.tsx`, `portal/src/components/loq/PrimaryButton.tsx`, `portal/src/components/loq/ChoiceRow.tsx`, `portal/src/components/loq/ScreenFooter.tsx`, `portal/src/components/loq/LogoMark.tsx`, `portal/src/components/loq/CompletionToast.tsx`, `portal/src/components/loq/UstadAvatar.tsx`, `portal/src/components/loq/LanguageOptionCard.tsx`, `portal/src/components/primitives.test.tsx`
- Modify: `portal/src/styles.css`, `portal/src/App.tsx`

**Interfaces:**
- Consumes: `PreviewTheme`, `ScreenProps`, token utilities.
- Produces:
  - `PhoneFrame({ theme = 'light', label, showHotspots = false, children })` renders outer device frame and inner `div[data-theme=theme][data-show-hotspots]`.
  - `PhoneThumbnail({ children, theme = 'light' })` wraps an inert, scaled `PhoneFrame` (no interaction/focus).
  - `ProgressHeader({ title, stepLabel, progress, onBack?, backHotspot = 'back' })`; back button has `data-hotspot={backHotspot}`.
  - `PrimaryButton({ label, hotspot, onClick, disabled?, className? })`: `<button type="button" data-hotspot={hotspot}>`, min-height 54px, orange fill + Prussian Blue text, inline SVG arrow.
  - `ChoiceRow({ label, selected?, onClick?, hotspot?, disabled? })`; when `onClick` is provided it is a button with `data-hotspot={hotspot}`; otherwise static `div`.
  - `ScreenFooter`, `LogoMark({ size? })`, `UstadAvatar`, `LanguageOptionCard({ glyph, name, description, selected, disabled?, badge?, script?, onSelect?, hotspot? })`.
  - `CompletionToast({ title, xp?, hotspot?, onClick? })`; rendered as a button with `data-hotspot` when `hotspot` is provided, otherwise a non-interactive status element.
  - `AppShell` renders the LOQ wordmark + `NavLink`s (`Screens`, `Flows`, `Requests`) and `<Outlet />` on studio background.

- [ ] **Step 1: Write failing primitive tests**

Create `portal/src/components/primitives.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PhoneFrame } from './PhoneFrame';
import { PhoneThumbnail } from './PhoneThumbnail';
import { PrimaryButton } from './loq/PrimaryButton';
import { ProgressHeader } from './loq/ProgressHeader';

it('exposes hotspot attributes and callbacks', () => {
  const onHotspot = vi.fn();
  const { container } = render(
    <PrimaryButton label="آگے بڑھیں" hotspot="continue" onClick={() => onHotspot('continue')} />,
  );
  fireEvent.click(container.querySelector('[data-hotspot="continue"]')!);
  expect(onHotspot).toHaveBeenCalledWith('continue');

  const header = render(<ProgressHeader title="آپ کا استاد" stepLabel="قدم ۲ از ۶" progress={0.5} onBack={() => onHotspot('back')} />);
  fireEvent.click(header.container.querySelector('[data-hotspot="back"]')!);
  expect(onHotspot).toHaveBeenLastCalledWith('back');
});

it('scopes theme and hotspot outlines inside the phone frame', () => {
  const { container } = render(<PhoneFrame theme="dark" showHotspots><p>Preview</p></PhoneFrame>);
  const scope = container.querySelector('[data-theme="dark"]');
  expect(scope).not.toBeNull();
  expect(scope?.getAttribute('data-show-hotspots')).toBe('true');
  const thumb = render(<PhoneThumbnail><p>Thumb</p></PhoneThumbnail>);
  expect(thumb.container.querySelector('[inert]')).not.toBeNull();
  expect(screen.getByText('Preview')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:portal -- src/components/primitives.test.tsx`
Expected: FAIL because components do not exist.

- [ ] **Step 3: Implement AppShell, phone frames, primitives, and global rules**

Port styling from the corresponding mobile files (`mobile/src/shared/components/*`, `mobile/src/shared/theme/tokens.ts`):

- `PrimaryButton`: orange `bg-accent` (disabled `bg-muted`), `text-on-accent`, `rounded-lg`, `min-h-[54px]`, `flex flex-row-reverse items-center justify-center gap-2 px-5`, Arabic semibold 16/1.9, `shadow-sm`, `active:scale-[0.988]`. Inline SVG arrow (left-pointing) `aria-hidden="true"`.
- `ProgressHeader`: `bg-brand`, padding top ~32px, back button 40×40 `rounded-md bg-on-primary-subtle`, title `font-arabic font-bold text-20 leading-arabic text-on-primary`, counter `font-arabic-label text-12 leading-body text-on-primary-muted`, progress track 6px `bg-progress-track-on-primary` with orange fill aligned right (`ms-auto` in RTL: use `justify-end`/logical properties). `backHotspot` default `'back'`; when `onBack` absent render a 40×40 spacer.
- `ChoiceRow`: `min-h-[58px] rounded-md border-[1.5px] border-border bg-background px-4 py-3 text-right font-arabic text-16 leading-arabic text-primary`; selected `border-accent-border bg-accent-soft font-semibold`. Static when no `onClick`.
- `PhoneFrame`: outer `w-[395px] rounded-[44px] border-[10px] border-slate-900 bg-slate-900 shadow-xl`; inner screen `h-[812px] w-[375px] overflow-y-auto overscroll-contain rounded-[34px] bg-background text-foreground` with `data-theme={theme}`, `data-show-hotspots={showHotspots ? 'true' : undefined}`, `dir="ltr"` by default (screens set their own `dir="rtl"`). Include `aria-label={label}` on inner region only when label provided.
- `PhoneThumbnail`: props `children`, `theme`; scaled 375px frame (e.g., `w-[220px]` wrapper with inner `scale-[0.56] origin-top-left` and `inert`, `aria-hidden="true"`), fixed aspect/height without clipping content awkwardly.
- `LogoMark`: rounded square 30% radius, accent background, Arabic `ق` bold, dark text on accent; sizes via inline width/height/font-size.
- `CompletionToast`: port `CompletionToast` layout with inline SVG check in orange circle, brand background, white title, muted meta, XP pill; `data-hotspot`/button behavior as above.
- `UstadAvatar`, `LanguageOptionCard`, `ScreenFooter`: port from their mobile files (replace emoji lock with inline SVG padlock; disabled English card uses lock SVG). `LanguageOptionCard` selected uses orange border + soft tint.
- `AppShell`: fixed left sidebar ~240px on desktop (`bg-brand text-on-primary`), logo + "LOQ Design Portal", nav items with active state (`bg-on-primary-subtle`), main `min-w-0 flex-1 overflow-auto bg-[#f2efe8] p-6 lg:p-8`; responsive stack at <768px (top nav). Use React Router `NavLink`/`Outlet`.
- Add global CSS to `styles.css`: `:focus-visible { outline: 2px solid var(--loq-ring); outline-offset: 2px; }` scoped reasonably; `[data-show-hotspots='true'] [data-hotspot] { outline: 2px dashed var(--loq-accent); outline-offset: 2px; }`; `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }`.
- Update `App.tsx` to wrap `BrowserRouter` + `Routes` + `AppShell` with an index placeholder; Task 10 adds real routes.

- [ ] **Step 4: Run tests, typecheck, build**

Run: `npm run test:portal -- src/components/primitives.test.tsx && npm run typecheck:portal && npm run build:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src
git commit -m "add portal shell, phone frame, and LOQ primitives"
```

---

### Task 5: Copy onboarding screens

**Files:**
- Create: `portal/src/screens/fixtures/onboarding.ts`, `portal/src/screens/frames/{splash,language,ustad,question-name,question-age,question-education,question-profession,question-reason,plan,dua}/screen.tsx` and `manifest.json` for each, `portal/src/screens/onboarding.test.tsx`

**Interfaces:**
- Consumes: `ScreenProps`, primitives from Task 4, manifest schema from Task 2.
- Produces: 10 screen frame modules (default exports) and manifests matching Spec §4 for `onboarding`; export `onboardingContent` constants (questions/options/daily options) from `fixtures/onboarding.ts`.

- [ ] **Step 1: Write the failing onboarding test**

Create `portal/src/screens/onboarding.test.tsx`:

```tsx
import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import UstadScreen from './frames/ustad/screen';
import SplashScreen from './frames/splash/screen';
import PlanScreen from './frames/plan/screen';

it('wires back and continue hotspots on onboarding frames', () => {
  const onHotspot = vi.fn();
  const { container } = render(<UstadScreen onHotspot={onHotspot} />);
  fireEvent.click(container.querySelector('[data-hotspot="back"]')!);
  fireEvent.click(container.querySelector('[data-hotspot="continue"]')!);
  expect(onHotspot.mock.calls.map(([id]) => id)).toEqual(['back', 'continue']);
});

it('renders splash and plan with their primary hotspot', () => {
  const onHotspot = vi.fn();
  const splash = render(<SplashScreen onHotspot={onHotspot} />);
  fireEvent.click(splash.container.querySelector('[data-hotspot="continue"]')!);
  expect(onHotspot).toHaveBeenCalledWith('continue');
  const plan = render(<PlanScreen onHotspot={onHotspot} />);
  expect(plan.getByText('آپ روزانہ کتنا وقت دے سکتے ہیں؟')).toBeInTheDocument();
  expect(plan.container.querySelector('[data-hotspot="continue"]')).not.toBeNull();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:portal -- src/screens/onboarding.test.tsx`
Expected: FAIL because frame modules do not exist.

- [ ] **Step 3: Implement fixtures, frames, and manifests**

Copy content/layout from `mobile/src/pages/onboarding/{SplashPage,LanguageSelectionPage,UstadIntroPage,QuestionsPage,DailyPlanPage,DuaPage}.tsx`, `mobile/src/models/onboarding/content.ts`, and `mobile/src/components/onboarding/{LanguageOptionCard,UstadAvatar}.tsx`.

- Each frame root is a `div dir="rtl"` sized to the 375×812 phone viewport (`min-h-full`), using `ProgressHeader` + scrollable content + `ScreenFooter` where the source has a header/footer. Brand-dark splash/dua use `bg-brand` with `text-on-primary`, decorative circles via token background classes.
- Fixtures: exact question titles/hints/options from `ONBOARDING_QUESTIONS`; daily options 5/10/15/20/30 with Urdu digits; prefilled demo values: name `احمد`, age `۲۵`, education `گریجویشن`, profession `طالب علم`, reason `قرآن کو سمجھنا`, daily plan `۱۵ منٹ` selected, encouragement card `بہت خوب، احمد!` and `دن میں ۱۵ منٹ نکال کر آپ قرآن کی زبان کی مضبوط بنیاد رکھیں گے۔`. Mark sample values as demo in manifest descriptions.
- `splash`: whole screen is a `<button type="button" data-hotspot="continue" onClick={() => onHotspot('continue')}>` (accessible label `آگے بڑھیں` / continue splash) containing logo, `زبانِ قرآن`, `Language of Quran`, footer `قرآن کی زبان سیکھیں`; step counter/step progress not present.
- `language`: sample selected Urdu card, disabled English card with `جلد آ رہا ہے` badge and SVG lock; Continue label `آگے بڑھیں`.
- `ustad`: back button -> `back`, continue label `چلیں شروع کریں`.
- `question-name`/`question-age`: `readOnly` input styled like mobile (`min-h-[56px] rounded-md border-[1.5px] border-border px-4`), Continue label `اگلا سوال` except `question-reason` uses `آگے بڑھیں`.
- `question-education`/`question-profession`/`question-reason`: choice rows with one selected; back/continue hotspots.
- `plan`: selected 15-minute row, encouragement card with orange soft tint/border, back/continue (`یہی معمول ہے`).
- `dua`: brand dark screen, two accent circles, eyebrow `آپ کے سفر کی شروعات سے پہلے`, white card with accent ornament line, words `رَبِّ يَسِّرْ وَلَا تُعَسِّرْ`, translation, `آمین`, note, Continue `آگے بڑھیں`. No internal animation required; CSS fade-in optional and reduced-motion safe.
- Manifests: group `onboarding`, exact source paths from Spec §4, hotspots as listed (ids/labels e.g. `back` label `واپس جائیں`, `continue` label from visible primary button; for splash label `Tap anywhere to continue`). Descriptions one or two sentences; mention demo prefill where applicable.

- [ ] **Step 4: Run onboarding test and typecheck**

Run: `npm run test:portal -- src/screens/onboarding.test.tsx && npm run typecheck:portal`
Expected: PASS. (Task 9 content test will validate every manifest hotspot against rendered DOM.)

- [ ] **Step 5: Commit**

```bash
git add portal/src/screens
git commit -m "copy onboarding screens into portal"
```

---

### Task 6: Copy course map and its components

**Files:**
- Create: `portal/src/components/loq/course/CoursePathHeader.tsx`, `ModuleChapterRail.tsx`, `LearningPath.tsx`, `LessonActionDock.tsx`, `LessonSignboard.tsx`, `portal/src/screens/fixtures/courseMap.ts`, `portal/src/screens/frames/{course-map,course-map-loading,course-map-error,course-map-empty}/screen.tsx` and `manifest.json` for each, `portal/src/screens/course.test.tsx`

**Interfaces:**
- Consumes: primitives, tokens, `ScreenProps`.
- Produces:
  - `courseMapFixture` (journey map demo data) and types `CourseMapModel`, `CourseTopic`, `CourseLesson` from `fixtures/courseMap.ts`.
  - `CoursePathHeader({ model })`, `ModuleChapterRail({ chapters })`, `LearningPath({ topics, hotspot, onStart })`, `LessonActionDock({ dock, hotspot, onStart })`, `LessonSignboard({ title, progressLabel, startLabel?, hotspot, onStart })`.
  - 4 screen frame modules + manifests.

- [ ] **Step 1: Write the failing course map test**

Create `portal/src/screens/course.test.tsx`:

```tsx
import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import CourseMapScreen from './frames/course-map/screen';
import CourseMapErrorScreen from './frames/course-map-error/screen';

it('renders the seeded course map and wires both start controls', () => {
  const onHotspot = vi.fn();
  const { container, getByText } = render(<CourseMapScreen onHotspot={onHotspot} />);
  expect(getByText('عربی زبان کی بنیادیں')).toBeInTheDocument();
  expect(getByText('حروفِ ہجاء اور بنیادی حرکات')).toBeInTheDocument();
  const starts = container.querySelectorAll('[data-hotspot="start"]');
  expect(starts.length).toBeGreaterThanOrEqual(2);
  fireEvent.click(starts[0]);
  expect(onHotspot).toHaveBeenCalledWith('start');
});

it('renders load, error, and empty states', () => {
  const onHotspot = vi.fn();
  const error = render(<CourseMapErrorScreen onHotspot={onHotspot} />);
  expect(error.getByText('کورس لوڈ نہیں ہو سکا')).toBeInTheDocument();
  fireEvent.click(error.container.querySelector('[data-hotspot="retry"]')!);
  expect(onHotspot).toHaveBeenCalledWith('retry');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:portal -- src/screens/course.test.tsx`
Expected: FAIL because frames/components do not exist.

- [ ] **Step 3: Implement fixtures, components, frames, manifests**

Port from `mobile/src/components/course/{CoursePathHeader,ModuleChapterRail,LearningPath,LevelNode,LessonActionDock,TopicBanner}.tsx` and `mobile/src/components/course/signboard/{LessonSignboard,StartButton,Pillar,SignboardFrame,signboardTheme}.tsx`/`.ts`. Recreate the visual design in static Tailwind/SVG; no state/animation logic is required beyond hover/active press states.

- Fixtures (`fixtures/courseMap.ts`) use seed values: course title `عربی زبان کی بنیادیں`, learner greeting `السلام علیکم، سیکھنے والے`, XP `۱۲۰ XP`, level `سطح ۲` (sample), module `پہلا قدم` / region `بنیاد` / tagline `حروف اور حرکات` / symbol `◉` / module label `ماڈیول ۱ از ۱`, progress `۰ از ۲ اسباق` (or one completed/one active to show node states; use: lesson 1 completed, lesson 2 active/current, matching a realistic mid-course state), topic `حروف و حرکات`, progress label `۱ از ۲ مکمل`, lessons `حروفِ ہجاء اور بنیادی حرکات` (completed, icon `ا`) and `مشق: حروف کے نام اور ترتیب` (current/active, icon `ب`), dock eyebrow `اگلا سبق`, title `مشق: حروف کے نام اور ترتیب`, stepTitle `حروف و حرکات`, icon `✦`, buttonLabel `شروع کریں`. Manifest description marks learner stats as sample data.
- `CoursePathHeader`: warm `bg-canvas` header, avatar `ق` in orange rounded square, brand title + greeting, XP pill with inline SVG star/sparkle (or `✦` glyph as decorative), level pill, orange unit banner with icon, eyebrow/title/tagline/progress label and progress bar aligned right. RTL row ordering via `dir="rtl"` flex rows.
- `ModuleChapterRail`: horizontal scroll row of rounded chips (`rounded-lg border border-canvas-border bg-canvas-surface`), selected chip orange soft tint/border, completed check inline SVG, locked chip with inline SVG padlock (no emoji).
- `LearningPath`: winding vertical path on warm paper; static topic banner; absolute-positioned 72px 3D disc nodes (face + darker lower extrusion offset ~12px, no border/ring/pedestal, diagonal sheen on completed nodes), curved connector segments via inline SVG path (or rotated divs), dashed/solid stroke colors from `connector-completed`/`connector-locked`, active callout bubble `یہاں سے شروع کریں` with orange border; labels `مرحلہ ۱`, `مرحلہ ۲`; padlock SVG on locked nodes. Use the same x-fractions as mobile (`0.68`, `0.34`, etc.) or a 2-node approximation that fits 375px. Path nodes are presentational; only Start buttons are hotspots in this slice.
- `LessonSignboard`: parchment board with SVG/CSS gradient + subtle weave lines, gold corner girih motifs, navy pillars/brackets, title `حروف و حرکات`, progress `۱ از ۲ مکمل`, and a 3D gold Start button (`data-hotspot={hotspot}`). Reproduce the static look faithfully; skip animated press motion (CSS active state only).
- `LessonActionDock`: absolute bottom dock card (`rounded-xl bg-canvas-surface border border-canvas-border shadow-md p-4`), orange icon square, eyebrow/title/step title, full-width orange `PrimaryButton` with `data-hotspot={hotspot}` and label `شروع کریں`.
- `course-map` manifest hotspots `[{ id: 'start', label: 'شروع کریں' }]`; pass `hotspot="start"` to both `LearningPath`/signboard and `LessonActionDock`, with both calling `onHotspot('start')`.
- `course-map-loading`: centered orange spinner (CSS border animation, reduced-motion safe) + `نقشہ کھل رہا ہے…`; manifest hotspots `[]`.
- `course-map-error`: inline SVG warning icon, `کورس لوڈ نہیں ہو سکا`, retry button `دوبارہ کوشش کریں` with `data-hotspot="retry"` (source shows warning emoji; portal uses SVG); manifest hotspots `[retry]`.
- `course-map-empty`: `کورس میں ابھی کوئی ماڈیول شائع نہیں ہوا`; manifest hotspots `[]`.
- Manifests: group `course`, source `mobile/src/pages/course/CourseMapPage.tsx` for all four, exact hotspot IDs from Spec §4. Ensure sample data note in `course-map` description.

- [ ] **Step 4: Run course test and typecheck**

Run: `npm run test:portal -- src/screens/course.test.tsx && npm run typecheck:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src/components/loq/course portal/src/screens
git commit -m "copy course map screens and components"
```

---

### Task 7: Lesson shell, feedback card, and 8 seeded activity frames

**Files:**
- Create: `portal/src/screens/fixtures/lesson.ts`, `portal/src/components/loq/lesson/LessonShell.tsx`, `portal/src/components/loq/lesson/ActivityRenderer.tsx`, `portal/src/components/loq/lesson/FeedbackCard.tsx`, `portal/src/components/loq/lesson/LessonActivityScreen.tsx`, `portal/src/screens/frames/{lesson-explanation,lesson-explore-collection,lesson-mcq,lesson-classification,lesson-matching,lesson-listening,lesson-ordering,lesson-word-selection}/screen.tsx` and `manifest.json` for each, `portal/src/screens/lesson-basics.test.tsx`

**Interfaces:**
- Consumes: `ProgressHeader`, `PrimaryButton`, tokens, `ScreenProps`.
- Produces:
  - `fixtures/lesson.ts`: `LessonActivityType` union of all 14 activity strings; `LessonFixture` `{ lessonTitle; section: { icon; title }; stepLabel; progress; difficulty; activity: { type; prompt; instructions?; attemptLabel?; demo: Record<string, unknown> } }`; `activityFixtures` partial map; `getActivityFixture(type)` throws `Missing demo fixture for activity "<type>".` if absent. Set `lessonTitle` to `حروفِ ہجاء اور بنیادی حرکات` for all seeded lesson frames.
  - `LessonShell({ fixture, onExit, children, toast? })`: renders phone frame content with `ProgressHeader` (`backHotspot="exit"`, `onBack={onExit}`, title `fixture.lessonTitle`, step/progress), optional section row, type badge (Urdu label from mobile `ACTIVITY_LABELS`), attempt badge, difficulty text `مشکل: <urdu digit> / ۵`, prompt/instructions, children, optional toast overlay. Root `dir="rtl"`, `bg-canvas`.
  - `ActivityRenderer({ fixture, disabled?, submitVisible?, onSubmit?, selectedOptionId? })`: renders the activity card matching the fixture type; when `onSubmit` is provided, the submit button has `data-hotspot="submit"` and label from mobile (e.g. `جمع کریں`, `آگے بڑھیں`, `جواب دیں`).
  - `FeedbackCard({ kind, title, message?, explanation? })`: correct/incorrect card using `bg-correct-soft` / `bg-wrong-soft`, titles `بہت خوب! درست جواب` / `دوبارہ کوشش کریں`, optional explanation.
  - `LessonActivityScreen({ fixture, onHotspot })`: composes shell + renderer with exit/submit hotspots.
  - 8 frame modules + manifests.

- [ ] **Step 1: Write the failing lesson basics test**

Create `portal/src/screens/lesson-basics.test.tsx`:

```tsx
import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { LessonActivityScreen } from '../components/loq/lesson/LessonActivityScreen';
import { getActivityFixture } from './fixtures/lesson';
import ExplanationScreen from './frames/lesson-explanation/screen';
import McqScreen from './frames/lesson-mcq/screen';

it('renders an activity frame with exit and submit hotspots', () => {
  const onHotspot = vi.fn();
  const { container } = render(<ExplanationScreen onHotspot={onHotspot} />);
  expect(container.querySelector('[data-hotspot="exit"]')).not.toBeNull();
  fireEvent.click(container.querySelector('[data-hotspot="submit"]')!);
  fireEvent.click(container.querySelector('[data-hotspot="exit"]')!);
  expect(onHotspot.mock.calls.map(([id]) => id)).toEqual(['submit', 'exit']);
});

it('renders every seeded activity fixture through the shared renderer', () => {
  for (const type of ['explanation', 'explore_collection', 'mcq', 'classification', 'matching', 'listening', 'ordering', 'word_selection'] as const) {
    const { container } = render(<LessonActivityScreen fixture={getActivityFixture(type)} onHotspot={() => {}} />);
    expect(container.querySelector('[data-hotspot="submit"]')).not.toBeNull();
    expect(container.querySelector('[data-hotspot="exit"]')).not.toBeNull();
  }
  const onHotspot = vi.fn();
  const mcq = render(<McqScreen onHotspot={onHotspot} />);
  fireEvent.click(mcq.container.querySelector('[data-hotspot="submit"]')!);
  expect(onHotspot).toHaveBeenCalledWith('submit');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:portal -- src/screens/lesson-basics.test.tsx`
Expected: FAIL because lesson components/fixtures/frames do not exist.

- [ ] **Step 3: Implement fixtures, shell, renderer variants, frames, manifests**

Port layout/styles from `mobile/src/pages/engine/EngineLessonPage.tsx` (content area, section row, meta badges, prompt, activity card, footer actions, feedback card) and `mobile/src/components/engine/ActivityRenderer.tsx` shared pieces + variants. Everything is static: no state, no submit logic; selected/ordering/matching states come from fixture demo values.

- Fixtures for the 8 types use seeded `buildLettersLesson` content from `server/src/db/seed.ts`:
  - `explanation`: prompt `حروفِ ہجاء کیا ہیں؟`, rich blocks (heading `حروفِ ہجاء کیا ہیں؟`, paragraph, bullet list, callout, example block `ا ب ت ث` if present in seed; port from `explainBlocks`), audio/callout rows static.
  - `explore_collection`: prompt `کسی بھی حرف پر ٹیپ کریں، اس کا نام دیکھیں اور تلفظ سنیں۔`, caption/items for all 28 letters in a right-to-left grid, selected letter demo `ا` with name `اَلِف` in inspector area.
  - `mcq`: prompt `عربی زبان میں بنیادی حیثیت کن کی ہے؟`, options from seed (with `حروفِ ہجاء` selected), instructions/hint line `ایک سے زیادہ جواب درست ہو سکتے ہیں۔` only if fixture uses multiple mode (keep single mode for demo).
  - `classification`: prompt `درج ذیل میں سے ہر ایک کی درست قسم منتخب کریں۔`, items and categories from seed (`حروفِ ہجاء` / `حرکات`) with a demo category selected per item.
  - `matching`: prompt `حرکت کو اس کے نام سے جوڑیں۔`, left/right columns for `بَ`/`زبر`/`فتحہ`, `بِ`/`زیر`/`کسرہ`, `بُ`/`پیش`/`ضمہ` with one demo matched pair; static.
  - `listening`: prompt `تلفظ سنیں اور درست حرف منتخب کریں۔`, audio card (inline SVG speaker, not emoji), replay button visual, options from seed (`ا`, `ب`, `ت`, `ث`) with one selected, transcript hidden/visible per demo.
  - `ordering`: prompt `حروفِ ہجاء کی ابتدائی ترتیب درست کریں۔`, four rows `ا`, `ب`, `ت`, `ث` with index badges and up/down SVG/arrow buttons (static), one row out of order for visual interest.
  - `word_selection`: prompt `صرف حروفِ ہجاء (بغیر حرکت) منتخب کریں۔`, instruction `ہر درست حرف پر ٹیپ کریں۔`, tokens from seed with two demo selected (`ا`, `ت`) and hara-kat tokens unselected.
- `LessonShell` uses `bg-canvas`, `text-on-canvas`, `ProgressHeader` (brand header with title `حروفِ ہجاء اور بنیادی حرکات` default from fixture `title`; step labels e.g. `۱ / ۱۲`), section row `<span>` icon `◉`/`✦` (using token accent/primary colors, decorative `aria-hidden`), type badge (`bg-brand text-on-primary rounded-full px-3 py-1 text-12 font-arabic`), difficulty/meta text, prompt `font-arabic font-bold text-22 leading-arabic`, activity card `rounded-xl bg-canvas-surface border border-canvas-border p-4`.
- `ActivityRenderer` switches on `fixture.activity.type`. Group-A implementations cover explanation (rich blocks), explore_collection (grid + inspector), mcq (option buttons with selected check/badge), classification (items with category chips), matching (two columns of cards with matched highlight), listening (audio card + option grid), ordering (ordered rows), word_selection (token chips). Use static buttons/divs (no click handlers except submit). Submit button: `PrimaryButton`-like orange full-width/right-aligned or the mobile in-card button style; when `onSubmit` provided, include `data-hotspot="submit"`.
- `LessonActivityScreen`:
  ```tsx
  <LessonShell fixture={fixture} onExit={() => onHotspot('exit')}>
    <ActivityRenderer fixture={fixture} onSubmit={() => onHotspot('submit')} />
  </LessonShell>
  ```
- Frame files are thin default exports: `export default function McqScreen({ onHotspot }: ScreenProps) { return <LessonActivityScreen fixture={getActivityFixture('mcq')} onHotspot={onHotspot} />; }`.
- Manifests: group `lesson`, source `mobile/src/components/engine/ActivityRenderer.tsx`, hotspots `[{ id: 'exit', label: 'واپس / باہر نکلیں' }, { id: 'submit', label: <visible submit label> }]`, descriptions name the activity and note demo content where applicable. Frame title/manifest titles from Spec §4.

- [ ] **Step 4: Run lesson basics test and typecheck**

Run: `npm run test:portal -- src/screens/lesson-basics.test.tsx && npm run typecheck:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src/components/loq/lesson portal/src/screens
git commit -m "add lesson shell and first activity frames"
```

---

### Task 8: Remaining activities, lesson states, feedback, toast, and result

**Files:**
- Modify: `portal/src/screens/fixtures/lesson.ts`, `portal/src/components/loq/lesson/ActivityRenderer.tsx`
- Create: `portal/src/screens/frames/{lesson-speaking,lesson-fill-blank,lesson-diagram,lesson-image-question,lesson-comparison,lesson-scenario,lesson-loading,lesson-error,lesson-feedback-correct,lesson-feedback-incorrect,lesson-toast,lesson-result}/screen.tsx` and `manifest.json` for each, `portal/src/screens/lesson-stages.test.tsx`

**Interfaces:**
- Consumes: Task 7 `LessonShell`, `ActivityRenderer`, `FeedbackCard`, `LessonActivityScreen`, `getActivityFixture`; Task 4 primitives (`CompletionToast` hotspot support, `ProgressHeader`).
- Produces: all 14 `activityFixtures` keys + `getActivityFixture` for every type; 6 remaining activity frames; 6 state/feedback/result frames.

- [ ] **Step 1: Write failing lesson stages test**

Create `portal/src/screens/lesson-stages.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { activityFixtures, getActivityFixture } from './fixtures/lesson';
import FeedbackCorrectScreen from './frames/lesson-feedback-correct/screen';
import LessonResultScreen from './frames/lesson-result/screen';
import LessonErrorScreen from './frames/lesson-error/screen';
import SpeakingScreen from './frames/lesson-speaking/screen';

it('has fixtures for all 14 activity types', () => {
  expect(Object.keys(activityFixtures).sort()).toEqual([
    'classification', 'comparison', 'diagram', 'explanation', 'explore_collection',
    'fill_blank', 'image_question', 'listening', 'matching', 'mcq', 'ordering',
    'scenario', 'speaking', 'word_selection',
  ]);
  const { container } = render(<SpeakingScreen onHotspot={() => {}} />);
  expect(container.querySelector('[data-hotspot="submit"]')).not.toBeNull();
});

it('wires feedback, result, and error hotspots', () => {
  const onHotspot = vi.fn();
  const feedback = render(<FeedbackCorrectScreen onHotspot={onHotspot} />);
  fireEvent.click(feedback.container.querySelector('[data-hotspot="next"]')!);
  expect(onHotspot).toHaveBeenLastCalledWith('next');

  const result = render(<LessonResultScreen onHotspot={onHotspot} />);
  fireEvent.click(result.container.querySelector('[data-hotspot="restart"]')!);
  fireEvent.click(result.container.querySelector('[data-hotspot="exit"]')!);
  expect(onHotspot.mock.calls.map(([id]) => id).slice(-2)).toEqual(['restart', 'exit']);
  expect(screen.getByText('مبارک ہو!')).toBeInTheDocument();

  const error = render(<LessonErrorScreen onHotspot={onHotspot} />);
  fireEvent.click(error.container.querySelector('[data-hotspot="retry"]')!);
  expect(onHotspot).toHaveBeenLastCalledWith('retry');
});

it('getActivityFixture throws an explicit error for a missing key', () => {
  expect(() => getActivityFixture('unknown' as never)).toThrow('Missing demo fixture for activity "unknown".');
});
```

(Adjust the missing-key test to the actual error text pinned in Task 7.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:portal -- src/screens/lesson-stages.test.tsx`
Expected: FAIL because remaining fixtures/frames do not exist.

- [ ] **Step 3: Implement remaining fixtures, renderer variants, and frames**

Port remaining variants from `mobile/src/components/engine/ActivityRenderer.tsx` (speaking, fill_blank, diagram, image_question, word_selection, comparison, scenario) as static visuals. Use short demo content:

- `speaking`: target `بَ`, transliteration `ba`, note `زبر کے ساتھ باء`, prominent Arabic hero, inline SVG mic icon, record button (static), self-rating rows `بہت اچھا / اچھا / دوبارہ کوشش`.
- `fill_blank`: sentence parts `حروفِ ہجاء کی ابتدا ` + blank (accepted `ا`) + ` سے ہوتی ہے۔`, word bank chips `ا`, `ب`, `ت`.
- `diagram`: simple labelled diagram (boxes/lines) with `حروفِ ہجاء` and `حرکات` categories and item labels `ا`, `بَ`, `بِ`.
- `image_question`: inline SVG placeholder illustration card with caption `تصویر دیکھیں`, options `بَ`, `بِ`, `بُ` (demo).
- `comparison`: two-column comparison `بَ` (زبر/فتحہ) vs `بِ` (زیر/کسرہ) with footnote `زبر اوپر، زیر نیچے`.
- `scenario`: passage `بَ بِ بُ` and scenario prompt/options with one selected.
- Every variant renders the same in-card submit affordance when `onSubmit` is provided (`data-hotspot="submit"`).

State frames:

- `lesson-loading`: `ProgressHeader` with lesson title `حروفِ ہجاء اور بنیادی حرکات`, back arrow hotspot `exit`, empty step label, progress 0; centered CSS spinner in brand color (border animation gated by reduced-motion CSS) + `سبق کھل رہا ہے…`; manifest hotspots `[exit]`.
- `lesson-error`: inline SVG warning icon, `سبق لوڈ نہیں ہو سکا`, body `کوئی فعال سوال دستیاب نہیں۔`, primary `دوبارہ کوشش کریں` with `data-hotspot="retry"`, secondary `کورس پر واپس` with `data-hotspot="exit"`; manifest hotspots retry, exit. Source `mobile/src/pages/engine/EngineLessonPage.tsx`.
- `lesson-feedback-correct`: `LessonShell` with mcq fixture, `ActivityRenderer disabled selectedOptionId="..."` (correct option selected, no hot submit), `FeedbackCard kind="correct"` with title `بہت خوب! درست جواب`, message `درست! عربی زبان کی بنیاد حروفِ ہجاء ہیں۔`, explanation, reveal line; footer `PrimaryButton label="اگلا سوال →" hotspot="next"`; header back exit. Manifest hotspots next, exit.
- `lesson-feedback-incorrect`: same shell with a wrong option selected, `FeedbackCard kind="incorrect"` title `دوبارہ کوشش کریں`, message `ذرا غور کریں: بنیادی حیثیت حروفِ ہجاء کو حاصل ہے۔`, reveal box label `درست جواب` line `حروفِ ہجاء`, footer button `پھر کوشش کریں` hotspot `retry`; manifest hotspots retry, exit.
- `lesson-toast`: `LessonShell` with static explanation/explore content (no submit hotspot), `toast={<CompletionToast title="حروفِ ہجاء" xp="+۱۰ XP" hotspot="next" onClick={() => onHotspot('next')} />}`; header back exit. Manifest hotspots next, exit; label for next notes prototype affordance `Continue after toast`.
- `lesson-result`: `ProgressHeader`? Result screen in mobile has header with title and progress 100%, plus result hero `bg-brand rounded-xl p-6` with inline SVG celebration/confetti shapes, title `مبارک ہو!`, subtitle sample `آپ نے حروفِ ہجاء اور بنیادی حرکات سیکھ لیے۔`, badges `۱۰۰%`, `۵ / ۵ درست`, `+۴۵ XP`; mastery card `تصورات میں مہارت` with rows `حروفِ ہجاء` 100% `ماہر`, `حرکات` 80% `مستحکم` with orange progress bars; buttons `دوبارہ کوشش کریں` (hotspot `restart`, orange) and `کورس پر واپس` (hotspot `exit`, outlined/brand). Manifest hotspots restart, exit. Mark data as sample in description.

Manifests for activity frames: group `lesson`, source `mobile/src/components/engine/ActivityRenderer.tsx`, hotspots exit/submit; states source `mobile/src/pages/engine/EngineLessonPage.tsx` except `lesson-toast` source `mobile/src/components/engine/CompletionToast.tsx`; titles from Spec §4. For error/loading/result use inline SVG for warning/celebration, never emoji.

- [ ] **Step 4: Run lesson tests and typecheck**

Run: `npm run test:portal -- src/screens/lesson-stages.test.tsx src/screens/lesson-basics.test.tsx && npm run typecheck:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src/components/loq/lesson portal/src/screens
git commit -m "add remaining lesson activities and result states"
```

---

### Task 9: Flow definitions and content integrity tests

**Files:**
- Create: `portal/src/flows/onboarding.json`, `portal/src/flows/lesson-huruf.json`, `portal/src/flows/activity-tour.json`, `portal/src/lib/content.test.ts`

**Interfaces:**
- Consumes: `loadScreens`, `flowDefinitionSchema`, `validateFlow`, `resolveEdge`, all 34 frames/manifests.
- Produces: three validated flow JSON files matching Spec §5.

- [ ] **Step 1: Write the failing content integrity test**

Create `portal/src/lib/content.test.ts`:

```tsx
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { flowDefinitionSchema } from './schemas';
import { loadScreens } from './screens';
import { resolveEdge, validateFlow } from './flowGraph';

const repoRoot = path.resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const screens = loadScreens();
const flowModules = import.meta.glob('../flows/*.json', { eager: true, import: 'default' });
const flows = Object.values(flowModules).map(raw => flowDefinitionSchema.parse(raw));

afterEach(() => cleanup());

it('registers exactly the 34 expected screens with existing sources', () => {
  expect(Object.keys(screens).sort()).toEqual([
    'course-map', 'course-map-empty', 'course-map-error', 'course-map-loading',
    'dua', 'language', 'lesson-classification', 'lesson-comparison', 'lesson-diagram',
    'lesson-error', 'lesson-explanation', 'lesson-explore-collection',
    'lesson-feedback-correct', 'lesson-feedback-incorrect', 'lesson-fill-blank',
    'lesson-image-question', 'lesson-listening', 'lesson-loading', 'lesson-matching',
    'lesson-mcq', 'lesson-ordering', 'lesson-result', 'lesson-scenario', 'lesson-speaking',
    'lesson-toast', 'lesson-word-selection', 'plan', 'question-age',
    'question-education', 'question-name', 'question-profession', 'question-reason',
    'splash', 'ustad',
  ]);
  for (const entry of Object.values(screens)) {
    if (entry.manifest.source) {
      expect(existsSync(path.resolve(repoRoot, entry.manifest.source)), entry.manifest.source).toBe(true);
    }
  }
});

it('renders every declared hotspot marker and no undeclared markers', () => {
  for (const entry of Object.values(screens)) {
    const { container } = render(<entry.Component onHotspot={() => {}} />);
    const rendered = new Set(
      Array.from(container.querySelectorAll('[data-hotspot]')).map(el => el.getAttribute('data-hotspot')),
    );
    expect(rendered, entry.manifest.id).toEqual(new Set(entry.manifest.hotspots.map(h => h.id)));
    cleanup();
  }
});

it('ships valid flows with the expected starts and key edges', () => {
  expect(flows.map(f => f.id).sort()).toEqual(['activity-tour', 'lesson-huruf', 'onboarding']);
  for (const flow of flows) expect(validateFlow(flow, screens), flow.id).toEqual([]);
  const onboarding = flows.find(f => f.id === 'onboarding')!;
  const lesson = flows.find(f => f.id === 'lesson-huruf')!;
  const tour = flows.find(f => f.id === 'activity-tour')!;
  expect(onboarding.startScreenId).toBe('splash');
  expect(resolveEdge(onboarding, 'splash', 'continue')?.to).toBe('language');
  expect(resolveEdge(onboarding, 'dua', 'continue')?.to).toBe('course-map');
  expect(lesson.startScreenId).toBe('lesson-mcq');
  expect(resolveEdge(lesson, 'course-map', 'start')?.to).toBe('lesson-mcq');
  expect(resolveEdge(lesson, 'lesson-toast', 'next')?.to).toBe('lesson-result');
  expect(resolveEdge(tour, 'lesson-scenario', 'submit')?.to).toBe('lesson-toast');
  expect(tour.screenIds).toContain('lesson-speaking');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:portal -- src/lib/content.test.ts`
Expected: FAIL because the flow JSON files are empty/missing (glob returns no flows; flow list expectation fails).

- [ ] **Step 3: Create the three flow JSON files**

Write `portal/src/flows/onboarding.json`, `lesson-huruf.json`, and `activity-tour.json` exactly per Spec §5: every edge gets `id` from `edgeId(from, hotspot)` (`` `${from}::${hotspot}` ``), `from`, `hotspot`, `to`; optional `label` may be the human hotspot label but is not required. `screenIds` are all nodes in the flow; `startScreenId` is set; omit `layout` so `autoLayout` positions nodes initially. Ensure `activity-tour` chains all 14 activity frames using `submit`, goes through `lesson-feedback-correct` after `lesson-mcq` via `lesson-feedback-correct.next -> lesson-classification`, ends `lesson-scenario.submit -> lesson-toast`, `lesson-toast.next -> lesson-result`, and includes `course-map.start -> lesson-explanation`. Add `exit` edges for all activity/feedback/toast frames to `course-map` as listed in the spec. `lesson-feedback-incorrect`, `lesson-loading`, `lesson-error`, and the course-map loading/error/empty frames stay unconnected initially.

- [ ] **Step 4: Run content test and full portal tests**

Run: `npm run test:portal && npm run typecheck:portal`
Expected: PASS (all 34 frames render their declared hotspots; flows valid).

- [ ] **Step 5: Commit**

```bash
git add portal/src/flows portal/src/lib/content.test.ts
git commit -m "add portal flow definitions and content checks"
```

---

### Task 10: API client, gallery, and screen detail

**Files:**
- Create: `portal/src/lib/api.ts`, `portal/src/lib/api.test.ts`, `portal/src/pages/ScreensPage.tsx`, `portal/src/pages/ScreensPage.test.tsx`, `portal/src/pages/ScreenDetailPage.tsx`, `portal/src/pages/ScreenDetailPage.test.tsx`, stub pages `portal/src/pages/FlowsPage.tsx`, `FlowCanvasPage.tsx`, `FlowPlayPage.tsx`, `RequestsPage.tsx`
- Modify: `portal/src/App.tsx`

**Interfaces:**
- Consumes: Task 2 schemas/types, Task 9 screens/flows, Task 3 API endpoints.
- Produces:
  - `api.ts`: `ApiError(status, message)`, `listFlows(): Promise<FlowDefinition[]>`, `saveFlow(flow): Promise<void>`, `listRequests(): Promise<DesignRequest[]>`, `createRequest(input: CreateDesignRequest): Promise<DesignRequest>`, `exportHandoff(screenId: string): Promise<{ path: string }>`.
  - Routes shown in `App.tsx`: `/`, `/screens/:screenId`, `/flows`, `/flows/:flowId`, `/flows/:flowId/play`, `/requests`.
  - Stub pages for Flows/Flow canvas/Play/Requests to be replaced by Tasks 11–13.

- [ ] **Step 1: Write failing API client and gallery/detail tests**

`portal/src/lib/api.test.ts`:

```ts
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, exportHandoff, listFlows } from './api';

afterEach(() => vi.unstubAllGlobals());

it('posts handoff requests and returns the path', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true, status: 200, json: async () => ({ path: 'design/handoffs/splash/HANDOFF.md' }),
  });
  vi.stubGlobal('fetch', fetchMock);
  await expect(exportHandoff('splash')).resolves.toEqual({ path: 'design/handoffs/splash/HANDOFF.md' });
  expect(fetchMock).toHaveBeenCalledWith('/api/handoffs', expect.objectContaining({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ screenId: 'splash' }),
  }));
});

it('throws ApiError with server message', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ error: 'Bad flow' }) }));
  await expect(listFlows()).rejects.toMatchObject({ status: 400, message: 'Bad flow' });
  await expect(listFlows()).rejects.toBeInstanceOf(ApiError);
});
```

`portal/src/pages/ScreensPage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import ScreensPage from './ScreensPage';

it('shows grouped screens with links to detail pages', () => {
  render(<MemoryRouter><ScreensPage /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Onboarding' })).toBeInTheDocument();
  expect(screen.getByText('Splash')).toBeInTheDocument();
  const link = screen.getByRole('link', { name: /Splash/ });
  expect(link).toHaveAttribute('href', '/screens/splash');
});
```

`portal/src/pages/ScreenDetailPage.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import ScreenDetailPage from './ScreenDetailPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn().mockResolvedValue([]),
  exportHandoff: vi.fn().mockResolvedValue({ path: 'design/handoffs/splash/HANDOFF.md' }),
}));

beforeEach(() => vi.clearAllMocks());

it('toggles preview theme, links requests, and exports handoff', async () => {
  render(
    <MemoryRouter initialEntries={['/screens/splash']}>
      <Routes><Route path="/screens/:screenId" element={<ScreenDetailPage />} /></Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { name: 'Splash' })).toBeInTheDocument();
  expect(document.querySelector('[data-theme="light"]')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /dark preview/i }));
  expect(document.querySelector('[data-theme="dark"]')).not.toBeNull();
  expect(screen.getByRole('link', { name: 'Request change' })).toHaveAttribute('href', '/requests?refs=splash');
  fireEvent.click(screen.getByRole('button', { name: /export handoff/i }));
  await waitFor(() => expect(api.exportHandoff).toHaveBeenCalledWith('splash'));
  expect(await screen.findByText('design/handoffs/splash/HANDOFF.md')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test:portal -- src/lib/api.test.ts src/pages/ScreensPage.test.tsx src/pages/ScreenDetailPage.test.tsx`
Expected: FAIL because files do not exist.

- [ ] **Step 3: Implement API client, pages, stubs, and routes**

`api.ts`: `request<T>(path, init)` uses `fetch`, parses JSON safely, throws `ApiError(status, body.error ?? 'Request failed')` on `!res.ok`; parse flows with `flowDefinitionSchema`, requests with `designRequestSchema`. Log nothing sensitive.

`ScreensPage.tsx`: `useMemo(() => screenList(loadScreens()), [])`; studio page header "Screens" with count and a labeled search input (`Filter screens`, filters title/id/description); group sections in order with headings `Onboarding`, `Course map`, `Lesson`, `New screens` (skip empty `new`); grid `grid-cols-1 md:grid-cols-2 xl:grid-cols-3`; card `<Link to={`/screens/${id}`}>` with `PhoneThumbnail` (rendered component inside inert) and title/id/hotspot count/source badge (`Copied from mobile` vs `New`). Card link accessible name includes screen title.

`ScreenDetailPage.tsx`: load screens once; missing id -> `<h1>Screen not found</h1>` + link back to `/`; layout two columns on wide screens: left phone preview with theme toggle button (`Dark preview` when light, `Light preview` when dark), right details: `<h1>{title}</h1>`, group badge, description, source path (monospace or `New screen`), hotspots list (`hotspot.id` + label), flows containing screen (fetch `listFlows()` on mount, catch error -> inline message `Could not load flows.`), links `Request change` and `New screen from this` to `/requests?refs=${encodeURIComponent(id)}` (new screen link can also include `refs`), `Export handoff` button with loading state, success path in `role="status"`, error in `role="alert"`.

`App.tsx`: full routes from Spec §6 using `BrowserRouter`, `Routes`, `Route element={<AppShell />}`; route index `<ScreensPage />`; `screens/:screenId`; `flows`; `flows/:flowId`; `flows/:flowId/play`; `requests`; wildcard `<p>Page not found</p>`. Create stub default-export pages for FlowsPage (`<h1>Flows</h1>`), FlowCanvasPage, FlowPlayPage, RequestsPage (`<h1>Requests</h1>`).

- [ ] **Step 4: Run tests, typecheck, build**

Run: `npm run test:portal && npm run typecheck:portal && npm run build:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src
git commit -m "add portal API client, gallery, and screen detail"
```

---

### Task 11: Flows list and editable flow canvas

**Files:**
- Create: `portal/src/components/flow/FlowCanvas.tsx`, `portal/src/components/flow/FlowCanvas.test.tsx`, `portal/src/pages/FlowsPage.test.tsx`, `portal/src/pages/FlowCanvasPage.test.tsx`
- Modify: `portal/src/pages/FlowsPage.tsx`, `portal/src/pages/FlowCanvasPage.tsx`

**Interfaces:**
- Consumes: `getLayout`, `addScreenToFlow`, `removeEdge`, `upsertEdge`, `withNodePosition`, `validateFlow` from Task 2; `api.listFlows`, `api.saveFlow` from Task 10; `loadScreens`.
- Produces:
  - `FlowCanvas({ flow, screens, onChange })`: renders node canvas + SVG edges + inspector; calls `onChange(nextFlow)` on every edit; handles drag locally and calls `onChange(withNodePosition(...))` on pointer-up.
  - `FlowsPage`: loads flows, shows cards with Edit/Run links.
  - `FlowCanvasPage`: loads flows, finds route flow, updates state optimistically and saves via `saveFlow`; displays save status (`Saving…`, `Saved`, or `role="alert"` error).

- [ ] **Step 1: Write failing flow canvas tests**

`portal/src/components/flow/FlowCanvas.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { FlowCanvas } from './FlowCanvas';

const Empty = () => null;
const screens = {
  a: { manifest: { id: 'a', title: 'A', group: 'new' as const, description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }] }, Component: Empty },
  b: { manifest: { id: 'b', title: 'B', group: 'new' as const, description: '', source: null, hotspots: [] }, Component: Empty },
  c: { manifest: { id: 'c', title: 'C', group: 'new' as const, description: '', source: null, hotspots: [] }, Component: Empty },
};
const base = { id: 'demo', name: 'Demo', description: '', startScreenId: 'a', screenIds: ['a', 'b'], edges: [] };

it('adds a connection with the selected hotspot and target', () => {
  const onChange = vi.fn();
  render(<FlowCanvas flow={base} screens={screens} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Source screen'), { target: { value: 'a' } });
  fireEvent.change(screen.getByLabelText('Hotspot'), { target: { value: 'go' } });
  fireEvent.change(screen.getByLabelText('Target screen'), { target: { value: 'b' } });
  fireEvent.click(screen.getByRole('button', { name: /add connection/i }));
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b', label: 'Go' }],
  }));
});

it('removes an existing connection and adds a screen to the flow', () => {
  const onChange = vi.fn();
  const flow = { ...base, edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b', label: 'Go' }] };
  render(<FlowCanvas flow={flow} screens={screens} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Remove connection a::go' }));
  expect(onChange.mock.calls[0][0].edges).toEqual([]);
  fireEvent.change(screen.getByLabelText('Add screen'), { target: { value: 'c' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add screen to flow' }));
  expect(onChange.mock.calls[1][0].screenIds).toEqual(['a', 'b', 'c']);
});
```

(Edge `label` behavior: when an edge is added for a hotspot, set `label` to the hotspot label from the manifest; `upsertEdge` helper keeps optional label as passed. Include this expectation in implementation.)

`portal/src/pages/FlowsPage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import FlowsPage from './FlowsPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn().mockResolvedValue([{ id: 'demo', name: 'Demo', description: '', startScreenId: 'splash', screenIds: ['splash'], edges: [] }]),
  saveFlow: vi.fn(),
}));

it('lists flows with an Edit and Run link', async () => {
  render(<MemoryRouter><FlowsPage /></MemoryRouter>);
  expect(await screen.findByText('Demo')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /run/i })).toHaveAttribute('href', '/flows/demo/play');
});
```

`portal/src/pages/FlowCanvasPage.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import FlowCanvasPage from './FlowCanvasPage';

vi.mock('../lib/api', () => ({
  listFlows: vi.fn().mockResolvedValue([{
    id: 'demo', name: 'Demo', description: '', startScreenId: 'splash',
    screenIds: ['splash', 'language'],
    edges: [{ id: 'splash::continue', from: 'splash', hotspot: 'continue', to: 'language' }],
  }]),
  saveFlow: vi.fn().mockRejectedValue(new Error('Disk full')),
}));

it('shows an inline error and retains the edited flow when saving fails', async () => {
  render(
    <MemoryRouter initialEntries={['/flows/demo']}>
      <Routes><Route path="/flows/:flowId" element={<FlowCanvasPage />} /></Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('heading', { name: 'Demo' });
  fireEvent.click(screen.getByRole('button', { name: 'Remove connection splash::continue' }));
  await waitFor(() => expect(api.saveFlow).toHaveBeenCalled());
  expect(await screen.findByRole('alert')).toHaveTextContent('Disk full');
  expect(screen.queryByRole('button', { name: 'Remove connection splash::continue' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Demo' })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test:portal -- src/components/flow/FlowCanvas.test.tsx src/pages/FlowsPage.test.tsx src/pages/FlowCanvasPage.test.tsx`
Expected: FAIL because the components/pages are stubs or missing.

- [ ] **Step 3: Implement FlowsPage, FlowCanvas, and FlowCanvasPage**

`FlowsPage`: fetch flows on mount with loading/error states; cards grid with name, description, start screen title/id, node count, hotspot-connection count, Edit link `/flows/:id`, Run link `/flows/:id/play`; empty state `No flows yet. Add a JSON flow under portal/src/flows and refresh.`; Refresh button re-fetches.

`FlowCanvas`:

- Layout: rounded studio canvas `overflow-auto bg-stone-100` containing an inner stage sized from max node positions + padding; nodes absolute at `getLayout(flow)[id]`, each `w-[190px]` card showing title, id, group badge, `Start` badge, and small hotspot chips; selected node has ring. SVG overlay `<svg className="pointer-events-none absolute inset-0">` draws lines from source node right/center to target node left/center with `markerEnd` arrow, labelled with hotspot ID near midpoint; edges from all flow edges.
- Drag: pointer down on node header captures pointer; on move store local drag offset (state) for visual translation; on pointer up compute final position and call `onChange(withNodePosition(flow, id, position))`. Do not call `onChange` during moves.
- Inspector/right panel: 
  - List connections: each row displays `from.hotspot → to` and `<button type="button" aria-label={`Remove connection ${edge.id}`}>Remove</button>` calling `onChange(removeEdge(flow, edge.id))`.
  - Add connection form with labelled selects `Source screen` (flow.screenIds options with title), `Hotspot` (manifest hotspots of selected source; if none, button disabled), `Target screen` (flow.screenIds with title); button `Add connection` calls `onChange(upsertEdge(flow, { from, hotspot, to, label: hotspotLabel }))`, where `label` is selected hotspot's manifest label. Default source to first flow screen (or first with hotspots); when source changes, reset hotspot to first available. Default target to first other screen. Use `upsertEdge` so existing hotspot target is replaced.
  - Add screen form: labelled select `Add screen` listing screen IDs not in flow; button `Add screen to flow` calls `onChange(addScreenToFlow(flow, id))`.
  - Optional flow errors list from `validateFlow(flow, screens)` in `role="alert"` if any.
- All controls keyboard reachable; labels explicit; style with studio neutral Tailwind classes; no external libs.

`FlowCanvasPage`: `useParams` flowId; load `listFlows()` on mount; loading/error states; when found, local `flow` state, `saveState` (`idle|saving|saved|error`), `saveError`. `handleChange(next)` sets flow, sets saving, calls `saveFlow(next)`; on success `saved`; on failure `error` with message and keep local state. Header with flow name (`<h1>`), description, Links Back to Flows, `Run flow` (`/flows/:id/play`); render `<FlowCanvas flow={flow} screens={screens} onChange={handleChange} />`; status text (`Saving…`, `Saved`, error in `role="alert"`). If flow not found show `<h1>Flow not found</h1>` + link back.

- [ ] **Step 4: Run tests, typecheck, build**

Run: `npm run test:portal -- src/components/flow/FlowCanvas.test.tsx src/pages/FlowsPage.test.tsx src/pages/FlowCanvasPage.test.tsx && npm run typecheck:portal && npm run build:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src/components/flow portal/src/pages
git commit -m "add flows list and editable flow canvas"
```

---

### Task 12: Play mode (click-through prototype)

**Files:**
- Create: `portal/src/components/flow/FlowPlayer.tsx`, `portal/src/components/flow/FlowPlayer.test.tsx`
- Modify: `portal/src/pages/FlowPlayPage.tsx`

**Interfaces:**
- Consumes: `resolveEdge`, `loadScreens`, `PhoneFrame`, `PreviewTheme`, `api.listFlows`.
- Produces:
  - `FlowPlayer({ flow, screens, initialScreenId?, initialTheme = 'light' })` full play-mode UI: toolbar + phone frame + hotspot navigation.
  - `FlowPlayPage` route component loading flow by `:flowId` and optional `?screen=`.

- [ ] **Step 1: Write failing play mode test**

Create `portal/src/components/flow/FlowPlayer.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { ScreenProps, ScreenEntry } from '../../lib/types';
import type { FlowDefinition } from '../../lib/schemas';
import { FlowPlayer } from './FlowPlayer';

const ScreenA = ({ onHotspot }: ScreenProps) => (
  <div>
    <p>Screen A</p>
    <button type="button" data-hotspot="go" onClick={() => onHotspot('go')}>Go to B</button>
    <button type="button" data-hotspot="dead" onClick={() => onHotspot('dead')}>Dead button</button>
  </div>
);
const ScreenB = ({ onHotspot }: ScreenProps) => (
  <div>
    <p>Screen B</p>
    <button type="button" data-hotspot="backish" onClick={() => onHotspot('go')}>Stay B</button>
  </div>
);
const screens: Record<string, ScreenEntry> = {
  a: { manifest: { id: 'a', title: 'A', group: 'new', description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }, { id: 'dead', label: 'Dead hotspot' }] }, Component: ScreenA },
  b: { manifest: { id: 'b', title: 'B', group: 'new', description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }] }, Component: ScreenB },
};
const flow: FlowDefinition = {
  id: 'demo', name: 'Demo flow', description: '', startScreenId: 'a',
  screenIds: ['a', 'b'], edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b' }],
};

it('navigates hotspots, supports back/restart, and reports unconnected hotspots', () => {
  render(<FlowPlayer flow={flow} screens={screens} />);
  expect(screen.getByText('Screen A')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Dead button' }));
  expect(screen.getByRole('status')).toHaveTextContent('No connection for "Dead hotspot" in this flow.');
  expect(screen.getByText('Screen A')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Go to B' }));
  expect(screen.getByText('Screen B')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByText('Screen A')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Go to B' }));
  fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
  expect(screen.getByText('Screen A')).toBeInTheDocument();
});

it('toggles theme, hotspot outlines, and honours an initial screen', () => {
  const { container } = render(<FlowPlayer flow={flow} screens={screens} initialScreenId="b" initialTheme="dark" />);
  expect(screen.getByText('Screen B')).toBeInTheDocument();
  expect(container.querySelector('[data-theme="dark"]')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /light preview/i }));
  expect(container.querySelector('[data-theme="light"]')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Hotspots' }));
  expect(container.querySelector('[data-show-hotspots="true"]')).not.toBeNull();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:portal -- src/components/flow/FlowPlayer.test.tsx`
Expected: FAIL because `FlowPlayer` does not exist.

- [ ] **Step 3: Implement FlowPlayer and FlowPlayPage**

`FlowPlayer`:

- State: `stack` initialized to `[validInitialId ?? flow.startScreenId]`; `theme` initialized from prop; `showHotspots` false; `notice: string | null`.
- `currentId = stack[stack.length - 1]`; `currentEntry = screens[currentId]`.
- `handleHotspot(id)`: look up `resolveEdge(flow, currentId, id)`; if missing, find hotspot label from `currentEntry.manifest.hotspots` and set `notice = `No connection for "${label ?? id}" in this flow.``; if found, clear notice and push `edge.to` (if target missing from screens, push anyway and show missing screen alert). Do not guard loops beyond stack history.
- Toolbar (above phone): flow name; current screen title + id; buttons:
  - `Back` disabled when `stack.length === 1`, pops stack and clears notice.
  - `Restart` resets stack to `[initial valid id ?? flow.startScreenId]`, clears notice.
  - `Hotspots` button with `aria-pressed={showHotspots}`, toggles.
  - theme toggle with accessible name `Light preview` / `Dark preview`, toggles.
  - links: `Edit flow` to `/flows/${flow.id}` and `All flows` to `/flows` (requires Router context; tests render FlowPlayer without Router — avoid Links inside FlowPlayer; put navigation links in FlowPlayPage header instead, or use plain `<a href>` which doesn't need Router context. Use `<a href>` to keep component Router-free).
- Phone frame area: `<PhoneFrame theme={theme} showHotspots={showHotspots} label={...}>`; render `<currentEntry.Component onHotspot={handleHotspot} />`; if currentEntry missing render `<p role="alert">Screen "{currentId}" is not registered.</p>`. Notice below/above toolbar in `role="status"` when present. Background studio neutral; center phone.
- `FlowPlayPage`: `useParams` `flowId`, `useSearchParams` for `screen`; load flows via `listFlows()`; loading text; error `role="alert"`; not found `<h1>Flow not found</h1>` + link to `/flows`; on success include header with link back to flows/edit, then `<FlowPlayer flow={flow} screens={loadScreens()} initialScreenId={screenParam ?? undefined} />`. `loadScreens()` memoized.
- Respect reduced motion via global CSS (no required animation).

- [ ] **Step 4: Run play tests, typecheck, build**

Run: `npm run test:portal -- src/components/flow/FlowPlayer.test.tsx && npm run typecheck:portal && npm run build:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src/components/flow portal/src/pages/FlowPlayPage.tsx
git commit -m "add click-through play mode"
```

---

### Task 13: Requests page and composer

**Files:**
- Create: `portal/src/lib/requests.ts`, `portal/src/lib/requests.test.ts`, `portal/src/pages/RequestsPage.test.tsx`
- Modify: `portal/src/pages/RequestsPage.tsx`

**Interfaces:**
- Consumes: `api.listRequests`, `api.createRequest`, `api.listFlows`, `loadScreens`, `createDesignRequestSchema`, `ScreenEntry`, `FlowDefinition`, `DesignRequest`.
- Produces:
  - `buildAgentPrompt(request: Pick<DesignRequest, 'id'>): string`.
  - `RequestsPage`: list + form + prefill + submit + copy prompt.

- [ ] **Step 1: Write failing requests tests**

`portal/src/lib/requests.test.ts`:

```ts
import { expect, it } from 'vitest';
import { buildAgentPrompt } from './requests';

it('builds the exact agent pickup prompt', () => {
  expect(buildAgentPrompt({ id: 'req-abc-1234' })).toBe('Pick up design request req-abc-1234 from design/requests/req-abc-1234.json.');
});
```

`portal/src/pages/RequestsPage.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import RequestsPage from './RequestsPage';

vi.mock('../lib/api', () => ({
  listRequests: vi.fn().mockResolvedValue([]),
  listFlows: vi.fn().mockResolvedValue([{ id: 'onboarding', name: 'Onboarding', description: '', startScreenId: 'splash', screenIds: ['splash'], edges: [{ id: 'splash::continue', from: 'splash', hotspot: 'continue', to: 'splash' }] }]),
  createRequest: vi.fn().mockResolvedValue({ id: 'req-new-1', title: 'Add reminder step', requirements: 'Ask for reminder time.', references: ['splash'], flowId: 'onboarding', attachTo: { screenId: 'splash', hotspotId: 'continue' }, createdAt: '2026-12-27T00:00:00.000Z', status: 'pending' }),
}));

beforeEach(() => vi.clearAllMocks());

it('prefills from query params and submits a design request', async () => {
  render(
    <MemoryRouter initialEntries={['/requests?refs=splash&flow=onboarding&from=splash&hotspot=continue']}>
      <Routes><Route path="/requests" element={<RequestsPage />} /></Routes>
    </MemoryRouter>,
  );
  await waitFor(() => expect(api.listFlows).toHaveBeenCalled());
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Add reminder step' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'Ask for reminder time.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  await waitFor(() => expect(api.createRequest).toHaveBeenCalledWith({
    title: 'Add reminder step', requirements: 'Ask for reminder time.', references: ['splash'],
    flowId: 'onboarding', attachTo: { screenId: 'splash', hotspotId: 'continue' },
  }));
  expect(await screen.findByText(/Pick up design request req-new-1/)).toBeInTheDocument();
});

it('blocks empty submissions with an inline error', async () => {
  render(<MemoryRouter initialEntries={['/requests']}><Routes><Route path="/requests" element={<RequestsPage />} /></Routes></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  expect(await screen.findByText('Title and requirements are required.')).toBeInTheDocument();
  expect(api.createRequest).not.toHaveBeenCalled();
});

it('surfaces an API failure without showing a saved request', async () => {
  vi.mocked(api.createRequest).mockRejectedValueOnce(new Error('Invalid request'));
  render(<MemoryRouter initialEntries={['/requests']}><Routes><Route path="/requests" element={<RequestsPage />} /></Routes></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Failing request' } });
  fireEvent.change(screen.getByLabelText('Requirements'), { target: { value: 'Should fail.' } });
  fireEvent.click(screen.getByRole('button', { name: /send design request/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid request');
  expect(screen.queryByText(/Pick up design request/)).not.toBeInTheDocument();
});
```

Note: in the first test, query params prefill reference/screen/hotspot; ensure checkbox for `splash` is checked by default so the references array contains `splash`, and attach selects show query values once the flow loads. Implement form state initialization from `useSearchParams` synchronously (flowId/from/hotspot strings from query) so test doesn't depend on async select population; options appear after `listFlows` resolves. The checkbox list comes from `loadScreens()` synchronously.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test:portal -- src/lib/requests.test.ts src/pages/RequestsPage.test.tsx`
Expected: FAIL because `requests.ts` and the real page do not exist.

- [ ] **Step 3: Implement RequestsPage and helper**

- `requests.ts`: `buildAgentPrompt`.
- `RequestsPage`:
  - Load screens via `useMemo(() => screenList(loadScreens()), [])`; load flows and requests on mount with error states (`role="alert"`); Refresh button.
  - Query parsing: `refs` param split on commas into initial `references`; `flow`, `from`, `hotspot` into initial form state. Two-column layout: left composer form, right pending requests list.
  - Form fields with labels: `Title` (input, required), `Requirements` (textarea, required, placeholder describing change/new screen), fieldset `Reference screens` with checkbox per screen grouped (label includes title and id), `Flow (optional)` select (blank `None` + flow names), `Attach source screen` select (options from selected flow's `screenIds`, or `All screens` when no flow; blank `None`), `Attach hotspot` select (manifest hotspots of chosen source; blank `None`). When source changes reset hotspot. For query prefill, keep values even before options load; options appear once flow loaded.
  - Client validation before API: trimmed title/requirements non-empty else error `Title and requirements are required.`; if one of attach source/hotspot is set without the other or without flowId, error `Choose a flow, source screen, and hotspot together, or leave all attach fields empty` (test only first). Build payload `{ title, requirements, references, flowId: flowId || null, attachTo: flowId && attachFrom && attachHotspot ? { screenId: attachFrom, hotspotId: attachHotspot } : null }`; call `createRequest`; on success prepend request to list (the request card shows the prompt and copy button), reset title/requirements (keep refs optional), show a short `role="status"` message `Request saved.` (do not duplicate the prompt); on error show `role="alert"` message with the thrown error text and no success message.
  - Requests list: cards with title, requirements, references, flow/attach summary (`flowId` + `from.hotspot`), created date, status badge, `Copy agent prompt` button writing `buildAgentPrompt(request)` via `navigator.clipboard?.writeText` with inline `Copied!` state; always show the prompt text in a `<code>`/`pre` so it is visible without clipboard. Empty state `No design requests yet.`
  - Submit button label `Send design request`.
- Styling: studio neutral cards, clear focus states, responsive columns (`grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`).

- [ ] **Step 4: Run requests tests and full portal tests**

Run: `npm run test:portal && npm run typecheck:portal && npm run build:portal`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add portal/src/lib/requests.ts portal/src/lib/requests.test.ts portal/src/pages
git commit -m "add design request composer and list"
```

---

### Task 14: Documentation, visual QA, and final verification

**Files:**
- Create: `portal/docs/mobile-handoff.md`, `portal/README.md`
- Modify: `README.md` (root docs list / quick start mention)

**Interfaces:**
- Consumes: all prior tasks.
- Produces: handoff mapping documentation and run/contract docs; final QA evidence.

- [ ] **Step 1: Write portal documentation**

`portal/docs/mobile-handoff.md`:

- Purpose and how to use a handoff folder.
- Tailwind → React Native mapping table with concrete examples: `div → View`, `button → Pressable`, `input → TextInput`, `bg-canvas → colors.canvas`, `bg-canvas-surface → colors.canvasSurface`, `text-on-canvas → colors.onCanvas`, `bg-brand → colors.brand`, `bg-accent → colors.accent`, `text-on-accent → colors.onAccent`, `border-canvas-border → colors.canvasBorder`, `rounded-md/lg/xl → radii.md/lg/xl`, `p-4/gap-3 → spacing[4]/spacing[3]`, `font-arabic → fontStyles.arabic.*`, `leading-arabic → arabicLineHeight(...)`, `leading-body → bodyLineHeight(...)`, `shadow-md → shadows.md`, inline SVG icons → `react-native-svg` paths (for `LevelNode` style) or shared icon components.
- Target files per `docs/ARCHITECTURE.md`: `mobile/src/pages/<feature>/<Screen>Page.tsx`, `components/<feature>/`, `viewmodels/<feature>/` (state/callbacks, no JSX), `models/` (pure rules), shared components only when feature-agnostic; route wiring in `mobile/src/app/AppNavigator.tsx` and `viewmodels/app/useAppViewModel.ts`; theme from `mobile/src/shared/theme/tokens.ts`/`ThemeProvider`.
- Checklist: target feature, route entry/back, data source/API contract or static, final copy/assets, RTL + Arabic line-height, focus/accessibility/touch targets, loading/empty/error states, no raw hex, mobile typecheck/lint/Jest after implementation.

`portal/README.md`: how to run (`npm run dev:portal`, open `http://localhost:4100`), routes, workspace layout, screen manifest/hotspot protocol, flow JSON contract, file API endpoints, request/handoff directories and agent prompt, how to add/edit screens and flows with the agent, test/typecheck/build commands, note that the file API only runs in Vite dev and that mobile code is untouched.

Root `README.md`: add `portal/` to repository structure and quick start (`npm run dev:portal`), and add portal docs link under Documentation.

- [ ] **Step 2: Run automated checks**

Run: `npm run test:portal && npm run typecheck:portal && npm run build:portal`
Expected: all tests pass, types pass, production build succeeds.

- [ ] **Step 3: Run the dev portal and verify the file loop end to end**

Start in background: `npm run dev:portal`. Use curl or the browser to:

- `POST /api/requests` with a throwaway request; verify `design/requests/<id>.json` appears; delete the throwaway file afterwards.
- `GET /api/flows` returns the 3 flows; verify gallery and `/flows/lesson-huruf/play` load.
- On `/screens/splash`, click Export handoff and verify `design/handoffs/splash/HANDOFF.md` appears with all required headings; keep or delete generated handoff file before commit (keep directory `.gitkeep`).
- In `/flows/lesson-huruf`, add a temporary connection and verify `portal/src/flows/lesson-huruf.json` updates; revert the edge and verify the file returns to spec content (or `git checkout` it).
- Submit a request from the UI with a reference screen and attach point; inspect the JSON fields match the form.

- [ ] **Step 4: Visual verification and fixes**

Using headless Chrome (or Playwright if available), capture and inspect at 1440px, 768px, and 375px:

- `/` gallery, `/screens/splash` (light and dark preview after toggling), `/flows/lesson-huruf` canvas, `/flows/lesson-huruf/play`, `/requests`.
- Check: no portal horizontal overflow (`document.documentElement.scrollWidth === clientWidth`), sidebar collapses cleanly on narrow widths, phone frames do not clip content, Urdu/Arabic renders RTL with correct joining, focus outlines visible on links/buttons/selects, hotspot outlines visible in play mode, 44px minimum touch targets on primary controls, no emoji icons, no layout overlap in screen copies.
- Fix every visual or overflow issue found, then rerun `npm run test:portal && npm run typecheck:portal && npm run build:portal`. Remove throwaway request/handoff files unless intentionally kept.

- [ ] **Step 5: Commit**

```bash
git add portal design docs README.md
git commit -m "document portal and verify mobile design loop"
```

# UI/UX Designer Agent + HTML/CSS Template Generator — Design

- **Date:** 2026-12-26
- **Status:** Proposed (awaiting approval)
- **Project:** Language of Quran (LOQ)

## Intent and why

`ui-ux-pro-max-cli` is installed globally and initialized for OpenCode
(`.opencode/skills/ui-ux-pro-max`, data-driven design intelligence: styles,
palettes, typography, landing patterns, UX rules, chart/icon guidance).
The user wants a reusable **UI/UX designer** in OpenCode that can create
vanilla HTML/CSS web templates for *any* application they work on — not just
one page. The deliverable is:

1. A reusable OpenCode agent + skill that turns an app brief into a persisted
   design system and dependency-free HTML/CSS/JS templates.
2. Scaffold + QA scripts so output quality is repeatable and checkable.
3. A working demo template for Language of Quran, built through that same
   workflow, to prove it works.

User decisions: **designer + demo template**; **vanilla HTML + CSS** output.

## Goals

- One-line invocation of a `ui-ux-designer` agent (or the
  `web-template-designer` skill) generates a template for any app type:
  landing page, dashboard, storefront, SaaS, portfolio, booking, etc.
- Templates are plain HTML + CSS (+ small progressive-enhancement JS), open
  directly in a browser, no build step or runtime dependencies.
- Existing brand tokens in a repo take precedence over plugin defaults; the
  plugin still supplies layout pattern, style, UX rules, and accessibility.
- A deterministic QA script checks tokens, contrast, accessibility structure,
  reduced motion, responsive meta, and offline-safety.
- Demo: LOQ landing page (`index.html`) + learner dashboard (`dashboard.html`)
  using the existing LOQ brand in `docs/DESIGN.md`.

## Non-goals

- No React/Next/Tailwind pipeline or npm runtime dependencies for templates.
- No changes to `mobile/`, `admin/`, `server/`, or `packages/` application code.
- No drag-and-drop visual editor; generation is agent-driven.
- No fabricating real testimonials, customer names, or business metrics.
  Demo copy uses actual product facts from `docs/PROTOTYPE.md` and labels
  sample dashboard data as demo data.
- No local font files or UI libraries; Google Fonts via `<link>` with system
  fallbacks may be used.

## Constraints

- OpenCode V2 layout: agents live in `.opencode/agents/<name>.md`, skills in
  `.opencode/skills/<id>/SKILL.md`.
- Python 3 is available for `ui-ux-pro-max` scripts; Node >= 22 for our scripts
  (no third-party packages).
- The working tree has unrelated pre-existing changes; we add new files only
  under `.opencode/`, `design-system/`, `templates/`, `docs/superpowers/`.
- Accessibility: WCAG AA text contrast (>= 4.5:1), visible focus,
  `prefers-reduced-motion`, semantic landmarks, labels, no emoji as structural
  icons (inline SVG), 44px touch targets.
- Plugin default for "education" is Claymorphism + kids' fonts, which conflicts
  with LOQ's "premium and warm, never childish" brand. Brand override is a
  first-class feature, not a one-off hack.

## Approaches considered

1. **Prompt-only agent (no scripts).** Quick, but output quality and structure
   drift per session, and there is nothing to verify. Rejected.
2. **Agent + skill + scaffold/QA scripts + demo template (chosen).**
   Repeatable workflow, deterministic token bridge from the plugin into CSS,
   automated QA, and a tangible demo for the current app.
3. **Standalone CLI generator outside OpenCode.** Not the interactive
   "designer" the user asked for and duplicates the plugin. Rejected.

## Design

### 1. Agent — `.opencode/agents/ui-ux-designer.md`

- `mode: all` (usable as primary agent or subagent), `color: "#FCA311"`.
- System prompt: act as a senior UI/UX designer; workflow:
  1. Turn the request into a short brief (product type, audience, tone, pages,
     existing brand if any).
  2. If the repo has brand/design docs or tokens, extract and honor them.
  3. Load the `web-template-designer` skill (and `ui-ux-pro-max` when useful)
     and follow its workflow.
  4. Run the design-system engine, persist the system, scaffold the template,
     implement pages, then run the QA script and report results/files.
- Rules: never invent real testimonials/metrics; no emoji icons; vanilla
  HTML/CSS/JS only; don't overwrite existing templates without confirmation.

### 2. Skill — `.opencode/skills/web-template-designer/`

- `SKILL.md`: end-to-end workflow, plugin query recipes (e.g.
  `"... " --design-system --persist -p "<App>"`), dial usage
  (`--variance/--motion/--density`), brand override precedence, file
  structure, and "when to ask vs default".
- `references/template-contract.md`: required files
  (`tokens.css`, `styles.css`, `main.js`, `index.html`, optional extra pages),
  semantic token names, CSS conventions (light/dark via `data-theme`, breakpoints
  375/768/1024/1440), HTML/accessibility checklist, JS conventions, content
  honesty rules.
- `scripts/new-template.mjs`:
  - Usage:
    `node .opencode/skills/web-template-designer/scripts/new-template.mjs <slug> --name "<Name>" [--query "..."] [--pages "landing,dashboard"] [--primary "#14213D"] [--accent "#FCA311"] [--font-heading Inter] [--font-body Inter] [--variance n] [--motion n] [--density n] [--persist] [--force]`
  - Calls `search.py ... --design-system --json` (when `--query` given),
    stores the raw plugin recommendation, applies explicit brand overrides,
    writes `design-system/<slug>/tokens.json` + optional persisted `MASTER.md`
    (via `--persist`), and scaffolds `templates/<slug>/` from starter
    boilerplate (`tokens.css` with semantic CSS variables, accessible
    `index.html` shell, `styles.css`, `main.js`).
  - Refuses to overwrite an existing template unless `--force`.
- `scripts/check-template.mjs <template-dir>`:
  - Checks required files, token presence, computed contrast for key token
    pairs (light + dark if declared), HTML basics (`lang`, `title`, viewport,
    `<main>`, heading order, `img alt`, labeled controls, `aria-hidden` on
    decorative SVG, no external scripts/styles except Google Fonts), CSS
    (`:focus-visible`, `prefers-reduced-motion`, responsive media queries,
    no layout-breaking fixed widths), JS syntax (`node --check`).
  - Exit non-zero on errors, prints a clear pass/fail report.

### 3. Demo — Language of Quran

- Design system: `design-system/language-of-quran/MASTER.md` generated by the
  plugin with a brand-override section, plus `pages/landing.md` and
  `pages/dashboard.md` overrides where useful.
  - Brand overrides from `docs/DESIGN.md`: Prussian Blue `#14213D`, warm
    Orange `#FCA311`, white/warm-paper surfaces, deep Prussian Blue dark
    canvas, Inter + Noto Naskh Arabic, 8pt spacing, radii 8/12/16/24, soft
    shadows.
  - From plugin: section/pattern guidance, UX and accessibility rules,
    responsive + motion practices; its palette/typography are overridden.
- Template: `templates/language-of-quran/`
  - `index.html` — landing page: sticky header with accessible mobile nav and
    theme toggle, hero with Arabic "رَبِّ زِدْنِي عِلْمًا" + translation,
    factual "how it works" pillars, mission journey timeline, curriculum
    cards (Huruf al-Hijja, Harakat, Mission Gate), roadmap preview visual
    built in CSS, FAQ (`details/summary`), CTA, footer.
  - `dashboard.html` — learner dashboard shell: sidebar (desktop) / bottom nav
    (mobile), greeting, daily-goal ring, XP/streak stats, current mission
    card, roadmap nodes, Mission Gate readiness, weekly activity chart,
    badges; sample data noted as demo data.
  - `tokens.css`, `styles.css`, `main.js` shared: theme toggle with
    `localStorage` + system preference, mobile nav, IntersectionObserver
    reveal honoring reduced motion, no external JS.

### 4. Verification

- `node --check` all scripts; run `new-template.mjs` in a temp directory and
  confirm outputs; run `check-template.mjs` on the demo (must pass) and on a
  deliberately broken copy (must fail).
- Headless Chrome screenshots of landing and dashboard at 375, 768, and
  1440 widths (light + dark for at least one page) and inspect them; fix
  visual/overflow/contrast issues.

## Files to create

```text
.opencode/agents/ui-ux-designer.md
.opencode/skills/web-template-designer/
  SKILL.md
  references/template-contract.md
  scripts/new-template.mjs
  scripts/check-template.mjs
design-system/language-of-quran/
  MASTER.md
  pages/landing.md
  pages/dashboard.md
templates/language-of-quran/
  index.html
  dashboard.html
  tokens.css
  styles.css
  main.js
docs/superpowers/specs/2026-12-26-ui-ux-designer-design.md   (this file)
docs/superpowers/plans/2026-12-26-ui-ux-designer.md
```

## What is left to the builder

- Exact starter boilerplate markup/CSS and checker rule set.
- Copy for the LOQ landing page (grounded in `docs/PROTOTYPE.md`) and demo
  dashboard data.
- Visual polish and screenshot-driven fixes.

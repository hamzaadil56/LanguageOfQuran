# Language of Quran — Web Template

Dependency-free HTML, CSS, and JS pages generated with the **ui-ux-pro-max**
design engine and the **web-template-designer** skill.

## Preview

Open a page directly in a browser:

```text
templates/language-of-quran/index.html      # landing page
templates/language-of-quran/dashboard.html  # learner dashboard (demo data)
```

Or serve the folder:

```bash
python3 -m http.server 8080 --directory templates/language-of-quran
# http://localhost:8080/index.html
```

No build step, no npm packages. Only Google Fonts (Inter + Noto Naskh Arabic)
load remotely; everything else is inline or local.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Landing page: hero, mission preview, features, 5-step mission flow, curriculum cards, learning-path preview, du'a band, FAQ, CTA, footer |
| `dashboard.html` | Learner dashboard: current mission, XP/streak/goal stats, learning path, weekly practice chart, recent results, achievements, daily plan. All figures are **demo data**. |
| `tokens.css` | Single source of truth for color roles (light + dark), type, spacing, radius, shadows, motion |
| `styles.css` | Shared layout and components, consuming tokens only |
| `main.js` | Progressive enhancement: theme toggle + persistence, mobile nav, reduced-motion-safe reveals, footer year |

## Behavior

- **Theme:** follows `prefers-color-scheme` until the visitor toggles; the
  choice is stored under `loq-theme` and persists across pages.
- **Mobile nav:** collapses behind a menu button only when JS is available;
  without JS the links wrap and stay usable.
- **Reveal animations:** content is visible by default; animations run only
  when JS and `IntersectionObserver` are available and reduced motion is not
  requested.
- **Content:** product facts come from `docs/PROTOTYPE.md` and
  `docs/DESIGN.md`. No invented testimonials, customer names, or real learner
  records. Dashboard figures are labelled demo data.

## Design system

- `design-system/language-of-quran/MASTER.md` — tokens, brand overrides,
  pattern, style, motion, components, anti-patterns, checklist.
- `design-system/language-of-quran/pages/landing.md` and `dashboard.md` —
  page-level overrides.
- `design-system/language-of-quran/tokens.json` — machine-readable tokens.

From `ui-ux-pro-max`: **Hero + Features + CTA** pattern and **Minimalism &
Swiss Style**. Brand colors and typography override the plugin defaults with
the LOQ system from `docs/DESIGN.md` (Prussian Blue `#14213D`, warm Orange
`#FCA311`, warm paper surfaces, Inter + Noto Naskh Arabic).

## Verify

```bash
node .opencode/skills/web-template-designer/scripts/check-template.mjs templates/language-of-quran
```

## Regenerate or make another template

```bash
node .opencode/skills/web-template-designer/scripts/new-template.mjs my-app \
  --name "My App" --query "<product type> <industry> <tone>" \
  --pages "landing,dashboard" --primary "#14213D" --accent "#FCA311" --persist
```

Or ask OpenCode to use the `ui-ux-designer` agent / `web-template-designer`
skill for any application type.

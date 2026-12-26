# Design System Master File — Language of Quran

> **LOGIC:** When building a specific page, first check `design-system/language-of-quran/pages/<page>.md`.
> If that file exists, its rules **override** this Master file.
> If not, follow the rules below.

---

**Project:** Language of Quran (LOQ)
**Generated:** 2026-12-26 by `ui-ux-pro-max` (`education platform academic trustworthy modern`)
**Design Dials:** Variance 4/10 (Balanced / Modern) | Motion 3/10 (Subtle) | Density 5/10 (Standard)
**Platform:** Web, vanilla HTML + CSS + JS (no framework, no build step)

---

## Brand Overrides (source of truth)

Existing LOQ brand from `docs/DESIGN.md` overrides the plugin's default teal
palette and Outfit/Work Sans typography. The plugin still supplies the page
pattern, style direction, motion tier, and UX/accessibility rules.

**Brand principles:** trust, academic credibility, motivation, clarity.
Premium and warm — never childish. Prussian Blue carries the brand; Orange is
used sparingly for CTAs, rewards, and highlights.

### Color Palette (applied tokens)

| Role | Light | Dark (`[data-theme="dark"]`) | CSS Variable |
|------|-------|------------------------------|--------------|
| Primary | `#14213D` | `#F4F1EA` | `--color-primary` |
| On Primary | `#FFFFFF` | `#14213D` | `--color-on-primary` |
| Secondary | `#E9EEF7` | `#223458` | `--color-secondary` |
| On Secondary | `#14213D` | `#F4F1EA` | `--color-on-secondary` |
| Accent / CTA | `#FCA311` | `#FCA311` | `--color-accent` |
| On Accent | `#14213D` | `#14213D` | `--color-on-accent` |
| Accent ink (text on light surfaces) | `#9A4A00` | `#FCA311` | `--color-accent-ink` |
| Background | `#F8F5EF` (warm paper) | `#0C1528` | `--color-background` |
| Foreground | `#14213D` | `#F4F1EA` | `--color-foreground` |
| Card | `#FFFFFF` | `#14213D` | `--color-card` |
| Card Foreground | `#14213D` | `#F4F1EA` | `--color-card-foreground` |
| Muted | `#EEEBE3` | `#1B2A48` | `--color-muted` |
| Muted Foreground | `#575E6B` | `#B6BFD2` | `--color-muted-foreground` |
| Border | `#DBD5C8` | `#2B3C60` | `--color-border` |
| Ring | `#14213D` | `#FCA311` | `--color-ring` |
| Destructive | `#B42318` | `#C0392B` | `--color-destructive` |
| On Destructive | `#FFFFFF` | `#FFFFFF` | `--color-on-destructive` |

Additional surface tokens (same in both themes unless noted):
`--color-hero: #14213D`, `--color-on-hero: #F7F4EE`,
`--color-on-hero-muted: #C7D0E0`, `--color-accent-soft: #FFF1D6`,
`--color-primary-soft: #E9EEF7` (dark: `#1E3054`),
`--color-success: #1F7A4D`, `--color-on-success: #FFFFFF`,
`--color-locked: #8B93A1`.

**Color notes:** Brand navy carries structural surfaces and headings; warm
orange is reserved for primary CTA and reward accents (never large text
backgrounds). Orange `#FCA311` is never used for text on light surfaces
(1.86:1) — use `--color-accent-ink` (`#9A4A00`, >= 5.3:1) there, and true
orange only on navy/dark surfaces (>= 7.9:1). Soft tinted pills/demo notices
use `--color-accent-soft` with `--color-on-accent-soft`, and success tints use
`--color-success-soft` with `--color-success-ink`, so both themes stay AA.
Feedback states: success green for completed/passed, red only for
errors/destructive, never color alone (pair with icon + text).

### Typography (applied tokens)

- **Heading:** `Inter`, system-ui, sans-serif — weights 600–800, tight tracking (-0.02em to -0.03em).
- **Body:** `Inter`, system-ui, sans-serif — 400/500, 65–70ch measure.
- **Arabic / Urdu:** `Noto Naskh Arabic`, `Noto Sans Arabic`, serif — `dir="rtl"`, line-height 1.9, generous padding.
- **Google Fonts:** `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap`
- **Scale:** display `clamp(2.25rem, 5vw, 4rem)`; h2 `clamp(1.75rem, 3.2vw, 2.5rem)`; h3 `1.25rem`; body `1rem`/1.65; small `0.875rem`.
- **Buttons:** 600, 15–16px; eyebrow labels: 0.75rem uppercase, letter-spacing 0.12em.

### Spacing, Shape, Elevation

- Spacing: 4px base / 8pt rhythm — `--space-1..24` (4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96).
- Radii: `8px` inputs/chips, `12px` buttons/default, `16px` cards, `24px` feature panels.
- Shadows: soft, blue-tinted, subtle — `0 1px 3px rgba(20,33,61,.08)`,
  `0 8px 24px rgba(20,33,61,.10)`, `0 20px 48px rgba(20,33,61,.16)`.
- Container: `min(100% - 2rem, 72rem)`; header height `4.5rem`.
- Learning-path nodes: flat physical 3D disc — solid circular face + darker
  lower extrusion (no border, no outer ring, no pedestal, no ground ellipse);
  diagonal sheen; press moves face toward base.

---

## Page Pattern (from plugin)

**Pattern:** Hero + Features + CTA
**Section order:** Hero with headline + product visual → Value proposition →
Key features (3–5) → Proof/quote band → CTA section → Footer.
**CTA placement:** Hero (primary) + bottom CTA.
**Conversion rule:** CTA label contrast >= 4.5:1 on button fill; focus and
component boundaries independently visible; no parallax; static final state
under reduced motion.

## Style (from plugin)

**Minimalism & Swiss Style** — clean, spacious, functional, high contrast,
geometric, grid-based, clear type hierarchy, generous whitespace.
**Effects:** subtle hover (150–250ms), soft transitions, minimal shadows,
fast loading. **Light + dark mode supported.**

## Motion (Subtle tier)

- Scroll reveal: opacity + 12px translate, 350ms ease-out, IntersectionObserver,
  final state rendered immediately under reduced motion and without JS.
- Hovers: background/border/shadow/translateY(-2px) only, 150–250ms.
- No GSAP dependency; plugin GSAP snippet not used (vanilla JS only).

---

## Components (applied)

- **Buttons:** min-height 44px; `.btn-primary` = Orange `#FCA311` fill with
  Prussian text for main conversion actions; `.btn-secondary` = transparent
  with 1px border; `.btn-ghost` = text/border subtle; hover darkens/brightens
  without layout shift; `:focus-visible` 3px ring with offset.
- **Cards:** white surface, 1px `--color-border`, radius 16px, `--shadow-sm`,
  padding 24–32px; hover lifts shadow only on interactive cards.
- **Inputs (future forms):** 16px text, 44px min-height, label above, helper
  + error linked with `aria-describedby`, focus ring 3px.
- **Learning path nodes:** 3D discs; completed green + check, active navy/blue
  + lesson icon, locked stone + padlock; labels beneath; `aria-label` states.
- **Charts:** CSS-only bars/list markup with text values; no canvas.

---

## Anti-Patterns (do NOT use)

- Emoji as icons — inline SVG only (Phosphor/Lucide-style, 1.75–2 stroke).
- Teal/green plugin palette or Outfit/Work Sans fonts (overridden).
- Claymorphism, bubbly/kids styling, 3–4px thick borders.
- Fabricated testimonials, customer names, logos, or metrics.
- Low-contrast text (< 4.5:1), invisible focus, instant state changes,
  layout-shifting hover transforms, fixed 4-digit widths.
- External JS/CSS beyond Google Fonts; build steps or frameworks.
- Invisible-by-default content without no-JS/reduced-motion fallback.

---

## Pre-Delivery Checklist

- [ ] `check-template.mjs templates/language-of-quran` passes with 0 errors
- [ ] No emojis as icons; all inline SVG are `aria-hidden` or labelled
- [ ] `cursor: pointer` on interactive controls; min 44px targets
- [ ] Hover states with 150–300ms transitions; no layout shift
- [ ] Light + dark contrast >= 4.5:1 (checker verifies token pairs)
- [ ] Visible `:focus-visible` states; skip link; keyboard-accessible nav
- [ ] `prefers-reduced-motion` respected; final state visible without JS
- [ ] Responsive checked at 375 / 768 / 1024 / 1440 px
- [ ] No horizontal scroll at 320–375px; content not hidden behind fixed bars
- [ ] Content uses only real product facts or clearly labelled demo data

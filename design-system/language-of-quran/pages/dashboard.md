# Page Override — Learner Dashboard (`dashboard.html`)

Inherits `MASTER.md` except for the deviations below.

- **Goal:** preview the learner's daily home screen — current mission, progress,
  XP, and the learning path — as a dense but calm app shell.
- **Layout:**
  - Desktop (>= 1024px): fixed-width sidebar (brand, nav, learner card) +
    fluid main column; top bar with greeting and theme toggle.
  - Mobile: compact top bar + fixed bottom navigation (4 items with icons,
    44px+ targets), content gets bottom padding so nothing hides behind it.
- **Components (top to bottom):**
  1. Demo-data notice banner (clearly labels sample data).
  2. Current mission card (navy feature panel): unit, mission name,
     "2 of 3 concepts", Orange "Continue mission" CTA, gate meta (5 questions,
     80% pass).
  3. Stat cards: total XP, day streak, today's goal progress ring (SVG
     `role="img"` labelled), missions completed.
  4. Learning path card: 5 nodes (2 completed green, 1 active, 2 locked),
     labels + accessible state text; "Next: Harakat intro" dock.
  5. Weekly practice chart: CSS bars in an ordered list (day + minutes text),
     labelled for assistive tech; values are sample data.
  6. Recent results table/list + achievement badges (inline SVG).
- **Interactions:** theme toggle, mobile nav works without JS (JS only
  persists theme), reduced-motion-safe bar reveal, focus-visible everywhere.
- **Data:** all numbers are clearly marked demo data; copy stays realistic
  (2 completed missions × 45 XP = 90 XP; Mission Gate pass mark 80%).

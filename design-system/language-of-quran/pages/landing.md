# Page Override — Landing (`index.html`)

Inherits `MASTER.md` except for the deviations below.

- **Goal:** introduce Language of Quran, show how a focused mission works,
  and route visitors to the learner dashboard preview.
- **Sections (in order):**
  1. Sticky header: brand mark, primary nav, theme toggle, Orange CTA.
  2. Hero (Prussian Blue surface, geometric star lattice at low opacity):
     eyebrow, H1, supporting copy, dual CTA, three factual quick stats,
     CSS-built mission preview card (Huruf al-Hijja letter tiles + Start dock).
  3. Value proposition: 4 feature cards (focused missions, immediate feedback,
     visible progress, Urdu-first RTL care).
  4. How a mission works: 5-step numbered timeline (listen → explore →
     practice ×2 → Mission Gate at 80%).
  5. Curriculum: 3 cards (Huruf al-Hijja, Harakat, Mission Gate) with inline
     SVG icons and Arabic-letter samples.
  6. Learning path preview: CSS 3D-disc roadmap with completed/active/locked
     states + active unit banner + lesson dock.
  7. Quote band: onboarding du'a "رَبِّ يَسِّرْ وَلَا تُعَسِّرْ" with
     translation, RTL, Noto Naskh Arabic, line-height 1.9.
  8. FAQ: native `<details>`/`<summary>` with factual answers.
  9. Final CTA panel + footer (links, demo note, accessibility note).
- **Content honesty:** use only facts from `docs/PROTOTYPE.md` and
  `docs/DESIGN.md`. No testimonials, logos, review counts, or pricing claims.
- **Visual:** Swiss minimalism with warm paper canvases between navy hero and
  deep CTA; hairline borders; restrained Orange; geometric star accents;
  generous vertical rhythm.
- **Interactive:** mobile nav (JS-enhanced, works without JS), theme toggle,
  scroll reveals (reduced-motion safe), smooth anchor scroll.
- **Dark mode:** navy canvas `#0C1528`, cards `#14213D`, hero stays navy with
  lighter border and star lattice.

# Mobile handoff guide

This guide explains how to turn a portal screen into React Native code in `mobile/`. Portal frames are design references written with Tailwind and React; the mobile app uses React Native styles, the shared theme in `mobile/src/shared/theme/tokens.ts`, and the MVVM layout in `docs/ARCHITECTURE.md`. Nothing in this guide changes the portal's markup: frames stay Tailwind + React, and the mobile code is written by hand from the handoff.

## Using a handoff folder

1. Open a screen at `http://localhost:4100/screens/<id>` and click **Export handoff**. The portal writes `design/handoffs/<id>/HANDOFF.md`.
2. The handoff contains these sections, in order:
   - **Manifest**: screen ID, group, frame path, mobile source, and the JSON manifest.
   - **Hotspots**: every interactive action (`data-hotspot`) and its label.
   - **Flow connections**: outgoing and incoming edges for every saved flow that includes the screen.
   - **Mapping**: a link to this guide.
   - **Before mobile implementation**: the checklist below, ticked off in the handoff as work is confirmed.
3. Read `portal/src/screens/frames/<id>/screen.tsx` next to the handoff. The frame is the visual source of truth; the handoff is the contract (hotspots, flow edges, source file).
4. Implement the screen in `mobile/` following the mapping and checklist below, then run the mobile checks.
5. Handoff folders are generated output. Commit them only when the work they describe is part of the change being reviewed.

## Tailwind to React Native mapping

Portal frames use the same token names as the mobile theme. Use the mobile `colors`, `spacing`, `radii`, `fontStyles`, and helper exports rather than copying the portal class names or any hex value.

| Portal (Tailwind / React DOM) | Mobile (React Native / theme) | Notes |
| --- | --- | --- |
| `div` | `View` | Layout container. Use `Pressable` instead when the element is tappable. |
| `button` | `Pressable` | Set `accessibilityRole="button"` and a label. Keep `disabled` and `accessibilityState` in sync. |
| `input` | `TextInput` | Set `accessibilityLabel`, `textAlign` for RTL fields, and `returnKeyType` where relevant. |
| `span`, `p`, `h1`–`h3` | `Text` | Use the `fontStyles` variant that matches the copy language (see Typography). |
| `bg-canvas` | `colors.canvas` | Screen background. |
| `bg-canvas-surface` | `colors.canvasSurface` | Cards, sheets, and inputs on the canvas. |
| `bg-canvas-alt` | `colors.canvasAlt` | Secondary surfaces and chips. |
| `bg-canvas-surface-strong` | `colors.canvasSurfaceStrong` | Stronger surface tint. |
| `text-on-canvas` | `colors.onCanvas` | Primary text on canvas. |
| `text-on-canvas-muted` | `colors.onCanvasMuted` | Secondary text. Check contrast after mapping. |
| `border-canvas-border` | `colors.canvasBorder` | Card and input borders. |
| `bg-brand` | `colors.brand` | Primary actions and headers (`#14213D` in light). |
| `text-on-primary` | `colors.onPrimary` | Text on brand surfaces. |
| `bg-accent` | `colors.accent` | Highlights and the main CTA accent (`#FCA311` in light). |
| `text-on-accent` | `colors.onAccent` | Text on orange. Always dark text on accent, never white. |
| `rounded-md` / `rounded-lg` / `rounded-xl` | `radii.md` / `radii.lg` / `radii.xl` | Radii scale is 8 / 12 / 16 / 24 px across the portal and mobile tokens. |
| `p-4` / `gap-3` | `spacing[4]` / `spacing[3]` | 4 px base scale. Use `spacing` values in `StyleSheet` instead of hard-coded numbers. |
| `font-arabic` | `fontStyles.arabic.regular` / `.semibold` / `.bold` | Noto Naskh Arabic for body and headings. |
| `font-arabic-label` | `fontStyles.arabicLabel.regular` / `.semibold` / `.bold` | Noto Sans Arabic for labels and chips. |
| `font-sans` / Latin text | `fontStyles.sans.regular` / `.semibold` / `.bold` | Inter for Latin copy. |
| `leading-arabic` | `arabicLineHeight(size)` | Arabic line-height multiplier 1.9. |
| `leading-body` | `bodyLineHeight(size)` | Body line-height multiplier 1.5. |
| `shadow-md` | `shadows.md` | Read from `useTheme().shadows` so the shadow follows the active mode. |
| `text-14` / `text-16` / `text-24` | `fontSize[14]` / `fontSize[16]` / `fontSize[24]` | Font sizes stay within 12–36 px. |
| Inline SVG icon | `react-native-svg` path, or a shared icon component | For node/level glyphs (for example `LevelNode`), port the SVG `path` data to `react-native-svg`. For arrows, back, check, and similar icons, reuse the shared icon components in `mobile/src/shared/components/` when they exist. |
| Emoji glyph | Do not use | The portal has no emoji icons. If the design needs an icon, use the SVG path mapping above. |

### Dark mode

`portal/src/styles.css` defines light values on `:root` and dark values on `[data-theme='dark']`. On mobile, read colors and shadows from `useTheme()` (or `useThemeStyles()`) in `mobile/src/shared/theme/ThemeProvider.tsx`. Never import the light `colors` export directly in a component that can render in dark mode.

### Typography and RTL

- Every screen is RTL. Set the root layout direction to RTL for Arabic and Urdu copy, and switch individual Latin runs (`Language of Quran`, IDs, numbers) to `writingDirection: 'ltr'`.
- Arabic and Urdu text uses `arabicLineHeight`. Latin body text uses `bodyLineHeight`. Do not mix them inside one `Text` without checking line height.
- Font sizes stay within 12–36 and spacing stays on the 4 px scale.

## Target files

Follow `docs/ARCHITECTURE.md`:

- **Route/screen view:** `mobile/src/pages/<feature>/<Screen>Page.tsx`. Views render JSX only and call view-model callbacks.
- **Feature components:** `mobile/src/components/<feature>/` for UI that belongs to one feature (for example `components/course/LevelNode.tsx`).
- **View models:** `mobile/src/viewmodels/<feature>/`. Hold state and callbacks. No JSX.
- **Pure rules:** `mobile/src/models/`. Lesson, progression, and validation rules belong here, not in views.
- **Shared components:** `mobile/src/shared/components/` only when the component is feature-agnostic (buttons, progress header, footer, logo).
- **Routes:** wire new screens in `mobile/src/app/AppNavigator.tsx` and connect transitions in `mobile/src/viewmodels/app/useAppViewModel.ts`.
- **Theme:** read tokens from `mobile/src/shared/theme/tokens.ts` through `mobile/src/shared/theme/ThemeProvider.tsx`. Never add raw hex to a screen.

Do not edit `portal/**` as part of mobile implementation, and do not edit the portal frame to match a mobile quirk. If the portal and the mobile design disagree, record the difference in the handoff and resolve it in the request.

## Checklist

Copy this list into the implementation PR and tick each item from the handoff's **Before mobile implementation** section:

- [ ] **Target feature:** the feature folder and files under `mobile/src/pages`, `components`, `viewmodels`, and `models` are confirmed.
- [ ] **Route entry and back:** the entry point from the previous screen and the back/exit route (matching the flow edges in the handoff) are wired in `AppNavigator.tsx` and `useAppViewModel.ts`.
- [ ] **Data source:** the screen is static, or its API contract (endpoint, request/response shape, `@loq/contracts` types) is confirmed. Sample data in the portal must be replaced with real data or a clearly labeled fixture.
- [ ] **Copy and assets:** final Arabic, Urdu, and English copy is confirmed, and icons and images come from the mapping above (no emoji).
- [ ] **RTL and Arabic line height:** the screen lays out right-to-left, Latin runs are LTR, and Arabic text uses `arabicLineHeight`.
- [ ] **Focus, accessibility, and touch targets:** every control has an accessibility label and role, is at least 44 × 44 pt, and shows a visible focus/selected state.
- [ ] **States:** loading, empty, and error states are implemented, not just the happy path.
- [ ] **Theme:** light and dark modes both read from theme tokens; no raw hex in the screen.
- [ ] **Hotspots:** every hotspot in the handoff has a matching tappable control that performs the flow edge transition (or is documented as intentionally non-navigating).
- [ ] **Mobile checks:** run `npm run typecheck:mobile`, `npm run lint`, and `npm run test:mobile` after implementation and fix failures before reporting the screen done.

## Acceptance

A screen is ready for review when the mobile version matches the portal frame in layout and copy, every checklist item is ticked, and the mobile checks pass. Link the handoff file in the PR description.

---
name: LOQ
description: A premium, trustworthy Islamic educational app system built on Prussian Blue with warm Orange rewards, supporting English, Urdu and Arabic.
colors:
  primary:
    DEFAULT: '#14213D'
    foreground: '#FFFFFF'
  accent:
    DEFAULT: '#FCA311'
    foreground: '#14213D'
  background: '#FFFFFF'
  foreground: '#14213D'
  muted:
    DEFAULT: '#E5E5E5'
    foreground: '#737373'
  border: '#E5E5E5'
  ring: '#14213D'
  neutral:
    '500': '#737373'
    '700': '#404040'
  black: '#000000'
typography:
  fontFamily:
    sans: 'Inter, sans-serif'
    arabic: 'Noto Naskh Arabic, serif'
    arabicLabel: 'Noto Sans Arabic, sans-serif'
  fontSize:
    '12': '12px'
    '13': '13px'
    '14': '14px'
    '15': '15px'
    '16': '16px'
    '18': '18px'
    '20': '20px'
    '22': '22px'
    '24': '24px'
    '26': '26px'
    '28': '28px'
    '32': '32px'
    '36': '36px'
  fontWeight:
    normal: '400'
    semibold: '600'
    bold: '700'
  lineHeight:
    body: '1.5'
    arabic: '1.9'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '5': '20px'
  '6': '24px'
  '8': '32px'
  '10': '40px'
  '12': '48px'
rounded:
  sm: '8px'
  DEFAULT: '12px'
  lg: '16px'
  xl: '24px'
  full: '9999px'
shadows:
  sm: '0 1px 3px rgba(20,33,61,0.08)'
  md: '0 4px 12px rgba(20,33,61,0.12)'
---

# LOQ Design System

## Principles

Trust, academic credibility, motivation, and clarity. The experience should feel premium and warm, never childish. Prussian Blue carries the brand; Orange is used sparingly for CTAs, rewards, and highlights.

## Color & Theming

Primary Prussian Blue `#14213D`, accent Orange `#FCA311`, neutrals White, Alabaster Grey `#E5E5E5`, and Black. Headings are Prussian Blue; body copy is Prussian Blue or Black; secondary text is Neutral 700; muted labels are Neutral 500.

Neutral 500 (`#737373`) and Neutral 700 (`#404040`) are estimated from the
source. The app now provides adaptive light and dark palettes through the shared
theme provider. The learning path uses a warm paper canvas in light mode and a
deep Prussian Blue canvas in dark mode; brand headers remain Prussian Blue in
both modes.

## Typography

- Inter for English.
- Noto Naskh Arabic for Urdu and Arabic content.
- Noto Sans Arabic for compact Arabic labels.
- Display: 32–36 Bold.
- H1: 26–28 Bold.
- H2: 22–24 Semibold.
- H3: 18–20 Semibold.
- Body: 14–18 Regular.
- Caption: 12–13 Regular.
- Button: 15–16 Semibold.
- Arabic and Urdu use generous line-height (`1.9`) to preserve shaping and ligatures.

## Spacing, Sizing & Density

An 8-point scale with a 4px half step. Comfortable density with clear grouping on white and neutral surfaces.

## Shape & Elevation

Varying radii: `8px` for inputs and chips, `12px` default, `16px` for selection and feature cards, `24px` for large cards. Soft, subtle shadows only.

Learning-path buttons use a flat, physical 3D disc: a solid circular face and a
same-diameter darker lower extrusion. There is no border, inner ring, pedestal
overhang, or ground-shadow ellipse. A clipped diagonal sheen supplies the only
surface highlight, and pressing moves the face down toward the base.

`LevelNode` implements the shared lesson-button construction for completed
(green with a clipped diagonal sheen), active (solid blue), and locked (stone)
states. No progress arcs or other decoration sit outside the 3D circle. Locked
nodes use a monochrome vector padlock so the icon cannot fall back to a colored
emoji.

## States & Interaction

Selection cards start white with an Alabaster border. A selected state receives an Orange border and subtle Orange tint. Focus uses a Prussian Blue outline. Rewards use XP, badges, and progress indicators.

## Motion

Reward animations use Orange and Prussian Blue and remain restrained. Specific durations were not established by the source.

## Responsive & Accessibility

High contrast is required: never use white text on Orange. Support RTL and mixed-direction text with correct Arabic shaping and diacritics. Breakpoints were not established by the source.

## Component Conventions

- Primary CTA: Orange background with Prussian Blue text.
- Secondary: Prussian Blue background with white text.
- Outlined and text buttons are also valid variants.
- Progress bar: Alabaster track with Orange fill.

## Content Guidance

Warm, encouraging, and respectful tone. Content is written in English, Urdu, and Arabic.

## Do's and Don'ts

- Do use Orange strategically.
- Don't use childish game styling.
- Don't use white text on Orange.

## Composition

Planned onboarding flow: Splash, Emotional Reward, Ustad Introduction, Questions, Personalized Plan, Gamification Intro, Reminder, Final Welcome. A horizontal progress bar sits at the top of each step.

## Gaps & Decisions

App name, Ustad mascot artwork, and Islamic motifs were not supplied, so no mascot component is built. Neutral grey hex values and radii values are estimates. Breakpoints and dark mode are unspecified.

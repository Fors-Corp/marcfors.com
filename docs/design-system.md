# Semantic Atlas — design system

The design system for marcfors.com. `DESIGN.md` at the repo root is the short
brief (world, do's and don'ts, machine-readable token front matter). This file is
the reference: every token, every component, the patterns they combine into, and
the rules the test suite enforces.

**Live style guide:** <https://fors-corp.github.io/marcfors.com/>. Built by
`npm run ds:site` from this file and the site's own CSS (every specimen is the
real class, in all five themes) and deployed to GitHub Pages by
`.github/workflows/design-system-pages.yml` when either changes on `main`.

**World:** night cartography. A dark chart surface, chart-blue routes and
actions, phosphor-green live signal, thin 1px survey lines, tonal panels instead
of heavy cards. Spectral for display, Manrope for everything else. The retired
signal-desk (ink / brass / cream paper) is the anti-reference.

---

## 1. Principles

1. **The atlas leads.** The interactive Wordkeep graph owns the first viewport.
   Chrome, cards and copy frame it; nothing sits on top of graph ink.
2. **Depth from tone, not shadow.** Panels are a translucent `--panel` over the
   chart with a 1px `--line`. Shadows are only for things that float (menus,
   tooltips, the Ask widget).
3. **Two signal colours, two meanings.** Chart blue (`--brass`) is *action and
   route*: links, buttons, focus, edges. Phosphor (`--signal`) is *live and
   good*: status pips, passing vitals, "live" badges. Don't swap them.
4. **Performance is a design constraint.** Lighthouse Performance 100 on desktop
   and mobile is a gate. Above-the-fold type uses system stacks until
   `FontEnhancer` swaps webfonts in; motion is transform-only and never fades
   content through opacity.
5. **Motion is opt-in.** Every animation lives inside
   `@media screen and (prefers-reduced-motion: no-preference)`. Reduced motion
   gets a settled atlas and no decorative loops.
6. **One value, one name.** If a value is on a scale, use the token. If it is
   not, it is either a deliberate exception (documented below) or debt.

---

## 2. Where tokens live

| Layer | File | How it's made |
|---|---|---|
| Colour roles × 5 themes | `src/lib/themePalettes.ts` | Source of truth (TypeScript) |
| Colour custom properties | `src/app/styles/tokens.css` | **Generated** by `npm run gen:tokens` (also at prebuild). Never edit. |
| Radius, spacing, type, line-height, layout, z-index, motion, elevation | `src/app/styles/scales.css` | Hand-written |
| Font stacks (`--serif`, `--mono`) | `src/app/globals.css` (`@layer base`) + `FontEnhancer` | System stacks first, webfonts swapped in after load |
| Fallback pages (404, global error) | `src/lib/fallbackSurface.ts` | Inline styles built from `THEME_PALETTES.dark` |
| Share card (Open Graph / Twitter) | `src/lib/og.tsx` | Inline styles built from `THEME_PALETTES.dark` |

Cascade layers: `@layer reset, tokens, base, components;`. Print, reduced-motion
and the `(pointer: coarse)` block are deliberately unlayered so they override
every component rule.

---

## 3. Tokens

### 3.1 Colour roles

Custom-property names are historical (from the desk era) and stay stable so
component CSS never has to change when a palette does. Read them by **role**.

| Property | Role | Use for | Dark (default) | Light |
|---|---|---|---|---|
| `--ink` | Canvas | Page background, opaque underlays, text on filled accent | `#070b14` | `#eef2f8` |
| `--bg2` | Canvas, raised | Top of the page gradient, HUD panel base | `#0a1020` | `#e2e8f2` |
| `--panel` | Surface | Cards, menus, chrome (translucent) | `rgba(13,21,40,.82)` | `rgba(255,255,255,.88)` |
| `--line` | Hairline | All 1px borders and rules | `rgba(217,226,242,.14)` | `rgba(10,16,32,.12)` |
| `--paper` | Text, primary | Body copy, headings, hover text | `#d9e2f2` | `#0a1020` |
| `--paper-dim` | Text, secondary | Supporting copy, inactive nav, chip labels | `#9db0cc` | `#2a3a55` |
| `--muted` | Text, tertiary | Dates, metadata | `#6e829e` | `#384a62` |
| `--brass` | **Accent / action** (chart blue) | Links, CTAs, focus ring, graph edges | `#4d7cff` | `#2f5de0` |
| `--brass-ink` | On-accent text | Label on a filled `--brass` surface | `#070b14` | `#f4f7ff` |
| `--signal` | **Live / success** (phosphor) | Status pips, live badges, good vitals, selection | `#7dffb3` | `#0a6b40` |
| `--danger` | Error / private / warm ask | Poor vitals, private badges, the support button | `#ff7a8a` | `#96281e` |
| `--spot` | Glow | Pointer spotlight, tap highlight | `rgba(77,124,255,.14)` | `rgba(47,93,224,.10)` |
| `--glow` | Glow | Page-top field wash | `rgba(125,255,179,.10)` | `rgba(47,93,224,.08)` |

Themes: `dark` (default), `light`, `green`, `blue`, `red`. They share every role;
only values change. `contrast.test.ts` checks text roles against the canvas for
every theme. Current ratios on `--ink` (AA is 4.5):

| Theme | paper | paper-dim | muted | brass | signal | danger | brass-ink on brass |
|---|---|---|---|---|---|---|---|
| dark | 15.1 | 8.9 | 5.0 | 5.3 | 15.8 | 7.9 | 5.3 |
| light | 16.9 | 10.2 | 8.0 | 5.0 | 5.9 | 7.1 | 5.2 |
| green | 16.3 | 10.5 | 6.0 | 15.1 | 16.0 | 8.4 | 15.2 |
| blue | 15.2 | 9.8 | 5.0 | 5.3 | 15.8 | 7.9 | 5.3 |
| red | 16.7 | 10.8 | 6.5 | 7.9 | 15.7 | 7.0 | 7.9 |

`--muted` and `--brass` sit closest to the line in dark, blue and light: don't
darken them, and don't put `--muted` text on a lighter panel.

**Tints:** derive them, don't add hex. `color-mix(in srgb, var(--brass) 12%, transparent)`
is the hover wash for outline buttons; 35–55% is the range for borders and rings.

### 3.2 Typography

| Role | Family | Size | Weight | Line height | Tracking | Example |
|---|---|---|---|---|---|---|
| Display (hero name) | System serif (Georgia stack, kept off webfonts for LCP) | `clamp(2.4rem, 6vw, 4.4rem)` | 600 | 0.95 | −0.02em | `.atlas-hero-title h1` |
| Tagline | System serif | `clamp(20px, 3vw, 28px)` | 400 | — | — | `.tagline` (homepage LCP) |
| Section title | `--serif` (Spectral) | `--t-base` 15px | 500 | — | 0.18em, UPPERCASE, `--brass` | `h2`, `.subhead` |
| Card title | `--serif` | `--t-2xl` 26px | 500 | — | — | `.card h3` |
| Lede | `--mono` (Manrope) | `--t-lg` 19px | 400 | `--lh-relaxed` 1.7 | — | `.lede` |
| Body | `--mono` | `--t-base` 15px | 400 | `--lh-normal` 1.55 | — | Paragraphs |
| UI label | `--mono` | `--t-sm` 12px | 500 | `--lh-snug` | 0.12–0.14em, UPPERCASE | Nav, CTA, back link |
| Micro label | `--mono` | `--t-xs` 11px | 500 | `--lh-snug` | 0.08–0.1em, UPPERCASE | Chips, HUD pill, lang code |

| Token | px | Role |
|---|---|---|
| `--t-xs` | 11 | Badges, chips, legend, skill labels. **Floor for functional text.** |
| `--t-sm` | 12 | Nav, kickers, path labels, CTA labels, meta |
| `--t-ui` | 13 | Tooltips, footer, meta row, proof line, button arrows |
| `--t-body-sm` | 14 | Open-to-work line, control lists |
| `--t-base` | 15 | Body, `h2` |
| `--t-md` | 16 | Proof metric |
| `--t-read` | 17 | Long-form reading: job blurbs, case-study lists |
| `--t-lg` | 19 | Lede |
| `--t-title` | 20 | Lab list titles |
| `--t-xl` | 22 | Org names, hero email |
| `--t-heading` | 24 | Activity heading |
| `--t-2xl` | 26 | Card titles |
| `--t-3xl` | 36 | Headline |
| `--t-4xl` | 40 | `h1` on narrow screens |

Line heights: `--lh-tight` 1.15, `--lh-snug` 1.35, `--lh-normal` 1.55,
`--lh-relaxed` 1.7. Taglines are at least 1.3.

Every fixed `font-size` outside the atlas uses a step (`designSystem.test.ts`).
The only px literals left are atlas legend/readout/snapshot labels (owned by the
atlas work) and the print CV heading.

Rules:
- `--mono` is Manrope (the name is historical). There is no monospace face.
- Root `font-size` is 15px, so `1rem` = 15px. Prefer `--t-*` over rem.
- Fields go to 16px on coarse pointers to stop iOS zoom.
- Fluid display sizes stay inline with `clamp()`; they are not on the scale.
- **Uppercase is for short labels only** (nav, kickers, buttons, chips, badges,
  tooltip titles). Anything that reads as a sentence stays in sentence case:
  `.seeking`, `.meta-row`, `.proof-line`, `.atlas-pending`, `.atlas-count`,
  `footer` (Impeccable audit, enforced by `designQuality.test.ts` with #166).

### 3.3 Spacing

4px base: `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 20 ·
`--s-6` 24 · `--s-8` 32 · `--s-10` 40 · `--s-12` 48 · `--s-16` 64 · `--s-20` 80.

| Context | Token |
|---|---|
| Icon ↔ label gap | `--s-2` |
| Chip / pill padding | `--s-1` × 10px, `--s-2` × `--s-3` |
| Card padding | `--s-5` |
| Grid gap between cards | `--s-4` |
| Section vertical rhythm | `--s-12` |
| Page bottom padding | `--s-20` |

Known off-scale values (10, 14, 18, 22, 28px) are legacy rhythm. They are
counted, and the count may only go down (see §7).

### 3.4 Radius

`--r-none` 0 (full-bleed atlas stage) · `--r-2xs` 4 (tiny badges) · `--r-xs` 6
(skip link, HUD pill) · `--r-sm` 10 (tooltips, inputs) · `--r-md` 14 (cards,
header, menus) · `--r-lg` 18 (legend tiles, embedded atlas) · `--r-pill` 999
(buttons, chips, nav triggers). `50%` is allowed for dots only.

### 3.5 Elevation

| Token | Use |
|---|---|
| *(none)* — `--panel` + 1px `--line` | Default for every resting surface |
| `--elev-menu` | Theme / language menu panels |
| `--elev-popover` | Vital tooltips |
| `--elev-float` | The floating Ask widget |

**No coloured glows** (Impeccable audit). Emphasis comes from fill and border,
not light: no blurred `--brass` / `--signal` / `--danger` box-shadows on
buttons, the support pill, highlighted chips, live dots or the reading rail.
The card hover light is a 6% `--brass` radial at the pointer, nothing stronger;
there is no pointer-following page spotlight, and the backdrop is a neutral
`--line` graticule. Enforced by `designQuality.test.ts`, which lands with the
Impeccable PR (#166); until that merges the live site still has the old glows.

### 3.6 Motion

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 120ms | Press feedback (`translate: 0 1px`) |
| `--dur-fast` | 160ms | Small hovers: samples, legend tiles |
| `--dur-base` | 200ms | Colour / border / shadow hovers |
| `--dur-slow` | 250ms | Larger state changes |
| `--ease-standard` | `ease` | Everything interactive |
| `--ease-out-expo` | `cubic-bezier(0.16,1,0.3,1)` | Entrances |

Entrances and loops (hero `focus-in`, Ask `ask-rise`, CTA border orbit) only run inside the reduced-motion opt-in block and never animate
`opacity` (contrast checks must see final colours, and LCP must paint on frame 1).

### 3.7 Layering

| Token | Value | Who |
|---|---|---|
| `--z-backdrop` | 0 | Grid, field wash, pointer spotlight |
| `--z-base` | 1 | Page content (`.wrap`) |
| `--z-raised` | 2 | Hero identity card above the atlas canvas |
| `--z-tip` | 8 | Tooltips |
| `--z-header` | 11 | Sticky header |
| `--z-rail` | 12 | Reading-progress rail |
| `--z-skip` | 20 | Skip link |
| `--z-menu` | 40 | Open theme / language menus |
| `--z-fab` | 60 | Ask widget |

### 3.8 Layout

`--container` 1100px max content width. Usable at 320px. Breakpoints in use:
480, 640, 720 (legend → 2 columns, hero stacks under the graph), 900px.
Every stand-alone interactive target is at least 44×44px.

---

## 4. Components

### Button — `.cta`

Primary action. Pill, uppercase UI-label type, chart-blue fill.

| Variant | Class | Use when |
|---|---|---|
| Primary | `.cta` | The one main action in a region (Hire, open case study) |
| Ghost | `.cta.ghost` | Secondary actions next to a primary |

| State | Visual |
|---|---|
| Default | `--brass` fill, `--brass-ink` label, inner highlight + soft accent drop |
| Hover | `brightness(1.08)`, deeper accent drop. Ghost: 12% accent wash, `--paper` label |
| Active | `translate: 0 1px`, no shadow |
| Focus | 2px `--brass` outline, 3px offset (global `:focus-visible`) |
| Motion opt-in | Hero primary gets the conic border orbit |

Height ≥ 44px; padding `10px 18px`; `--r-pill`. Add `ButtonArrow` for
directional links. Don't put two primaries side by side.

```tsx
<div className="cta-row">
  <a className="cta" href="#contact">Hire me <ButtonArrow /></a>
  <a className="cta ghost" href="/marc-fors-cv.pdf">CV</a>
</div>
```

### Nav hire — `.nav .nav-hire`

Header Hire link. Outline only (never filled, so it can't compete with the hero
CTA), `--r-pill`, 44px tall. Hover: 12% accent wash. Hire never leaves the
header.

### Support — `.nav .nav-support`

The tip link. The only warm fill in the nav (`--danger` fill, `--ink` label,
heart icon) so it reads as its own ask, not as navigation.

### HUD pill — `.hud-pill`

Small outlined status tag in the atlas HUD. `--r-xs`, 70% accent border, micro
label. Informational, not clickable.

### Chrome menu — `.chrome-menu` (`<details>`)

Theme and language pickers. Trigger is a 44px pill on `--panel`; panel is a
`--r-md` grid with `--elev-menu`, anchored right (language: left), clamped to
the viewport on phones. Open: accent border + inner ring. Keyboard: native
`<details>` — Enter/Space toggles, Tab moves through options.

### Back link — `.back-link`

Case-study way back. Outline pill, `--paper-dim` → `--paper` with accent border
on hover. Arrow rotated 180°.

### Card — `.card`, `.project-card`, `.path-card`, `.vitals-card`

Tonal panel: `--panel`, 1px `--line`, `--r-md`, `--s-5` padding, grid with 10px
gap. `.project-card` fixes the row order: status → title → blurb → chips →
actions, with chips absorbing slack so actions align across a row. Optional
pointer spotlight wash. No resting shadow.

### Chip — `.chip`

Technology tag. Pill, 32px min height, micro label, `--paper-dim`. Optional
16px technology icon. `.chip.hit` (matches the current filter/answer) turns
`--signal`.

### Badge — `.badge`

`--t-xs` (11px floor) tracked uppercase label, no box. `--signal` by default;
`.badge.live` adds a static 7px phosphor dot (no pulse); `.badge.private` is
`--danger`. Badges are not buttons.

### Tooltip — `.vital-tip` + `.tip`

Explains a web-vital. Trigger is a 44px button with `cursor: help`. Tip is an
opaque `--r-sm` popover (panel over an `--ink` underlay, so the card never
shows through) with `--elev-popover`, `--z-tip`. Shows on hover **and**
`:focus-visible`.

### Meter — `.meter`

One vitals row: label left, value right, 1px rule below, tabular numbers.
Value colour follows the rating: `.good` `--signal`, `.needs-improvement`
`--brass`, `.poor` `--danger`.

### Legend strip — `.atlas-legend-strip`

The four doors under the hero (Work / Signal / Proof / Hire). Four columns
(two under 720px), `--r-lg` tiles with a faint accent gradient, 52px min height,
20px icon in `--brass`.

### Signal rail — `.signal-rail`

3px reading-progress line on the left edge, gradient chart → phosphor with a
phosphor glow. The page's only scroll indicator (native scrollbar is hidden).

### Skeleton — `.skeleton-block`

Placeholder for deferred islands. Same footprint as the final content so it
causes no layout shift.

### Ask widget — `.ask-fab` / `.ask-shell`

Floating chat. Loaded with its own CSS after first paint. `--z-fab`,
`--elev-float`, follows `visualViewport` so the sheet clears the soft keyboard.

### WordAtlas / AtlasSnapshot

Canvas force graph (hero and case-study embed). Reads colours from the live
custom properties and re-reads them on theme change. The server-rendered SVG
snapshot uses the same positions, colours and label rules so the swap doesn't
jump.

### BrandMark

Three linked nodes (a constellation) in phosphor + chart blue. Marc's personal
mark; never replace it with the Fors monogram.

### Fors monogram — `ForsMonogram`, `.project-mark`

The Fors Corp mark before the Fors Corp project title. See §9.

---

## 5. Patterns

- **Section:** `.section` — `--s-12` vertical padding, top `--line` rule,
  `content-visibility: auto`. Title is an `h2`: tracked uppercase Spectral in
  chart blue — a map label, not a headline.
- **Card grid:** `.grid-cards` — `auto-fill, minmax(min(100%, 280px), 1fr)`,
  `--s-4` gap.
- **CTA row:** `.cta-row` — wrap, `--s-3` gap, one primary first.
- **Theming:** `data-theme` on `<html>` (set before paint by an inline script).
  Components only ever read role properties.
- **Fallback surfaces:** pages outside the root layout (404, global error) and
  generated images use `fallbackSurface` / `THEME_PALETTES.dark` — never their
  own hex.
- **Print:** unlayered `@media print` block flattens to black on white.
- **Touch:** `(pointer: coarse)` lifts fields to 16px and stand-alone links to
  44px.

---

## 6. Accessibility rules

- Focus: 2px `--brass` outline, 3px offset, on `:focus-visible` everywhere.
- Targets: 44×44px minimum for anything stand-alone.
- Contrast: every text role ≥ 4.5:1 against `--ink` and `--bg2` (and panels
  composited over them) in every theme (tested in `contrast.test.ts`).
- Scroll padding keeps focus clear of the sticky header and the Ask launcher
  (WCAG 2.4.11).
- Hover-only information also appears on focus (tooltips).
- Reduced motion: no loops, no entrances, settled atlas.

---

## 7. Enforcement

`src/lib/__tests__/designTokens.test.ts` fails the suite when:

- a scale in §3 loses or renames a step, or the z-index ladder stops increasing;
- a `z-index` is not a `--z-*` token;
- a `font-size` or a padding / margin / gap re-types a scale step as a px literal;
- the count of off-scale px literals goes **up** (baseline: 4 font sizes, 93
  spacing lengths — lower the baseline when you remove some);
- a `transition` uses a literal duration;
- a `box-shadow` carries a raw hex / rgba colour (put it in an `--elev-*` token);
- a retired desk colour (`#efe6d2`, `#d4b07a`, `#c9bba0`, `#7dcf9a`) appears in source.

`designSystem.test.ts` fails when a fixed `font-size` outside the atlas skips
the type scale, the scale drops below 11px or stops ascending, or a scale token
is missing from this file. `designSystemSite.test.ts` checks the GitHub Pages
build (real stylesheets, one `h1`, first-party links only).

Also: `radius.test.ts` (radius tokens), `motion.test.ts` (motion opt-in, no
opacity fades), `tokens.test.ts` (generated tokens.css is current),
`contrast.test.ts` / `theme.test.ts` (palette contrast).

---

## 8. Audit — 2026-12-02 (token migration)

| Category | Before | After |
|---|---|---|
| `z-index` on the ladder | 0 / 11 (ladder defined, unused) | 11 / 11 |
| Type scale in use | 0 font-sizes on `--t-*` | 39 |
| Spacing scale in use | 7 | 120 |
| Transitions on duration tokens | 0 | 38 (one 180ms snapped to 160ms) |
| Floating shadows tokenized | 0 | 3 |
| Retired desk colours in 404 / error / share card | 4 hex, 3 files | 0 |
| `DESIGN.md` button spec | Said `--r-sm`, 12px padding | Matches code: `--r-pill`, 10px 18px |

**Score: 64 → 86 / 100.** Every change except the 180→160ms transition is a
like-for-like substitution with no visual difference. The 404, global-error page
and Open Graph / Twitter cards change colour: they now use the atlas palette
instead of the old cream and brass.

Verified by diffing computed styles (font-size, spacing, z-index, transitions,
shadows, radius, colour) for 6,504 elements across `/`, `/es` and
`/work/wordkeep`, dark and light themes, at 1280px and 375px, before and after
the migration: zero differences.

### Next priorities

1. **Move the atlas styles onto tokens** once the atlas load work settles
   (legend, readout and snapshot label sizes; the 9.5px snapshot labels are
   below the floor).
2. **Fold the legacy 10 / 14 / 18 / 28px rhythm onto the scale.** 93 off-scale
   spacing lengths remain. Each snap is a small visual change, so do it a
   component at a time with screenshots, and lower the test baseline as you go.
3. **Give the warm accent its own role.** `.nav-support` uses `--danger` as "the
   warm colour". Add a `--warm` (or `--support`) role to `ThemePalette` so the
   error colour can change without moving the tip button.
4. **Derive the theme swatches.** `.theme-dot-*` hard-codes five hex values; red
   (`#be123c`) matches no palette value. Generate them into `tokens.css`.
5. **Put rem font sizes on the scale.** About 20 `font-size` values use rem/em
   (0.78rem, 0.92rem…) — tokenize or document them.
6. **Rename the historical properties** (`--brass` → `--accent`, `--signal`
   stays, `--mono` → `--sans`) behind aliases, in one breaking-free PR.

---

## 9. Fors Corp brand

Fors Corp, Marc's company, has its own system:
[Fors Design System](https://github.com/Fors-Corp/fors-design-system) (Rapids
Teal `#16c7b0`, Spark Amber `#ff8a3d`, Inter + Space Grotesk, Radix
components). The portfolio is a sibling, not a consumer. It keeps the Semantic
Atlas palette and system font stacks, and does not install the package
(Tailwind utilities, Google Fonts and client components would cost the
Lighthouse gate and break the no-Tailwind rule).

What the portfolio takes from Fors:

- **The monogram.** `src/components/ForsMonogram.tsx` redraws
  `assets/brand/svg/fors_monogram.svg` with the same geometry and without its
  embedded metadata. The ink strokes use `currentColor` (`--paper` on a card)
  and the brand-blue tick (`#2D5BFF`) maps to `--brass`, so it follows every
  theme. It is decorative (`aria-hidden`); the heading beside it names the
  company. Projects opt in with `mark: "fors"` in `src/data/projects.ts`.
- **Usage.** Only where Fors Corp itself is represented, at heading size
  (about 1em), before the name, with at least 0.3em clear space. Never recolour
  the tick to teal or amber, never stretch it, never use it as Marc's personal
  mark.
- **Teal and amber stay out** of the portfolio. They belong to Fors product UI.

Token mapping, for moving a component between the two systems:

| Portfolio | Fors Design System | Note |
|---|---|---|
| `--ink` | `--fors-ink-bg` | Both near-black, dark-first |
| `--panel` | `--fors-ink-surface` | Portfolio panels are translucent |
| `--line` | `--fors-ink-border` | |
| `--paper` / `--paper-dim` / `--muted` | `--fors-fg` / `--fors-fg-secondary` / `--fors-fg-muted` | Same three-step text ramp |
| `--brass` / `--brass-ink` | `--fors-accent` / `--fors-accent-fg` | Chart blue vs Rapids Teal: the main difference |
| `--signal` | `--fors-success` | Live / good status |
| `--danger` | `--fors-danger` | |
| `--serif` / `--mono` | `--fors-font-heading` / `--fors-font-sans` | |
| `--r-xs` · `--r-sm` · `--r-md` | `--fors-radius-md` · `--fors-radius-lg` · `--fors-radius-xl` | Portfolio radii run a step rounder |

Both systems hold the same floor: WCAG AA contrast for every text token, tested
in code.

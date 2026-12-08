---
name: Photo Gen
description: Client-side photographic matte framing, EXIF metadata typesetting, and panorama carousel studio in a Swiss Kunsthalle Gallery visual world.
colors:
  accent: "#2a6b66"
  accent-hover: "#215753"
  accent-ink: "#1e544f"
  accent-tint: "#e4efed"
  accent-border: "#9ec4bf"
  accent-contrast: "#ffffff"
  amber-bg: "#fbf0e2"
  amber-border: "#e5c49a"
  amber-text: "#8a4b0c"
  danger-bg: "#fceeea"
  danger-border: "#e6b8b1"
  danger-text: "#9e2a22"
  bg-shell: "#efede7"
  bg-stage: "#f6f5f1"
  bg-panel: "#f2f0ea"
  bg-surface: "#ffffff"
  bg-subtle: "#e7e4dc"
  bg-hover: "#e2dfd5"
  border-subtle: "#dfdcd2"
  border-strong: "#c6c2b5"
  text-primary: "#181917"
  text-secondary: "#4e504a"
  text-muted: "#5e6059"
typography:
  headline:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "14.5px"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "11.5px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  matte-serif:
    fontFamily: "Instrument Serif, serif"
    fontWeight: 400
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  stage: "28px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-contrast}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  button-secondary-hover:
    backgroundColor: "{colors.bg-stage}"
  button-export:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-contrast}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
    width: "100%"
  workspace-tab:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    rounded: "5px"
    padding: "5px 12px"
  workspace-tab-active:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.accent-ink}"
  pill-btn:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    rounded: "5px"
    padding: "5px 8px"
  pill-btn-active:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.accent-ink}"
  preset-card:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "9px 11px"
  preset-card-active:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.accent-ink}"
  meta-chip:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.pill}"
    padding: "4px 9px"
  meta-chip-active:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.accent-ink}"
  input-field:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
    padding: "6px 9px"
    width: "100%"
  dropzone-hero:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    padding: "48px 36px"
---

# Design System: Photo Gen

## Overview

**Creative North Star: "Swiss Kunsthalle Gallery"**

Photo Gen behaves like a contemporary Swiss exhibition wall and archival print plinth: warm mineral-chalk grounds, crisp 1px limestone hairlines, and deep charcoal ink create a color-neutral, warmly tactile environment where edited Source Photos and their Mattes command full visual authority. Controls sit cleanly in architectural rails divided by hairlines rather than floating dark-mode cards, letting photographers judge white balance, borders, and typography accurately at a glance.

A single disciplined mineral-teal accent provides quiet wayfinding across active workspace tabs, selected framing pills, focus rings, and the primary Export action—honoring the product commitment to stay clean, minimal, and color-restrained so UI chrome never competes with the photograph.

**Key Characteristics:**
- Warm gallery-chalk stage with subtle center illumination and limestone-neutral surrounding rails.
- 1px hairline architecture replacing heavy boxes or stacked drop shadows across the header, Batch strip, and inspector.
- Single mineral-teal accent (`accent`) paired with deep ink (`accent-ink`) and mist wash (`accent-tint`) for crisp state legibility.
- Paired Inter UI typography and tabular JetBrains Mono technical specs, with self-hosted Instrument Serif reserved for Classic Frame Matte rendering.
- Deep ambient plinth elevation reserved for the framed Matte artwork on stage, keeping all surrounding controls flat and subordinate.

## Colors

The palette is built on warm archival limestone neutrals anchored by a single mineral-teal primary accent and two restrained semantic status pairs (warm ochre for override/missing-EXIF notices and archival crimson for errors and destructive actions). *(Note: the direction brief drafted slightly warmer/lighter hexes before implementation; the frontmatter tokens record the exact contrast-tuned values shipped in `src/index.css`.)*

### Primary
- **Mineral Teal** (`accent`): Primary action fill for the main Export button and hero photo-picker button, active Batch thumbnail border, slider thumb border, range focus outline, drag-over frame border, Panorama indicator dot, and Export progress fill.
- **Deep Mineral Teal** (`accent-hover`): Hover state fill for primary action buttons.
- **Mineral Teal Ink** (`accent-ink`): High-contrast foreground text and icon tone on white or tinted surfaces—used on active workspace tabs, active segmented pills, selected Layout Preset titles and checkmarks, active Metadata Block chips, privacy pills, Panorama drag hints, and inline accent actions.
- **Mineral Mist** (`accent-tint`): Subtle cool-mineral wash behind selected Layout Preset cards, active Metadata Block toggle chips, privacy/hint pills, inline accent hover states, and text selection.
- **Muted Teal Hairline** (`accent-border`): 1px border framing `accent-tint` surfaces (selected Layout Presets, active Metadata Block chips, privacy pills, Panorama drag hints, and workspace drop pills).
- **Pure Contrast White** (`accent-contrast`): Text and icon color placed on solid `accent` primary buttons.

### Semantic Status
- **Warm Parchment Ochre** (`amber-bg`, `amber-border`, `amber-text`): Dedicated non-alarm notice palette for `No EXIF` thumbnail badges and `Edited` override badges when Source Photo metadata has been modified from embedded EXIF.
- **Gallery Terracotta & Archival Crimson** (`danger-bg`, `danger-border`, `danger-text`): Reserved strictly for the top dismissible error banner, custom preset delete hover states, and Batch thumbnail remove button hover fills.

### Neutral
- **Warm Limestone Shell** (`bg-shell`): Root document backdrop uniting the outer shell.
- **Gallery Chalk Stage** (`bg-stage`): Primary workspace stage ground (centering a radial wash from `#faf9f6` at `50% 42%` into `bg-stage` at `72%`), pinned Export footer background, and secondary button hover ground.
- **Gallery Plinth Panel** (`bg-panel`): Matte architectural backdrop for the top header bar, bottom Batch strip, and right inspector sidebar.
- **Archival White Surface** (`bg-surface`): Crisp top plane for the hero DropZone card, active segmented tabs/pills, unselected Layout Preset cards, inputs, selects, secondary buttons, and floating stage pills.
- **Recessed Stone Track** (`bg-subtle`): Recessed background for segmented switcher tracks, range slider tracks, progress tracks, and `EXIF` source badges.
- **Muted Stone Hover** (`bg-hover`): Defined subtle interactive hover neutral token.
- **Limestone Hairline** (`border-subtle`): Primary 1px structural divider separating shell regions, inspector sections, and resting cards, inputs, and buttons.
- **Reinforced Stone Hairline** (`border-strong`): Interactive hover border on cards, inputs, and secondary buttons, plus the logo mark frame, DropZone crop-mark corners, scrollbar thumb, and decoding toast border.
- **Deep Charcoal Ink** (`text-primary`): Primary headings, active filenames, input values, and the inner miniature frame of the Photo Gen logo mark.
- **Graphite Ink** (`text-secondary`): Control labels, inactive tab/pill labels, stage toolbar specs, toggle labels, and DropZone body copy.
- **Stone Gray Ink** (`text-muted`): Helper notes, placeholders, inline privacy labels, mono readouts, inactive metadata chips, and preset descriptions.

*(Note: Built-in Matte canvas color swatches in `src/lib/presets.ts`—Pure White `#FFFFFF`, Warm Paper `#F6F4EF`, Soft Gray `#EAEAEA`, Charcoal `#1B1B1D`, and Obsidian `#0D0D0F`—belong to the photographic Matte artwork output rather than the Studio UI palette.)*

### Named Rules
**The One Accent Rule.** Mineral Teal (`accent` / `accent-ink`) is the sole chromatic brand signal across the UI; never introduce secondary brand hues or decorative gradients in chrome.

**The Color-Neutral Stage Rule.** Keep stage and rail surfaces warm-neutral (`bg-stage`, `bg-panel`, `bg-shell`) and reserve pure white (`bg-surface`) for active planes and inputs so edited Source Photos never suffer color cast from surrounding UI.

## Typography

**Display / UI Font:** Inter (weights `400`, `500`, `600`, self-hosted via `@fontsource/inter`, with system sans fallbacks)
**Mono / Technical Font:** JetBrains Mono (weights `400`, `500`, self-hosted via `@fontsource/jetbrains-mono`, with monospace fallbacks)
**Rendered Matte Serif Font:** Instrument Serif (weight `400`, self-hosted via `@fontsource/instrument-serif`, reserved exclusively for the `Classic Frame` / `Instrument Serif` option inside Canvas-rendered Matte Metadata Blocks)

**Character:** Precision Swiss grotesk hierarchy in Inter for calm, scannable studio controls paired with tabular JetBrains Mono readouts (`tabular-nums`) for pixel dimensions, zoom percentages, border thickness, and EXIF badges—evoking gallery wall labels and archival contact sheets.

### Hierarchy
- **Headline** (`600`, `18px`, `1.45` line-height, `-0.02em` tracking): Empty-state DropZone hero title (`Drop your edited photos here` / `Decoding Source Photos`).
- **Title** (`600`, `14.5px` header brand mark / `12.5px` inspector section headings, `-0.02em` to `-0.01em` tracking): Top bar `Photo Gen` wordmark and right-rail section titles (`Layout Presets`, `Matte & Framing`, `Panorama Split`, `Typography & Polish`, `Metadata Block`, `Export`).
- **Body** (`400`, `13px`, `1.45` line-height): Root UI baseline and DropZone descriptive copy (`max-width: 360px`).
- **Label** (`500`, `11.5px`–`12px`, `1.45` line-height): Inspector control labels (`11.5px`), form inputs and compact buttons (`12px`), and workspace tabs (`12px`, `600` when active).
- **Mono / Spec** (`400`–`500`, `9.5px`–`12px`, `font-variant-numeric: tabular-nums`): Stage wall-label spec readout (`11px`), zoom toggle (`11px`), slider/hex value readouts (`11px`), custom preset summary (`10.5px`), Panorama slide badges (`10px`), and EXIF/Override badges (`9.5px`).
- **Matte Serif** (`400`, dynamic Canvas scale): Self-hosted `Instrument Serif` rendered directly onto the exported HTML5 Canvas when the user selects `Classic Frame` or `Instrument Serif` for their Matte Metadata Block.

### Named Rules
**The Tabular Spec Rule.** Every numeric dimension, percentage, hex value, slide counter, and export progress readout uses `JetBrains Mono` with `tabular-nums` so live slider adjustments never jitter horizontally.

**The Chrome-vs-Artwork Type Rule.** Studio chrome uses only `Inter` and `JetBrains Mono`; `Instrument Serif` appears strictly inside the rendered Matte Metadata Block artwork so UI controls remain crisp and utilitarian.

## Layout

The desktop workspace uses a locked `100dvh` full-bleed split shell (`overflow: hidden`) composed of a fixed-minimum `52px` top header (`.studio-header`, `8px 20px` padding), a flexible central preview stage (`.studio-workspace`, `flex: 1`) paired with an optional bottom Batch strip (`.batch-strip`, `9px 20px 12px` padding), and a `356px` fixed-width right inspector sidebar (`.studio-sidebar`).

Inside the inspector, `.sidebar-scroll` holds vertically stacked `.inspector-section` blocks (`16px 18px` padding, `12px` internal gap) separated solely by `1px solid` `border-subtle` hairlines, while the Export section (`.inspector-section-export`, `13px 18px` padding, `10px` gap) stays pinned at the bottom on a lighter `bg-stage` shelf. On viewports `<= 960px`, `.studio-app` unlocks vertical scrolling (`height: auto`), `.studio-privacy-tag` hides, `.workspace-switcher` wraps to full width beneath the header row, `.studio-body` stacks vertically with `.studio-workspace` (`min-height: 54vh`) above a full-width `.studio-sidebar`, and stage padding tightens from `24px 28px` to `16px`.

### Named Rules
**The Hairline Rail Rule.** Inspector sections and workspace regions are divided by continuous `1px` `border-subtle` hairlines rather than nested card boxes with gaps and shadows.

## Elevation & Depth

This system is **flat-by-default for all chrome** and **plinth-lifted exclusively for the photographed Matte**. Navigation rails, inspector sections, preset cards, inputs, and the empty-state DropZone hero rest flush (`box-shadow: none`) using tonal ground steps (`bg-shell` -> `bg-panel` -> `bg-stage` -> `bg-surface`) and 1px hairlines. Depth is reserved for the live Matte preview on stage and transient floating overlays.

### Shadow Vocabulary
- **Stage Matte Plinth** (`0 20px 44px -12px rgba(24, 25, 23, 0.16), 0 4px 12px -2px rgba(24, 25, 23, 0.08), 0 0 0 1px rgba(24, 25, 23, 0.06)`): Applied exclusively to `.preview-canvas-frame` so the framed Matte lifts off the gallery-chalk wall like a physical mounted print.
- **Floating Pill / Toast** (`0 10px 26px -6px rgba(24, 25, 23, 0.14), 0 2px 6px rgba(24, 25, 23, 0.06)`): Applied to transient stage overlays (`.workspace-drop-pill` and `.preview-decoding-toast`).
- **Active Segment Lift** (`0 1px 2px rgba(24, 25, 23, 0.08)`): Subtle micro-lift separating the active `.workspace-tab` or `.pill-btn` from its recessed `bg-subtle` track.
- **Micro Control Anchors**: Small tactile shadows on `.panorama-slide-badge` (`0 2px 6px rgba(24, 25, 23, 0.14)`), `.batch-thumb-remove` (`0 1px 3px rgba(24, 25, 23, 0.15)`), `.studio-range` thumb (`0 1px 3px rgba(24, 25, 23, 0.2)`), and active color swatch ring (`0 0 0 2px var(--bg-panel), 0 0 0 4px var(--accent)`).

### Named Rules
**The Single-Subject Elevation Rule.** Only the mounted Matte preview on stage receives deep plinth shadow (`Stage Matte Plinth`); UI panels and cards never compete with the artwork using heavy shadows.

## Shapes

Form language pairs **clean architectural rectangles** with **precise circular/pill wayfinding** and **viewfinder crop marks**:
- **Architectural Planes (`6px`–`12px` radius):** Inputs and zoom buttons use `6px` (`rounded.sm`); primary/secondary buttons, segmented tracks, and preset cards use `8px` (`rounded.md`); the empty-state DropZone hero and stage drop overlay use `12px` (`rounded.lg`). Inner segmented tabs/buttons nest tightly at `5px` radius inside `8px` tracks with `3px` padding.
- **Viewfinder Crop Marks:** The empty-state DropZone hero frames its interior with four `12px × 12px` L-shaped `1.5px` corner brackets (`border-strong`, shifting to `accent` on drag-over), echoing photographic mat boards and camera viewfinders.
- **Pills & Circular Controls (`999px` radius):** Status/filter pills (`.meta-chip`, `.dropzone-privacy-pill`, `.preview-hint-pill`, `.panorama-slide-badge`), color swatches (`24px × 24px`), slider tracks/thumbs, and thumbnail remove badges use full pill/circle geometry.

## Components

Controls feel crisp, flat, and tactile—with fast `0.12s`–`0.18s` transitions and universal `2px solid accent` (`2px` offset) `:focus-visible` outlines, honoring `prefers-reduced-motion: reduce`.

### Buttons
- **Shape:** Gently rounded architectural rectangle (`8px` radius; `6px`–`10px` padding in `.btn-sm`).
- **Primary (`.btn-primary`, `.btn-export`):** Solid `accent` fill with `accent-contrast` white text, `8px 14px` padding (`10px 14px` full-width for `.btn-export`), `12.5px` weight `600`.
- **Hover / Focus:** Transitions smoothly (`0.15s ease`) to `accent-hover`; disabled state drops to `0.48` opacity.
- **Secondary (`.btn-secondary`):** `bg-surface` fill, `1px solid border-subtle`, `text-primary`; hovers to `bg-stage` with `border-strong`.
- **Inline Text Actions (`.btn-inline-accent`, `.btn-inline-muted`, `.batch-clear-btn`):** Transparent resting background, `4px` radius, `2px 5px` padding (`10.5px`–`11.5px` weight `500`), tinting to `accent-tint` or `bg-subtle` on hover.

### Segmented Switchers & Pills
- **Style:** Recessed `bg-subtle` track (`1px solid border-subtle`, `8px` radius, `3px` padding) containing equal-width `.pill-btn` or `.workspace-tab` items (`5px` radius, `text-secondary`).
- **State:** Active item lifts onto `bg-surface` with `accent-ink` text, `600` weight, and `Active Segment Lift` shadow (`0 1px 2px rgba(24, 25, 23, 0.08)`).

### Chips & Badges
- **Metadata Toggle Chips (`.meta-chip`):** `999px` pill, `4px 9px` padding, `11px` weight `500`. Off state uses `bg-surface`, `border-subtle`, and `text-muted`; on state (`.is-on`) shifts to `accent-tint`, `accent-border`, `accent-ink`, weight `600`.
- **Source & Status Badges:** Compact `3px`-radius `9.5px` mono pills (`EXIF` in `bg-subtle`/`text-muted`; `Edited` override and `No EXIF` thumbnail notice in `amber-bg`/`amber-border`/`amber-text`).

### Cards / Containers
- **Preset Cards (`.preset-card`):** `8px` radius, `9px 11px` padding, `bg-surface` with `1px solid border-subtle`, flat (`box-shadow: none`). Hover shifts border to `border-strong`; active state (`.is-active`) switches to `accent-tint` fill, `accent-border`, and `accent-ink` title + checkmark icon.
- **Hero DropZone (`.dropzone-hero`):** `12px` radius, `48px 36px` padding (`min(500px, 100%)` width), `bg-surface` with `1px solid border-subtle` and four `12px` corner crop marks. Drag-over transitions border and corners to `accent` with `scale(1.008)`.
- **Batch Thumbnail (`.batch-thumb-item`):** `64px × 64px` square, `7px` radius, `2px solid border-subtle` (`2px solid accent` when active), with hover/active `18px × 18px` circular remove button (`.batch-thumb-remove`, hovers to `danger-text` fill).

### Inputs / Fields
- **Style:** `.studio-input` and `.studio-select` use `6px` radius (`rounded.sm`), `6px 9px` padding, `1px solid border-subtle`, `bg-surface`, `12px` `text-primary`, `caret-color: accent`.
- **Hover / Focus:** Border deepens to `border-strong` on hover and `accent` on focus, with `2px solid accent` (`1px` offset) `:focus-visible` outline.
- **Range Sliders (`.studio-range`) & Swatches (`.swatch-btn`):** `4px` `bg-subtle` slider track with `14px` `bg-surface` thumb bordered by `2px solid accent`; `24px` circular Matte swatches show a `2px` `bg-panel` gap + `2px` `accent` outer ring when selected.

### Navigation & Stage Toolbar
- **Header & Switcher (`.studio-header`, `.workspace-switcher`):** Fixed `52px` minimum height `bg-panel` rail with bottom `border-subtle` hairline, left brand mark + inline `100% local in your browser` tag, centered two-mode segmented switcher (`Single / Batch` | `Panorama Split`), and right compact `+ Add Photos` button once loaded.
- **Wall-Label Toolbar (`.preview-toolbar`):** `10px 20px` strip above the stage (`rgba(246, 245, 241, 0.72)` with bottom `border-subtle` hairline) showing truncated filename + mono spec summary on the left, and optional `Drag to pan` pill + mono `Fit (X%)` / `100%` zoom toggle on the right.

### Panorama Seam Overlay (Signature Component)
- **Behavior:** Overlaid on `.preview-canvas-frame` when `workspaceMode === 'panorama'` and `slideCount > 1`; renders vertical `1.5px dashed rgba(24, 25, 23, 0.72)` cut lines with a `1px` white drop-shadow halo for visibility across dark or bright photos, topped by centered `Slide N` pills (`rgba(255, 255, 255, 0.92)`, `10px` mono `tabular-nums`, and a `5px` `accent` indicator dot).

## Do's and Don'ts

### Do:
- **Do** preserve `1px` `border-subtle` hairlines and flat tonal steps (`bg-shell`, `bg-panel`, `bg-stage`, `bg-surface`) instead of wrapping inspector groups in shadowed cards.
- **Do** keep `accent` (`#2a6b66`) and `accent-ink` (`#1e544f`) as the exclusive brand accent across active controls, focus rings, and primary CTAs.
- **Do** render every numeric pixel dimension, percentage, hex readout, and badge in `JetBrains Mono` with `tabular-nums`.
- **Do** keep `Stage Matte Plinth` shadow strictly on `.preview-canvas-frame` so the mounted photograph remains the visual hero.
- **Do** support `prefers-reduced-motion: reduce` and preserve `2px solid accent` `:focus-visible` indicators on all interactive controls.

### Don't:
- **Don't** introduce dark-mode surfaces, glassmorphism blur cards, or saturated decorative gradients behind the stage or sidebar.
- **Don't** apply `Instrument Serif` to studio chrome or buttons; reserve it strictly for rendered Matte Metadata Block artwork.
- **Don't** add secondary brand colors or reuse semantic amber/crimson outside `No EXIF`/`Edited` indicators and error/destructive states.
- **Don't** substitute casual synonyms for `GLOSSARY.md` domain terms (`Source Photo`, `Matte`, `Metadata Block`, `Panorama Split`, `Slide`, `Batch`, `Layout Preset`).

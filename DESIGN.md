---
name: FPL League Graphics Studio
description: A dark navy tool for turning a league's FPL data into a share-ready poster, with one restrained gold accent.
colors:
  bg: "#0a0e16"
  chrome: "#0d131e"
  surface: "#111826"
  surface-raised: "#172033"
  surface-hover: "#1e2a42"
  line: "#27324a"
  line-strong: "#3a4766"
  text: "#f2f5fa"
  text-muted: "#a9b4c7"
  text-subtle: "#8693a9"
  text-on-accent: "#15110a"
  accent: "#d2b354"
  accent-hover: "#e1c670"
  accent-press: "#bb9c3e"
  success: "#3ddc97"
  warning: "#ffb454"
  danger: "#ff7a8a"
  danger-solid: "#d63a52"
  info: "#74b9ff"
  poster-champ-accent: "#d2b354"
  poster-plain-accent: "#9eabbc"
  poster-silver-accent: "#c6ced9"
  poster-ice-accent: "#58c7f3"
  poster-emerald-accent: "#35da94"
typography:
  headline:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.25
  subtitle:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  input:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.5
  caption:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
  poster:
    fontFamily: "Archivo Black, Inter, system-ui, sans-serif"
rounded:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  pill: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
  "8": "4rem"
components:
  button-default:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "2.75rem"
  button-default-hover:
    backgroundColor: "{colors.surface-hover}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.text-on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-primary-active:
    backgroundColor: "{colors.accent-press}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.md}"
    height: "2.75rem"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    height: "2.75rem"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.input}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "2.75rem"
  segmented:
    backgroundColor: "{colors.chrome}"
    rounded: "{rounded.md}"
    padding: "4px"
  segmented-option-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent}"
    rounded: "{rounded.sm}"
  section-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
  dialog:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
  toast:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "8px 8px 8px 16px"
  header:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.text}"
    height: "3.5rem"
---

# Design System: FPL League Graphics Studio

## Overview

**Creative North Star: "The Evening Desk"**

A dark navy workbench for a league admin finishing a weekly poster on a phone or laptop, usually in the evening and in a hurry. The interface is deliberately quiet so the poster, which has its own faces and palettes, is the loudest thing on screen. It extends the product's existing navy and gold identity (the studio crest is binding; exact values are not locked) into a modern, flat-ish dark UI.

Surfaces are a navy-tinted ladder where chrome (header, drawers, bars) is slightly cooler than content. Gold is scarce on purpose: it marks the one main action, the current selection and focus, and nothing else. Type is one family, Inter, on a fixed scale with a 12 px floor and 16 px inputs. Everything uses native top-layer elements (dialog, popover) for overlays.

**Key Characteristics:**
- Dark only; no light theme is built.
- One accent (gold) with a strict three-job budget.
- One UI family on a fixed six-step scale; poster type is separate.
- 44 px touch targets by default, 36 px compact for dense desktop rows.
- Depth from tonal steps and borders first, soft shadows only on overlays and raised items.
- Motion limited to state changes, 120 to 200 ms, collapsed to 1 ms under reduced motion.

## Colors

A navy ladder with a single muted gold, plus four status hues used only for meaning.

### Primary
- **Champ Gold** (accent): the main action fill, the selected state (tint plus inset gold line), the focus ring, caret and form accent. Hover is a lighter gold, press a deeper gold. Text on gold is near-black warm (text-on-accent).

### Neutral
- **Abyss Navy** (bg): page background and the gap behind the focus ring.
- **Cooler Chrome** (chrome): header, drawers, dialogs, segmented tracks, editor column, bottom bar.
- **Content Navy** (surface): panels, inputs, section cards.
- **Raised Navy** (surface-raised) and **Hover Navy** (surface-hover): default buttons, toasts, popup lists, then their hover state.
- **Hairline** (line) and **Strong Hairline** (line-strong): quiet dividers, then control and overlay borders.
- **Ink** (text), **Mist** (text-muted), **Fog** (text-subtle): primary, secondary and hint text. Fog also serves placeholders.

### Status
- **Success, Warning, Danger, Info** (mint, amber, rose, sky): each paired with a 12 to 13 percent soft tint for banners, plus a matching border at 35 to 40 percent. Danger-solid is defined for filled destructive use. Status color is always accompanied by an icon or text.

### Poster palettes (locked)
Five palettes selected through a theme attribute on the poster: Champ (gold), Plain (slate), Silver, Ice Blue, Emerald. Each sets an accent, a light second accent, an RGB triplet and a three-stop navy or tinted gradient. Only the Champ accent matches the interface gold. The frontmatter lists each poster accent; the gradients and second accents live in the sidecar.

### Named Rules
**The Three Jobs Rule.** Gold is for the main action, the current selection and focus. A screen has one gold-filled button at most.
**The Locked Palette Rule.** Poster palettes are fixed; the interface never invents a sixth or recolors the poster from interface tokens.

## Typography

**UI Font:** Inter (with ui-sans-serif, system-ui, Segoe UI, Roboto, Arial)
**Poster Font:** Archivo Black (with Inter, system-ui)

**Character:** A neutral, legible UI face so the poster's heavy display face stands apart. Fonts load from Google Fonts (weights 400 to 700); self-hosting is undecided.

### Hierarchy
- **Headline** (600, 1.75rem, 1.25): h1.
- **Title** (600, 1.375rem, 1.25): h2.
- **Subtitle** (600, 1.125rem, 1.25): h3, dialog titles.
- **Body** (400, 0.875rem, 1.5): default text; hints use 0.75rem at 1.4.
- **Input** (400, 1rem): all form inputs, so phones do not zoom on focus.
- **Label** (600, 0.875rem): buttons, field labels, tabs, switches.
- **Caption** (0.75rem): the floor; summaries, meta, badges, bottom-nav labels.

### Named Rules
**The One Family Rule.** Interface text is Inter at the fixed steps (0.75, 0.875, 1, 1.125, 1.375, 1.75 rem). Archivo Black is for the poster only, and Heebo sets Hebrew copy on the poster.
**The Tabular Rule.** Tables, number inputs and numeric data use tabular figures. User content may be Hebrew and picks its own direction (dir auto, bidi plaintext).

## Layout

A 4 px spacing grid (0.25 to 4 rem). The editor shell has three modes keyed to breakpoints at 900 px and 1280 px. Wide: a fixed 25 rem editor column, sticky under the 3.5 rem header, beside a flexible preview. Medium: single column with the preview capped at 46 rem and centered. Compact (phone): preview with a fixed bottom bar holding the primary action, with content padded to clear it; toasts move above the bar. The header wraps its tool tabs onto their own full-width row on phones and swaps long labels for short ones. Gallery pages cap at 72 rem. Safe-area insets are respected.

## Elevation & Depth

Hybrid, mostly tonal. Flat panels step up the navy ladder and use 1 px borders. Soft shadows are reserved for things that float.

### Shadow Vocabulary
- **Raised** (`0 1px 2px rgb(0 0 0 / .35), 0 6px 16px rgb(0 0 0 / .28)`): toasts and the poster preview frame.
- **Overlay** (`0 4px 8px rgb(0 0 0 / .35), 0 24px 56px rgb(0 0 0 / .5)`): dialogs, drawers, combobox lists. Backdrop is navy-black at 72 percent.
- **Focus ring** (`0 0 0 2px bg, 0 0 0 4px accent`): every focus-visible state.

### Named Rules
**The Top Layer Rule.** Dialogs, drawers, toasts and the player list use the browser top layer (dialog, popover), never z-index stacks.

## Shapes

Rounded rectangles: 0.5 rem for inner items (options, swatches, tabs), 0.75 rem for controls and cards, 1 rem for dialogs and the bottom drawer's top corners, full pill for switches, progress and badges. Drawers at the screen edge are square. Borders are 1 px; the dashed border is used only for the file drop zone.

## Components

### Buttons
- **Shape:** 0.75 rem radius, 44 px tall (36 px compact), 16 px side padding, label weight 600.
- **Default:** raised navy fill, strong hairline border; hover goes to hover navy.
- **Primary:** gold fill and border, near-black text; hover lighter, press deeper.
- **Ghost / Danger:** ghost is transparent with muted text; danger is an outlined rose button with a soft rose hover.
- **States:** press shifts 1 px down; disabled is 45 percent opacity; loading shows a small spinner; icon buttons are square at control height.

### Inputs / Fields
- **Style:** content navy fill, strong hairline border, 0.75 rem radius, 16 px text, numbers right-aligned (end).
- **Focus:** gold border plus the focus ring. Error: rose border with an icon and rose message below; hints are fog text.
- **Select:** native select with a custom chevron; **Switch:** pill track, thumb turns gold when on; **File drop:** dashed border turning gold with a gold tint on drag-over.

### Selection controls
- **Segmented:** chrome track, selected option takes a gold tint, gold text and an inset gold line.
- **Theme picker:** swatch tiles; the selected tile gets a gold border and tint.
- **Header tabs and bottom nav:** current page uses gold tint and gold text; the bottom bar's single primary item is filled gold.

### Section panel and tool row
Collapsible panel on content navy with a 1 px border and a rotating chevron. Tool row is a 72 px card with a gold-tinted icon tile and ready (green) or waiting (amber) pill badge.

### Overlays and feedback
Dialog (max 32 rem, scale-in), drawer (right, left or bottom, 26 rem or 85 dvh, slide-in), toast stack (bottom right, 24 rem), combobox list (raised navy, active option shown with an inset gold line). Banners use the four status tones; progress bars are gold; skeletons shimmer between raised and hover navy.

### Poster frame
A bordered, raised, rounded frame holds the 1080 by 1350 poster, scaled from the top left. The poster has a radial gradient from the theme's three stops, white text and Archivo Black.

## Do's and Don'ts

### Do:
- **Do** take every color, size and timing from the tokens in the stylesheet; nothing is hard-coded in components other than status border tints.
- **Do** keep touch targets at 44 px and form text at 16 px on phones.
- **Do** pair status colors with an icon or words.
- **Do** keep overlays in the top layer with the overlay shadow and 72 percent backdrop.
- **Do** honor reduced motion (durations collapse to 1 ms).

### Don't:
- **Don't** use gold for decoration, links on content, or a second filled button on the same screen.
- **Don't** introduce a second UI typeface or a size outside the fixed scale; Archivo Black stays in the poster.
- **Don't** edit or add poster palettes in the interface.
- **Don't** add a light theme without an owner decision.
- **Don't** use hard offset shadows or glyph icons.

*Not canonized, carried by the build:* base styles color all links gold (a deviation from the Three Jobs Rule); weight 600 is requested but Google Fonts loads only 400, 500, 600 and 700, so headings render at 600 or 700; the gallery's tab strip capitalizes text; the status border tints (35 to 40 percent) are hard-coded in feedback.css rather than tokenized.

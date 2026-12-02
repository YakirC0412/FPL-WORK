# Design system

The foundation for the rebuilt pages. It lives in `ui/` (React, TypeScript, Vite). See the whole thing in the gallery:

```
npm install      # first time only
npm run design   # opens http://localhost:5173
```

Pages import everything from `ui/src/index.ts`. Product and visual decisions are in `PRODUCT.md` and `DESIGN.md`.

## Principles

- **Familiar beats clever.** This is a tool people use in a hurry; controls look and behave the way people expect.
- **Gold means "do this" or "this is selected".** The main action, the current choice, focus. Nothing decorative.
- **One interface face (Inter), fixed type scale.** The poster has its own faces and never leaks into the interface.
- **The poster is exact.** It is always laid out at 1080 x 1350 and only scaled for display, so the preview matches the export.
- **Nothing is covered.** Dialogs, drawers, toasts and the player list use the browser's top layer, so they cannot be clipped or hidden.

## Tokens (`ui/src/styles/tokens.css`)

| Group | Values |
| --- | --- |
| Surfaces | `bg`, `chrome` (header, bars, drawers), `surface`, `surface-raised`, `surface-hover` |
| Text | `text`, `text-muted`, `text-subtle`, `text-on-accent`; all reach 4.5:1 on every surface |
| Accent | `accent` gold with hover, press, soft and line variants |
| Status | `success`, `warning`, `danger`, `info`, each with a soft background |
| Space | 4 px grid: 4, 8, 12, 16, 24, 32, 48, 64 |
| Shape | radius 8, 12, 16, pill; controls 44 px (36 px compact) |
| Type | 12, 14, 16, 18, 22, 28 px; inputs are 16 px so phones do not zoom |
| Motion | 120 ms and 200 ms, ease-out; reduced motion switches animation off |
| Poster themes | Champ, Plain, Silver, Ice Blue, Emerald (`poster-themes.css`, unchanged from the current pages) |

## Components

- **Controls:** Button, IconButton, TextField, NumberField, Select, Switch, SegmentedControl, FileDrop, Combobox (player search, WAI-ARIA pattern).
- **Feedback:** Progress, Skeleton, EmptyState, ErrorState, Banner, Toast (`useToast`).
- **Overlays:** Dialog, ConfirmDialog, Drawer (built on the native `<dialog>`: focus trap, Escape, focus return).
- **Layout:** AppHeader with tool switcher, EditorShell, SectionPanel, BottomNav, ToolRow, ThemePicker.
- **Poster:** PosterFrame, FitText, `exportPoster` / `downloadBlob` / `sharePoster`.

Every control has default, hover, focus, active, disabled, and where it applies loading and error states.

## Layout

| Width | EditorShell |
| --- | --- |
| under 900 px | Edit and Preview tabs; a bottom bar keeps Export and Share in reach |
| 900 to 1279 px | Preview with the editor in a side sheet |
| 1280 px and up | Editor and preview side by side |

## Rules for new work

- Use tokens, never raw colours or sizes.
- Interface text is at least 12 px, inputs 16 px, touch targets 44 px.
- Every icon-only button has a label. Every field has a visible label.
- Text on a poster goes through `FitText`; a name that cannot fit is reported to the editor, never silently cut.
- No decorative motion; motion shows a state change.
- Run `npm run typecheck` and the QA panel (rules DS-01 to DS-07) before asking to publish.

## Rebuilt pages (Phase 5)

Pages are rebuilt one at a time in `ui/src/pages/<name>/`, with the entry at `ui/app/<name>.html`, the same address as the page it replaces. They are previewed with `npm run design` (for example `http://localhost:5173/app/top-3-differentials.html`) and swapped into the published site only after the owner approves (`scripts/build/build-site.mjs` copies them from `dist-ui/`, so run `npm run build:ui` before `npm run build` or `npm start`).

| Page | Status |
| --- | --- |
| Top 3 Differentials | Retired by the owner. Its React build is kept in `legacy/archive/top3-react/`. |
| Home, sign-in, league loading | Built (`ui/home.html`, `ui/src/pages/home/`), published as `index.html`. The editors still carry their own sign-in screen for direct links. |
| Gameweek Data | Not started |
| Gameweek Summary | Not started |

QA rule RB-01 checks each rebuilt page on the real build.

## Known gaps

- Fonts still load from Google Fonts; self-hosting them is a later step.
- The export library choice depends on a real phone check (`EXPORT_TRIAL.md`).
- Product components (draft library, league loader, story picker, poster blocks) are built with the pages, not here.

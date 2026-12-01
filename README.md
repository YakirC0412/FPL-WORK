# FPL Champions League Studio

A portable, browser-based studio for creating weekly Fantasy Premier League graphics.

## Available studios

- **Gameweek Data** — post-deadline League XI, captaincy, transfers, conditional chip usage and effective ownership. Supports guarded current-gameweek loading, and a dedicated selectable Data Stories panel. All data comes from the public FPL website. Non-zero chip usage appears as a compact line beneath Popular Transfers and stays hidden when every chip is unused.
- **Gameweek Recap** — final-gameweek podium, League XI, captain returns, scorecards and standout stories. Supports synchronized FPL league results while keeping Spicy Stats editorial.
- **Top 3 Differentials** — three ranked low-owned recommendations, editorial reasoning and last-gameweek statistics.

## Public studio and admin legacy routes

V2 is the current public product. The root `index.html` redirects to the V2 homepage at `app/gameweek-data-v2.html`, which handles sign-in, league loading and the choice between Gameweek Data and Gameweek Summary. The former V1 editors remain available only through their direct admin URLs at `app/gameweek-data.html` and `app/gameweek-recap.html`; they are not linked from the public interface and are marked `noindex`. Because this is a static site, those admin routes are hidden rather than password-protected.

The V2 entry flow can load any supported public classic-league ID with up to 1,000 managers through the live read-only proxy, then opens either Gameweek Data or the completed-gameweek Summary editor. Summary V2 waits for FPL's official final flags; until then it offers the previous gameweek or the saved drafts. Local and Cloudflare deployment instructions for the live loader are in `docs/LIVE_LEAGUE_API.md`.

V2 mobile export renders the same 3240 × 4050 PNG as desktop, then offers the phone's native share sheet when file sharing is supported or a standard PNG download when it is not.

V2 keeps the studio title, product summary and animated walkthrough visible on entry. A compact access panel underneath offers **Continue with Google**, using Firebase Authentication and the official multicolor Google mark, or **Continue as guest**, which asks only for the user's name. After either path succeeds, the league loader expands downward on the same page. Without Firebase configuration the Google path explains that setup is required and guest mode remains available. Firebase sessions persist across reloads after sign-in. The GitHub Pages deployment uses popup authorization by default because cross-origin redirect helpers are restricted by modern browser storage policies. Google sign-in currently establishes identity only. No draft database is used: drafts are stored per league and gameweek in the current browser, while users can download the current draft or all drafts as portable JSON and restore either format later. Setup instructions are in `docs/GOOGLE_AUTH_SETUP.md`.

Gameweek Data and Gameweek Recap use an automatically synchronized FPL player-image library. Player codes are kept in the synchronized snapshots, while normalized name aliases allow an edited player name to resolve to the correct local image without a manual upload.

## Start the project

### Published website

Open the single official link: [FPL League Graphics Studio Homepage](https://yakirc0412.github.io/FPL-WORK/). It automatically opens the current V2 homepage.

### Local mode

Install Node.js 18 or newer, then run `scripts/start-local.bat` (opens `http://127.0.0.1:4173/`) or `npm start` (`http://localhost:4174/`). Opening the HTML files directly with `file://` is not supported.

`npm run build` assembles the publishable site into `dist/`. The first time, run `npm install` (needed for the new interface and the QA checks, not for the current pages).

## Repository layout

| Folder | Contents |
| --- | --- |
| `web/` | Active pages (`index.html`, `app/`) |
| `core/` | All FPL calculations, used by the website and the sync scripts |
| `test/` | Calculation rule tests (`npm test`) |
| `qa/` | Local admin QA panel (`npm run admin`) |
| `ui/` | New React and TypeScript interface: design system and gallery (`npm run design`) |
| `public/` | `assets/`, `data/`, `config/`, `templates/`, served at the same URLs |
| `legacy/` | V1 editors, old redirects and archive |
| `worker/` | Cloudflare proxy |
| `scripts/` | Sync, local server and build scripts |
| `docs/` | Documentation |

## Important data note

Drafts and uploaded images are stored in the current browser through Local Storage or IndexedDB. They do not automatically move to another browser, device, domain or computer. PNG exports should be kept separately.

## Project documentation

- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — tokens, components and rules for the new interface.
- [`docs/EXPORT_TRIAL.md`](docs/EXPORT_TRIAL.md) — which library should export the posters.
- [`PRODUCT.md`](PRODUCT.md) and [`DESIGN.md`](DESIGN.md) — product and visual decisions.
- [`docs/QA_PANEL.md`](docs/QA_PANEL.md) — the local admin panel that scans for bugs.
- [`docs/PRODUCT_OVERVIEW.md`](docs/PRODUCT_OVERVIEW.md) — one-page summary for product and development.
- [`docs/PROJECT_GUIDE.md`](docs/PROJECT_GUIDE.md) — architecture, folder map and product behavior.
- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) — user workflow in Hebrew.
- [`docs/DATA_IMPORT.md`](docs/DATA_IMPORT.md) — Excel workbook schema for the legacy V1 editor only.
- [`docs/FPL_DATA_SYNC.md`](docs/FPL_DATA_SYNC.md) — public FPL connection and aggregation rules.
- [`docs/FPL_RECAP_SYNC.md`](docs/FPL_RECAP_SYNC.md) — final-result recap synchronization and calculation rules.
- [`docs/FPL_PLAYER_IMAGES.md`](docs/FPL_PLAYER_IMAGES.md) — player-image library, manifest and automatic matching rules.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — local and GitHub Pages deployment.
- [`AGENTS.md`](AGENTS.md) — rules for AI coding agents.

## Repository rules

- Keep interface copy in English unless a feature explicitly supports Hebrew input.
- Use relative file paths so the complete folder can be moved or hosted unchanged.
- Do not commit generated PNG files or working workbooks.
- Do not push changes without the repository owner's explicit approval.

# Product overview

A one-page summary for product managers and new developers.

## What it does

Any owner of a public FPL classic league (up to 1,000 managers) can turn their league's weekly data into a share-ready poster. Live site: <https://yakirc0412.github.io/FPL-WORK/>

| Tool | When it works | What the poster shows | Page |
| --- | --- | --- | --- |
| Gameweek Data | After the gameweek deadline | League XI, captains, transfers, chips, effective ownership, Data Stories | `app/gameweek-data-v2.html` |
| Gameweek Summary | After the gameweek is final | Podium, scores, League XI, captain returns, Spicy Stats | `app/gameweek-recap-v2.html` |
| Top 3 Differentials | Any time | Three hand-written low-ownership picks | `app/top-3-differentials.html` (not linked from the public flow yet; rebuilt in React) |

## User flow

1. Sign in with Google or continue as a guest.
2. Enter the League ID.
3. Choose Gameweek Data or Gameweek Summary.
4. Edit, save a draft, download the PNG (3240 × 4050).

## How it fits together

```
FPL website API  <--  Cloudflare Worker (read-only proxy)  <--  browser (does all calculations)
                                                                 |
GitHub Actions --> saved snapshots for league 507749 -->  website on GitHub Pages
```

- **Sign-in** (Firebase) only identifies the user. Drafts stay in the user's browser; there is no database.
- **Cloudflare Worker** only fetches public FPL data. It does not know who the user is.
- **Local development** uses a Node server instead of the Worker.

## Repository map

| Folder | Contents |
| --- | --- |
| `web/` | The active pages |
| `core/` | All FPL calculations (website and sync scripts) |
| `test/` | Rule tests, run with `npm test` |
| `qa/` | Local admin QA panel (`npm run admin`) |
| `ui/` | New interface: design system and gallery (not yet live) |
| `public/` | Files served as they are: images, data snapshots, configuration, shared scripts |
| `legacy/` | Old V1 editors, old redirects and archive; not maintained |
| `worker/` | Cloudflare proxy |
| `scripts/` | Data syncs, local server, build |
| `docs/` | Documentation |

## Known limits

- Calculation rules are tested before every deploy; layout, drafts and export are checked by the local QA panel (see `QA_PANEL.md`).
- Each tool is still one large HTML file. The design system for the rebuild exists (`docs/DESIGN_SYSTEM.md`); the pages themselves have not moved over yet.

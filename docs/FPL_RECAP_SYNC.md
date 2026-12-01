# FPL Gameweek Recap synchronization

The Recap integration reads the public Fantasy Premier League endpoints for classic league `507749`. It does not require an API key.

## Final-result rule

Recap synchronization only runs for a gameweek where FPL reports both `finished: true` and `data_checked: true`. When no gameweek is supplied, the script selects the latest event that satisfies both conditions.

## Generated files

- `public/data/recaps/gw-XX.json` keeps the snapshot for a specific gameweek.
- `public/data/recaps/latest.json` is the published snapshot used by the legacy V1 recap. Summary V2 reads FPL live instead.
- `public/data/recaps/latest.js` is the same snapshot wrapped for browsers that open the studio directly through `file://` and block local JSON requests.
- `public/data/recaps/status.json` and `status.js` tell the Load button whether the current gameweek is final. If it is not ready, the studio shows an alert instead of loading an older recap.

Run locally with `node scripts/fpl/sync-gameweek-recap.mjs`. Add `--gameweek 3` to request a specific completed gameweek. On GitHub, the **Sync Gameweek Recap** action checks the current gameweek every two hours. Before results are final it updates only the small status file. Once FPL reports both final flags, it creates the recap automatically. The action can also be run manually.

## Calculations

The sync script and the website run the same code, `core/fpl-live-recap.js`.

- **Top 4:** the first four managers in the league standings after the gameweek, with cumulative points. For an older gameweek the standings are rebuilt from each manager's total at that time.
- **Top Points and Lowest Points:** the highest and lowest gameweek scores as FPL reports them. A points hit is shown beside the score, for example `74 (-4)`; it is not subtracted from the score or used for ranking.
- **Average Score:** the arithmetic mean of those gameweek scores.
- **League XI:** the highest-owned legal formation across all 15-player squads, with final points and league ownership.
- **Captain Returns:** up to five most-selected captains, their selection percentage and doubled score. There is no `Other` row.
- **Top Gameweek Players:** the three highest-scoring FPL players, with ownership inside this league.
- **Transfers:** Wildcard and Free Hit transfers are ignored; otherwise only the net effect counts.
- **Spicy Stats:** candidate stories are generated; the user chooses which to show.

Player rows contain stable FPL player codes, resolved to local images through the shared player manifest.

## Privacy

The published recap snapshot contains aggregated player data plus the manager and team display names needed for the podium and score-summary cards. It does not contain FPL entry IDs, the complete league roster, or any raw individual squad.

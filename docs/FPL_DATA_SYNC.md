# FPL Gameweek Data Sync

## Scope

The scheduled snapshot integration is intentionally limited to the Gameweek Data studio. It reads public, post-deadline FPL data for classic league `507749` and generates an aggregated JSON snapshot. Gameweek Data V2 additionally supports live loading of other public classic leagues through the separate read-only proxy described in `LIVE_LEAGUE_API.md`.

No API key, FPL password or authenticated cookie is used. Raw manager names, entry IDs and the full league roster are never written to disk.

## Run locally

Node.js 18 or newer is required:

```text
node scripts/fpl/sync-gameweek-data.mjs
```

To request a specific post-deadline gameweek:

```text
node scripts/fpl/sync-gameweek-data.mjs --gameweek 3
```

The command writes:

- `public/data/gameweeks/gw-03.json`
- `public/data/gameweeks/latest.json`
- `public/data/gameweeks/latest.js` for direct `file://` use
- `public/data/gameweeks/status.json`
- `public/data/gameweeks/status.js` for direct `file://` use

## Run on GitHub

The workflow checks automatically every two hours. It can also be started manually from the repository's **Actions** tab; optionally enter a gameweek number. The workflow commits only the aggregated snapshot and readiness files.

## Calculations

- **Owners**: managers whose 15-player squad contains the player.
- **Started By**: managers who placed the player in positions 1–11.
- **League XI**: the legal formation with the highest combined starter count. Ties use owner count.
- **Captain Picks**: captain selections divided by league participants. Up to five players are listed; if more players were captained, a sixth `Other` row combines them.
- **Effective Ownership**: sum of pick multipliers divided by league participants. Captain and Triple Captain multipliers are therefore included.
- **Transfers**: transfers whose `event` matches the selected gameweek. Managers with Wildcard or Free Hit active are not counted. For everyone else the net effect counts, so a player sold and bought back cancels out. Current and remaining owners come from the post-deadline squads.
- **Participants**: managers with a team for the gameweek; late joiners are left out of earlier gameweeks.
- **Chip Usage**: active chip counts divided by league participants.
- **Data Stories**: up to eight aggregated candidates covering low-owned starters, hit usage, top-10 ownership, high-owned bench risk, top-10 ownership bias, template size, formation popularity and total transfer activity. The studio accepts three or four selections and prevents a fifth selection.

The top-10 calculations use only aggregate player counts from the ten highest-ranked entries. Manager identities and raw squads are not written to disk.

## Limitations

- Picks remain private until the gameweek deadline.
- The FPL endpoints are public but undocumented and may change between seasons.
- Player rows include the stable FPL player code. Gameweek Data resolves photos automatically through `public/data/players/manifest.js`, with legacy or manually uploaded images retained only as fallbacks.
- V2 has no Excel import. Values remain editable in the editor for corrections.
- Live V2 loading supports public classic leagues with up to 1,000 managers. Larger global leagues are rejected before manager picks and transfers are requested.

## Older gameweeks

Syncing a gameweek older than the published one writes only its `gw-NN.json`; `latest.*` and `status.*` are not changed. The same applies to the recap synchronizer.

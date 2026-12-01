# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React with TypeScript, built with Vite, is the chosen direction for new interface code (owner decision, replacing hand-written single-file pages). The site is published as static files on GitHub Pages; the only backend is a read-only Cloudflare Worker that proxies the public FPL API. Pages not yet rebuilt remain plain HTML in `web/` and `legacy/`.

## Users

Primary: the admin of a Fantasy Premier League classic mini-league (up to 1,000 managers) who makes a weekly graphic to post in the league's chat group. Inferred, not interviewed: they are fans, not designers, are often in a hurry around gameweek deadlines, and use phone and computer equally (owner answer). The owner and first users are Hebrew speakers; interface copy is English.

## Product Purpose

Turn a league's live FPL data into share-ready posters with minimal effort: Gameweek Data (after the deadline: League XI, captains, transfers, ownership, stories), Gameweek Summary (after FPL confirms results: podium, scores, captain returns, spicy stats) and Top 3 Differentials (hand-written picks). Success is a correct, good-looking poster downloaded or shared within minutes, with no lost work.

## Positioning

It reads any public classic league directly from FPL, aggregates in the browser and stores nothing on a server, so there is no account to create and no data to hand over. Sign-in (Google or guest) only identifies the user.

## Operating Context

Visits cluster around gameweek deadlines and results. Drafts live in the user's browser and can be exported as JSON. Posters are exported as 3240 x 4050 PNG files and shared to chat apps, using the phone's share sheet where available. Data is loaded through a Cloudflare Worker proxy; saved snapshots exist for the owner's league.

## Capabilities and Constraints

- Poster canvas is 1080 x 1350, exported at 3240 x 4050; five locked poster palettes: Champ, Plain, Silver, Ice Blue, Emerald (AGENTS.md).
- Interface copy is English (owner decision); user-entered content may be Hebrew.
- Existing browser storage keys and saved drafts must keep working (AGENTS.md, qa/storage-keys.json).
- Public URLs must not change; legacy V1 editors stay untouched in `legacy/`.
- Calculation rules live in `core/` and are covered by tests; the redesign must not change them.
- No push or deploy without the owner's approval.
- Excel import was removed from the V2 flow; data comes only from FPL.
- Undecided: light theme (owner chose dark only for now); self-hosted fonts; replacing the export library (under trial).

## Brand Commitments

The product name FPL League Graphics Studio and the studio crest (`public/assets/brand/fpl-studio-logo.png`) are binding (owner). The existing navy and gold look is the direction to modernise, not a locked specification (owner chose "modern dark, gold accent" without locking exact values).

## Evidence on Hand

Live site and source in this repository; a working league (507749) with real data; screenshots from the QA panel in `qa/reports/`. No testimonials, usage numbers or user research exist and none should be invented.

## Product Principles

1. Never lose the user's work: confirm before replacing edits, autosave, explain failures.
2. The poster is the product: the preview is always trustworthy and the export always matches it.
3. Make the next step obvious at every moment of the flow, on phone and on computer.
4. Correct numbers beat clever ones; show data exactly as FPL reports it.
5. Plain language for fans, not developers.

## Accessibility & Inclusion

No formal standard was set. Working target: WCAG 2.2 AA for the interface (contrast, keyboard use, focus, labels), minimum 12 px interface text and 16 px form inputs on phones, touch targets of at least 44 px, respect for reduced-motion settings. Hebrew content must display correctly (right-to-left text inside user content).

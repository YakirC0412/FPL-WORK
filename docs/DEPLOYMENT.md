# Deployment

## Local use

1. Install Node.js 18 or newer.
2. Run `scripts/start-local.bat` (address `http://127.0.0.1:4173/`), or `npm start` (address `http://localhost:4174/`).

The local server serves the source folders directly, so edits appear on refresh without a build. Drafts are stored per address: the two ports keep separate drafts.

## GitHub Pages

The website is assembled into `dist/` by `npm run build` and published by `.github/workflows/deploy-pages.yml`.

- A push to `main` deploys the site. The deploy installs packages, runs the tests and the TypeScript check, builds the design system to prove it compiles, then publishes. The design system itself is not published yet.
- The data and image sync workflows start the same deploy after they save new files.
- The repository setting **Settings → Pages → Build and deployment → Source** must be **GitHub Actions**.

### Switching from branch publishing (one time)

Do this away from a gameweek deadline.

1. Change the Pages source to **GitHub Actions**. The current site stays online.
2. Merge the new layout into `main` and push.
3. Wait for **Deploy website** to succeed in the Actions tab.
4. Check the live site with the list below.
5. Run one sync workflow by hand and confirm it is followed by a deploy.

Rollback: change the Pages source back to **Deploy from a branch** and select a branch created from the `pre-reorg` tag.

## Public URLs

`scripts/lib/site-layout.mjs` defines which folders are published and which URLs must exist. The build fails if a required URL is missing. `docs/`, `scripts/`, `worker/` and `legacy/archive/` are not published.

## Cloudflare proxy

Published pages read live data through the Worker set in `public/config/runtime.js`. Redeploy it only when `worker/fpl-api-proxy/` changes (see its README).

## Before publishing

- `npm test` and `npm run build` succeed (the deploy runs both).
- Open the root URL and confirm it reaches the V2 homepage.
- Load a league from live FPL data and open both public V2 tools from the tool chooser.
- Confirm every public Home/Change Tool action returns to the V2 homepage or tool chooser.
- Confirm the V1 admin routes are absent from public navigation.
- Export one PNG from each changed studio.
- Check the browser console for missing resources.

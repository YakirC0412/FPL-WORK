// How repository folders map to website URLs.
// The build (scripts/build/build-site.mjs) copies these into dist/, and the
// local server serves them in place, so both always show the same site.
export const MOUNTS = [
  { dir: "web", url: "" },                 // active pages
  { dir: "public", url: "" },              // assets, data, config, templates
  { dir: "core", url: "assets" },          // FPL calculations, published as assets/fpl-live-*.js
  { dir: "legacy/v1", url: "app" },        // old V1 editors keep their app/ URLs
  { dir: "legacy/redirects", url: "" }     // old bookmark redirects at the root
];

// Pages rebuilt in React (ui/app/*.html) are compiled by `npm run build:ui` into dist-ui/.
// The website build copies each of those pages, and only the files it links to, into app/.
// The design gallery (dist-ui/index.html) is never published.
export const REBUILT = { dir: "dist-ui", pages: "app", assets: "assets", root: { "index.html": "home.html" } };

// Every one of these URLs must exist in a build, or the build fails.
export const REQUIRED_URLS = [
  "index.html",
  "app/gameweek-data-v2.html",
  "app/gameweek-recap-v2.html",
  "app/top-3-differentials.html", // a redirect to the home page: old bookmarks keep working
  "app/gameweek-data.html",
  "app/gameweek-recap.html",
  "Gameweek_Data_Mockup_v1.html",
  "Gameweek_Recap_Mockup_v1.html",
  "Top_3_Differentials_Mockup_v1.html",
  "assets/fpl-live-data.js",
  "assets/fpl-live-recap.js",
  "assets/firebase-auth.js",
  "assets/player-media.js",
  "assets/generated/embedded-assets.js",
  "config/runtime.js",
  "config/firebase.js",
  "data/players/manifest.js",
  "data/gameweeks/latest.js",
  "data/gameweeks/status.js",
  "data/recaps/latest.js",
  "templates/gameweek-data-import-template.xlsx",
  ".nojekyll"
];

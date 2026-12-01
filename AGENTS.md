# Instructions for AI Coding Agents

Read `README.md` and `docs/PROJECT_GUIDE.md` before modifying this repository.

## Product constraints

- This is a static browser application. The only backend is the read-only FPL proxy in `worker/`. `npm run build` assembles `dist/` for publishing. New interface code is React and TypeScript in `ui/`; pages not yet rebuilt stay plain HTML in `web/`.
- Active pages live in `web/`, published files in `public/`; files in `legacy/` are reference-only and must stay unchanged unless the owner asks.
- Public URLs must not change. `scripts/lib/site-layout.mjs` maps folders to URLs.
- Keep interface copy in English unless the feature explicitly supports Hebrew content.
- Preserve the 1080 × 1350 poster canvas and high-resolution export behavior unless the owner requests another format.
- Keep all runtime paths relative so the complete directory remains portable.
- Never introduce a machine-specific absolute path or a GitHub repository-name-specific root path.

## Change discipline

- Do not push, publish or deploy without explicit approval from the repository owner.
- Do not delete legacy or user-generated files unless deletion is explicitly approved.
- Preserve existing user changes and browser-storage compatibility whenever possible.
- Treat `assets/generated/embedded-assets.js` as generated output; do not manually edit its base64 payload.
- If an asset path changes, update every active application and test for missing resources.
- V2 loads data from the FPL website only; do not add file-based data import to it.
- If behavior or folder structure changes, update `README.md` and `docs/PROJECT_GUIDE.md`.

## Required verification

For changes in `ui/`, run `npm run typecheck`; the QA panel's design system rules (DS-01 to DS-07) cover contrast, keyboard use, layout and export.

Run `npm test` after any change in `core/`; the tests encode the owner's calculation rules. Run `npm run qa` before asking to publish.

Serve the repository over HTTP and verify the home page, all navigation, local resources, affected draft saves, affected PNG exports and live league loading when data handling changes. Report any test that could not be completed; never describe untested behavior as verified.

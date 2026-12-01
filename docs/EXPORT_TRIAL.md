# Poster export trial

Which library should turn a poster into a PNG: `html2canvas` (used by the current pages, loaded from a CDN) or `html-to-image` (installed from npm and bundled with the site)?

## Method

`node qa/trials/export-trial.mjs` loads the built site with an invented league, opens the real Gameweek Data and Gameweek Summary posters in four palettes (Champ, Plain, Ice Blue, Emerald), and exports each one eight times with each library at 3x. Every export is compared pixel by pixel with Chrome's own picture of the same poster, which is the reference. Results are saved in `qa/reports/export-trial.json`.

## Result (Chrome, 64 exports per library)

| | html2canvas | html-to-image |
| --- | --- | --- |
| Always exactly 3240 x 4050 | yes | yes |
| Failed exports | 0 | 0 |
| Average colour difference from the reference | 8.35 | **1.51** |
| Pixels clearly different | 7.6% | **1.6%** |
| Transparent holes | 0.03% | 0% |
| Median time | **0.5 s** | 1.9 s |

`html-to-image` is about five times closer to what the browser shows, which matters because the preview must match the file. It takes longer but stays under two seconds. It also removes the dependency on a CDN.

## Not tested

Only Chrome was tested. `html-to-image` has known problems in Safari with images and fonts, so **do not make it the default until it is checked on a real iPhone and Android phone** (QA rules DEV-01 to DEV-03). `exportPoster(poster, engine)` in `ui/src/poster/exportPoster.ts` takes the engine as a parameter, so switching, or falling back to `html2canvas`, is one line.

## Decision

Recommended: `html-to-image` as the default for the rebuilt pages, with `html2canvas` kept as a fallback, once the phone check passes. Until then the current pages keep `html2canvas`.

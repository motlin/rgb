# RGB Colors

Twelve color games in a neon arcade cabinet: mix red, green and blue by eye, find a shade hidden in a generated picture, spot the odd tile, sort gradients, fill the missing link, pick the closer color, race the clock, mix from memory, mix the opposite, cancel out a color filter, play Color Simon, and challenge a friend to find a secret color. It started as a single-file Claude artifact and runs as static assets on a Cloudflare Worker at rgb.motlin.com.

## Layout

`index.html` is the markup and `src/styles/game.css` the stylesheet. `src/main.ts` loads the fonts and starts each part on its own, so a failure in one mode leaves the others playable, then registers the service worker.

`src/game/` is the game:

- `color.ts` holds the color math: CIELAB, the CIEDE2000 difference, scores and grades, gradients, and the random colors and near-miss colors the modes build puzzles from.
- `shell.ts` is the cabinet around the modes: the tabs, the stats strip, the run reel, the result panel, the Enter key and the "Start a new run" button. Each mode registers its hooks there. `life.ts` keeps the all-time stats under `rgbColorsLife2`, carrying over the first version's `rgbColorsLife`.
- `sound.ts` synthesizes the sound effects with Web Audio and keeps the mute choice under `rgbColorsSound`. `sliders.ts` wires the R, G and B sliders, `scenes.ts` draws the four pictures that Color Hunt and Fix the Filter use, and `dom.ts` holds small DOM helpers.
- `modes/` has one file per mode.

`tests/unit/color.test.ts` checks the color math against reference values, and `tests/unit/modes.test.ts` the difficulty ramps, the sort and filter rules, the 2-player scoring and the saved stats. `tests/browser/smoke.spec.ts` opens every mode, and `tests/browser/play.spec.ts` plays rounds of Classic, Odd One Out and 2 Player.

## Installing and playing offline

The game installs from the browser as a standalone app and plays offline. `src/pwa/manifest.ts` holds the manifest and the fixed files the service worker keeps, and `src/pwa/worker.ts` its logic. `scripts/service-worker-build.ts` builds `src/pwa/sw.ts` to `dist/sw.js`, writes `dist/manifest.webmanifest`, and versions the worker's cache with a hash of everything it keeps. The fonts come from Fontsource packages, so the build bundles them and the worker keeps them. `public/_headers` stops Cloudflare caching `sw.js` and the manifest.

## Icons

`scripts/icons/*.svg` are the sources. `just icons` copies the favicon to `public/` and renders the PNG icons with `rsvg-convert`, and `just og-image` renders the link preview `public/og.jpg` in Chromium with the game's Tektur and Orbitron fonts, so it needs no network.

## Development

- `just dev` runs the Vite dev server.
- `just worker` builds and serves `dist/` through `wrangler dev`, the way Cloudflare serves it.
- `just verify` runs lint, type checks, the build, Fallow, the pre-commit hooks, the unit tests and the Playwright tests.

Pushing to `main` deploys through `.github/workflows/deploy.yml`, which needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.

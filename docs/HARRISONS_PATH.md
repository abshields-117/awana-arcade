# Harrison's Path

A standalone offline HTML canvas side-scroller adapted from Harrison's supplied `gemini-code-1796255321089.html`. **Created by Harrison.** This is a playful ninja adventure, not a Scripture retelling or Bible lesson.

## What came from the supplied source

Bob the ninja; both stages and their enemy placements; square-headed skeletons, hopping spiders, the spiked dragon boss; sword and shuriken combat, health, stage-clear and victory gates, sound effects, HUD, and the prominent on-screen credit. The level setup and character drawings retain their original comments linking their designs to Harrison's sketch.

## What was adapted here

The original twilight mountain backdrop was redrawn as a self-contained Canvas landscape with three parallax mountain bands, a tiered pagoda silhouette, bamboo groves, blossom branches, and hanging lanterns. The responsive shell, Arcade Menu link, accessible tablet touch buttons with pointer cancellation and multi-touch, audio-unavailable fallback, longer damage immunity, and restart/input cleanup are Awanacade additions. No external images, fonts, scripts or audio files are requested.

## Controls

- A/D or left/right arrows: move Bob.
- W/up/Space: jump, or begin/continue from a title/intermission.
- J/Z: slash; K/X: throw a shuriken.
- Tablets: on-screen Move, Jump, Slash, and Throw buttons. Jump also begins/continues a stage.
- SFX toggles synthesized sound. Restart begins at stage 1. Arcade Menu returns to `../arcade.html`.

Run `node --test tests/harrisons-path.test.cjs` for focused mechanics. With Playwright installed and the repository served at `127.0.0.1:8765`, the same suite also runs a Chromium route; CI installs Playwright and executes it after the dashboard browser checks. The cabinet link and service-worker cache are integrated in `arcade.html` and `sw.js`.

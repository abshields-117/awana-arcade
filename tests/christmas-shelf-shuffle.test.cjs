const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const gamePath = path.join(__dirname, '..', 'games', 'christmas_shelf_shuffle.html');
const html = () => fs.readFileSync(gamePath, 'utf8');

function core() {
  const source = html().match(/<script id="game-core" type="text\/plain">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(source, 'embedded pure game core must be present');
  const box = { module: { exports: {} } };
  vm.runInNewContext(source, box);
  return box.module.exports;
}

test('Christmas Shelf Shuffle is a versioned playable cabinet with offline support', () => {
  const hub = fs.readFileSync(path.join(__dirname, '..', 'arcade.html'), 'utf8');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const games = hub.slice(hub.indexOf('id="arcade-games"'), hub.indexOf('id="theme-displays"'));
  assert.equal((games.match(/href="games\/christmas_shelf_shuffle\.html\?v=1"/g) || []).length, 1);
  assert.match(games, /CHRISTMAS SHELF SHUFFLE/);
  assert.match(hub, /24 PLAYABLE GAMES • 8 THEMES/);
  assert.match(sw, /awanacade-v40/);
  assert.match(sw, /'\.\/games\/christmas_shelf_shuffle\.html'/);
});

test('standalone Christmas Shelf Shuffle has no external assets and accessible controls', () => {
  assert.ok(fs.existsSync(gamePath), 'game file should exist');
  const page = html();
  assert.match(page, /<!doctype html>/i);
  assert.match(page, /<title>Christmas Shelf Shuffle<\/title>/);
  assert.doesNotMatch(page, /<(?:script|link|img|audio|video)[^>]+(?:src|href)=["'](?:https?:)?\/\//i);
  assert.match(page, /href="\.\.\/arcade\.html"[^>]*>[^<]*Arcade Menu/i);
  for (const id of ['pause-btn', 'mute-btn', 'fullscreen-btn', 'restart-btn', 'left-btn', 'right-btn', 'jump-btn', 'freeze-btn']) {
    assert.match(page, new RegExp(`id="${id}"`), `${id} should exist`);
  }
  assert.match(page, /aria-label="Christmas Shelf Shuffle game"/);
  assert.match(page, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(page, /aspect-ratio:\s*16\s*\/\s*9/);
});

test('new runs are forgiving and include three escalating rounds', () => {
  const { createState, ROUND_CONFIG } = core();
  const state = createState();
  assert.equal(state.hearts, 5);
  assert.equal(state.round, 1);
  assert.equal(state.mode, 'ready');
  assert.equal(state.invulnerableMs, 0);
  assert.equal(ROUND_CONFIG.length, 3);
  assert.ok(ROUND_CONFIG[1].hazardSpeed > ROUND_CONFIG[0].hazardSpeed);
  assert.ok(ROUND_CONFIG[2].lookEveryMs < ROUND_CONFIG[1].lookEveryMs);
  assert.ok(ROUND_CONFIG.every(round => round.hazardSpeed <= 5.5));
});

test('movement axis treats unpressed keys as zero instead of producing NaN', () => {
  const { movementAxis } = core();
  assert.equal(movementAxis(false, true), 1);
  assert.equal(movementAxis(true, false), -1);
  assert.equal(movementAxis(false, false), 0);
});

test('damage costs one heart and grants 1.5 seconds of mercy', () => {
  const { createState, takeDamage } = core();
  const state = createState();
  state.mode = 'playing';
  assert.equal(takeDamage(state), true);
  assert.equal(state.hearts, 4);
  assert.equal(state.invulnerableMs, 1500);
  assert.equal(takeDamage(state), false);
  assert.equal(state.hearts, 4);
});

test('freezing during a look is safe while moving is spotted', () => {
  const { createState, resolveLook } = core();
  const frozen = createState();
  frozen.mode = 'playing'; frozen.looking = true; frozen.frozen = true;
  assert.equal(resolveLook(frozen), 'safe');
  assert.equal(frozen.hearts, 5);
  const moving = createState();
  moving.mode = 'playing'; moving.looking = true; moving.frozen = false;
  assert.equal(resolveLook(moving), 'spotted');
  assert.equal(moving.hearts, 4);
  assert.equal(moving.invulnerableMs, 1500);
});

test('collecting goals advances three rounds then wins and healing is capped', () => {
  const { createState, collectGoodie } = core();
  const state = createState(); state.mode = 'playing'; state.hearts = 4;
  let outcome;
  for (let round = 1; round <= 3; round++) {
    const goal = state.goal;
    for (let i = 0; i < goal; i++) outcome = collectGoodie(state, i % 2 ? 'cookie' : 'ornament');
    if (round < 3) assert.equal(outcome, 'round');
  }
  assert.equal(outcome, 'win');
  assert.equal(state.mode, 'won');
  assert.equal(state.round, 3);
  assert.equal(state.hearts, 5);
  assert.ok(state.score > 0);
});

test('pause freezes simulation clocks', () => {
  const { createState, stepState } = core();
  const state = createState(); state.mode = 'playing'; state.invulnerableMs = 1200; state.lookTimerMs = 500;
  stepState(state, 100);
  assert.equal(state.invulnerableMs, 1100);
  state.paused = true;
  stepState(state, 400);
  assert.equal(state.invulnerableMs, 1100);
  assert.equal(state.lookTimerMs, 400);
});

test('storage fallback and gesture-gated procedural audio are implemented', () => {
  const page = html();
  assert.match(page, /function safeLoadHighScore/);
  assert.match(page, /function safeSaveHighScore/);
  assert.match(page, /sessionHighScore/);
  assert.match(page, /AudioContext|webkitAudioContext/);
  assert.match(page, /function ensureAudio/);
  assert.match(page, /pointerdown[\s\S]*ensureAudio|keydown[\s\S]*ensureAudio/);
  assert.doesNotMatch(page, /\.mp3|\.wav|\.ogg/i);
  assert.match(page, /window\.__shelfShuffle/);
});

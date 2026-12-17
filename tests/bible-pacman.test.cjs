const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const gamePath = path.join(root, 'games', 'bible_pacman.html');
const html = () => fs.readFileSync(gamePath, 'utf8');

test('Bible Pac-Man is a versioned playable cabinet with offline support', () => {
  const hub = fs.readFileSync(path.join(root, 'arcade.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const games = hub.slice(hub.indexOf('id="arcade-games"'), hub.indexOf('id="theme-displays"'));
  assert.equal((games.match(/href="games\/bible_pacman\.html\?v=2"/g) || []).length, 1);
  assert.match(games, /BIBLE PAC-MAN/);
  assert.match(hub, /24 PLAYABLE GAMES • 8 THEMES/);
  assert.match(sw, /awanacade-v41/);
  assert.match(sw, /'\.\/games\/bible_pacman\.html'/);
});

test('standalone Bible Pac-Man has zero external dependencies and accessible controls', () => {
  assert.ok(fs.existsSync(gamePath), 'game file should exist');
  const page = html();
  assert.match(page, /<!doctype html>/i);
  assert.match(page, /<title>Bible Pac-Man<\/title>/);
  assert.doesNotMatch(page, /<(?:script|link|img|audio|video)[^>]+(?:src|href)=["'](?:https?:)?\/\//i);
  assert.doesNotMatch(page, /<script[^>]+src=/i);
  assert.match(page, /class="arcade-back"[^>]*href="\.\.\/arcade\.html"|href="\.\.\/arcade\.html"[^>]*class="arcade-back"/i);
  assert.match(page, /<canvas id="game"[^>]*aria-label="Bible Pac-Man game"/);
  for (const id of ['btn-start', 'btn-rounds', 'btn-practice', 'mute-btn', 'pause-btn', 'pad-up', 'pad-left', 'pad-down', 'pad-right']) {
    assert.match(page, new RegExp(`id="${id}"`), `${id} should exist`);
  }
  assert.match(page, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(page, /AudioContext|webkitAudioContext/);
  assert.doesNotMatch(page, /\.mp3|\.wav|\.ogg/i);
  assert.match(page, /window\.__biblePacman/);
});

test('Bible Pac-Man script parses cleanly and ships 4 maps, 6 ghosts, and 42 referenced trivia questions', () => {
  const page = html();
  const scriptMatch = page.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'inline script must exist');
  new Function(scriptMatch[1]);

  for (const mapName of ['THE WILDERNESS MAZE', 'ANCIENT JERUSALEM', "BABYLON'S LIONS' DEN", 'THE RED SEA CROSSING']) {
    assert.ok(page.includes(mapName), `missing map: ${mapName}`);
  }
  for (const ghost of ['PRIDE', 'DOUBT', 'GREED', 'FEAR', 'ENVY', 'WRATH']) {
    assert.ok(page.includes(`name: '${ghost}'`), `missing ghost: ${ghost}`);
  }
  assert.match(page, /const baseSpeed = Math\.min\(5\.2, 3\.65 \+ roundIndex \* 0\.24\)/);

  const bankMatch = scriptMatch[1].match(/const TRIVIA_BANK = (\[[\s\S]*?\n\]);/);
  assert.ok(bankMatch, 'TRIVIA_BANK must exist');
  const bank = new Function(`return ${bankMatch[1]};`)();
  assert.equal(bank.length, 42);
  for (const item of bank) {
    assert.equal(typeof item.q, 'string');
    assert.ok(item.q.length > 10);
    assert.ok(Array.isArray(item.opts) && item.opts.length === 4);
    assert.ok(Number.isInteger(item.ans) && item.ans >= 0 && item.ans < 4);
    assert.equal(typeof item.ref, 'string');
    assert.match(item.ref, /\d+:\d+/);
  }
});

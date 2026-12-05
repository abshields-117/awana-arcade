const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('Harrison’s Path appears once as a distinct creative game cabinet', () => {
  const hub = read('arcade.html');
  const games = hub.slice(hub.indexOf('id="arcade-games"'), hub.indexOf('id="theme-displays"'));
  const themes = hub.slice(hub.indexOf('id="theme-displays"'), hub.indexOf('id="physical-games"'));
  assert.match(games, /HARRISON'S PATH/);
  assert.match(games, /href="games\/harrisons_path\.html\?v=1"/);
  assert.match(games, /Created by Harrison/);
  assert.doesNotMatch(themes, /harrisons_path/);
  assert.equal((games.match(/href="games\/harrisons_path\.html\?v=1"/g) || []).length, 1);
  assert.match(hub, /22 PLAYABLE GAMES • 6 THEMES/);
});

test('Harrison’s Path and dashboard are precached for fresh-query offline launches', () => {
  const sw = read('sw.js');
  assert.match(sw, /awanacade-v34/);
  assert.match(sw, /'\.\/games\/harrisons_path\.html'/);
  assert.match(sw, /ignoreSearch:\s*true/);
});

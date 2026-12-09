const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('Arctic Extraction appears once as a distinct creative game cabinet', () => {
  const hub = read('arcade.html');
  const games = hub.slice(hub.indexOf('id="arcade-games"'), hub.indexOf('id="theme-displays"'));
  const themes = hub.slice(hub.indexOf('id="theme-displays"'), hub.indexOf('id="physical-games"'));
  assert.match(games, /ARCTIC EXTRACTION/);
  assert.match(games, /href="games\/arctic_extraction\.html\?v=1"/);
  assert.doesNotMatch(themes, /arctic_extraction/);
  assert.equal((games.match(/href="games\/arctic_extraction\.html\?v=1"/g) || []).length, 1);
  assert.match(hub, /22 PLAYABLE GAMES • 8 THEMES/);
});

test('Arctic Extraction game file exists, is standalone, and precached for offline launches', () => {
  const sw = read('sw.js');
  assert.match(sw, /awanacade-v38/);
  assert.match(sw, /'\.\/games\/arctic_extraction\.html'/);
  assert.match(sw, /'\.\/js\/three\.min\.js'/);
  assert.match(sw, /'\.\/js\/peerjs\.min\.js'/);
  assert.match(sw, /ignoreSearch:\s*true/);

  const game = read('games/arctic_extraction.html');
  assert.match(game, /<title>ARCTIC EXTRACTION/);
  assert.match(game, /src="\.\.\/js\/three\.min\.js"/);
  assert.match(game, /src="\.\.\/js\/peerjs\.min\.js"/);
  assert.match(game, /__GAME__/);
  assert.ok(fs.existsSync(path.join(root, 'js/three.min.js')));
  assert.ok(fs.existsSync(path.join(root, 'js/peerjs.min.js')));
});

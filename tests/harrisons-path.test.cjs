const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const gamePath = path.join(__dirname, '../games/harrisons_path.html');
const source = () => fs.readFileSync(gamePath, 'utf8');

function simulation() {
  const code = source().match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(code, 'inline game script is present');
  const events = {};
  const ctx = new Proxy({}, { get: (obj, key) => obj[key] || (() => ({ addColorStop() {} })) });
  const elements = {
    game: { width: 960, height: 540, getContext: () => ctx },
    'mute-btn': {}, 'restart-btn': {}
  };
  const sandbox = {
    document: { getElementById: id => elements[id], querySelectorAll: () => [] },
    window: { addEventListener: (name, fn) => { events[name] = fn; } },
    requestAnimationFrame: () => {}, setTimeout: () => {}, console, Math
  };
  const probe = `globalThis.probe = { loadLevel, startGame, update, damageEnemy, hurtBob, get state() { return state; }, get level() { return level; }, get enemies() { return enemies; }, get projectiles() { return projectiles; }, get bob() { return bob; }, get finishFlag() { return finishFlag; } };`;
  vm.runInNewContext(code.replace(/\}\)\(\);\s*$/, probe + '\n})();'), sandbox);
  return { probe: sandbox.probe, events, elements };
}

test('standalone title, credit, navigation and no external resources', () => {
  const html = source();
  assert.match(html, /<title>Harrison's Path/);
  assert.match(html, /Created by Harrison/);
  assert.match(html, /href="\.\.\/arcade\.html"/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=|<img[^>]+src=/);
});

test('source gameplay keeps Bob, two distinct stages and gated dragon finish', () => {
  const { probe: p } = simulation();
  assert.equal(p.bob.hp, 6);
  assert.equal(p.level, 1);
  assert.equal(p.enemies.length, 4);
  assert.deepEqual(Array.from(p.enemies, e => e.type), ['skeleton','spider','spider','skeleton']);
  p.startGame(2);
  assert.equal(p.level, 2);
  assert.equal(p.enemies.filter(e => e.type === 'dragon').length, 1);
  assert.equal(p.enemies.find(e => e.type === 'dragon').hp, 14);
  p.bob.x = p.finishFlag.x;
  p.update();
  assert.equal(p.state, 'PLAY', 'cannot skip dragon');
  for (const enemy of p.enemies) enemy.dead = true;
  p.update();
  assert.equal(p.state, 'VICTORY');
});

test('slash, shuriken and temporary immunity work in the actual loop', () => {
  const { probe: p, events } = simulation();
  p.startGame(1);
  const skeleton = p.enemies[0];
  p.bob.x = skeleton.x - 65;
  events.keydown({ code: 'KeyJ', preventDefault() {} });
  p.update();
  assert.equal(skeleton.hp, 1);
  events.keyup({ code: 'KeyJ' });
  // Freeze frames after slash, then throw.
  for (let i = 0; i < 4; i++) p.update();
  events.keydown({ code: 'KeyK', preventDefault() {} });
  p.update();
  assert.ok(p.projectiles.some(projectile => projectile.type === 'shuriken'));
  p.hurtBob(1, 1);
  const hp = p.bob.hp;
  p.hurtBob(1, 1);
  assert.equal(p.bob.hp, hp, 'invulnerability prevents stacked damage');
});

test('landscape contains layered mountain silhouettes, bamboo and architectural art', () => {
  const html = source();
  assert.match(html, /drawBackground/);
  assert.match(html, /bamboo/i);
  assert.match(html, /mountain/i);
  assert.match(html, /pagoda|torii/i);
  assert.match(html, /blossom|lantern/i);
});

test('pointer controls include movement, jump, slash and throw with release handling', () => {
  const html = source();
  for (const action of ['left', 'right', 'jump', 'slash', 'throw']) assert.match(html, new RegExp(`data-action="${action}"`));
  assert.match(html, /pointercancel/);
  assert.match(html, /blur/);
});

test('hybrid touch Chromebooks retain on-screen controls', () => {
  assert.match(source(), /@media \(any-pointer:\s*coarse\)\s*\{\s*#touch-controls\s*\{\s*display:\s*flex/);
});

test('real Chromium route: keyboard, touch, mute, restart and menu on Chromebook/tablet widths', { timeout: 60000 }, async t => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (_) { t.skip('Playwright not installed'); return; }
  const base = process.env.ARCADE_BASE || 'http://127.0.0.1:8765';
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [{ width: 1366, height: 768, touch: false }, { width: 390, height: 844, touch: true }]) {
      const context = await browser.newContext({ viewport, hasTouch: viewport.touch });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      // Audio must be optional even when browser audio interfaces are missing.
      await page.addInitScript(() => {
        Object.defineProperty(window, 'AudioContext', { value: undefined });
        Object.defineProperty(window, 'webkitAudioContext', { value: undefined });
      });
      const response = await page.goto(`${base}/games/harrisons_path.html`, { waitUntil: 'load' });
      assert.equal(response.status(), 200);
      assert.match(await page.title(), /Harrison's Path/);
      assert.equal(await page.locator('.arcade-back').getAttribute('href'), '../arcade.html');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal overflow');
      assert.ok(await page.locator('canvas').isVisible());
      const before = await page.locator('canvas').screenshot();
      if (viewport.touch) {
        const start = await page.locator('[data-action="jump"]').boundingBox();
        await page.touchscreen.tap(start.x + start.width / 2, start.y + start.height / 2);
      } else {
        await page.keyboard.press('Enter');
      }
      await page.waitForTimeout(100);
      assert.notDeepEqual(await page.locator('canvas').screenshot(), before, 'title gives way to play');
      if (viewport.touch) {
        const left = page.locator('[data-action="left"]');
        assert.ok(await left.isVisible());
        const box = await left.boundingBox();
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        for (const action of ['right', 'jump', 'slash', 'throw']) {
          const control = page.locator(`[data-action="${action}"]`);
          assert.ok(await control.isVisible());
          const rect = await control.boundingBox();
          await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
        }
      } else {
        await page.keyboard.down('ArrowRight');
        await page.waitForTimeout(300);
        await page.keyboard.up('ArrowRight');
        await page.keyboard.press('Space');
        await page.keyboard.press('KeyJ');
        await page.keyboard.press('KeyK');
      }
      await page.locator('#mute-btn').click();
      assert.equal(await page.locator('#mute-btn').textContent(), 'SFX: OFF');
      await page.locator('#restart-btn').click();
      assert.deepEqual(errors, [], `browser errors at width ${viewport.width}`);
      await page.locator('.arcade-back').click();
      await page.waitForURL(/arcade\.html/);
      await context.close();
    }
  } finally { await browser.close(); }
});

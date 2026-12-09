const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const gamePath = path.join(root, 'games', 'bethlehem_night.html');

test('Bethlehem Night is a self-contained Awanacade living scene', () => {
  const html = fs.readFileSync(gamePath, 'utf8');
  assert.match(html, /<title>Bethlehem Night/);
  assert.doesNotMatch(html, /<(?:script|link|img|audio|video|source)[^>]+(?:src|href)=["']https?:/i);
  assert.match(html, /href="\.\.\/arcade\.html"/);
  assert.match(html, /ARCADE MENU/);
  for (const id of ['btnPause', 'btnFullscreen', 'btnFireflies', 'btnCRT', 'status']) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /visibilitychange/);
  assert.match(html, /addEventListener\('pointerdown'/);
  assert.match(html, /role="status"/);
  assert.match(html, /traditional artistic star and cave setting/);
  assert.match(html, /drawNativityCave/);
  assert.match(html, /drawShepherdCamp/);
  assert.match(html, /updateAndDrawAnimals/);
  assert.match(html, /spawnShootingStar/);
});

const browserTest = process.env.ARCADE_URL ? test : test.skip;

browserTest('Bethlehem Night controls, pause, calm mode, visibility, touch, and responsive layout work in Chromium', async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const requests = [];
    page.on('request', request => requests.push(request.url()));
    await page.goto(`${process.env.ARCADE_URL}/games/bethlehem_night.html`);
    await page.waitForFunction(() => initialDrawn === true);

    const pixels = () => page.locator('#c').evaluate(canvas => canvas.toDataURL());
    const moving = await pixels();
    await page.waitForTimeout(250);
    assert.notEqual(await pixels(), moving, 'ambient scene should animate');

    await page.getByRole('button', { name: 'Pause scene' }).click();
    const frozenPixels = await pixels();
    const frozenState = await page.evaluate(() => ({ simTime, stars: shootingStars.length }));
    await page.waitForTimeout(350);
    assert.equal(await pixels(), frozenPixels, 'pause must freeze exact canvas pixels');
    assert.deepEqual(await page.evaluate(() => ({ simTime, stars: shootingStars.length })), frozenState);
    assert.equal(await page.getByRole('button', { name: 'Resume scene' }).getAttribute('aria-pressed'), 'true');

    await page.keyboard.press('KeyP');
    await page.waitForTimeout(200);
    assert.notEqual(await pixels(), frozenPixels, 'P resumes animation');
    await page.keyboard.press('KeyF');
    assert.equal(await page.locator('#btnFireflies').getAttribute('aria-pressed'), 'false');
    await page.keyboard.press('KeyS');
    assert.ok(await page.locator('#crt').evaluate(element => element.classList.contains('off')));

    const starCount = await page.evaluate(() => shootingStars.length);
    await page.locator('#c').tap({ position: { x: 300, y: 70 } });
    assert.equal(await page.evaluate(() => shootingStars.length), starCount + 1, 'touching sky adds a shooting star');

    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => Boolean(document.fullscreenElement));
    assert.equal(await page.getByRole('button', { name: 'Exit fullscreen' }).count(), 1);
    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => !document.fullscreenElement);

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const hiddenPixels = await pixels();
    const hiddenTime = await page.evaluate(() => simTime);
    await page.waitForTimeout(250);
    assert.equal(await pixels(), hiddenPixels);
    assert.equal(await page.evaluate(() => simTime), hiddenTime, 'hidden page freezes simulation time');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const canvasRatio = await page.locator('#c').evaluate(canvas => {
      const box = canvas.getBoundingClientRect();
      return { display: box.width / box.height, pixels: canvas.width / canvas.height };
    });
    assert.ok(Math.abs(canvasRatio.display - canvasRatio.pixels) < 0.01, 'mobile layout preserves pixel-art aspect ratio');
    for (const selector of ['.arcade-menu', '#btnPause', '#btnFullscreen', '#btnFireflies', '#btnCRT']) {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= 390, `${selector} stays on mobile viewport`);
    }

    const reduced = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const calm = await reduced.newPage();
    calm.on('pageerror', error => errors.push(error.message));
    await calm.goto(`${process.env.ARCADE_URL}/games/bethlehem_night.html?calm-test`);
    await calm.waitForFunction(() => initialDrawn === true && reducedMotion === true);
    const calmPixels = await calm.locator('#c').evaluate(canvas => canvas.toDataURL());
    const calmTime = await calm.evaluate(() => simTime);
    await calm.waitForTimeout(300);
    assert.equal(await calm.locator('#c').evaluate(canvas => canvas.toDataURL()), calmPixels);
    assert.equal(await calm.evaluate(() => simTime), calmTime);
    assert.ok(await calm.locator('#btnPause').isDisabled());
    assert.ok(await calm.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await reduced.close();

    assert.deepEqual(errors, []);
    const external = requests.filter(url => !url.startsWith(process.env.ARCADE_URL));
    assert.deepEqual(external, [], `unexpected external requests: ${external.join(', ')}`);
    await context.close();
  } finally {
    await browser.close();
  }
});

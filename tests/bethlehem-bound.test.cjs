const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const gamePath = path.join(__dirname, '..', 'games', 'bethlehem_bound.html');
const html = fs.readFileSync(gamePath, 'utf8');
const hub = fs.readFileSync(path.join(__dirname, '..', 'arcade.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

function jsonConst(name) {
  const match = html.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\n\\]);`));
  assert.ok(match, `${name} must be a JSON-compatible array`);
  return JSON.parse(match[1]);
}

test('Bethlehem Bound is the final Themes entry and has a fresh offline cache entry', () => {
  const games = hub.slice(hub.indexOf('id="arcade-games"'), hub.indexOf('id="theme-displays"'));
  const themes = hub.slice(hub.indexOf('id="theme-displays"'), hub.indexOf('id="physical-games"'));
  assert.doesNotMatch(games, /bethlehem_bound\.html/);
  assert.equal((themes.match(/href="games\/bethlehem_bound\.html\?v=2"/g) || []).length, 1);
  assert.match(themes, /BETHLEHEM BOUND/);
  assert.ok(themes.lastIndexOf('BETHLEHEM BOUND') > themes.lastIndexOf('RETRO SCREENSAVER'));
  assert.match(hub, /22 PLAYABLE GAMES • 8 THEMES/);
  assert.match(sw, /awanacade-v38/);
  assert.match(sw, /'\.\/games\/bethlehem_bound\.html'/);
});

test('setup supports exactly two or three named teams and links back to the arcade', () => {
  assert.match(html, /id="teamCount"/);
  assert.match(html, /<option value="2"/);
  assert.match(html, /<option value="3"/);
  assert.match(html, /id="t2"/);
  assert.match(html, /href="\.\.\/arcade\.html"/);
});

test('Creation and Flood bonus is optional, default off, and adds eight referenced questions', () => {
  assert.match(html, /id="creationBonus"[^>]*type="checkbox"/);
  assert.doesNotMatch(html, /id="creationBonus"[^>]*checked/);
  const bonus = jsonConst('BONUS_TRIVIA');
  assert.equal(bonus.length, 8);
  assert.equal(jsonConst('TRIVIA').length, 20, 'Christmas questions remain intact');
  bonus.forEach(q => {
    assert.match(q.reference, /^Genesis [1-7]:\d+/);
    assert.equal(q.choices.length, 4);
    assert.ok(q.explanation.length >= 12);
  });
  assert.match(html, /bonusEnabled/);
  assert.match(html, /CREATION & FLOOD BONUS ROUND/);
});

test('four rounds contain five non-repeating trivia questions each', () => {
  const questions = jsonConst('TRIVIA');
  assert.equal(questions.length, 20);
  assert.deepEqual([...new Set(questions.map(q => q.id))].length, 20);
  for (let round = 1; round <= 4; round++) {
    assert.equal(questions.filter(q => q.round === round).length, 5, `round ${round}`);
  }
  for (const q of questions) {
    assert.equal(q.choices.length, 4, q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, q.id);
    assert.ok(q.explanation.length >= 12, q.id);
  }
});

test('Bible trivia stays the majority while holiday fun stays kid-friendly', () => {
  const questions = jsonConst('TRIVIA');
  const bible = questions.filter(q => q.kind === 'BIBLE');
  const fun = questions.filter(q => q.kind !== 'BIBLE');
  assert.equal(bible.length, 12);
  assert.equal(fun.length, 8);
  bible.forEach(q => assert.match(q.reference, /^(Luke|Matthew) [12]:\d+/));
  fun.forEach(q => assert.equal(q.reference, 'HOLIDAY FUN'));
  assert.doesNotMatch(html, /NON-BIBLICAL|NOT SCRIPTURE/i);
  bible.forEach(q => assert.match(q.prompt, /^According to (the Bible|Scripture|Luke|Matthew)/));
  assert.deepEqual(fun.map(q => q.choices[q.answer]), [
    'Max', 'It doesn’t have legs', 'Olaf', 'Santa Pause',
    'A silver sleigh bell', 'A puddle', 'Six', 'They felt crummy'
  ]);
  assert.equal(jsonConst('RIDDLE_SWAP_BANK').length, 12);
  assert.equal(jsonConst('HOLIDAY_TRIVIA_SWAP_BANK').length, 11);
  const coverage = bible.map(q => q.reference).join(' ');
  for (const chapter of ['Luke 1:', 'Luke 2:', 'Matthew 1:', 'Matthew 2:']) assert.match(coverage, new RegExp(chapter));
  assert.doesNotMatch(bible.map(q => `${q.prompt} ${q.explanation}`).join(' '), /exactly three wise men|innkeeper said|in a stable|wise men.*manger/i);
});

test('game-show controls and fair operator selection are present', () => {
  assert.match(html, /A = .*BUZZ/i);
  assert.match(html, /SPACE = .*BUZZ/i);
  assert.match(html, /L = .*BUZZ/i);
  assert.match(html, /TRIVIA_SECONDS\s*=\s*15/);
  assert.match(html, /function buzzTeam\s*\(/);
  assert.match(html, /function chooseTriviaAnswer\s*\(/);
  assert.match(html, /function skipTrivia\s*\(/);
  assert.match(html, /function chooseOperator\s*\(/);
  assert.doesNotMatch(html, /curTeam\s*=\s*stageIdx\s*%\s*2/);
});

test('original four mini-games and their mechanics remain in the file', () => {
  for (const fn of ['initS1', 'updateS1', 'initS2', 'updateS2', 'initS3', 'updateS3', 'initS4', 'updateS4', 'genMaze']) {
    assert.match(html, new RegExp(`function ${fn}\\s*\\(`), fn);
  }
  for (const title of ["THE ANGEL'S MESSAGE", 'ROAD TO BETHLEHEM', "SHEPHERD'S WATCH", 'BEHOLD, A SIGN']) assert.ok(html.includes(title));
});

test('host guide, timer, reveal, recitation guard, scoreboard buzz, and test hooks are exposed', () => {
  assert.match(html, /HOST QUICK GUIDE/);
  assert.match(html, /function drawScoreboard\s*\(/);
  assert.match(html, /scoreRects/);
  assert.match(html, /recitationAwarded/);
  assert.match(html, /answer reveal/i);
  assert.match(html, /window\.__BETHLEHEM_TEST__/);
});

test('Chromium runs three-team buzzer, rebound, operator, and one-time recitation flow', { timeout: 30000 }, async t => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch { return t.skip('playwright not installed; set NODE_PATH to arcade-test-tools/node_modules'); }
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const errors = [];
  let browser;
  try {
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(`http://127.0.0.1:${server.address().port}/bethlehem_bound.html`);
    const result = await page.evaluate(() => {
      const h = window.__BETHLEHEM_TEST__;
      h.start(3);
      const first = h.buzzTeam(0), locked = h.buzzTeam(1), wrong = h.chooseTriviaAnswer(2);
      const rebound = h.buzzTeam(1), correct = h.chooseTriviaAnswer(0);
      h.skipTrivia();
      for (let i = 0; i < 4; i++) { h.skipTrivia(); h.skipTrivia(); }
      const operatorMode = h.getState().mode;
      h.chooseOperator(2);
      h.awardRecite(); h.awardRecite();
      return { first, locked, wrong, rebound, correct, operatorMode, state: h.getState() };
    });
    assert.equal(result.first, true);
    assert.equal(result.locked, false);
    assert.equal(result.wrong, false);
    assert.equal(result.rebound, true);
    assert.equal(result.correct, true);
    assert.equal(result.operatorMode, 'operator');
    assert.equal(result.state.mode, 'intro');
    assert.equal(result.state.curTeam, 2);
    assert.deepEqual(result.state.teams.map(team => team.score), [0, 100, 100]);
    assert.deepEqual(errors, []);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

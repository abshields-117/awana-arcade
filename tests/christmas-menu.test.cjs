const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const hub = fs.readFileSync(path.join(__dirname, '..', 'arcade.html'), 'utf8');

test('Awanacade hub carries a festive Christmas presentation without external assets', () => {
  assert.match(hub, /<body class="christmas-hub">/);
  assert.match(hub, /class="christmas-lights"[^>]*aria-hidden="true"/);
  assert.ok((hub.match(/class="christmas-bulb/g) || []).length >= 12, 'at least twelve decorative lights');
  assert.match(hub, /class="hub-snow"[^>]*aria-hidden="true"/);
  assert.ok((hub.match(/class="hub-snowflake/g) || []).length >= 18, 'at least eighteen snowflakes');
  assert.match(hub, /MERRY CHRISTMAS FROM AWANACADE/);
  assert.match(hub, /CHRISTMAS AT AWANACADE/);
  assert.doesNotMatch(hub, /https?:\/\/[^"']+\.(?:png|jpg|jpeg|gif|webp|mp3|wav)/i);
});

test('Christmas effects respect reduced motion and do not block interaction', () => {
  assert.match(hub, /\.hub-snow\s*\{[^}]*pointer-events:\s*none/s);
  assert.match(hub, /\.christmas-lights\s*\{[^}]*pointer-events:\s*none/s);
  assert.match(hub, /@media\s*\(prefers-reduced-motion:\s*reduce\)[^{]*\{[\s\S]*?\.hub-snowflake[^{]*\{[^}]*animation:\s*none/s);
});

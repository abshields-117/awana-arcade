const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('Bethlehem Night is listed once under Themes and not among playable games',()=>{
 const hub=read('arcade.html');
 const games=hub.slice(hub.indexOf('id="arcade-games"'),hub.indexOf('id="theme-displays"'));
 const themes=hub.slice(hub.indexOf('id="theme-displays"'),hub.indexOf('id="physical-games"'));
 assert.doesNotMatch(games,/bethlehem_night\.html/);
 assert.match(themes,/BETHLEHEM NIGHT/);
 assert.match(themes,/href="games\/bethlehem_night\.html\?v=1"/);
 assert.match(themes,/Luke 2:1–20/);
 assert.match(themes,/artistic visualization/i);
 assert.equal((themes.match(/href="games\/bethlehem_night\.html\?v=1"/g)||[]).length,1);
 assert.match(hub,/23 PLAYABLE GAMES • 7 THEMES/);
 assert.match(hub,/7 INTERACTIVE ENVIRONMENTS · NOT ARCADE GAMES/);
});

test('Bethlehem Night is included in a fresh offline cache',()=>{
 const sw=read('sw.js');
 assert.match(sw,/awanacade-v37/);
 assert.match(sw,/'\.\/games\/bethlehem_night\.html'/);
 assert.match(sw,/ignoreSearch:\s*true/);
});

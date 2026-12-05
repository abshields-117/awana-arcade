const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
const games=['breakout','lunarlander','neon-vector-asteroids','orbital_golf','pong'];
test('five supplied standalone titles are linked, cached, and self-contained',()=>{
 const hub=read('arcade.html'),sw=read('sw.js');
 for(const name of games){const file=`games/${name}.html`;const html=read(file);assert.match(hub,new RegExp(`href="${file.replaceAll('.','\\.')}\\?v=`));assert.ok(sw.includes(`'./${file}'`),file);assert.match(html,/href="\.\.\/arcade\.html"/);assert.doesNotMatch(html,/<script[^>]+src=|https?:\/\/|\bfetch\s*\(|\beval\s*\(/i);}
 assert.doesNotMatch(hub,/orbital_golf_endless\.js/);
});
test('cabinet blocks expose an icon, description, category, controls, search and filters before script runs',()=>{
 const hub=read('arcade.html');assert.match(hub,/id="game-search"[^>]*aria-label=/);assert.match(hub,/id="genre-filter"/);assert.match(hub,/id="search-results"/);
 assert.match(hub,/:is\(#arcade-games,#theme-displays\)\.arcade-grid\s*\{[^}]*repeat\(auto-fill,\s*minmax/s);
 assert.doesNotMatch(hub,/#arcade-games \.game-card > div\s*\{display:contents/);
 const section=hub.slice(hub.indexOf('id="arcade-games"'),hub.indexOf('id="theme-displays"'));
 for(const attr of ['class="game-card"','class="game-desc"','data-category="','class="controls-hint"','class="game-icon"'])assert.equal((section.split(attr).length-1),22,attr);
});
test('ambient displays and interactive scene-builders have a separate Themes shelf',()=>{
 const hub=read('arcade.html');
 const games=hub.slice(hub.indexOf('id="arcade-games"'),hub.indexOf('id="theme-displays"'));
 const themes=hub.slice(hub.indexOf('id="theme-displays"'),hub.indexOf('id="physical-games"'));
 assert.ok(themes.length>100,'Themes shelf exists');
 for(const title of ['RETRO SCREENSAVER','EDEN EXPLORER','GARDEN ARCHITECT','CREATION ARCHITECT','EDEN · A LIVING GARDEN']) {
  assert.ok(themes.includes(`>${title}</h3>`),title);
  assert.ok(!games.includes(`>${title}</h3>`),title+' should not appear among games');
 }
 assert.ok(themes.includes('NOAH\'S ARK · DELUGE SCREENSAVER'));
 assert.ok(themes.includes('data-category="themes"'));
 assert.match(hub,/value="themes"/);
 assert.match(hub,/22 PLAYABLE GAMES • 6 THEMES/);
});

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
 assert.match(hub,/#arcade-games\.arcade-grid\s*\{[^}]*repeat\(auto-fill,\s*minmax/s);
 assert.doesNotMatch(hub,/#arcade-games \.game-card > div\s*\{display:contents/);
 const section=hub.slice(hub.indexOf('id="arcade-games"'),hub.indexOf('id="physical-games"'));
 for(const attr of ['class="game-card"','class="game-desc"','data-category="','class="controls-hint"','class="game-icon"'])assert.equal((section.split(attr).length-1),26,attr);
});

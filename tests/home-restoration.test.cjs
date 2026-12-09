const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('the public entry points go straight to the original arcade hub',()=>{
 const entry=read('index.html'),hub=read('arcade.html'),manifest=JSON.parse(read('manifest.json'));
 assert.match(entry,/<meta\s+http-equiv="refresh"\s+content="0;url=arcade\.html"/i);
 assert.match(entry,/location\.replace\(['"]arcade\.html['"]\)/);
 assert.doesNotMatch(entry,/COVENANT\/\/TERMINAL|SYSTEM DOWN|RUN FLOOD\.EXE/);
 assert.equal(manifest.start_url,'./arcade.html');
 assert.match(hub,/<title>AWANACADE — 80s\/90s Retro Bible Arcade<\/title>/);
 assert.doesNotMatch(hub,/MoR SUPPORT DISPLAY|OPEN TERMINAL|RELOCK SESSION|mode=mor/);
});
test('the archived mission and display remain directly available without a hub takeover',()=>{
 const terminal=read('terminal.html'),screen=read('games/retro_screensaver.html'),sw=read('sw.js');
 assert.match(terminal,/COVENANT\/\/TERMINAL/);
 assert.match(terminal,/RUN FLOOD\.EXE/);
 assert.match(terminal,/js\/terminal-missions\.js/);
 assert.match(screen,/id="morMode"/);
 assert.match(sw,/awanacade-v36/);
 for(const file of ['./index.html','./arcade.html','./terminal.html','./js/terminal-missions.js'])assert.ok(sw.includes(`'${file}'`),file);
 assert.match(sw,/ignoreSearch:\s*true/);
});

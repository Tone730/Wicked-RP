'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const h=require('../lib/harvest4');
test('live presence twitch streaming, kick falls back to card',()=>{
 const t=h.livePresence({platform:'Twitch',channel:'wickz',title:'Ranked grind',url:'https://twitch.tv/wickz',viewers:1234});
 assert.equal(t.type,1);assert.equal(t.streamUrl,'https://twitch.tv/wickz');
 assert.match(t.state,/1,234 watching/);assert.equal(t.buttons[0].label,'🔴 Watch Live');
 const k=h.livePresence({platform:'Kick',channel:'wickz',title:'Live now',url:'https://kick.com/wickz'});
 assert.equal(k.type,0);assert.equal(k.streamUrl,null);assert.equal(k.buttons[0].url,'https://kick.com/wickz');
 assert.ok(h.GO_LIVE_CHECKLIST.length>=5);});
test('focus + break presence timers',()=>{
 const now=1700000000000;
 const f=h.focusPresence({task:'shipping v3.10',round:2,rounds:4,minutes:25,now});
 assert.match(f.details,/shipping/);assert.match(f.state,/Round 2\/4/);
 assert.equal(f.endTimestamp-now,25*60000);
 const b=h.focusPresence({breakMode:true,minutes:5,now});
 assert.match(b.details,/break/i);assert.equal(b.endTimestamp-now,5*60000);});
test('calendar + game session + weather',()=>{
 const now=1700000000000;
 const c=h.calendarPresence({title:'Server event',startsAt:now+90*60000,location:'WickzLeakz',now});
 assert.match(c.state,/starts in 1h 30m/);assert.equal(c.endTimestamp,now+90*60000);
 assert.equal(h.calendarPresence({}),null);
 const g=h.gameSessionPresence({game:'FiveM',mode:'RP',map:'Los Santos',rank:'Diamond',partySize:3,partyMax:5,joinUrl:'https://example.com/join'});
 assert.match(g.state,/Diamond/);assert.equal(g.partySize,3);assert.equal(g.partyMax,5);
 const w=h.weatherPresence({city:'Philadelphia',temp:72,condition:'Sunny',high:80,low:60});
 assert.match(w.details,/☀️ Philadelphia · 72°F/);assert.match(w.state,/H 80°F \/ L 60°F/);
 assert.equal(h.weatherPresence({}),null);});
test('profile pack export/import round-trip + junk rejected',()=>{
 const pack=h.exportProfilePack({name:'Mine',profiles:[{id:'a',name:'Main',activity:{details:'Hi there',type:0}}],activeProfile:'a'});
 assert.equal(pack.kind,'wicked-rp-profile-pack');
 const back=h.importProfilePack(JSON.stringify(pack));
 assert.equal(back.ok,true);assert.equal(back.profiles[0].name,'Main');assert.equal(back.activeProfile,'a');
 assert.equal(h.importProfilePack('not json').ok,false);
 assert.equal(h.importProfilePack({kind:'other',profiles:[1]}).ok,false);
 assert.equal(h.importProfilePack({profiles:[]}).ok,false);});
test('browser media import, incognito = no presence',()=>{
 const a=h.browserMediaImport(JSON.stringify({service:'YouTube Music',title:'Song',artist:'Artist',url:'https://music.youtube.com/watch?v=x',cover:'https://example.com/c.jpg'}));
 assert.equal(a.type,2);assert.match(a.details,/Song/);assert.equal(a.buttons[0].label,'▶ Play');
 const v=h.browserMediaImport({service:'Netflix',title:'A Movie',url:'https://netflix.com/title/1'});
 assert.equal(v.type,3);
 assert.equal(h.browserMediaImport({service:'YouTube',title:'Secret',incognito:true}),null);
 assert.equal(h.browserMediaImport('junk'),null);});

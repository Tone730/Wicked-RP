'use strict';const test=require('node:test');const assert=require('node:assert/strict');
const h=require('../lib/harvest');
test('process detection + eco polling',()=>{
 const rules=[{process:'code.exe',priority:1},{process:'valorant.exe',priority:5}];
 assert.equal(h.matchProcessRule(rules,['Code.exe','VALORANT.EXE']).process,'valorant.exe');
 assert.equal(h.matchProcessRule(rules,['notepad.exe']),null);
 assert.equal(h.ecoPollMs(0),3000);assert.equal(h.ecoPollMs(20),10000);});
test('hardware monitor + widgets',()=>{
 const a=h.hardwarePresence({cpu:50,gpuTemp:67,ram:61,battery:84,charging:true});
 assert.match(a.details,/CPU 50%/);assert.match(a.details,/GPU 67/);assert.match(a.state,/84%/);
 assert.match(h.progressWidget('Goal',50,100),/50%/);assert.ok(h.clockWidget(new Date(0)));});
test('browser media + privacy',()=>{
 const a=h.browserMediaPresence({url:'https://www.twitch.tv/someone',title:'Live run',
  channel:'someone',durationSec:3600,positionSec:600,now:1700000000000});
 assert.equal(a.type,3);assert.match(a.buttons[0].label,/Twitch/);
 assert.equal(h.browserMediaPresence({url:'https://www.twitch.tv/x',incognito:true}),null);
 assert.equal(h.siteForUrl('https://music.youtube.com/watch?v=x').id,'youtube-music');});
test('themes schedules priority',()=>{
 assert.ok(h.THEME_PRESETS.length>=8);assert.match(h.themeCss('matrix'),/--accent/);
 assert.equal(h.pickSource({media:1,game:1}),'game');
 const r=h.scheduleDecision([{start:'00:00',end:'23:59',days:[],priority:1,name:'a'},
  {start:'00:00',end:'23:59',days:[],priority:9,name:'b'}],new Date());
 assert.equal(r.name,'b');});
test('crp presets json + ini roundtrip',()=>{
 const out=h.exportCrp({name:'Mine',activity:{details:'Hi there',state:'Yo',
  buttons:[{label:'Join',url:'https://discord.gg/x'}]}});
 const back=h.parseCrp(out);assert.equal(back.activity.details,'Hi there');
 assert.equal(back.activity.buttons[0].label,'Join');
 const ini=h.parseCrp('Details=Hello world\nState=Testing\nButton1Text=Site\nButton1Url=https://example.com');
 assert.equal(ini.activity.details,'Hello world');});
test('strict validation readable errors',()=>{
 const bad=h.validatePresenceStrict({details:'x',type:1,
  buttons:[{label:'a'.repeat(40),url:'http://x.com'}],partySize:9,partyMax:5});
 assert.equal(bad.ok,false);assert.ok(bad.errors.length>=4);
 assert.equal(h.validatePresenceStrict({details:'Hello',state:'World'}).ok,true);});

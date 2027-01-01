'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const h=require('../lib/harvest3');const sb=require('../lib/soundboard');
test('coding title parse + privacy hides',()=>{
 const p=h.parseEditorTitle('main.js - Wicked-RP - Visual Studio Code');
 assert.equal(p.editor,'VS Code');assert.equal(p.file,'main.js');
 assert.equal(p.workspace,'Wicked-RP');assert.equal(p.language,'JavaScript');
 const a=h.codingPresence({title:'main.js - Wicked-RP - Visual Studio Code'});
 assert.match(a.details,/VS Code/);assert.match(a.state,/main\.js/);
 const hidden=h.codingPresence({title:'secret.py - PrivateRepo - Cursor',hideFile:true,hideWorkspace:true});
 assert.doesNotMatch(hidden.state,/secret|PrivateRepo/);assert.match(hidden.state,/Python/);});
test('watch presence tv/movie/minimal',()=>{
 const a=h.watchPresence({title:'Some Show',kind:'tv',season:2,episode:5,episodeTitle:'The One',progressPct:42,linkUrl:'https://example.com/show'});
 assert.equal(a.type,3);assert.match(a.state,/S02E05/);assert.match(a.state,/42%/);
 assert.equal(a.buttons[0].label,'🎬 View Title');
 const m=h.watchPresence({title:'Some Show',kind:'tv',season:2,episode:5,minimal:true});
 assert.equal(m.state,'Watching a show');
 assert.equal(h.watchPresence({title:''}),null);});
test('lastfm card pills, no key needed',()=>{
 const a=h.lastfmPresence({username:'wickz730',artist:'Artist',title:'Song',album:'Album'});
 assert.equal(a.type,2);assert.match(a.details,/Song/);
 assert.equal(a.buttons.length,2);assert.match(a.buttons[0].url,/last\.fm\/user\/wickz730/);
 assert.equal(h.lastfmPresence({}),null);});
test('private browsing mask + witty + energy',()=>{
 assert.equal(h.isPrivateTitle('Google - Incognito'),true);
 assert.equal(h.maskTitle('Bank - InPrivate'),'**********');
 const a=h.activityPresence({app:'Chrome',title:'Bank - Incognito'});
 assert.doesNotMatch(a.state,/Bank/);assert.match(a.state,/Private/);
 assert.match(h.wittyLine('VS Code',1),/VS Code/);
 assert.equal(h.energyLevel(90).level,'sleeping');
 assert.equal(h.energyLevel(0).level,'rush');});
test('stats summary csv json escape',()=>{
 const hist=[{details:'Coding "x"',state:'a,b',durationMs:3600000,startedAt:1700000000000},
  {details:'Coding "x"',state:'',durationMs:1800000}];
 const s=h.statsSummary(hist);assert.equal(s.count,2);assert.equal(s.totalMinutes,90);
 assert.equal(s.top[0].minutes,90);
 const csv=h.statsCsv(hist);assert.match(csv,/""x""/);assert.match(csv,/duration_minutes/);
 assert.equal(JSON.parse(h.statsJson(hist)).totalMinutes,90);});
test('soundboard virtual cable routing, no injection',()=>{
 const devices=[{kind:'audiooutput',deviceId:'default',label:'Speakers'},
  {kind:'audiooutput',deviceId:'cable',label:'CABLE Input (VB-Audio Virtual Cable)'},
  {kind:'audioinput',deviceId:'mic',label:'Microphone'}];
 assert.equal(sb.isVirtualCable(devices[1].label),true);
 assert.equal(sb.outputDevices(devices).length,2);
 assert.equal(sb.pickOutput(devices).deviceId,'cable');
 assert.equal(sb.pickOutput(devices,'default').deviceId,'default');
 const ok=sb.routeStatus({devices,sinkOk:true});
 assert.equal(ok.ready,true);assert.match(ok.message,/Discord/);
 const no=sb.routeStatus({devices:[devices[0]],sinkOk:true});
 assert.equal(no.ready,false);assert.match(no.message,/VB-Cable/);
 assert.equal(sb.routeStatus({devices,sinkOk:false}).level,'unsupported');
 assert.ok(sb.DISCORD_GUIDE.length>=5);assert.ok(sb.MIC_PASSTHROUGH_GUIDE.length>=5);
 assert.match(sb.MIC_PASSTHROUGH_GUIDE.join(' '),/Voicemeeter/);});
const pc=require('../lib/profile-custom');const vfx=require('../lib/vfx');
test('profile customization pack + styles + bio',()=>{
 assert.equal(pc.styleText('John','bold'),'𝐉𝐨𝐡𝐧');
 assert.match(pc.bioText('owner',{server:'WickzLeakz'}),/WickzLeakz/);
 const pack=pc.profilePack({name:'John',gradient:'matrix',frame:'neon',nameStyle:'mono',accent:'bad'});
 assert.equal(pack.gradient,'matrix');assert.equal(pack.accent,'#4ade80');
 assert.equal(pc.parseProfilePack(JSON.stringify(pack)).name,'John');
 assert.equal(pc.parseProfilePack('{"kind":"nope"}'),null);});
test('vfx modes vars clamp',()=>{
 assert.equal(vfx.vfxVars('party',2).className,'vfx-party');
 assert.equal(vfx.vfxVars('off').className,'');
 assert.equal(vfx.clampIntensity(99),3);
 assert.match(vfx.vfxVars('glow',1).vars['--vfx-speed'],/s$/);});

'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round4');
test('playlist loop/shuffle',()=>{const p=r.playlist(['a','b'],{intervalSec:30});
 assert.equal(p.next(1).value,'b');assert.equal(p.next(1).next,0);
 assert.equal(r.playlist(['x'],{shuffle:true}).next(0,()=>0).value,'x');});
test('per-account schedule',()=>{const out=r.perAccountSchedule(
 {discord:{defaultProfileId:'main'},discordcanary:{defaultProfileId:'alt'}},
 [{id:'discord',user:{username:'main'}},{id:'discordcanary',user:{username:'alt'}}]);
 assert.deepEqual(out.map(x=>x.profileId),['main','alt']);});
test('streamer mode hides private fields',()=>{const a=r.streamerMode(
 {details:'Game',state:'secret lobby',buttons:[{label:'Join',url:'https://discord.gg/x'}],joinSecret:'abc'},
 {enabled:true,hideState:true,hideButtons:true});
 assert.equal(a.state,'');assert.equal(a.buttons.length,0);assert.equal(a.joinSecret,undefined);});
test('qr/marketplace/timeline/focus',()=>{const q=r.qrPayload({name:'P',activity:{details:'Hi'}});
 assert.equal(r.parseQrPayload(q).name,'P');
 assert.equal(r.marketplaceIndex([{name:'Pack',url:'https://x.test/p.json',downloads:5}])[0].name,'Pack');
 assert.equal(r.historyTimeline([{startedAt:1000,details:'A',durationMs:120000}])[0].durationMin,2);
 assert.match(r.focusPresence({calendarBusy:true}).details,/meeting/);});

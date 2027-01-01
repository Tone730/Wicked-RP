'use strict';const test=require('node:test');const assert=require('node:assert/strict');const p=require('../lib/preview');
test('full profile preview',()=>{const html=p.profilePreviewHtml({
 user:{id:'123456789012345678',username:'wick',displayName:'Wick',avatar:'abc'},
 clientName:'Discord Canary',
 activity:{details:'Valorant',state:'Ranked',type:5,largeImageKey:'https://x.test/a.gif',
  smallImageKey:'rank',buttons:[{label:'Join',url:'https://discord.gg/x'}],partySize:2,partyMax:5,
  startTimestamp:Date.now()-65000}});
 assert.match(html,/Wick/);assert.match(html,/@wick · Discord Canary/);
 assert.match(html,/COMPETING IN/);assert.match(html,/a\.gif/);assert.match(html,/2 of 5/);
 assert.match(html,/elapsed/);assert.match(html,/Join/);});
test('preview escapes',()=>{assert.match(p.profilePreviewHtml({activity:{details:'<script>'}}),/&lt;script&gt;/);});
test('3D tilt math clamps and glare follows pointer',()=>{
 const c=p.tiltForPointer(0,0);assert.equal(c.rotateX,0);assert.equal(c.rotateY,0);
 assert.equal(c.glareX,50);
 const corner=p.tiltForPointer(5,-5,14);
 assert.equal(corner.rotateY,14);assert.equal(corner.rotateX,14);
 assert.equal(corner.glareX,100);assert.equal(corner.glareY,0);});
test('live progress fraction',()=>{
 const now=1700000000000;
 assert.equal(p.progressFraction({details:'Song',startTimestamp:now-30000,endTimestamp:now+70000},now),0.3);
 assert.equal(p.progressFraction({details:'Song',startTimestamp:now},now),null);
 assert.equal(p.progressFraction({details:'Song',startTimestamp:now-999999,endTimestamp:now-1},now),1);});
test('compact member-list + DM preview models',()=>{
 const m=p.compactPreviewModels({user:{username:'john',displayName:'John'},
  activity:{type:2,details:'Blinding Lights',state:'The Weeknd',
   buttons:[{label:'▶ Play',url:'https://example.com'}]}});
 assert.equal(m.memberList.activityLine,'Listening to Blinding Lights');
 assert.deepEqual(m.dmHeader.buttons,['▶ Play']);});

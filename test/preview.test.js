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

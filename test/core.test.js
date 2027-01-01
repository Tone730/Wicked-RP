'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const c=require('../lib/core');
test('activity sanitizes + rpc omits empties',()=>{const a=c.sanitizeActivity({details:'  Coding ',state:'',type:99,buttons:[{label:'Site',url:'https://example.com'},{label:'Bad',url:'javascript:alert(1)'}],partySize:9,partyMax:4,startTimestamp:1700000000,endTimestamp:1});
assert.equal(a.type,0);assert.equal(a.buttons.length,1);assert.equal(a.partySize,4);assert.equal(a.endTimestamp,null);assert.equal(c.rpcActivity(a).state,undefined);});
test('custom status + streaming validation',()=>{assert.equal(c.validateActivity({type:4,state:'hi'}).valid,true);assert.equal(c.validateActivity({type:1,details:'Live'}).valid,false);});
test('safe paths + media names',()=>{assert.equal(c.safeJoin('/tmp/media','../secret'),null);assert.ok(c.safeJoin('/tmp/media','a.png'));assert.equal(c.safeMediaName('My Cool GIF!.gif'),'My_Cool_GIF.gif');assert.equal(c.safeMediaName('x.exe'),null);});
test('share v2 + legacy decode, secrets stripped by sanitize shape',()=>{const code=c.encodeShare({name:'John',activity:{details:'Coding 💻',state:'x'}});assert.match(code,/^WRP2\./);assert.equal(c.decodeShare(code).name,'John');
const legacy=Buffer.from(JSON.stringify({n:'Old',a:{details:'Gaming'}})).toString('base64');assert.equal(c.decodeShare(legacy).activity.details,'Gaming');assert.equal(c.decodeShare('nope'),null);});
test('schedule overnight day ownership',()=>{const r={start:'22:00',end:'02:00',days:[1]};assert.equal(c.scheduleActive(r,new Date(2026,11,21,23,0)),true); // Mon night
assert.equal(c.scheduleActive(r,new Date(2026,11,22,1,0)),true);assert.equal(c.scheduleActive(r,new Date(2026,11,22,23,0)),false);});
test('profiles dedupe + stats',()=>{const p=c.dedupeProfiles([{id:'a',name:'A',activity:{details:'x'}},{id:'a',name:'B',activity:{details:'y'}},null]);assert.equal(p.length,2);assert.notEqual(p[0].id,p[1].id);
assert.deepEqual(c.summarizeHistory([{details:'Coding',durationMs:60000},{details:'Coding',durationMs:30000}]).top,[{name:'Coding',ms:90000}]);});
test('templates + friendly process',()=>{assert.equal(c.renderTemplate('{app} — {title}',{app:'Code',title:'main.js'}),'Code — main.js');assert.equal(c.friendlyProcess('Code',{ 'code.exe':'VS Code'}),'VS Code');});
test('rpcActivity uses Discord IPC snake_case format',()=>{const o=c.rpcActivity({details:'Playing',state:'Level 5',largeImageKey:'logo',largeImageText:'Wicked',startTimestamp:1700000000000});assert.equal(o.assets.large_image,'logo');assert.equal(o.assets.large_text,'Wicked');assert.equal(o.timestamps.start,1700000000000);assert.equal(o.largeImageKey,undefined);});
test('rpcActivity defaults work out of box + bad fields dropped not fatal',()=>{
 const o=c.rpcActivity({details:'Gaming',state:'Playing an epic game',type:0});
 assert.equal(o.name,'Gaming');assert.equal(o.details,'Gaming');assert.equal(o.state,'Playing an epic game');
 const bad=c.rpcActivity({details:'Gaming',largeImageKey:'my logo!.png',buttons:[{label:'x',url:'http://example.com'}],partySize:0,partyMax:4,endTimestamp:1700000000000});
 assert.equal(bad.assets,undefined);assert.equal(bad.buttons,undefined);assert.equal(bad.party,undefined);assert.equal(bad.timestamps,undefined);
 const good=c.rpcActivity({details:'Gaming',largeImageKey:'https://example.com/a.gif',buttons:[{label:'Join',url:'https://discord.gg/x'}],partySize:2,partyMax:4,joinSecret:'s'});
 assert.equal(good.assets.large_image,'https://example.com/a.gif');assert.equal(good.buttons.length,1);
 assert.deepEqual(good.party,{id:'wicked-rp',size:[2,4]});assert.equal(good.secrets,undefined);
 assert.equal(c.validateActivity({details:'Streaming',type:1,streamUrl:'https://example.com/live'}).valid,false);
 assert.equal(c.validateActivity({details:'Streaming',type:1,streamUrl:'https://twitch.tv/wick'}).valid,true);});
test('pill buttons + click urls in rpc payload',()=>{
 const o=c.rpcActivity({details:'Wicked',state:'Join us',largeImageKey:'https://x.test/a.gif',largeUrl:'https://discord.gg/x',
  smallImageKey:'https://x.test/b.webp',smallUrl:'https://youtube.com/@x',detailsUrl:'https://example.com',stateUrl:'https://youtube.com/watch?v=1',
  buttons:[{label:'🤝 Join Server',url:'https://discord.gg/x'},{label:'▶️ YouTube',url:'https://youtube.com/@x'},{label:'extra',url:'https://example.com'}]});
 assert.equal(o.assets.large_url,'https://discord.gg/x');assert.equal(o.assets.small_url,'https://youtube.com/@x');
 assert.equal(o.details_url,'https://example.com');assert.equal(o.buttons.length,2);});

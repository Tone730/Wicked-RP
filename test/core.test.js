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

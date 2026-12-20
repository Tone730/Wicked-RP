'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round2');
test('variables/macros',()=>{assert.equal(r.renderVars('{app} {time}',{app:'VS Code',time:'14:32'}),'VS Code 14:32');
 assert.deepEqual(r.macroPreview('{app} {nope}',{app:'x'}).unknown,['nope']);});
test('rules priority+cooldown',()=>{const rules=[{id:'a',trigger:'app',match:'code',profileId:'p1',priority:1},
 {id:'b',trigger:'app',match:'code',profileId:'p2',priority:5,cooldownSec:60}];
 assert.equal(r.evaluateRules(rules,{app:'VS Code',now:100000}).id,'b');
 assert.equal(r.evaluateRules(rules,{app:'VS Code',now:100000},{b:100000}).id,'a');});
test('clients/integrations',()=>{assert.equal(r.detectClients(['DiscordCanary.exe']).find(c=>c.id==='canary').running,true);
 assert.ok(r.INTEGRATIONS.length>=12);assert.ok(r.INTEGRATIONS.every(i=>i.privacy));});
test('card export escapes',()=>{const svg=r.presenceCardSvg({details:'<b>Hi</b>',state:'x&y'});
 assert.ok(svg.includes('&lt;b&gt;'));assert.ok(r.obsOverlayHtml().includes('/api/status'));});
test('packs checksum',()=>{const p=r.makePack('Test',[{name:'T',activity:{details:'Hi'}}]);
 assert.equal(r.verifyPack(p).ok,true);assert.equal(r.verifyPack({...p,name:'Evil'}).ok,false);});
test('analytics/perf/warnings',()=>{assert.equal(r.analytics([{details:'A',durationMs:3600000}]).hours,1);
 assert.equal(r.perfProfile('low').pollMs,15000);assert.ok(r.rpcWarnings({details:'x',type:1}).length);});

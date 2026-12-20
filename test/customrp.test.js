'use strict';const test=require('node:test');const assert=require('node:assert/strict');const c=require('../lib/customrp');
test('timestamp modes',()=>{assert.equal(c.timestampFor('app-start',{appStart:123}),123);
 assert.equal(c.timestampFor('custom',{custom:999999999999999}),c.MAX_TIMESTAMP_MS);
 assert.equal(c.timestampFor('none'),null);});
test('import CustomRP config',()=>{const out=c.importCustomRpConfig({ID:'123456789012345678',Details:'Playing X',
 State:'Ranked',PartySize:2,PartyMax:5,LargeImageKey:'https://x.test/a.gif',
 Button1Text:'Join',Button1Url:'https://discord.gg/x',AutoConnect:true});
 assert.equal(out.appId,'123456789012345678');assert.equal(out.activity.details,'Playing X');
 assert.equal(out.activity.buttons.length,1);assert.equal(out.autoConnect,true);});
test('settings recovery + id change + manual',()=>{assert.equal(c.recoverSettings('{broken',{a:1}).recovered,true);
 assert.equal(c.idChangeAction('123456789012345678','123456789012345679').action,'reconnect');
 assert.match(c.manualText(),/Application ID/);});

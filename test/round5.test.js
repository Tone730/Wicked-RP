'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round5');const round2=require('../lib/round2');
test('game detection',()=>{assert.equal(r.detectGame(['VALORANT.EXE']).name,'Valorant');
 assert.equal(r.detectGame(['notepad.exe']),null);});
test('calendar focus + stats chart',()=>{const now=Date.now();
 assert.match(r.calendarFocus([{title:'Standup',start:now-1000,end:now+60000}],now).state,/Standup/);
 assert.equal(r.statsChart([{details:'A',durationMs:3600000}])[0].bar,100);});
test('pack install + live preview state',()=>{const pack=round2.makePack('P',[{name:'T',activity:{details:'Hi'}}]);
 assert.equal(r.installPack(pack).installed,1);
 assert.equal(r.livePreviewState({details:'Hi'},{name:'Discord Canary'}).clientName,'Discord Canary');});

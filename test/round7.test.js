'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round7');
test('suggestions/conflicts/versions',()=>{assert.equal(r.suggestPresence({mood:'live',topic:'Valorant'}).length,3);
 assert.equal(r.scheduleConflicts([{id:'a',start:0,end:10},{id:'b',start:5,end:15}]).length,1);
 const v=r.profileVersion({name:'P'});assert.equal(r.restoreVersion(v.versions,0).name,'P');});

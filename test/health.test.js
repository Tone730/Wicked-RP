'use strict';const test=require('node:test');const assert=require('node:assert');
const {presenceHealth}=require('../lib/health');const a=require('../lib/accounts');
const inst=[{id:'discord',name:'Discord',connected:true,pipe:0,user:{id:'1',username:'john',displayName:'John'}},
{id:'discordptb',name:'Discord PTB',connected:true,pipe:1,user:{id:'2',username:'alt',displayName:'Alt'}}];
test('healthy distinct accounts',()=>{const h=presenceHealth({instances:inst,selectedId:'discordptb',activity:{details:'Gaming'},appId:'123456789012345678'});assert.equal(h.healthy,true);assert.equal(h.distinctAccounts,2);});
test('selected not running never falls back',()=>{const h=presenceHealth({instances:inst,selectedId:'discordcanary',activity:{details:'Gaming'}});assert.equal(h.healthy,false);assert.match(h.issues.join(' '),/NOT be sent to a different account/);
 assert.deepEqual(a.applyTargets(inst,'discordcanary'),[]);assert.deepEqual(a.applyTargets(inst,'discordptb'),['discordptb']);});
test('no discord / bad app id plain issues',()=>{const h=presenceHealth({instances:[],activity:null,appId:'x'});assert.equal(h.healthy,false);assert.ok(h.issues.length>=3);});

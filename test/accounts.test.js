'use strict';const test=require('node:test');const assert=require('node:assert/strict');const a=require('../lib/accounts');
test('detects all discord clients',()=>{const d=a.detectClients(['Discord.exe','DiscordPTB.exe','DiscordCanary.exe','DiscordDevelopment.exe']);
 assert.equal(d.filter(c=>c.running).length,4);});
test('ready user parse + label',()=>{const u=a.parseReadyUser({user:{id:'123',username:'wick',global_name:'Wick'}});
 assert.equal(u.displayName,'Wick');
 assert.equal(a.accountLabel({name:'Discord Canary',user:u}),'Discord Canary — Wick (@wick)');});
test('switch shows correct account',()=>{const inst=[{id:'discord',name:'Discord',connected:true,user:{id:'1',username:'main',displayName:'Main'}},
 {id:'discordcanary',name:'Discord Canary',connected:true,user:{id:'2',username:'alt',displayName:'Alt'}}];
 const s=a.switchTarget(inst,'discordcanary');assert.equal(s.ok,true);assert.match(s.message,/Alt/);
 assert.deepEqual(a.applyTargets(inst,'discordcanary'),['discordcanary']);
 assert.deepEqual(a.applyTargets(inst,'discord',true),['discord','discordcanary']);});
test('switch missing client errors clearly',()=>{assert.equal(a.switchTarget([],'discordptb').ok,false);});
test('avatar/profile/summary',()=>{const u={id:'123456789012345678',username:'wick',avatar:'abc'};
 assert.match(a.avatarUrl(u),/cdn\.discordapp\.com\/avatars/);
 const inst={id:'discord',user:u};const asg=a.assignProfile({},inst,'p1');
 assert.equal(a.profileForAccount(asg,inst),'p1');
 assert.equal(a.accountSummary([{...inst,name:'Discord',connected:true}],'discord').connected,1);});
const {nameChangeAllowed,guardNameChange}=require('../lib/accounts');
test('name change off by default protects rare username',()=>{assert.equal(nameChangeAllowed({}),false);assert.equal(nameChangeAllowed(),false);const g=guardNameChange({},'newname','rareuser');assert.equal(g.ok,false);assert.equal(g.name,'rareuser');assert.equal(guardNameChange({nameChangeEnabled:true},'New','rare').ok,true);});
test('registry dedupes same user id across pipes, label shows pipe',()=>{
 const inst=[{id:'discord',name:'Discord',connected:true,pipe:0,user:{id:'1',username:'main',displayName:'Main'}},
 {id:'discordptb',name:'Discord PTB',connected:true,pipe:0,user:{id:'1',username:'main',displayName:'Main'}},
 {id:'discordcanary',name:'Discord Canary',connected:true,pipe:2,user:{id:'2',username:'alt',displayName:'Alt'}}];
 const r=a.registry(inst);assert.equal(r.length,2);
 assert.match(r[0].label,/pipe 0/);assert.match(r[1].label,/Alt.*pipe 2/);});
test('multi-select targets only selected connected accounts',()=>{
 const inst=[{id:'discord',name:'Discord',connected:true,pipe:0,user:{id:'1',username:'main',displayName:'Main'}},
  {id:'discordptb',name:'Discord PTB',connected:true,pipe:1,user:{id:'2',username:'alt',displayName:'Alt'}},
  {id:'discordcanary',name:'Discord Canary',connected:true,pipe:2,user:{id:'3',username:'third',displayName:'Third'}}];
 assert.deepEqual(a.applyTargets(inst,['discord','discordcanary']),['discord','discordcanary']);
 assert.deepEqual(a.applyTargets(inst,['discordptb'],true),['discord','discordptb','discordcanary']);
 assert.deepEqual(a.normalizeSelectedIds(['discord','bogus','discord'],'discordptb'),['discord']);
 assert.deepEqual(a.toggleSelected(['discord'],'discordptb'),['discord','discordptb']);
 assert.deepEqual(a.toggleSelected(['discord','discordptb'],'discord'),['discordptb']);});
test('account sync merges running + real names + duplicates',()=>{
 const sync=a.accountSync([{id:'discord'},{id:'discordptb'},{id:'discordcanary'}],
  [{id:'discord',connected:true,pipe:0,user:{id:'1',username:'main',displayName:'Main Name'}},
   {id:'discordptb',connected:true,pipe:1,user:{id:'2',username:'alt',displayName:'Alt Name'}},
   {id:'discordcanary',connected:true,pipe:2,user:{id:'1',username:'main',displayName:'Main Name'}}],
  ['discord','discordptb'],'discord');
 assert.equal(sync.accounts.length,4);
 assert.equal(sync.accounts[1].label,'Discord PTB — Alt Name (@alt) · pipe 1');
 assert.equal(sync.accounts[1].selected,true);assert.equal(sync.accounts[0].primary,true);
 assert.equal(sync.distinctAccounts,2);assert.deepEqual(sync.duplicates,['discord','discordcanary']);
 assert.equal(sync.accounts[3].syncState,'not-running');
 assert.deepEqual(sync.targets,['discord','discordptb']);});
test('identity change detection for resync',()=>{
 assert.equal(a.identityChanged({id:'1',username:'a',displayName:'A'},{id:'2',username:'b',displayName:'B'}),true);
 assert.equal(a.identityChanged({id:'1',username:'a',displayName:'A'},{id:'1',username:'a',displayName:'A'}),false);});

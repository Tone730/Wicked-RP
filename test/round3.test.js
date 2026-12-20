'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round3');const core=require('../lib/core');
test('search/tags/folders',()=>{const ps=[{name:'Ranked',folder:'Games',tags:['FPS'],activity:{details:'Valorant'}},
 {name:'Chill',activity:{details:'Music'}}];
 assert.equal(r.searchProfiles(ps,'fps').length,1);assert.deepEqual(Object.keys(r.folderize(ps)).sort(),['Games','General']);});
test('backup/restore checksum',()=>{const b=r.backupBundle({profiles:[{name:'A',activity:{details:'Hi'}}]});
 assert.equal(r.restoreBundle(b).ok,true);assert.equal(r.restoreBundle({...b,settings:{x:1}}).ok,false);});
test('diagnostics/tray/notifications',()=>{const d=r.diagnostics({version:'3.0.0',clients:[{id:'discord',name:'Discord',connected:true,user:{username:'wick'},pipeNum:0}]});
 assert.equal(d.clients[0].account,'wick');
 assert.equal(r.trayMenuModel([{id:'discord',label:'Discord — Wick'}],'discord')[0].checked,true);
 assert.equal(r.notification('Hi','there','success').kind,'success');});
test('bulk import share codes',()=>{const code=core.encodeShare({name:'Shared',activity:{details:'Hi'}});
 assert.equal(r.bulkImport(code+'\n garbage').length,1);});

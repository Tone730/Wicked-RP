'use strict';
const crypto=require('crypto');const core=require('./core');
// Round 3: genuinely new functionality.
function profileTags(p){return [...new Set((Array.isArray(p&&p.tags)?p.tags:[]).map(t=>core.str(t,32).toLowerCase()).filter(Boolean))].slice(0,12);}
function searchProfiles(profiles=[],query=''){const q=String(query).toLowerCase().trim();
 const list=(Array.isArray(profiles)?profiles:[]).map(p=>({...p,tags:profileTags(p)}));
 if(!q)return list;
 return list.filter(p=>[p.name,p.activity&&p.activity.details,p.activity&&p.activity.state,...p.tags].join(' ').toLowerCase().includes(q));}
function folderize(profiles=[]){const out={};for(const p of profiles||[]){const f=core.str(p.folder,48)||'General';
 (out[f]=out[f]||[]).push(p);}return out;}
function backupBundle(state={}){const bundle={format:'wicked-rp-backup',version:1,exportedAt:new Date().toISOString(),
 profiles:core.dedupeProfiles(state.profiles||[]),settings:state.settings||{},assignments:state.assignments||{}};
 return{...bundle,checksum:crypto.createHash('sha256').update(JSON.stringify(bundle)).digest('hex')};}
function restoreBundle(bundle){if(!bundle||bundle.format!=='wicked-rp-backup')return{ok:false,error:'Not a Wicked RP backup'};
 const{checksum,...rest}=bundle;
 if(checksum!==crypto.createHash('sha256').update(JSON.stringify(rest)).digest('hex'))return{ok:false,error:'Backup checksum mismatch'};
 return{ok:true,profiles:core.dedupeProfiles(bundle.profiles||[]),settings:bundle.settings||{},assignments:bundle.assignments||{}};}
function diagnostics(state={}){return{app:'Wicked RP',version:core.str(state.version,32),platform:core.str(state.platform,32),
 clients:(state.clients||[]).map(c=>({id:c.id,name:c.name,connected:!!c.connected,account:c.user?c.user.username:null,pipe:c.pipeNum??null})),
 profiles:(state.profiles||[]).length,generatedAt:new Date().toISOString()};}
function trayMenuModel(accounts=[],selectedId){return accounts.map(a=>({id:a.id,label:a.label||a.name,
 checked:a.id===selectedId,enabled:true,action:'switch-account'}));}
function notification(title,body,kind='info'){return{id:crypto.randomUUID(),title:core.str(title,80),body:core.str(body,240),
 kind:['info','success','warn','error'].includes(kind)?kind:'info',at:Date.now(),read:false};}
function weeklySchedule(entries=[]){const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 return days.map((day,i)=>({day,entries:(entries||[]).filter(e=>core.scheduleActive(e.rule,new Date(2026,0,4+i,12,0)))}));}
function bulkImport(text){const out=[];for(const line of String(text||'').split(/\r?\n/)){const code=line.trim();if(!code)continue;
 const decoded=core.decodeShare(code);if(decoded)out.push(decoded);}
 return core.dedupeProfiles(out.map((p,i)=>({id:`import-${i}`,...p})));}
module.exports={profileTags,searchProfiles,folderize,backupBundle,restoreBundle,diagnostics,trayMenuModel,notification,weeklySchedule,bulkImport};

'use strict';
// Multi-account Discord client switching.
// Each Discord client (Stable/PTB/Canary/Development) runs its own account
// and exposes an IPC pipe (discord-ipc-0..9). The account identity comes
// from the RPC READY dispatch user object — never from tokens.
const CLIENTS=[
 {id:'discord',name:'Discord',shortName:'Stable',processName:'Discord.exe'},
 {id:'discordptb',name:'Discord PTB',shortName:'PTB',processName:'DiscordPTB.exe'},
 {id:'discordcanary',name:'Discord Canary',shortName:'Canary',processName:'DiscordCanary.exe'},
 {id:'discorddevelopment',name:'Discord Development',shortName:'Development',processName:'DiscordDevelopment.exe'}];
const CLIENT_IDS=CLIENTS.map(c=>c.id);
function clientById(id){return CLIENTS.find(c=>c.id===id)||null;}
function isClientId(id){return CLIENT_IDS.includes(id);}
function detectClients(processes=[]){const set=new Set(processes.map(p=>String(p).split(/[\\/]/).pop().toLowerCase()));
 return CLIENTS.map(c=>({...c,running:set.has(c.processName.toLowerCase())}));}
function parseReadyUser(data){const u=data&&(data.user||data);if(!u||!u.id)return null;
 const username=String(u.username||'').slice(0,64);
 return{id:String(u.id),username,displayName:String(u.global_name||u.globalName||username).slice(0,64),
  discriminator:String(u.discriminator||'0'),avatar:u.avatar?String(u.avatar):null,
  bot:u.bot===true};}
function accountLabel(inst){const name=inst&&inst.name?inst.name:'Discord';
 const user=inst&&inst.user;if(!user)return `${name} — not connected`;
 const pipe=inst.pipe!=null?` · pipe ${inst.pipe}`:'';
 return `${name} — ${user.displayName||user.username} (@${user.username})${pipe}`;}
function registry(instances=[]){const seen=new Map();const seenUsers=new Set();
 // Dedupe by Discord user id: the same account read on two pipes/clients
 // is one account, not two — keep the first (lowest pipe wins via sort).
 const sorted=[...instances].sort((a,b)=>(a.pipe??99)-(b.pipe??99));
 for(const inst of sorted){
  if(inst.user&&inst.user.id){if(seenUsers.has(String(inst.user.id)))continue;seenUsers.add(String(inst.user.id));}
  const key=inst.user?`${inst.id}:${inst.user.id}`:inst.id;
  if(!seen.has(key))seen.set(key,{...inst,label:accountLabel(inst),accountKey:key});}
 return[...seen.values()];}
// --- multi-select -------------------------------------------------------
// Selection is a set of client ids. The primary client is the one shown
// first / used for the profile card; presence goes to every selected
// connected account (or all connected when applyAll is on).
function normalizeSelectedIds(ids,fallbackId='discord'){
 const out=[];for(const id of Array.isArray(ids)?ids:[ids]){if(isClientId(id)&&!out.includes(id))out.push(id);}
 if(!out.length&&isClientId(fallbackId))out.push(fallbackId);
 return out;}
function toggleSelected(ids,id,on){const cur=normalizeSelectedIds(ids,null);
 if(!isClientId(id))return cur;
 const want=on===undefined?!cur.includes(id):!!on;
 return want?(cur.includes(id)?cur:[...cur,id]):cur.filter(x=>x!==id);}
function switchTarget(instances=[],targetId){const list=registry(instances);
 const target=list.find(i=>i.id===targetId)||list.find(i=>i.accountKey===targetId)||null;
 if(!target)return{ok:false,error:'That Discord client is not running. Open it, then switch.',instances:list};
 return{ok:true,target,selectedId:target.id,needsConnect:!target.connected,
  message:target.connected?`Switched to ${target.label}`:`Connecting ${target.label}…`,instances:list};}
function applyTargets(instances=[],selected,applyAll=false){const list=registry(instances).filter(i=>i.connected);
 if(applyAll)return list.map(i=>i.id);
 const ids=normalizeSelectedIds(selected,null);
 // never fall back: presence must not land on an unselected account
 return list.filter(i=>ids.includes(i.id)).map(i=>i.id);}
// Merge process detection (running) with live IPC connections (real user)
// into one row per known client, so the UI always shows every client with
// its real account name, sync state, and selection state.
function mergeInstances(running=[],connected=[],selectedIds=[],primaryId='discord'){
 const runIds=new Set((running||[]).map(r=>typeof r==='string'?r:r.id));
 const connById=new Map((connected||[]).map(c=>[c.id,c]));
 const selected=normalizeSelectedIds(selectedIds,primaryId);
 const userCounts=new Map();
 for(const c of connected||[])if(c.connected&&c.user&&c.user.id)userCounts.set(String(c.user.id),(userCounts.get(String(c.user.id))||0)+1);
 return CLIENTS.map(client=>{
  const conn=connById.get(client.id)||null;
  const isConnected=!!(conn&&conn.connected);
  const user=isConnected?conn.user||null:null;
  const duplicate=!!(user&&userCounts.get(String(user.id))>1);
  const runningNow=runIds.has(client.id)||isConnected;
  const syncState=!runningNow?'not-running':duplicate?'duplicate-account':isConnected?(user?'synced':'connected-no-user'):'waiting';
  const inst={...client,running:runningNow,connected:isConnected,user,
   pipe:conn&&conn.pipe!=null?conn.pipe:null,
   selected:selected.includes(client.id),primary:client.id===primaryId,
   duplicate,syncState,avatarUrl:avatarUrl(user)};
  inst.label=accountLabel(inst);inst.accountKey=user?`${client.id}:${user.id}`:client.id;
  return inst;});}
function accountSync(running=[],connected=[],selectedIds=[],primaryId='discord',applyAll=false,now=Date.now()){
 const accounts=mergeInstances(running,connected,selectedIds,primaryId);
 const distinct=new Set(accounts.filter(a=>a.connected&&a.user).map(a=>String(a.user.id))).size;
 return{accounts,selectedIds:normalizeSelectedIds(selectedIds,primaryId),primaryId,
  applyAll:!!applyAll,running:accounts.filter(a=>a.running).length,
  connected:accounts.filter(a=>a.connected).length,distinctAccounts:distinct,
  duplicates:accounts.filter(a=>a.duplicate).map(a=>a.id),
  targets:applyTargets(accounts,selectedIds,applyAll),syncedAt:now};}
function identityChanged(prev,next){
 if(!prev&&!next)return false;if(!prev||!next)return true;
 return String(prev.id)!==String(next.id)||prev.username!==next.username||
  (prev.displayName||'')!==(next.displayName||'')||(prev.avatar||null)!==(next.avatar||null);}
function avatarUrl(user,size=128){if(!user||!user.id)return null;
 if(user.avatar)return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=${size}`;
 const idx=Number(user.discriminator)?Number(user.discriminator)%5:Number(BigInt(user.id)>>22n)%6;
 return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;}
function profileForAccount(assignments={},inst){if(!inst)return null;
 return assignments[inst.id]||(inst.user&&assignments[inst.user.id])||null;}
function assignProfile(assignments={},inst,profileId){const next={...assignments};
 if(inst&&profileId){next[inst.id]=profileId;if(inst.user)next[inst.user.id]=profileId;}
 else if(inst){delete next[inst.id];if(inst.user)delete next[inst.user.id];}
 return next;}
function accountSummary(instances=[],selectedId){const list=registry(instances);
 return{total:list.length,connected:list.filter(i=>i.connected).length,
  selected:list.find(i=>i.id===selectedId)||null,accounts:list.map(i=>({...i,avatarUrl:avatarUrl(i.user)}))};}
function nameChangeAllowed(settings={}){return settings&&settings.nameChangeEnabled===true;}
function guardNameChange(settings,proposed,current){if(!nameChangeAllowed(settings))return{ok:false,blocked:true,name:current||null,error:'Name changes are off. Enable the toggle first — your username is protected.'};const name=String(proposed||'').trim().slice(0,32);return name?{ok:true,name}:{ok:false,error:'Name is empty'};}
module.exports={nameChangeAllowed,guardNameChange,CLIENTS,CLIENT_IDS,clientById,isClientId,detectClients,parseReadyUser,accountLabel,registry,normalizeSelectedIds,toggleSelected,switchTarget,applyTargets,mergeInstances,accountSync,identityChanged,avatarUrl,profileForAccount,assignProfile,accountSummary};

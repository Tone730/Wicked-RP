'use strict';
// Multi-account Discord client switching.
// Each Discord client (Stable/PTB/Canary/Development) runs its own account
// and exposes an IPC pipe (discord-ipc-0..9). The account identity comes
// from the RPC READY dispatch user object — never from tokens.
const CLIENTS=[
 {id:'discord',name:'Discord',processName:'Discord.exe'},
 {id:'discordptb',name:'Discord PTB',processName:'DiscordPTB.exe'},
 {id:'discordcanary',name:'Discord Canary',processName:'DiscordCanary.exe'},
 {id:'discorddevelopment',name:'Discord Development',processName:'DiscordDevelopment.exe'}];
function clientById(id){return CLIENTS.find(c=>c.id===id)||null;}
function detectClients(processes=[]){const set=new Set(processes.map(p=>String(p).toLowerCase()));
 return CLIENTS.map(c=>({...c,running:set.has(c.processName.toLowerCase())}));}
function parseReadyUser(data){const u=data&&(data.user||data);if(!u||!u.id)return null;
 const username=String(u.username||'').slice(0,64);
 return{id:String(u.id),username,displayName:String(u.global_name||u.globalName||username).slice(0,64),
  discriminator:String(u.discriminator||'0'),avatar:u.avatar?String(u.avatar):null};}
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
function switchTarget(instances=[],targetId){const list=registry(instances);
 const target=list.find(i=>i.id===targetId)||list.find(i=>i.accountKey===targetId)||null;
 if(!target)return{ok:false,error:'That Discord client is not running. Open it, then switch.',instances:list};
 return{ok:true,target,selectedId:target.id,needsConnect:!target.connected,
  message:target.connected?`Switched to ${target.label}`:`Connecting ${target.label}…`,instances:list};}
function applyTargets(instances=[],selectedId,applyAll=false){const list=registry(instances).filter(i=>i.connected);
 if(applyAll)return list.map(i=>i.id);
 const sel=list.find(i=>i.id===selectedId);return sel?[sel.id]:[];} // never fall back: presence must not land on the wrong account
function avatarUrl(user,size=128){if(!user||!user.id)return null;
 if(user.avatar)return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=${size}`;
 const idx=Number(user.discriminator)?Number(user.discriminator)%5:Number(BigInt(user.id)>>22n)%6;
 return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;}
function profileForAccount(assignments={},inst){if(!inst)return null;
 return assignments[inst.id]||(inst.user&&assignments[inst.user.id])||null;}
function assignProfile(assignments={},inst,profileId){const next={...assignments};
 if(inst&&profileId){next[inst.id]=profileId;if(inst.user)next[inst.user.id]=profileId;}return next;}
function accountSummary(instances=[],selectedId){const list=registry(instances);
 return{total:list.length,connected:list.filter(i=>i.connected).length,
  selected:list.find(i=>i.id===selectedId)||null,accounts:list.map(i=>({...i,avatarUrl:avatarUrl(i.user)}))};}
function nameChangeAllowed(settings={}){return settings&&settings.nameChangeEnabled===true;}
function guardNameChange(settings,proposed,current){if(!nameChangeAllowed(settings))return{ok:false,blocked:true,name:current||null,error:'Name changes are off. Enable the toggle first — your username is protected.'};const name=String(proposed||'').trim().slice(0,32);return name?{ok:true,name}:{ok:false,error:'Name is empty'};}
module.exports={nameChangeAllowed,guardNameChange,CLIENTS,clientById,detectClients,parseReadyUser,accountLabel,registry,switchTarget,applyTargets,avatarUrl,profileForAccount,assignProfile,accountSummary};

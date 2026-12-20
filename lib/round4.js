'use strict';
const core=require('./core');
// Round 4: playlists, per-account schedules, streamer mode, QR share,
// marketplace packs, history timeline.
function playlist(items=[],opts={}){const list=(Array.isArray(items)?items:[]).filter(Boolean);
 const intervalSec=core.clamp(Number(opts.intervalSec)||60,5,86400);
 return{items:list,intervalSec,shuffle:!!opts.shuffle,loop:opts.loop!==false,
  next(index=0,rand=Math.random){if(!list.length)return null;
   if(opts.shuffle)return{value:list[Math.floor(rand()*list.length)],index:-1};
   const i=((index%list.length)+list.length)%list.length;
   return{value:list[i],index:i,next:opts.loop===false?Math.min(i+1,list.length-1):(i+1)%list.length};}};}
function perAccountSchedule(assignments={},instances=[],now=new Date()){
 return instances.map(inst=>{const entry=assignments[inst.id]||{};
  const active=(entry.rules||[]).find(r=>core.scheduleActive(r.rule,now));
  return{clientId:inst.id,account:inst.user?inst.user.username:null,
   profileId:active?active.profileId:(entry.defaultProfileId||null),matched:!!active};});}
function streamerMode(activity={},opts={}){const a=core.sanitizeActivity(activity);
 if(!opts.enabled)return a;
 return{...a,state:opts.hideState?'':a.state,buttons:opts.hideButtons?[]:a.buttons,
  largeImageKey:opts.hideImages?null:a.largeImageKey,smallImageKey:opts.hideImages?null:a.smallImageKey,
  joinSecret:undefined,spectateSecret:undefined,matchSecret:undefined};}
function qrPayload(profile){return 'wickedrp://share/'+core.encodeShare(profile);}
function parseQrPayload(text){const s=String(text||'').trim();
 return core.decodeShare(s.startsWith('wickedrp://share/')?s.slice(17):s);}
function marketplaceIndex(packs=[]){return (Array.isArray(packs)?packs:[])
 .filter(p=>p&&p.name&&p.url&&core.isHttpUrl(p.url))
 .map(p=>({name:core.str(p.name,80),author:core.str(p.author,64)||'Unknown',
  description:core.str(p.description,240),url:String(p.url),version:core.str(p.version,32)||'1.0.0',
  downloads:Math.max(0,Number(p.downloads)||0)}))
 .sort((a,b)=>b.downloads-a.downloads);}
function historyTimeline(history=[]){return (Array.isArray(history)?history:[])
 .filter(h=>h&&h.startedAt).sort((a,b)=>a.startedAt-b.startedAt)
 .map(h=>({at:new Date(h.startedAt).toISOString(),details:core.str(h.details,128),
  durationMin:Math.round((Number(h.durationMs)||0)/60000)}));}
function focusPresence({calendarBusy,battery,network}={}){
 if(calendarBusy)return{details:'In a meeting',state:'Focus mode — replies slow',type:4};
 if(Number(battery)<20)return{details:'Low battery',state:`${Math.round(battery)}% — charging soon`,type:4};
 if(network==='offline')return{details:'Offline',state:'Back soon',type:4};
 return null;}
module.exports={playlist,perAccountSchedule,streamerMode,qrPayload,parseQrPayload,marketplaceIndex,historyTimeline,focusPresence};

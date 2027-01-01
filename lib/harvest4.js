'use strict';
const core=require('./core');
// v3.10 harvest round 4 — ideas only, reimplemented (docs/HARVEST.md):
// OBS/stream tools (LIVE card), focus-timer apps, calendar presence,
// game-session cards, weather widgets, profile-pack sharing,
// PreMiD-style browser-media payload import (paste JSON, no extension).
const act=a=>core.sanitizeActivity(a);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));

// ---- LIVE stream presence ----
// Discord streaming type (1) only accepts Twitch/YouTube URLs; Kick and
// others build as a LIVE playing card with a Watch pill instead of failing.
function livePresence({platform='',channel='',title='',url='',viewers=null,now=Date.now()}={}){
 const plat=core.str(platform,30)||'Stream';
 const chan=core.str(channel,60).replace(/^@/,'');
 const link=core.isHttpsUrl(url)?String(url).trim():'';
 const streamUrl=core.validStreamUrl(link);
 const buttons=link?[{label:'🔴 Watch Live',url:link}]:[];
 const v=viewers==null||viewers===''||!Number.isFinite(Number(viewers))?null:Math.max(0,Math.round(Number(viewers)));
 const state=[chan?'@'+chan:'',v!=null?v.toLocaleString('en-US')+' watching':'',plat]
  .filter(Boolean).join(' · ');
 return act({type:streamUrl?1:0,streamUrl:streamUrl||undefined,
  details:`🔴 LIVE: ${core.str(title,90)||plat+' stream'}`,
  state:state||'Come hang out',startTimestamp:now,buttons});}
const GO_LIVE_CHECKLIST=['Title + category set','Mic checked (not muted)','Scene shows game/app, not desktop',
 'Chat open on second screen/phone','Pill button points at the live channel','Notifications off / DND on'];

// ---- Focus / Pomodoro presence ----
function focusPresence({task='',round=1,rounds=4,minutes=25,breakMode=false,now=Date.now()}={}){
 const mins=clamp(Math.round(Number(minutes)||25),1,480);
 const r=clamp(Math.round(Number(round)||1),1,99);
 const total=clamp(Math.round(Number(rounds)||4),r,99);
 if(breakMode)return act({type:0,details:'☕ On a break',
  state:`Back in ${mins} min · round ${r}/${total}`,
  startTimestamp:now,endTimestamp:now+mins*60000});
 return act({type:0,details:`🎯 Focusing: ${core.str(task,80)||'deep work'}`,
  state:`Round ${r}/${total} · ${mins} min sprint`,
  startTimestamp:now,endTimestamp:now+mins*60000});}

// ---- Calendar / event presence ----
function calendarPresence({title='',startsAt=null,location='',linkUrl='',now=Date.now()}={}){
 const name=core.str(title,90);if(!name)return null;
 const at=Number(startsAt);
 const hasAt=Number.isFinite(at)&&at>0;
 const mins=hasAt?Math.round((at-now)/60000):null;
 const when=!hasAt?'':mins<=0?'starting now'
  :mins<60?`starts in ${mins} min`
  :mins<1440?`starts in ${Math.floor(mins/60)}h ${mins%60}m`
  :`starts in ${Math.floor(mins/1440)}d`;
 const buttons=core.isHttpsUrl(linkUrl)?[{label:'📅 Event Details',url:linkUrl}]:[];
 return act({type:0,details:`📅 ${name}`,
  state:[when,core.str(location,60)].filter(Boolean).join(' · ')||'Upcoming event',
  startTimestamp:hasAt&&at>now?now:undefined,
  endTimestamp:hasAt&&at>now?at:undefined,buttons});}

// ---- Game session card ----
function gameSessionPresence({game='',mode='',map='',rank='',partySize=null,partyMax=null,joinUrl='',now=Date.now()}={}){
 const name=core.str(game,80);if(!name)return null;
 const buttons=core.isHttpsUrl(joinUrl)?[{label:'🎮 Join Game',url:joinUrl}]:[];
 const ps=partySize==null||partySize===''?null:Math.max(0,Math.round(Number(partySize)||0));
 const pm=partyMax==null||partyMax===''?null:Math.max(1,Math.round(Number(partyMax)||0));
 return act({type:0,details:`🎮 ${name}`,
  state:[core.str(mode,40),core.str(map,40),core.str(rank,40)?'🏆 '+core.str(rank,40):'']
   .filter(Boolean).join(' · ')||'In game',
  partySize:ps!=null&&pm!=null?ps:undefined,partyMax:ps!=null&&pm!=null?pm:undefined,
  startTimestamp:now,buttons});}

// ---- Weather widget presence ----
const WEATHER_ICONS={clear:'☀️',sunny:'☀️',cloud:'☁️',overcast:'☁️',rain:'🌧️',
 drizzle:'🌦️',storm:'⛈️',thunder:'⛈️',snow:'❄️',fog:'🌫️',mist:'🌫️',wind:'💨',hot:'🥵',cold:'🥶'};
function weatherIcon(condition){
 const c=String(condition||'').toLowerCase();
 for(const[k,v]of Object.entries(WEATHER_ICONS))if(c.includes(k))return v;
 return '🌡️';}
function weatherPresence({city='',temp=null,unit='F',condition='',high=null,low=null}={}){
 const place=core.str(city,60);if(!place)return null;
 const u=String(unit).toUpperCase()==='C'?'°C':'°F';
 const t=temp==null||temp===''||!Number.isFinite(Number(temp))?null:Math.round(Number(temp));
 const hi=high==null||high===''||!Number.isFinite(Number(high))?null:Math.round(Number(high));
 const lo=low==null||low===''||!Number.isFinite(Number(low))?null:Math.round(Number(low));
 const icon=weatherIcon(condition);
 return act({type:0,details:`${icon} ${place}${t!=null?' · '+t+u:''}`,
  state:[core.str(condition,50),hi!=null&&lo!=null?`H ${hi}${u} / L ${lo}${u}`:''].filter(Boolean).join(' · ')||'Weather check'});}

// ---- Profile-pack export / import (share a whole setup as JSON) ----
function exportProfilePack({name='',profiles=[],activeProfile=null}={}){
 const clean=core.dedupeProfiles(Array.isArray(profiles)?profiles:[]);
 return{kind:'wicked-rp-profile-pack',version:1,
  name:core.str(name,80)||'Wicked RP profile pack',
  exportedAt:new Date().toISOString(),profiles:clean,
  activeProfile:core.str(activeProfile,80)||null};}
function importProfilePack(input){
 let data=input;
 if(typeof input==='string'){try{data=JSON.parse(input);}catch{return{ok:false,error:'That is not valid JSON.'};}}
 if(!data||typeof data!=='object'||Array.isArray(data))
  return{ok:false,error:'Profile pack must be a JSON object.'};
 if(data.kind&&data.kind!=='wicked-rp-profile-pack')
  return{ok:false,error:'That JSON is not a Wicked RP profile pack.'};
 if(!Array.isArray(data.profiles)||!data.profiles.length)
  return{ok:false,error:'Profile pack has no profiles.'};
 const profiles=core.dedupeProfiles(data.profiles);
 if(!profiles.length)return{ok:false,error:'No valid profiles in that pack.'};
 return{ok:true,name:core.str(data.name,80)||'Imported pack',profiles,
  activeProfile:profiles.some(p=>p.id===data.activeProfile)?data.activeProfile:null};}

// ---- Browser-media payload import (PreMiD-style, paste JSON) ----
// No extension, no local server, no user tokens: paste a payload like
// {service,title,artist,url,cover,incognito}. Incognito/private = no presence.
function browserMediaImport(input){
 let data=input;
 if(typeof input==='string'){try{data=JSON.parse(input);}catch{return null;}}
 if(!data||typeof data!=='object')return null;
 if(data.incognito||data.private)return null;
 const service=core.str(data.service||data.site||data.platform,40);
 const title=core.str(data.title||data.name,100);
 if(!title&&!service)return null;
 const artist=core.str(data.artist||data.author||data.channel,80);
 const url=core.isHttpsUrl(data.url)?String(data.url).trim():'';
 const cover=core.isHttpsUrl(data.cover||data.image||data.thumbnail)?String(data.cover||data.image||data.thumbnail).trim():'';
 const listening=/music|spotify|soundcloud|audio/i.test(service+' '+String(data.type||''));
 const buttons=url?[{label:listening?'▶ Play':'▶ Watch',url}]:[];
 return act({type:listening?2:3,
  details:`${listening?'🎵':'📺'} ${title||service}`,
  state:[artist,service&&title?service:''].filter(Boolean).join(' · ')||service||'Browsing',
  largeImageKey:cover||undefined,largeImageText:title||service||undefined,buttons});}

module.exports={livePresence,GO_LIVE_CHECKLIST,focusPresence,calendarPresence,
 gameSessionPresence,weatherIcon,weatherPresence,exportProfilePack,
 importProfilePack,browserMediaImport};

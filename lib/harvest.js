'use strict';
const core=require('./core');const customrp=require('./customrp');const music=require('./music');
// Ideas harvested (reimplemented, no code copied) with attribution:
//  CustomRP (maximmax42/Discord-CustomRP, MIT) — .crp presets, strict
//    presence validation, timestamp modes, manual/FAQ.
//  PreMiD (premid.app) — browser-media presences per site, privacy toggles.
//  Solari RPC (solarirpc.com) — process auto-detect + Eco Mode polling
//    (3s->10s when stable), in-RPC hardware monitor (CPU/GPU/RAM),
//    browser media (YouTube/YT Music/Netflix/Twitch/Prime), themes,
//    source-priority order, multi-RPC slots.
//  EasyRP (Pizzabelly/EasyRP) — config-file presets (INI/JSON), own app ID.
// --- Process detection (Solari idea) ---
function normProc(p){return String(p||'').trim().toLowerCase().replace(/\.exe$/,'');}
function matchProcessRule(rules=[],running=[]){
 const run=new Set((running||[]).map(normProc));
 const sorted=[...(rules||[])].filter(r=>r&&r.process)
  .sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0));
 return sorted.find(r=>run.has(normProc(r.process)))||null;}
// Eco Mode: poll fast while things change, slow down when stable.
function ecoPollMs(stableTicks=0){const t=Math.max(0,Math.floor(Number(stableTicks)||0));
 return t>=12?10000:t>=4?7000:3000;}
// --- Hardware monitor (Solari idea) ---
function bar(pct,width=10){const p=core.clamp(Number(pct)||0,0,100);
 const filled=Math.round(p/100*width);return '▓'.repeat(filled)+'░'.repeat(width-filled);}
function hardwarePresence(stats={},template='💻 CPU {cpu}% | GPU {gpu}°C | RAM {ram}%'){
 const v=k=>stats[k]==null||stats[k]===''?'—':stats[k];
 const details=String(template)
  .replace(/\{cpu\}/g,v('cpu')).replace(/\{gpu\}/g,v('gpuTemp'))
  .replace(/\{ram\}/g,v('ram')).replace(/\{battery\}/g,v('battery'))
  .replace(/\{cpubar\}/g,bar(stats.cpu)).replace(/\{rambar\}/g,bar(stats.ram))
  .slice(0,128);
 return core.sanitizeActivity({type:0,details,
  state:stats.battery!=null?`🔋 ${stats.battery}%${stats.charging?' ⚡':''}`:''});}
// --- Browser media (PreMiD / Solari Media idea) ---
const BROWSER_SITES=[
 {id:'youtube-music',name:'YouTube Music',type:2,hosts:['music.youtube.com']},
 {id:'youtube',name:'YouTube',type:3,hosts:['youtube.com','www.youtube.com','m.youtube.com','youtu.be']},
 {id:'twitch',name:'Twitch',type:3,hosts:['twitch.tv','www.twitch.tv']},
 {id:'netflix',name:'Netflix',type:3,hosts:['netflix.com','www.netflix.com']},
 {id:'prime',name:'Prime Video',type:3,hosts:['primevideo.com','www.primevideo.com','amazon.com','www.amazon.com']},
 {id:'spotify',name:'Spotify',type:2,hosts:['open.spotify.com']},
 {id:'soundcloud',name:'SoundCloud',type:2,hosts:['soundcloud.com','www.soundcloud.com']}];
function siteForUrl(url){let u;try{u=new URL(String(url||''));}catch{return null;}
 return BROWSER_SITES.find(s=>s.hosts.includes(u.hostname.toLowerCase()))||null;}
function browserMediaPresence(opts={}){
 if(opts.incognito||opts.privacy)return null; // PreMiD-style privacy toggle
 const site=opts.site?BROWSER_SITES.find(s=>s.id===opts.site):siteForUrl(opts.url);
 if(!site)return null;
 if(site.id==='youtube'||site.id==='youtube-music'){
  const r=music.parseMusicLink(opts.url,{title:opts.title,artist:opts.channel||opts.artist,
   durationSec:opts.durationSec,positionSec:opts.positionSec,now:opts.now});
  if(r)return r.activity;}
 const now=Number(opts.now)||Date.now();
 const dur=Math.max(0,Number(opts.durationSec)||0),pos=core.clamp(Number(opts.positionSec)||0,0,dur||86400);
 const title=core.str(opts.title,110)||site.name;
 return core.sanitizeActivity({type:site.type,
  details:`${site.type===2?'🎵':'📺'} ${title}`.slice(0,128),
  state:opts.paused?'⏸ Paused':(core.str(opts.channel||opts.artist,110)||`on ${site.name}`),
  largeImageKey:core.isHttpsUrl(opts.thumbnail)?opts.thumbnail:undefined,
  largeImageText:site.name,detailsUrl:core.isHttpsUrl(opts.url)?opts.url:undefined,
  startTimestamp:dur?now-pos*1000:now,
  endTimestamp:dur?now-pos*1000+dur*1000:undefined,
  buttons:core.isHttpsUrl(opts.url)?[{label:site.type===2?`▶ Play on ${site.name}`:`▶ Watch on ${site.name}`,url:opts.url}]:[]});}
// --- Themes (Solari/CustomRP idea; CSS vars for the app UI) ---
const THEME_PRESETS=[
 {id:'wicked',name:'Wicked Purple',accent:'#8b5cf6',bg:'#12101d'},
 {id:'matrix',name:'Falling Code',accent:'#22c55e',bg:'#031007'},
 {id:'neon',name:'Neon Nights',accent:'#ec4899',bg:'#160a1e'},
 {id:'ice',name:'Ice',accent:'#38bdf8',bg:'#08131d'},
 {id:'gold',name:'Gold',accent:'#f59e0b',bg:'#1a1206'},
 {id:'crimson',name:'Crimson',accent:'#ef4444',bg:'#1a0707'},
 {id:'emerald',name:'Emerald',accent:'#10b981',bg:'#061a12'},
 {id:'mono',name:'Mono',accent:'#e5e7eb',bg:'#0a0a0a'}];
function themeCss(id){const t=THEME_PRESETS.find(x=>x.id===id)||THEME_PRESETS[0];
 return `:root{--accent:${t.accent};--bg:${t.bg};}`;}
// --- Schedules + source priority (Solari idea) ---
const SOURCE_PRIORITY=['game','media','browser','schedule','idle','rotation','ambient','manual'];
function pickSource(active={},order=SOURCE_PRIORITY){
 for(const s of order)if(active[s])return s;return 'manual';}
function scheduleDecision(rules=[],now=new Date()){
 const sorted=[...(rules||[])].sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0));
 return sorted.find(r=>core.scheduleActive(r,now))||null;}
// --- Widgets ---
function progressWidget(label,current,goal){const g=Math.max(1,Number(goal)||1);
 const c=core.clamp(Number(current)||0,0,g),pct=Math.round(c/g*100);
 return `${label} ${bar(pct)} ${pct}% (${c}/${g})`;}
function clockWidget(now=new Date(),tz='America/New_York'){
 try{return new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:tz}).format(now);}
 catch{return now.toLocaleTimeString();}}
// --- .crp presets (CustomRP idea; JSON or INI config-file, EasyRP style) ---
function parseCrp(text){const s=String(text||'').trim();if(!s)return null;
 try{const j=JSON.parse(s);if(j&&typeof j==='object')return customrp.importCustomRpConfig(j);}catch{}
 const cfg={};let any=false;
 for(const line of s.split(/\r?\n/)){const m=/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line);
  if(m){cfg[m[1]]=m[2].trim().replace(/^"|"$/g,'');any=true;}}
 return any?customrp.importCustomRpConfig(cfg):null;}
function exportCrp(profile={}){const a=core.sanitizeActivity(profile.activity||profile);
 return JSON.stringify({name:core.str(profile.name,80)||'Wicked RP preset',
  id:profile.appId||a.appId||'',details:a.details,state:a.state,
  largeImageKey:a.largeImageKey||'',largeImageText:a.largeImageText||'',
  smallImageKey:a.smallImageKey||'',smallImageText:a.smallImageText||'',
  partySize:a.partySize||0,partyMax:a.partyMax||0,
  button1Text:a.buttons[0]?.label||'',button1Url:a.buttons[0]?.url||'',
  button2Text:a.buttons[1]?.label||'',button2Url:a.buttons[1]?.url||''},null,2);}
// --- Strict validation (CustomRP idea): readable errors, byte limits ---
function validatePresenceStrict(activity={}){const errors=[],warnings=[];
 const bytes=s=>Buffer.byteLength(String(s||''),'utf8');
 for(const f of['details','state','largeImageText','smallImageText']){
  const v=activity[f];if(v==null||v==='')continue;
  if(String(v).length===1)errors.push(`${f} is 1 character — Discord drops fields under 2.`);
  if(bytes(v)>128)errors.push(`${f} is ${bytes(v)} bytes — Discord limit is 128.`);}
 for(const f of['largeImageKey','smallImageKey']){const v=activity[f];if(!v)continue;
  if(/^https?:\/\//.test(v)){if(!/^https:\/\//.test(v))errors.push(`${f} URL must be https.`);
   if(String(v).length>256)errors.push(`${f} URL over 256 characters — Discord truncates it.`);}
  else if(!/^[a-z0-9_-]+$/.test(v))warnings.push(`${f} asset key should be lowercase letters/numbers/_/-.`);}
 const btns=Array.isArray(activity.buttons)?activity.buttons:[];
 if(btns.length>2)errors.push('More than 2 buttons — Discord shows only 2.');
 btns.forEach((b,i)=>{if(b&&b.label&&String(b.label).length>32)errors.push(`Button ${i+1} label over 32 characters.`);
  if(b&&b.url&&!/^https:\/\//.test(b.url))errors.push(`Button ${i+1} URL must start with https://`);});
 if(Number(activity.type)===1&&!activity.streamUrl)errors.push('Streaming type needs a Twitch/YouTube URL.');
 if(activity.partyMax&&Number(activity.partySize)>Number(activity.partyMax))
  errors.push('Party size is bigger than party max.');
 return{ok:errors.length===0,errors,warnings};}
module.exports={matchProcessRule,ecoPollMs,bar,hardwarePresence,BROWSER_SITES,
 siteForUrl,browserMediaPresence,THEME_PRESETS,themeCss,SOURCE_PRIORITY,
 pickSource,scheduleDecision,progressWidget,clockWidget,parseCrp,exportCrp,
 validatePresenceStrict};

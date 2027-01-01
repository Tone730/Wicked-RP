'use strict';
const core=require('./core');const np=require('./nowplaying');
// Harvest round 2 — ideas only, reimplemented (attribution docs/HARVEST.md):
//  Music Presence: animated album artwork (opt-in), per-player setting
//    overrides, sticky paused media, podcast handling, placeholder covers.
//  Solari RPC: factory Client IDs -> SAFE version below (built-in Wicked app
//    + your own saved app IDs; no third-party game/service IDs bundled),
//    themes + custom CSS presets, soundboard -> SAFE local-only version
//    (plays on this PC; no mic injection, no local server port).

const norm=v=>String(v||'').trim().toLowerCase().replace(/\s+/g,' ');
const boolVal=v=>/^(on|true|yes|1)$/i.test(String(v).trim())?true
 :/^(off|false|no|0)$/i.test(String(v).trim())?false:undefined;

// ---- Per-player overrides ----
// One player per line:  Spotify: paused=off; lyrics=off; share=on
// Keys: paused lyrics share artwork cover podcast(on/off) template name
function parsePlayerOverrides(text){
 const out={};
 for(const raw of String(text||'').split(/\r?\n/)){
  const line=raw.trim();if(!line||line.startsWith('#'))continue;
  const i=line.indexOf(':');if(i<1)continue;
  const player=np.normApp(line.slice(0,i));if(!player)continue;
  const o={};
  for(const pair of line.slice(i+1).split(';')){
   const j=pair.indexOf('=');if(j<1)continue;
   const k=pair.slice(0,j).trim().toLowerCase(),v=pair.slice(j+1).trim();
   if(['paused','lyrics','share','artwork','cover','podcast'].includes(k)){
    const b=boolVal(v);if(b!==undefined)o[k]=b;}
   else if(k==='template'&&v)o.template=v.slice(0,128);
   else if(k==='name'&&v)o.name=v.slice(0,64);}
  if(Object.keys(o).length)out[player]=o;}
 return out;}
function overrideFor(track={},overrides){
 const map=typeof overrides==='string'?parsePlayerOverrides(overrides):(overrides||{});
 const keys=[np.normApp(track.app),np.normApp(np.friendlyApp(track.sourceAppId)),
  np.normApp(track.sourceAppId)].filter(Boolean);
 for(const k of keys)if(map[k])return map[k];
 for(const[key,o]of Object.entries(map))
  if(keys.some(k=>k.includes(key)||key.includes(k)))return o;
 return{};}
// Global settings + this player's overrides (override wins, undefined = global)
function resolvePlayerSettings(global={},track={},overrides){
 const o=overrideFor(track,overrides);
 const pick=(key,g)=>o[key]!==undefined?o[key]:!!g;
 return{showPaused:pick('paused',global.showPaused),
  lyrics:pick('lyrics',global.lyrics),share:pick('share',global.share),
  artwork:pick('artwork',global.artwork),cover:pick('cover',global.cover),
  podcast:pick('podcast',global.podcast!==false),
  template:o.template||global.template||'🎵 {title}',
  displayName:o.name||track.app||''};}

// ---- Exclude songs (never show these) ----
// One per line: title, "Artist - Title", or wildcards like "*remix*"
function parseExcludeSongs(text){
 return String(text||'').split(/\r?\n/).map(s=>s.trim())
  .filter(s=>s&&!s.startsWith('#')).slice(0,200);}
function isExcluded(track={},list){
 const rules=Array.isArray(list)?list:parseExcludeSongs(list);
 if(!rules.length)return false;
 const title=norm(track.title),artist=norm(track.artist),
  album=norm(track.album),both=artist?`${artist} - ${title}`:title;
 return rules.some(rule=>{
  const r=norm(rule);if(!r)return false;
  if(r.includes('*')){
   const re=new RegExp('^'+r.split('*').map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$');
   return re.test(title)||re.test(both)||re.test(album);}
  return r===title||r===both||r===album||title.includes(r)||both.includes(r);});}

// ---- Podcasts ----
function isPodcast(track={}){
 const genres=(Array.isArray(track.genres)?track.genres.join(' '):String(track.genres||'')).toLowerCase();
 if(/podcast/.test(genres))return true;
 if(norm(track.playbackType)==='podcast')return true;
 const hay=`${norm(track.title)} ${norm(track.album)} ${norm(track.artist)}`;
 if(/\bpodcast\b/.test(hay))return true;
 // Spotify/Apple podcast episodes often carry the show as "album" + long runtime
 if(track.album&&!track.artist&&Number(track.durationSec)>=900)return true;
 return false;}
// mode: show (default, labelled) | hide | only
function podcastAllowed(track={},mode){
 const m=['hide','only'].includes(mode)?mode:'show';
 if(m==='show')return true;
 return m==='hide'?!isPodcast(track):isPodcast(track);}

// ---- Sticky paused (pin a paused song to your profile) ----
// minutes 0 = forever (until you play something else / turn it off)
function stickyKeep(last,now=Date.now(),minutes=0){
 if(!last||!last.track||np.playbackState(last.track)!=='paused')return false;
 const mins=Math.max(0,Number(minutes)||0);
 if(!mins)return true;
 return now-(Number(last.pausedSince)||now)<=mins*60000;}
function pausedForLabel(track,pausedSince,now=Date.now()){
 const mins=Math.floor(Math.max(0,now-(Number(pausedSince)||now))/60000);
 if(mins<1)return'⏸ Paused';
 if(mins<60)return`⏸ Paused ${mins}m`;
 return`⏸ Paused ${Math.floor(mins/60)}h ${mins%60}m`;}

// ---- Animated + cover artwork ----
// Discord animates external https GIF/WebP/AVIF presence images. Apple Music /
// TIDAL animated covers live behind their own APIs, so Wicked RP takes your
// animated override per song + keyless static cover lookup (iTunes/Deezer).
function isAnimatedArtUrl(u){try{const x=new URL(String(u));
 return x.protocol==='https:'&&/\.(gif|webp|avif)(\?|$)/i.test(x.pathname+x.search);}catch{return false;}}
// Lines: Artist - Title = https://.../cover.gif   (or just Title = url)
function parseArtworkOverrides(text){
 const out=[];
 for(const raw of String(text||'').split(/\r?\n/)){
  const i=raw.lastIndexOf('=');if(i<1)continue;
  const key=norm(raw.slice(0,i)),url=raw.slice(i+1).trim();
  if(key&&core.isHttpsUrl(url))out.push({key,url});}
 return out.slice(0,200);}
function artworkOverrideFor(track={},list){
 const rules=Array.isArray(list)?list:parseArtworkOverrides(list);
 const title=norm(track.title),both=track.artist?`${norm(track.artist)} - ${title}`:title;
 const hit=rules.find(r=>r.key===both)||rules.find(r=>r.key===title)
  ||rules.find(r=>both.includes(r.key));
 return hit?hit.url:null;}
function coverLookupUrls(track={}){
 const term=[track.title,track.artist].filter(Boolean).join(' ').trim();
 if(!term)return[];
 const q=encodeURIComponent(term);
 return[`https://itunes.apple.com/search?term=${q}&media=music&limit=5`,
        `https://api.deezer.com/search?q=${q}&limit=5`];}
function parseCoverResponse(json){
 const it=json&&Array.isArray(json.results)?json.results[0]:null;
 if(it&&core.isHttpsUrl(it.artworkUrl100))
  return it.artworkUrl100.replace(/\/\d+x\d+bb\./,'/600x600bb.');
 const dz=json&&Array.isArray(json.data)?json.data[0]:null;
 const cover=dz&&dz.album&&(dz.album.cover_xl||dz.album.cover_big||dz.album.cover_medium);
 return core.isHttpsUrl(cover)?cover:null;}
// Animated override wins when the toggle is on; else fetched static cover.
function chooseArtwork(track={},opts={}){
 if(opts.animated){
  const o=artworkOverrideFor(track,opts.overrides);
  if(o&&isAnimatedArtUrl(o))return{url:o,animated:true};
  if(o)return{url:o,animated:false};}
 if(opts.cover&&core.isHttpsUrl(opts.fetchedCover))
  return{url:opts.fetchedCover,animated:isAnimatedArtUrl(opts.fetchedCover)};
 return{url:null,animated:false};}

// ---- Factory Client IDs (safe) ----
// Solari bundles other games'/services' app IDs. Wicked RP does NOT: presence
// under another app's ID impersonates that app. Factory = the built-in Wicked
// RP app (zero setup) + named IDs of YOUR OWN Developer Portal apps.
// Saved lines: My Shop App = 123456789012345678
function parseSavedAppIds(text){
 const out=[];
 for(const raw of String(text||'').split(/\r?\n/)){
  const i=raw.lastIndexOf('=');if(i<1)continue;
  const name=core.str(raw.slice(0,i),64),id=raw.slice(i+1).trim();
  if(name&&core.isAppId(id))out.push({name,appId:id});}
 return out.slice(0,50);}
function factoryPresets(defaultAppId,savedText){
 const list=[];
 if(core.isAppId(defaultAppId))
  list.push({name:'Wicked RP (built-in, no setup)',appId:String(defaultAppId),factory:true});
 for(const s of parseSavedAppIds(savedText))
  if(!list.some(x=>x.appId===s.appId))list.push({...s,factory:false});
 return list;}

// ---- Soundboard (safe, local-only) ----
// Plays files on this PC. No mic injection / virtual-cable automation / local
// server: to send sounds into a voice call, route your own audio device.
const SOUND_EXTS=['mp3','wav','ogg','m4a','flac','webm'];
function soundFileOk(name){
 const ext=String(name||'').split('.').pop().toLowerCase();
 return SOUND_EXTS.includes(ext);}
function clampVolume(v){const n=Number(v);
 return Number.isFinite(n)?Math.min(1,Math.max(0,n)):0.8;}
function soundLabel(name){
 return core.str(String(name||'').replace(/\.[a-z0-9]+$/i,'')
  .replace(/[-_]+/g,' ').trim(),64)||'Sound';}

// ---- Theme CSS presets (sanitized by features.sanitizeCss on save) ----
const CSS_PRESETS=[
 {id:'wicked-glass',name:'Wicked Glass',css:':root{--accent:#e11d48;--accent-hover:#f43f5e;--glass:rgba(255,255,255,.06);--radius:18px}'},
 {id:'neon-nights',name:'Neon Nights',css:':root{--accent:#ec4899;--accent-hover:#f472b6;--accent-glow:rgba(236,72,153,.45);--bg:#0a0614}'},
 {id:'retro-terminal',name:'Retro Terminal',css:':root{--accent:#f59e0b;--accent-hover:#fbbf24;--bg:#0c0a06;--text:#fde68a}body{font-family:Consolas,monospace}'},
 {id:'matrix-code',name:'Falling Code',css:':root{--accent:#22c55e;--accent-hover:#4ade80;--accent-glow:rgba(34,197,94,.4);--bg:#020604}body{font-family:Consolas,monospace}'},
 {id:'ocean-deep',name:'Ocean Deep',css:':root{--accent:#06b6d4;--accent-hover:#22d3ee;--bg:#04121c;--radius:14px}'},
 {id:'sunset-glow',name:'Sunset Glow',css:':root{--accent:#f97316;--accent-hover:#fb923c;--accent-glow:rgba(249,115,22,.45);--bg:#160a04}'},
 {id:'mono-clean',name:'Mono Clean',css:':root{--accent:#e5e7eb;--accent-hover:#ffffff;--bg:#0a0a0a;--radius:8px}'},
 {id:'royal-purple',name:'Royal Purple',css:':root{--accent:#8b5cf6;--accent-hover:#a78bfa;--accent-glow:rgba(139,92,246,.45);--bg:#0d0718}'},
];
function cssPreset(id){return CSS_PRESETS.find(p=>p.id===id)||null;}

module.exports={parsePlayerOverrides,overrideFor,resolvePlayerSettings,
 parseExcludeSongs,isExcluded,isPodcast,podcastAllowed,
 stickyKeep,pausedForLabel,isAnimatedArtUrl,parseArtworkOverrides,
 artworkOverrideFor,coverLookupUrls,parseCoverResponse,chooseArtwork,
 parseSavedAppIds,factoryPresets,SOUND_EXTS,soundFileOk,clampVolume,
 soundLabel,CSS_PRESETS,cssPreset};

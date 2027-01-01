'use strict';
const core=require('./core');const music=require('./music');
// Per-app now-playing allow/block + paused + exact position + synced lyrics.
// Ideas harvested (reimplemented, attribution in docs/HARVEST.md):
//  Music Presence (ungive/discord-music-presence) — per-player allow/block
//    lists, paused-media display, exact playback position.
//  discord-nowcast — synced lyrics line on the profile.
//  Android CustomRPC — asset browser via Discord's public endpoint,
//    App ID checker. (Its user-token gateway route is NOT used: ToS.)

// SMTC SourceAppUserModelId -> friendly name. Browsers report their exe id.
const APP_ALIASES=[
 [/spotify/i,'Spotify'],[/chrome/i,'Chrome'],[/msedge|edge/i,'Edge'],
 [/firefox/i,'Firefox'],[/brave/i,'Brave'],[/opera/i,'Opera'],
 [/vivaldi/i,'Vivaldi'],[/arc/i,'Arc'],[/vlc/i,'VLC'],
 [/foobar/i,'foobar2000'],[/winamp/i,'Winamp'],[/aimp/i,'AIMP'],
 [/musicbee/i,'MusicBee'],[/itunes|applemusic/i,'Apple Music'],
 [/tidal/i,'TIDAL'],[/deezer/i,'Deezer'],[/soundcloud/i,'SoundCloud'],
 [/youtube/i,'YouTube'],[/mpv/i,'mpv'],[/potplayer/i,'PotPlayer'],
 [/groove|zune/i,'Media Player'],[/wmplayer|mediaplayer/i,'Media Player']];
function friendlyApp(sourceAppId){
 const raw=String(sourceAppId||'').trim();if(!raw)return'';
 for(const[re,name]of APP_ALIASES)if(re.test(raw))return name;
 // "SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify" -> "Spotify"
 const tail=raw.split('!').pop().replace(/\.exe$/i,'').trim();
 return tail&&tail.length<=40?tail:raw.slice(0,40);}
function normApp(v){return String(v||'').trim().toLowerCase()
 .replace(/\.exe$/,'').replace(/[^a-z0-9]+/g,'');}
function parseAppList(text){return String(text||'').split(/[\n,;]+/)
 .map(s=>s.trim()).filter(Boolean).slice(0,100);}
// mode: 'all' (default) | 'allow' (only listed apps) | 'block' (all but listed)
function appAllowed(track={},opts={}){
 const mode=['allow','block'].includes(opts.mode)?opts.mode:'all';
 if(mode==='all')return true;
 const list=(Array.isArray(opts.list)?opts.list:parseAppList(opts.list)).map(normApp).filter(Boolean);
 if(!list.length)return mode==='block'; // empty allow-list shows nothing: fail private
 const keys=[normApp(track.app),normApp(track.sourceAppId),
  normApp(friendlyApp(track.sourceAppId))].filter(Boolean);
 const hit=list.some(entry=>keys.some(k=>k===entry||k.includes(entry)||entry.includes(k)));
 return mode==='allow'?hit:!hit;}
// PlaybackStatus: 0 Closed 1 Opened 2 Changing 3 Stopped 4 Playing 5 Paused
function playbackState(track={}){
 if(track.playing===true)return'playing';
 if(track.paused===true)return'paused';
 const s=Number(track.playbackStatus);
 if(s===4)return'playing';if(s===5)return'paused';
 if(s===3||s===0)return'stopped';
 return track.title?'playing':'stopped';}
function pickSession(sessions=[],opts={}){
 const list=(Array.isArray(sessions)?sessions:[])
  .filter(t=>t&&core.str(t.title,180))
  .map(t=>({...t,app:t.app||friendlyApp(t.sourceAppId),
    state:playbackState(t)}))
  .filter(t=>appAllowed(t,opts))
  .filter(t=>typeof opts.filter!=='function'||opts.filter(t));
 const playing=list.find(t=>t.state==='playing');
 if(playing)return playing;
 const showPaused=t=>typeof opts.showPausedFor==='function'?opts.showPausedFor(t):!!opts.showPaused;
 return list.find(t=>t.state==='paused'&&showPaused(t))||null;
 return null;}
function trackKey(track={}){return[track.app||'',track.title||'',
 track.artist||'',playbackState(track)].join('|');}
// Exact position -> Discord progress timestamps. Paused: no moving timer.
function positionTimestamps(track={},now=Date.now()){
 const pos=Math.max(0,Number(track.positionSec)||0);
 const dur=Math.max(0,Number(track.durationSec)||0);
 if(playbackState(track)==='paused'||!dur||pos>dur)return{};
 return{startTimestamp:now-pos*1000,endTimestamp:now+(dur-pos)*1000};}
function buildNowPlayingActivity(track={},opts={}){
 const tpl=opts.template||(opts.podcast?'🎙️ {title}':'🎵 {title}');
 const details=core.renderTemplate(tpl,{title:track.title||'',
  artist:track.artist||'',album:track.album||'',app:track.app||''});
 const paused=playbackState(track)==='paused';
 let state='';
 if(opts.lyricsLine)state=`🎤 ${opts.lyricsLine}`;
 else if(paused)state=`${opts.pausedLabel||'⏸ Paused'}${track.artist?' — '+track.artist:''}`;
 else if(opts.useStateArtist!==false&&!tpl.includes('{artist}'))state=track.artist||'';
 const act={details,state:state.slice(0,128),type:2,
  largeImageText:core.str(track.album,128)||core.str(opts.displayName||track.app,128),
  ...positionTimestamps(track,opts.now)};
 if(opts.artworkUrl&&core.isHttpsUrl(opts.artworkUrl))act.largeImageKey=opts.artworkUrl;
 if(opts.shareButton)act.buttons=music.nowPlayingShareButtons(track);
 return core.sanitizeActivity(act);}
// ---- Synced lyrics (LRCLIB, free, no key) ----
function lyricsUrls(track={}){
 const title=core.str(track.title,180),artist=core.str(track.artist,120);
 if(!title||!artist)return[];
 const q=new URLSearchParams({track_name:title,artist_name:artist});
 if(track.album)q.set('album_name',core.str(track.album,120));
 const dur=Math.round(Number(track.durationSec)||0);
 if(dur>0)q.set('duration',String(dur));
 const search=new URLSearchParams({track_name:title,artist_name:artist});
 return[`https://lrclib.net/api/get?${q}`,
        `https://lrclib.net/api/search?${search}`];}
function parseLrc(text){
 const lines=[];
 for(const raw of String(text||'').split(/\r?\n/)){
  const stamps=[...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
  if(!stamps.length)continue;
  const lyric=raw.replace(/\[[^\]]*\]/g,'').trim();
  if(!lyric)continue;
  for(const m of stamps){
   const frac=m[3]?Number(('0.'+m[3])):0;
   lines.push({at:Number(m[1])*60+Number(m[2])+frac,text:lyric});}}
 return lines.sort((a,b)=>a.at-b.at).slice(0,2000);}
function parseLyricsResponse(json){
 const pick=r=>r&&typeof r==='object'&&!r.instrumental
  ?parseLrc(r.syncedLyrics):[];
 if(Array.isArray(json)){for(const r of json){const l=pick(r);if(l.length)return l;}return[];}
 return pick(json);}
function lyricAt(lines=[],positionSec=0){
 const pos=Math.max(0,Number(positionSec)||0);let current='';
 for(const line of lines||[]){if(line.at<=pos)current=line.text;else break;}
 return core.str(current,110);}
// ---- Discord asset browser + App ID checker (public endpoint, no token) ----
function assetsUrl(appId){return core.isAppId(appId)
 ?`https://discord.com/api/v10/oauth2/applications/${String(appId).trim()}/assets`:null;}
function assetImageUrl(appId,assetId){
 if(!core.isAppId(appId)||!/^\d{17,20}$/.test(String(assetId||'')))return null;
 return`https://cdn.discordapp.com/app-assets/${String(appId).trim()}/${assetId}.png`;}
function parseAssets(json,appId){
 if(!Array.isArray(json))return[];
 return json.filter(a=>a&&/^\d{17,20}$/.test(String(a.id||''))&&core.str(a.name,64))
  .slice(0,300).map(a=>({id:String(a.id),name:core.str(a.name,64),
   type:Number(a.type)||1,url:assetImageUrl(appId,a.id)}))
  .sort((a,b)=>a.name.localeCompare(b.name));}
function appIdVerdict(appId,status,assets){
 if(!core.isAppId(appId))return{ok:false,message:'Application ID must be 17–20 digits.'};
 if(status===200)return{ok:true,message:assets&&assets.length
  ?`✅ App ID works — ${assets.length} art asset(s) found.`
  :'✅ App ID works — no art assets uploaded yet (Developer Portal → Rich Presence → Art Assets).'};
 if(status===404)return{ok:false,message:'❌ Discord does not know that Application ID. Check the number in the Developer Portal.'};
 if(status===401||status===403)return{ok:false,message:'⚠️ Discord refused the public asset list for that app. The ID may still work for presence.'};
 return{ok:false,message:`⚠️ Could not verify (Discord answered ${status||'no response'}).`};}
module.exports={friendlyApp,normApp,parseAppList,appAllowed,playbackState,
 pickSession,trackKey,positionTimestamps,buildNowPlayingActivity,
 lyricsUrls,parseLrc,parseLyricsResponse,lyricAt,
 assetsUrl,assetImageUrl,parseAssets,appIdVerdict};

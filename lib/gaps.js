'use strict';
const core=require('./core');
const harvest3=require('./harvest3');
const harvest4=require('./harvest4');
// v3.13 gaps round — everything code-possible from the gap menu, ideas
// only / reimplemented (docs/HARVEST.md). Live polling uses the user's
// OWN keys/tokens entered in-app, never bundled, never stored in repo.
// Nothing auto-applies: builders load the form, review, then Apply.
const act=a=>core.sanitizeActivity(a);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const https=u=>core.isHttpsUrl(u)?String(u).trim():'';

// ---- Last.fm live scrobbles (user's own free API key) ----
function lastfmRecentUrl(username,apiKey){
 const user=core.str(username,40).replace(/^@/,'');
 const key=core.str(apiKey,64);
 if(!/^[A-Za-z0-9_-]+$/.test(user)||!/^[A-Za-z0-9]{16,64}$/.test(key))return null;
 return 'https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&format=json&limit=1'
  +'&user='+encodeURIComponent(user)+'&api_key='+encodeURIComponent(key);}
function parseLastfmRecent(json,username=''){
 const tracks=json&&json.recenttracks&&json.recenttracks.track;
 const t=Array.isArray(tracks)?tracks[0]:tracks;
 if(!t||!t.name)return null;
 const nowPlaying=!!(t['@attr']&&String(t['@attr'].nowplaying)==='true');
 const artist=(t.artist&&(t.artist['#text']||t.artist.name))||'';
 const album=(t.album&&(t.album['#text']||t.album.name))||'';
 const images=Array.isArray(t.image)?t.image:[];
 const cover=[...images].reverse().find(i=>i&&https(i['#text']));
 const a=harvest3.lastfmPresence({username,artist,title:t.name,album,
  coverUrl:cover?cover['#text']:''});
 return a?{activity:a,nowPlaying,title:t.name,artist}:null;}

// ---- Trakt / Plex / Jellyfin live watching (own credentials) ----
function parseTraktWatching(json){
 if(!json||typeof json!=='object'||!json.type)return null;
 const pct=json.progress==null?null:clamp(Math.round(Number(json.progress)),0,100);
 if(json.type==='episode'&&json.show&&json.episode)
  return harvest3.watchPresence({title:json.show.title,kind:'tv',
   season:json.episode.season,episode:json.episode.number,
   episodeTitle:json.episode.title,progressPct:pct,
   linkUrl:json.show.ids&&json.show.ids.slug
    ?`https://trakt.tv/shows/${json.show.ids.slug}`:''});
 if(json.type==='movie'&&json.movie)
  return harvest3.watchPresence({title:json.movie.title,kind:'movie',progressPct:pct,
   linkUrl:json.movie.ids&&json.movie.ids.slug
    ?`https://trakt.tv/movies/${json.movie.ids.slug}`:''});
 return null;}
function parsePlexSessions(json){
 const md=json&&json.MediaContainer&&json.MediaContainer.Metadata;
 const m=Array.isArray(md)?md[0]:null;
 if(!m||!m.title)return null;
 const pct=m.duration&&m.viewOffset!=null
  ?clamp(Math.round(m.viewOffset/m.duration*100),0,100):null;
 const tv=m.type==='episode';
 return harvest3.watchPresence({title:tv?(m.grandparentTitle||m.title):m.title,
  kind:tv?'tv':'movie',season:m.parentIndex,episode:m.index,
  episodeTitle:tv?m.title:'',progressPct:pct});}
function parseJellyfinSessions(json){
 const list=Array.isArray(json)?json:(json&&json.Items)||[];
 const s=list.find(x=>x&&x.NowPlayingItem);
 const m=s&&s.NowPlayingItem;
 if(!m||!m.Name)return null;
 const tv=m.Type==='Episode';
 const pct=s.PlayState&&m.RunTimeTicks&&s.PlayState.PositionTicks!=null
  ?clamp(Math.round(s.PlayState.PositionTicks/m.RunTimeTicks*100),0,100):null;
 return harvest3.watchPresence({title:tv?(m.SeriesName||m.Name):m.Name,
  kind:tv?'tv':'movie',season:m.ParentIndexNumber,episode:m.IndexNumber,
  episodeTitle:tv?m.Name:'',progressPct:pct});}
function mediaServerUrl(kind,base){
 const b=String(base||'').trim().replace(/\/+$/,'');
 if(!/^https?:\/\/[^\s]+$/i.test(b))return null;
 if(kind==='plex')return b+'/status/sessions';
 if(kind==='jellyfin')return b+'/Sessions';
 if(kind==='trakt')return 'https://api.trakt.tv/users/me/watching';
 return null;}

// ---- OBS / Twitch live detection ----
function parseTwitchLive(json){
 const s=json&&Array.isArray(json.data)&&json.data[0];
 if(!s||s.type!=='live')return null;
 return harvest4.livePresence({platform:'Twitch',channel:s.user_login||s.user_name,
  title:s.title,viewers:s.viewer_count,
  url:s.user_login?`https://twitch.tv/${s.user_login}`:''});}
function obsLivePresence({obsRunning=false,streamActive=false,scene='',
 platform='Twitch',channel='',title='',url=''}={}){
 if(!obsRunning)return null;
 if(!streamActive)return act({type:0,details:'🎬 OBS Studio',
  state:scene?`Scene: ${core.str(scene,60)} · not live yet`:'Setting up stream'});
 const a=harvest4.livePresence({platform,channel,
  title:title||(scene?`Live — ${scene}`:'Live'),url});
 return a;}

// ---- Calendar .ics import -> next/current event presence ----
function parseIcsDate(v){
 const s=String(v||'').trim();
 let m=s.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
 if(m)return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]);
 m=s.match(/^(\d{4})(\d{2})(\d{2})$/);
 if(m)return Date.UTC(+m[1],+m[2]-1,+m[3]);
 const t=Date.parse(s);return Number.isFinite(t)?t:null;}
function parseIcs(text,now=Date.now()){
 const unfolded=String(text||'').replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'');
 const events=[];
 for(const block of unfolded.split(/BEGIN:VEVENT/i).slice(1)){
  const get=k=>{const m=block.match(new RegExp('^'+k+'(?:;[^:]*)?:(.*)$','im'));
   return m?m[1].trim().replace(/\\,/g,',').replace(/\\n/gi,' '):'';};
  const title=get('SUMMARY');const start=parseIcsDate(get('DTSTART'));
  const end=parseIcsDate(get('DTEND'));
  if(title&&start)events.push({title,start,end:end||start+3600000,
   location:get('LOCATION'),url:get('URL')});}
 events.sort((a,b)=>a.start-b.start);
 const current=events.find(e=>e.start<=now&&now<e.end);
 const next=events.find(e=>e.start>now);
 return{events,current:current||null,next:next||null};}
function icsPresence(text,now=Date.now()){
 const{current,next}=parseIcs(text,now);
 const e=current||next;if(!e)return null;
 if(current)return act({type:0,details:`📅 ${core.str(e.title,90)}`,
  state:[core.str(e.location,60),'happening now'].filter(Boolean).join(' · '),
  startTimestamp:e.start,endTimestamp:e.end,
  buttons:https(e.url)?[{label:'📅 Event Details',url:e.url}]:[]});
 return harvest4.calendarPresence({title:e.title,startsAt:e.start,
  location:e.location,linkUrl:e.url,now});}

// ---- Browser-media sync snippet (PreMiD-style, local API only) ----
// A userscript/bookmarklet the user runs in their own browser tab; it
// POSTs title/artist/url to Wicked RP's loopback API. No extension
// store, no user tokens, incognito tabs are never read by us.
function browserSyncSnippet(port=47321,token=''){
 const p=clamp(Math.round(Number(port)||47321),1,65535);
 const headers=token?`,'X-Wicked-Token':${JSON.stringify(String(token).slice(0,128))}`:'';
 return `// Wicked RP browser-media sync — paste in a userscript manager, or run as a bookmarklet on a music/video tab.
(function(){var send=function(){var m=navigator.mediaSession&&navigator.mediaSession.metadata;
var title=(m&&m.title)||document.title,artist=(m&&m.artist)||'';
fetch('http://127.0.0.1:${p}/api/browser-media',{method:'POST',headers:{'Content-Type':'application/json'${headers}},
body:JSON.stringify({service:location.hostname,title:title,artist:artist,url:location.href,
cover:m&&m.artwork&&m.artwork.length?m.artwork[m.artwork.length-1].src:''})}).catch(function(){});};
send();setInterval(send,15000);})();`;}
function browserSyncPresence(payload){
 return harvest4.browserMediaImport(payload);}

// ---- Winget manifest template + portable notes ----
function wingetManifest(version,installerUrl='',sha256=''){
 const v=core.str(version,20);
 if(!/^\d+\.\d+\.\d+$/.test(v))return null;
 const url=https(installerUrl)||
  `https://github.com/Tone730/Wicked-RP/releases/download/v${v}/Wicked-RP-${v}-x64.exe`;
 const hash=/^[A-Fa-f0-9]{64}$/.test(String(sha256))?String(sha256).toUpperCase()
  :'REPLACE_WITH_SHA256_OF_INSTALLER';
 return ['# yaml-language-server: $schema=https://aka.ms/winget-manifest.installer.1.6.0.schema.json',
  'PackageIdentifier: WickedDevelopment.WickedRP',
  `PackageVersion: ${v}`,'InstallerType: nullsoft','Scope: user',
  'InstallModes:','  - interactive','  - silent','  - silentWithProgress',
  'Installers:','  - Architecture: x64',`    InstallerUrl: ${url}`,
  `    InstallerSha256: ${hash}`,'ManifestType: installer',
  'ManifestVersion: 1.6.0',''].join('\n');}
const LANGUAGES=['en','es','fr','de','pt','it','nl','pl','ja','ko','zh','ru','tr','ar','hi'];

module.exports={lastfmRecentUrl,parseLastfmRecent,parseTraktWatching,
 parsePlexSessions,parseJellyfinSessions,mediaServerUrl,parseTwitchLive,
 obsLivePresence,parseIcsDate,parseIcs,icsPresence,browserSyncSnippet,
 browserSyncPresence,wingetManifest,LANGUAGES};

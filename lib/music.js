'use strict';
const core=require('./core');const links=require('./links');
// Music on profile — Discord maximum, honestly:
// Presence CANNOT embed or play audio in a profile. What Discord allows:
//  1) Listening activity (type 2) with cover art + progress timestamps
//  2) Up to 2 pill buttons that OPEN the song (YouTube / YouTube Music /
//     Spotify / SoundCloud) — one click and it plays there
//  3) Clickable details/state/image URLs
//  4) Native "Listening to Spotify" with in-Discord play ONLY via Discord
//     Settings > Connections > Spotify (account feature, not RPC)
const YT_HOSTS=new Set(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtu.be','youtube-nocookie.com','www.youtube-nocookie.com']);
const VIDEO_ID=/^[A-Za-z0-9_-]{11}$/;
function parseTimeParam(v){if(v==null)return 0;const s=String(v).trim();
 if(/^\d+$/.test(s))return Math.min(86400,Number(s));
 const colon=/^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(s);
 if(colon)return Math.min(86400,(Number(colon[1])||0)*3600+Number(colon[2])*60+Number(colon[3]));
 let total=0,matched=false;
 for(const m of s.matchAll(/(\d+)\s*([hms])/gi)){matched=true;total+=Number(m[1])*(m[2].toLowerCase()==='h'?3600:m[2].toLowerCase()==='m'?60:1);}
 return matched?Math.min(86400,total):0;}
function parseYouTubeUrl(url){let u;try{u=new URL(String(url||'').trim());}catch{return null;}
 if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
 const host=u.hostname.toLowerCase();if(!YT_HOSTS.has(host))return null;
 const parts=u.pathname.split('/').filter(Boolean);
 let id=null,kind='video';
 if(host.endsWith('youtu.be'))id=parts[0]||null;
 else if(parts[0]==='watch')id=u.searchParams.get('v');
 else if(['shorts','live','embed','v'].includes(parts[0])){id=parts[1]||null;kind=parts[0]==='v'?'video':parts[0];}
 else if(parts[0]==='playlist')kind='playlist';
 const listRaw=u.searchParams.get('list')||'';
 const playlistId=/^[A-Za-z0-9_-]{10,64}$/.test(listRaw)?listRaw:null;
 if(id&&!VIDEO_ID.test(id))id=null;
 if(!id&&!playlistId)return null;
 if(!id)kind='playlist';
 const startSec=parseTimeParam(u.searchParams.get('t')||u.searchParams.get('start'));
 const isMusic=host==='music.youtube.com';
 const canonical=id?`https://www.youtube.com/watch?v=${id}`+(playlistId?`&list=${playlistId}`:'')+(startSec?`&t=${startSec}s`:'')
   :`https://www.youtube.com/playlist?list=${playlistId}`;
 const musicUrl=id?`https://music.youtube.com/watch?v=${id}`+(playlistId?`&list=${playlistId}`:'')
   :`https://music.youtube.com/playlist?list=${playlistId}`;
 return{service:isMusic?'YouTube Music':'YouTube',kind,videoId:id,playlistId,startSec,isMusic,
  canonical,musicUrl,
  shareUrl:id?`https://youtu.be/${id}`+(startSec?`?t=${startSec}`:''):canonical,
  playlistUrl:playlistId?`https://www.youtube.com/playlist?list=${playlistId}`:null,
  // hqdefault always exists; maxresdefault 404s on many videos
  thumbnail:id?`https://i.ytimg.com/vi/${id}/hqdefault.jpg`:null,
  embedUrl:id?`https://www.youtube-nocookie.com/embed/${id}`+(startSec?`?start=${startSec}`:''):null};}
function youtubeSearchUrl(title,artist,music=false){
 const q=[artist,title].filter(Boolean).join(' ').trim().slice(0,150);
 if(!q)return null;
 return music?`https://music.youtube.com/search?q=${encodeURIComponent(q)}`
   :`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;}
function fmtClock(sec){const s=Math.max(0,Math.floor(Number(sec)||0));
 const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;
 return(h?`${h}:${String(m).padStart(2,'0')}`:`${m}`)+`:${String(r).padStart(2,'0')}`;}
function youtubeMusicPresence(opts={}){const p=opts.parsed||parseYouTubeUrl(opts.url);if(!p)return null;
 const title=core.str(opts.title,110)||(p.kind==='playlist'?'YouTube playlist':'YouTube Music');
 const artist=core.str(opts.artist,110);
 const now=Number(opts.now)||Date.now();
 const durationSec=Math.max(0,Math.min(86400,Number(opts.durationSec)||0));
 const positionSec=core.clamp(Number(opts.positionSec)||p.startSec||0,0,durationSec||86400);
 const startTimestamp=now-positionSec*1000;
 const buttons=[{label:p.kind==='playlist'?'▶ Open Playlist':'▶ Play on YouTube',url:p.canonical}];
 if(p.playlistId&&p.videoId)buttons.push({label:'▶ Open Playlist',url:p.playlistUrl});
 else buttons.push({label:'🎵 YouTube Music',url:p.musicUrl});
 return core.sanitizeActivity({type:2,
  details:`🎵 ${title}`.slice(0,128),
  state:artist||(durationSec?`▶ ${fmtClock(positionSec)} / ${fmtClock(durationSec)}`:'Tap play to listen'),
  largeImageKey:core.isHttpsUrl(opts.coverUrl)?opts.coverUrl:p.thumbnail,
  largeImageText:core.str(opts.album,128)||artist||'YouTube Music',
  largeUrl:p.canonical,detailsUrl:p.canonical,stateUrl:p.musicUrl,
  startTimestamp,endTimestamp:durationSec?startTimestamp+durationSec*1000:undefined,
  buttons});}
function shareText({title='',artist='',url=''}={}){const p=parseYouTubeUrl(url);
 const link=p?p.shareUrl:(core.isHttpsUrl(url)?String(url).trim():'');if(!link)return'';
 const head=[artist,title].filter(Boolean).join(' — ')||'Now playing';
 return `🎵 **${head.slice(0,180)}**\n▶ ${link}`;}
// Detected now-playing (SMTC) has no URL — share via exact-title search.
function nowPlayingShareButtons(track={}){const title=core.str(track.title,120),artist=core.str(track.artist,80);
 if(!title)return[];
 return[{label:'▶ Find on YouTube',url:youtubeSearchUrl(title,artist)},
        {label:'🎵 YouTube Music',url:youtubeSearchUrl(title,artist,true)}];}
function oembedUrl(url){const p=parseYouTubeUrl(url);if(!p||!p.videoId)return null;
 return `https://www.youtube.com/oembed?url=${encodeURIComponent(p.canonical)}&format=json`;}
function parseOEmbed(json){if(!json||typeof json!=='object')return null;
 const title=core.str(json.title,180),author=core.str(json.author_name,110);
 const thumb=core.isHttpsUrl(json.thumbnail_url)?json.thumbnail_url:null;
 return title||author?{title,artist:author,coverUrl:thumb}:null;}
function parseMusicLink(url,opts={}){const yt=parseYouTubeUrl(url);
 if(yt){const activity=youtubeMusicPresence({...opts,url,parsed:yt});
  return{service:yt.service,parsed:yt,activity,
   shareText:shareText({title:opts.title,artist:opts.artist,url})};}
 let u;try{u=new URL(String(url||''));}catch{return null;}
 const h=u.hostname.toLowerCase();
 const svc=/spotify\.com$/.test(h)?'Spotify':/soundcloud\.com$/.test(h)?'SoundCloud':null;
 if(!svc||u.protocol!=='https:')return null;
 const activity=core.sanitizeActivity({type:2,
  details:core.str(opts.title,110)?`🎵 ${core.str(opts.title,110)}`:`🎵 Listening on ${svc}`,
  state:core.str(opts.artist,110)||'Tap play',
  largeImageKey:core.isHttpsUrl(opts.coverUrl)?opts.coverUrl:undefined,
  largeImageText:core.str(opts.album,128)||svc,
  buttons:[{label:`▶ Play on ${svc}`,url:String(url)}]});
 return{service:svc,activity,shareText:shareText({title:opts.title,artist:opts.artist,url})};}
function musicButton(activity,url){const v=links.validateLink(url);
 if(!v.ok)return{ok:false,message:v.message};
 const label=/spotify\.com/.test(v.host)?'▶ Play on Spotify'
  :/soundcloud\.com/.test(v.host)?'▶ Play on SoundCloud'
  :/youtube\.com|youtu\.be/.test(v.host)?'▶ Play on YouTube':'▶ Play Song';
 return links.addLinkButton(activity,label,v.url);}
function listeningPresence(track={}){const base={type:2,
 details:core.str(track.title,128)||'Music',state:core.str(track.artist,128),
 largeImageKey:core.isHttpUrl(track.coverUrl)?track.coverUrl:undefined,
 largeImageText:core.str(track.album,128),
 startTimestamp:Number(track.startedAt)||undefined,
 endTimestamp:Number(track.endsAt)||undefined};
 if(core.isHttpsUrl(track.url)){const r=parseMusicLink(track.url,track);
  if(r)return r.activity;}
 return core.sanitizeActivity(base);}
module.exports={musicButton,listeningPresence,parseYouTubeUrl,parseTimeParam,
 youtubeMusicPresence,youtubeSearchUrl,nowPlayingShareButtons,shareText,
 parseMusicLink,oembedUrl,parseOEmbed,fmtClock};

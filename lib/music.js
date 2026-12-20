'use strict';
const core=require('./core');const links=require('./links');
// Music on profile: Discord presence cannot play audio. Real options:
// 1) Spotify integration in Discord shows Listening to Spotify with play button
// 2) Presence button linking to song (Spotify/SoundCloud/YouTube)
// 3) Listening activity template with cover art + progress timestamps
function musicButton(activity,url){const v=links.validateLink(url);
 if(!v.ok)return{ok:false,message:v.message};
 const label=/spotify\.com/.test(v.host)?'▶ Play on Spotify'
  :/soundcloud\.com/.test(v.host)?'▶ Play on SoundCloud'
  :/youtube\.com|youtu\.be/.test(v.host)?'▶ Play on YouTube':'▶ Play Song';
 return links.addLinkButton(activity,label,v.url);}
function listeningPresence(track={}){return core.sanitizeActivity({type:2,
 details:core.str(track.title,128)||'Music',state:core.str(track.artist,128),
 largeImageKey:core.isHttpUrl(track.coverUrl)?track.coverUrl:undefined,
 largeImageText:core.str(track.album,128),
 startTimestamp:Number(track.startedAt)||undefined,
 endTimestamp:Number(track.endsAt)||undefined});}
module.exports={musicButton,listeningPresence};

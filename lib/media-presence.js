'use strict';
const core=require('./core');const features=require('./features');
// Video / short clip / GIF presence — Discord maximum.
// Discord truth (official docs): external https image URLs in BOTH the
// large and small asset slots support GIF, animated WebP, and AVIF.
// Portal-uploaded assets are stills only. Raw video files cannot be
// presence images — convert clips to GIF, or link the clip with one of
// the two presence buttons. Streaming type only accepts Twitch/YouTube.
function classifyMedia(url){let u;try{u=new URL(String(url));}catch{return{kind:'invalid',ok:false,message:'Not a valid URL.'};}
 if(u.protocol!=='https:')return{kind:'insecure',ok:false,message:'Use an https URL.'};
 const p=u.pathname.toLowerCase();const host=u.hostname.toLowerCase();
 if(/\.gif$/.test(p))return{kind:'gif',ok:true,animated:true,message:'GIF URL — animates as presence image.'};
 if(/\.(webp|avif)$/.test(p))return{kind:'animated-image',ok:true,animated:true,message:'Animated WebP/AVIF URL — animates as presence image.'};
 if(/\.(mp4|webm|mov|m4v)$/.test(p))return{kind:'video',ok:false,animated:false,button:true,
  message:'Video files cannot be presence images. Convert the clip to GIF, or add it as a Watch Clip button.'};
 if(/(^|\.)(youtube\.com|youtu\.be|twitch\.tv|clips\.twitch\.tv)$/.test(host))
  return{kind:'stream-page',ok:false,animated:false,button:true,streamable:true,
   message:'YouTube/Twitch link — add it as a Watch button, or use Streaming activity type with this URL.'};
 if(/(^|\.)(giphy\.com|tenor\.com)$/.test(host)&&!/\.(gif|webp|avif)$/.test(p))return{kind:'gif-page',ok:false,animated:true,
  message:'That is a GIF page link, not the direct GIF file. Open it, copy the direct media URL ending in .gif, and paste that.'};
 if(/\.(png|jpe?g)$/.test(p))return{kind:'still',ok:true,animated:false,message:'Still image URL.'};
 if(/(cdn\.discordapp\.com|media\.discordapp\.net)$/.test(host))
  return{kind:'unknown',ok:false,message:'Discord CDN link has no image extension — paste the direct .gif/.webp/.avif file URL.'};
 return{kind:'unknown',ok:false,message:'Use a direct https .gif / .webp / .avif URL for animated presence.'};}
function applyMedia(activity,url,slot='large',opts={}){const c=classifyMedia(url);const a=core.sanitizeActivity(activity);
 if(c.button){const label=String(opts.buttonLabel||'▶ Watch Clip').slice(0,32);
  const rest=a.buttons.filter(b=>b.url!==String(url)&&b.label!==label);
  a.buttons=core.sanitizeButtons([...rest.slice(0,1),{label,url:String(url)}]);
  if(c.streamable&&opts.streaming){a.type=1;a.streamUrl=String(url);}
  return{ok:true,mode:c.streamable?'stream-button':'clip-button',activity:a,message:c.message};}
 if(!c.ok)return{ok:false,mode:c.kind,activity:a,message:c.message};
 if(slot==='small')a.smallImageKey=String(url);else if(slot==='both'){a.largeImageKey=String(url);a.smallImageKey=String(url);}
 else a.largeImageKey=String(url);
 return{ok:true,mode:c.kind,activity:a,message:c.message};}
// Both animated slots at once — the Discord maximum for moving images.
function applyAnimatedPair(activity,largeUrl,smallUrl){let a=core.sanitizeActivity(activity);const results=[];
 if(largeUrl){const r=applyMedia(a,largeUrl,'large');results.push(r);if(r.ok)a=r.activity;}
 if(smallUrl){const r=applyMedia(a,smallUrl,'small');results.push(r);if(r.ok)a=r.activity;}
 return{ok:results.length>0&&results.every(r=>r.ok),activity:a,results,
  animatedSlots:(classifyMedia(largeUrl||'').animated?1:0)+(classifyMedia(smallUrl||'').animated?1:0)};}
function parsePlaylist(text){const seen=new Set();const out=[];
 for(const line of String(text||'').split(/[\n,]+/)){const url=line.trim();
  if(url&&!seen.has(url)&&classifyMedia(url).ok&&classifyMedia(url).animated){seen.add(url);out.push(url);}}
 return out.slice(0,100);}
function nextInPlaylist(urls,index,shuffle=false,rand=Math.random){if(!urls.length)return null;
 if(shuffle&&urls.length>1){let n;do{n=Math.floor(rand()*urls.length);}while(n===index%urls.length);return{value:urls[n],next:n};}
 const n=((index%urls.length)+urls.length)%urls.length;return{value:urls[n],next:n+1};}
function clipPlan(input,opts={}){const duration=core.clamp(Number(opts.duration)||5,1,15);
 const width=core.clamp(Number(opts.width)||512,64,1024),fps=core.clamp(Number(opts.fps)||15,1,30);
 return{input:String(input||''),duration,width,fps,
  estimatedFrames:Math.round(duration*fps),
  args:features.clipToGifArgs(String(input||'clip.mp4'),'presence.gif',{duration,width,fps}),
  tips:['Keep clips 3–5 seconds for small GIF size','Square crop 512×512 looks best','Host the GIF anywhere https (your media server, GitHub, Giphy) and paste the direct .gif URL']};}
function mediaPreviewHtml(url){const c=classifyMedia(url);const safe=String(url).replace(/"/g,'');
 if(c.kind==='video')return `<video src="${safe}" autoplay loop muted playsinline style="max-width:360px;border-radius:12px"></video>`;
 if(c.ok)return `<img src="${safe}" style="width:256px;height:256px;object-fit:cover;border-radius:12px">`;
 return `<p>${c.message}</p>`;}
module.exports={classifyMedia,applyMedia,applyAnimatedPair,parsePlaylist,nextInPlaylist,clipPlan,mediaPreviewHtml};

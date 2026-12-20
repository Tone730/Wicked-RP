'use strict';
const core=require('./core');const features=require('./features');
// Video / short clip / GIF presence.
// Discord truth: presence images animate when the image value is an
// external https GIF / animated WebP / AVIF URL. Raw video files cannot be
// presence images — convert clips to GIF, or link the clip with a button.
function classifyMedia(url){let u;try{u=new URL(String(url));}catch{return{kind:'invalid',ok:false,message:'Not a valid URL.'};}
 if(u.protocol!=='https:')return{kind:'insecure',ok:false,message:'Use an https URL.'};
 const p=u.pathname.toLowerCase();
 if(/\.gif$/.test(p))return{kind:'gif',ok:true,animated:true,message:'GIF URL — animates as presence image.'};
 if(/\.(webp|avif)$/.test(p))return{kind:'animated-image',ok:true,animated:true,message:'Animated WebP/AVIF URL — animates as presence image.'};
 if(/\.(mp4|webm|mov)$/.test(p))return{kind:'video',ok:false,animated:false,
  message:'Video files cannot be presence images. Convert the clip to GIF, or add it as a Watch Clip button.'};
 if(/(giphy\.com|tenor\.com)/.test(u.hostname))return{kind:'gif-page',ok:false,animated:true,
  message:'That is a GIF page link, not the direct GIF file. Open it, copy the direct media URL ending in .gif, and paste that.'};
 if(/\.(png|jpe?g)$/.test(p))return{kind:'still',ok:true,animated:false,message:'Still image URL.'};
 return{kind:'unknown',ok:false,message:'Use a direct https .gif / .webp / .avif URL for animated presence.'};}
function applyMedia(activity,url,slot='large'){const c=classifyMedia(url);const a=core.sanitizeActivity(activity);
 if(c.kind==='video'){a.buttons=core.sanitizeButtons([...a.buttons,{label:'▶ Watch Clip',url:String(url)}]);
  return{ok:true,mode:'clip-button',activity:a,message:'Clip added as Watch Clip button. Convert to GIF for animated image.'};}
 if(!c.ok)return{ok:false,mode:c.kind,activity:a,message:c.message};
 if(slot==='small')a.smallImageKey=String(url);else a.largeImageKey=String(url);
 return{ok:true,mode:c.kind,activity:a,message:c.message};}
function clipPlan(input,opts={}){const duration=core.clamp(Number(opts.duration)||5,1,15);
 const width=core.clamp(Number(opts.width)||512,64,1024),fps=core.clamp(Number(opts.fps)||15,1,30);
 return{input:String(input||''),duration,width,fps,
  estimatedFrames:Math.round(duration*fps),
  args:features.clipToGifArgs(String(input||'clip.mp4'),'presence.gif',{duration,width,fps}),
  tips:['Keep clips 3–5 seconds for small GIF size','Square crop 512×512 looks best','Host the GIF anywhere https (your media server, GitHub, Giphy) and paste the direct .gif URL']};}
function mediaPreviewHtml(url){const c=classifyMedia(url);
 if(c.kind==='video')return `<video src="${String(url).replace(/"/g,'')}" autoplay loop muted playsinline style="max-width:360px;border-radius:12px"></video>`;
 if(c.ok)return `<img src="${String(url).replace(/"/g,'')}" style="width:256px;height:256px;object-fit:cover;border-radius:12px">`;
 return `<p>${c.message}</p>`;}
module.exports={classifyMedia,applyMedia,clipPlan,mediaPreviewHtml};

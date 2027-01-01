'use strict';
const crypto=require('crypto');const core=require('./core');
const TEMPLATES=[
{id:'coding-vscode',group:'Coding',name:'VS Code',activity:{details:'Visual Studio Code',state:'Editing {file}',type:0,largeImageKey:'vscode',buttons:[{label:'GitHub',url:'https://github.com'}]}},
{id:'coding-terminal',group:'Coding',name:'Terminal',activity:{details:'Windows Terminal',state:'Building something wicked',type:0}},
{id:'coding-debug',group:'Coding',name:'Debugging',activity:{details:'Debugging',state:'It worked on my machine',type:0}},
{id:'game-ranked',group:'Gaming',name:'Ranked Grind',activity:{details:'Ranked',state:'Climbing — do not disturb',type:5}},
{id:'stream-live',group:'Creator',name:'Live Stream',activity:{details:'Streaming',state:'Come hang out',type:1,streamUrl:'https://twitch.tv/'}},
{id:'music-vibes',group:'Media',name:'Music Vibes',activity:{details:'Listening to Music',state:'{title} — {artist}',type:2}},
{id:'movie-night',group:'Media',name:'Movie Night',activity:{details:'Watching',state:'Movie night 🍿',type:3}},
{id:'study-focus',group:'Life',name:'Focus',activity:{details:'Studying',state:'Focus mode — replies slow',type:0}},
{id:'animated-gif',group:'Animated',name:'Animated GIF Presence',activity:{details:'Wicked RP',state:'Animated presence ✨',type:0,largeImageKey:'https://example.com/your-animation.gif',largeImageText:'Animated GIF'}},
{id:'animated-webp',group:'Animated',name:'Animated WebP Presence',activity:{details:'Wicked RP',state:'Animated WebP presence',type:0,largeImageKey:'https://example.com/your-animation.webp'}},
{id:'clip-button',group:'Animated',name:'Clip Button',activity:{details:'Watch my clip',state:'Short clip in the button',type:3,buttons:[{label:'▶ Watch Clip',url:'https://example.com/clip.mp4'}]}},
{id:'anime-watching',group:'Anime',name:'Anime Watching',activity:{details:'Crunchyroll',state:'Watching {show} — Ep {episode}',type:3,buttons:[{label:'MyAnimeList',url:'https://myanimelist.net'}]}},
{id:'plex-movie',group:'Media',name:'Plex / mpv',activity:{details:'Plex',state:'Watching {title}',type:3}},
{id:'obs-live',group:'Creator',name:'OBS Live',activity:{details:'OBS Studio',state:'Live — scene {scene}',type:1,streamUrl:'https://twitch.tv/'}},
{id:'creative-suite',group:'Creative',name:'Creative Suite',activity:{details:'Photoshop',state:'Editing {file}',type:0}},
{id:'clock',group:'Ambient',name:'Clock Presence',activity:{details:'🕐 {time}',state:'{date}',type:4}},
{id:'weather-clock',group:'Ambient',name:'Weather + Clock',activity:{details:'{temp}°C {desc}',state:'🕐 {time}',type:0}},
{id:'countdown-event',group:'Ambient',name:'Event Countdown',activity:{details:'Countdown',state:'Until {event}',type:0}},
{id:'youtube-watching',group:'Media',name:'YouTube Watching',activity:{details:'YouTube',state:'{title}',type:3,buttons:[{label:'▶ Watch',url:'https://youtube.com'}]}},
{id:'spotify-listening',group:'Media',name:'Spotify Listening',activity:{details:'Spotify',state:'{title} — {artist}',type:2,buttons:[{label:'Open Spotify',url:'https://open.spotify.com'}]}},
{id:'afk',group:'Life',name:'AFK',activity:{details:'Away',state:'AFK — back soon',type:4}}];
const BUTTON_PRESETS=[{label:'🤝 Join Server',url:'https://discord.gg/'},{label:'🌐 Website',url:'https://example.com'},{label:'▶️ YouTube',url:'https://youtube.com/'},{label:'🎬 Watch Clip',url:'https://example.com/clip.mp4'},{label:'🟣 Twitch',url:'https://twitch.tv/'},{label:'💻 GitHub',url:'https://github.com/'},{label:'🛒 Shop',url:'https://example.com/shop'},{label:'💬 DM Me',url:'https://discord.com/users/'}];
const THEME_GALLERY=['dark','midnight','ocean','sunset','crimson','emerald','electric','purple','blaze','neon','cyberpunk','forest'].map(id=>({id,name:id[0].toUpperCase()+id.slice(1)}));
function isAnimatedUrl(u){try{const x=new URL(String(u));return x.protocol==='https:'&&/\.(gif|webp|avif)(\?|$)/i.test(x.pathname+x.search);}catch{return false;}}
function assetAdvice(input={}){const url=String(input.url||'');const key=String(input.key||'');
 if(isAnimatedUrl(url))return{mode:'external-animated',ok:true,message:'External GIF/animated WebP/AVIF URL — Discord supports animated external rich-presence images. Use the full https URL as the large/small image value.'};
 if(url)return{mode:'external',ok:core.isHttpUrl(url),message:'External image URL. Prefer https and square 1024×1024.'};
 if(key)return{mode:'portal-asset',ok:true,message:'Developer Portal asset key (lowercase). Uploaded portal assets support PNG/JPEG/WebP only — animation is not supported there; use an external GIF URL for animation.'};
 return{mode:'none',ok:false,message:'Add a portal asset key for a still image, or an https GIF/WebP URL for animation.'};}
// GIF89a/87a parser: dimensions, frame count, delays, loop. No deps.
function parseGif(buf){if(!Buffer.isBuffer(buf)||buf.length<13)return null;const sig=buf.toString('ascii',0,6);if(sig!=='GIF87a'&&sig!=='GIF89a')return null;
 const width=buf.readUInt16LE(6),height=buf.readUInt16LE(8),packed=buf[10];let i=13;if(packed&0x80)i+=3*(2**((packed&7)+1));
 let frames=0,totalDelayMs=0,loop=null;const skipSub=()=>{while(i<buf.length){const n=buf[i++];if(!n)break;i+=n;}};
 while(i<buf.length){const b=buf[i++];if(b===0x3b)break;
  if(b===0x21){const label=buf[i++];if(label===0xf9){const n=buf[i++];if(n>=4)totalDelayMs+=buf.readUInt16LE(i+1)*10;i+=n;skipSub();}
   else if(label===0xff){const n=buf[i++];const app=buf.toString('ascii',i,i+n);i+=n;const start=i;skipSub();if(app.startsWith('NETSCAPE')&&buf[start]===3)loop=buf.readUInt16LE(start+2);}
   else skipSub();}
  else if(b===0x2c){frames++;i+=8;const p=buf[i++];if(p&0x80)i+=3*(2**((p&7)+1));i++;skipSub();}
  else break;}
 return{format:'gif',width,height,frames,totalDelayMs,loop,size:buf.length,animated:frames>1,
  warnings:[...(width!==height?['Not square — Discord rich presence crops best at 1024×1024.']:[]),...(buf.length>10*1024*1024?['Over 10 MB — likely too large; optimize/resize.']:[]),...(frames<=1?['Single frame — not animated.']:[])]};}
function gifOptimizeArgs(input,output,opts={}){const w=core.clamp(Number(opts.width)||512,64,1024),fps=core.clamp(Number(opts.fps)||15,1,30);
 return['-y','-i',input,'-vf',`fps=${fps},scale=${w}:${w}:force_original_aspect_ratio=increase,crop=${w}:${w},split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer`,output];}
function clipToGifArgs(input,output,opts={}){const start=Math.max(0,Number(opts.start)||0),dur=core.clamp(Number(opts.duration)||5,1,15);
 return['-y','-ss',String(start),'-t',String(dur),'-i',input,...gifOptimizeArgs(input,output,opts).slice(3)];}
function validateHotkey(h){return /^(CommandOrControl|Control|Ctrl|Alt|Shift|Super)(\+(CommandOrControl|Control|Ctrl|Alt|Shift|Super|[A-Za-z0-9]|F([1-9]|1[0-2])))+$/.test(String(h||''));}
function sanitizeCss(css){const s=String(css||'').slice(0,20000);if(/@import|url\s*\(|expression\s*\(|javascript:|<\/style/i.test(s))return{ok:false,css:'',error:'Custom CSS cannot use @import, url(), expression(), javascript:, or closing style tags.'};return{ok:true,css:s};}
function validatePlugin(m){if(!m||typeof m!=='object')return{ok:false,error:'Manifest must be JSON object'};
 const id=core.str(m.id,64),name=core.str(m.name,80);if(!/^[a-z0-9][a-z0-9-_]*$/i.test(id)||!name)return{ok:false,error:'Plugin needs id + name'};
 const templates=(Array.isArray(m.templates)?m.templates:[]).slice(0,50).map((t,i)=>({id:core.str(t.id,64)||`${id}-${i}`,name:core.str(t.name,80)||name,activity:core.sanitizeActivity(t.activity)})).filter(t=>core.validateActivity(t.activity).valid);
 return{ok:true,plugin:{id,name,version:core.str(m.version,32)||'1.0.0',description:core.str(m.description,240),templates}};}
function tokenOk(given,expected){if(!expected)return true;const a=Buffer.from(String(given||'')),b=Buffer.from(String(expected));return a.length===b.length&&crypto.timingSafeEqual(a,b);}
function nextRotation(list,index){const arr=(Array.isArray(list)?list:[]).filter(Boolean);if(!arr.length)return null;const i=((Number(index)||0)%arr.length+arr.length)%arr.length;return{value:arr[i],index:i,next:(i+1)%arr.length};}
module.exports={TEMPLATES,BUTTON_PRESETS,THEME_GALLERY,isAnimatedUrl,assetAdvice,parseGif,gifOptimizeArgs,clipToGifArgs,validateHotkey,sanitizeCss,validatePlugin,tokenOk,nextRotation};

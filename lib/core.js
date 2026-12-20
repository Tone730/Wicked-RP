'use strict';
const path = require('path');
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const str=(v,max=128)=>v==null?'':String(v).trim().slice(0,max);
const isAppId=v=>/^\d{17,20}$/.test(String(v||'').trim());
function isHttpUrl(v){try{const u=new URL(String(v));return u.protocol==='https:'||u.protocol==='http:';}catch{return false;}}
function sanitizeButtons(b){if(!Array.isArray(b))return[];return b.filter(x=>x&&str(x.label,32)&&isHttpUrl(x.url)).slice(0,2).map(x=>({label:str(x.label,32),url:String(x.url).trim()}));}
function ts(v){const n=Number(v);if(!Number.isFinite(n)||n<=0)return null;return n<1e12?Math.round(n*1000):Math.round(n);}
function sanitizeActivity(a={}){if(!a||typeof a!=='object')a={};let type=[0,1,2,3,4,5].includes(Number(a.type))?Number(a.type):0;
 const out={details:str(a.details),state:str(a.state),type,streamUrl:type===1&&isHttpUrl(a.streamUrl)?String(a.streamUrl).trim():null,
 appId:isAppId(a.appId)?String(a.appId).trim():null,startTimestamp:ts(a.startTimestamp),endTimestamp:ts(a.endTimestamp),
 largeImageKey:str(a.largeImageKey,512)||null,largeImageText:str(a.largeImageText),smallImageKey:str(a.smallImageKey,512)||null,
 smallImageText:str(a.smallImageText),buttons:sanitizeButtons(a.buttons)};
 if(out.endTimestamp&&out.startTimestamp&&out.endTimestamp<=out.startTimestamp)out.endTimestamp=null;
 const ps=Math.floor(Number(a.partySize)),pm=Math.floor(Number(a.partyMax));
 if(Number.isFinite(ps)&&Number.isFinite(pm)&&pm>0&&ps>=0){out.partySize=clamp(ps,0,pm);out.partyMax=pm;}
 for(const k of['matchSecret','joinSecret','spectateSecret'])if(str(a[k],128))out[k]=str(a[k],128);
 return out;}
function validateActivity(a){const x=sanitizeActivity(a);if(x.type===4){if(!x.state&&!x.details)return{valid:false,message:'Enter a custom status.'};}
 else if(!x.details)return{valid:false,message:'Enter an activity name.'};
 if(a&&a.appId&&!isAppId(a.appId))return{valid:false,message:'Application ID must be 17–20 digits.'};
 if(x.type===1&&!x.streamUrl)return{valid:false,message:'Streaming needs a valid http(s) stream URL.'};
 if(Array.isArray(a&&a.buttons))for(const b of a.buttons){if((str(b&&b.label)||str(b&&b.url))&&(!str(b.label,32)||!isHttpUrl(b.url)))return{valid:false,message:'Each button needs a label and valid http(s) URL.'};}
 return{valid:true,message:null,activity:x};}
function rpcActivity(a){const x=sanitizeActivity(a),o={type:x.type,instance:false};
 if(x.type===4){o.state=x.state||x.details;return o;}
 if(x.details)o.details=x.details;if(x.state)o.state=x.state;
 const ts={};if(x.startTimestamp)ts.start=x.startTimestamp;if(x.endTimestamp)ts.end=x.endTimestamp;if(Object.keys(ts).length)o.timestamps=ts;
 const assets={};if(x.largeImageKey){assets.large_image=x.largeImageKey;if(x.largeImageText)assets.large_text=x.largeImageText;}
 if(x.smallImageKey){assets.small_image=x.smallImageKey;if(x.smallImageText)assets.small_text=x.smallImageText;}
 if(Object.keys(assets).length)o.assets=assets;
 if(x.type===1&&x.streamUrl)o.url=x.streamUrl;if(x.buttons.length)o.buttons=x.buttons;
 if(x.partyMax!==undefined)o.party={size:[x.partySize,x.partyMax]};
 const secrets={};for(const k of['matchSecret','joinSecret','spectateSecret'])if(x[k])secrets[k.replace('Secret','')]=x[k];
 if(Object.keys(secrets).length)o.secrets=secrets;return o;}
function safeJoin(base,name){const root=path.resolve(base);const p=path.resolve(root,String(name||''));return p===root||p.startsWith(root+path.sep)?p:null;}
function mediaKey(name){return path.basename(String(name||'')).replace(/\.[^/.]+$/,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,64)||'asset';}
function safeMediaName(name){const ext=path.extname(String(name||'')).toLowerCase();if(!['.png','.jpg','.jpeg','.gif','.webp','.mp4','.webm','.mov'].includes(ext))return null;return mediaKey(name)+ext;}
function renderTemplate(tpl,vars={}){return String(tpl||'').replace(/\{([a-zA-Z0-9_]+)\}/g,(_,k)=>vars[k]==null?'':String(vars[k])).slice(0,128);}
function scheduleActive(rule,now=new Date()){if(!rule)return false;const days=Array.isArray(rule.days)?rule.days.filter(d=>d>=0&&d<=6):[];
 const mins=now.getHours()*60+now.getMinutes();const to=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(s||''));return m?clamp(+m[1],0,23)*60+clamp(+m[2],0,59):null;};
 const start=to(rule.start),end=to(rule.end);if(start==null||end==null||start===end)return false;
 if(start<end)return(!days.length||days.includes(now.getDay()))&&mins>=start&&mins<end;
 // Overnight: evening part belongs to today's listed day; morning part to yesterday's.
 return mins>=start?(!days.length||days.includes(now.getDay())):(!days.length||days.includes((now.getDay()+6)%7));}
function encodeShare(profile){const payload={v:2,n:str(profile&&profile.name,80)||'Shared presence',a:sanitizeActivity(profile&&profile.activity)};
 return 'WRP2.'+Buffer.from(JSON.stringify(payload),'utf8').toString('base64url');}
function decodeShare(code){try{let s=String(code||'').trim();let raw;
 if(s.startsWith('WRP2.'))raw=Buffer.from(s.slice(5),'base64url').toString('utf8');
 else raw=Buffer.from(s,'base64').toString('utf8');const d=JSON.parse(raw);
 const name=str(d.n||d.name,80),activity=sanitizeActivity(d.a||d.activity);if(!name||!validateActivity(activity).valid)return null;
 return{name,activity};}catch{return null;}}
function sanitizeProfile(p,i=0){if(!p||typeof p!=='object')return null;const name=str(p.name,80);if(!name)return null;
 return{id:str(p.id,80)||`profile-${Date.now()}-${i}`,name,activity:sanitizeActivity(p.activity),favorite:!!p.favorite,createdAt:Number(p.createdAt)||Date.now()};}
function dedupeProfiles(list){const seen=new Set(),out=[];(Array.isArray(list)?list:[]).forEach((p,i)=>{const x=sanitizeProfile(p,i);if(!x)return;
 let id=x.id,n=2;while(seen.has(id))id=`${x.id}-${n++}`;x.id=id;seen.add(id);out.push(x);});return out.slice(0,500);}
function summarizeHistory(history){const totals={};let totalMs=0,count=0;for(const h of Array.isArray(history)?history:[]){
 const ms=Math.max(0,Number(h&&h.durationMs)||0);if(!ms)continue;const k=str(h.details,128)||'—';totals[k]=(totals[k]||0)+ms;totalMs+=ms;count++;}
 const top=Object.entries(totals).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([name,ms])=>({name,ms}));return{count,totalMs,top};}
function friendlyProcess(proc,map={}){const raw=String(proc||'').trim();const lower=raw.toLowerCase();
 return map[lower]||map[lower+'.exe']||map[lower.replace(/\.exe$/,'')]||raw.replace(/\.exe$/i,'');}
module.exports={clamp,str,isAppId,isHttpUrl,sanitizeButtons,sanitizeActivity,validateActivity,rpcActivity,safeJoin,mediaKey,safeMediaName,renderTemplate,scheduleActive,encodeShare,decodeShare,sanitizeProfile,dedupeProfiles,summarizeHistory,friendlyProcess};

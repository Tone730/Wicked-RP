'use strict';
const crypto=require('crypto');const core=require('./core');
// Round 2: variables/macros, automation rules, integrations catalog,
// presence-card export, packs, analytics, accessibility, performance.
const VARIABLES=[
 {id:'time',label:'Current time',example:'14:32'},{id:'date',label:'Current date',example:'Dec 20'},
 {id:'elapsed',label:'Elapsed timer',example:'01:23:45'},{id:'countdown',label:'Countdown',example:'2d 4h'},
 {id:'app',label:'Active app',example:'VS Code'},{id:'window',label:'Window title',example:'main.js'},
 {id:'cpu',label:'CPU %',example:'23%'},{id:'ram',label:'RAM %',example:'61%'},
 {id:'battery',label:'Battery %',example:'84%'},{id:'weather',label:'Weather',example:'72°F Clear'},
 {id:'title',label:'Media title',example:'Song'},{id:'artist',label:'Media artist',example:'Artist'},
 {id:'game',label:'Game',example:'Valorant'},{id:'scene',label:'OBS scene',example:'Main'},
 {id:'file',label:'Current file',example:'index.html'},{id:'branch',label:'Git branch',example:'main'}];
function renderVars(tpl,vars={}){return core.renderTemplate(tpl,vars);}
function macroPreview(tpl,vars={}){const unknown=[...String(tpl||'').matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map(m=>m[1]).filter(k=>!(k in vars));
 return{text:renderVars(tpl,vars),unknown:[...new Set(unknown)],ok:unknown.length===0};}
const RULE_TRIGGERS=['app','process','time','day','idle','battery','network','media','obs','schedule','game'];
function sanitizeRule(r={}){const trigger=RULE_TRIGGERS.includes(r.trigger)?r.trigger:'app';
 return{id:core.str(r.id,64)||`rule-${Date.now()}`,name:core.str(r.name,80)||'Rule',trigger,
  match:core.str(r.match,128),profileId:core.str(r.profileId,80),priority:core.clamp(Number(r.priority)||0,-100,100),
  cooldownSec:core.clamp(Number(r.cooldownSec)||0,0,86400),enabled:r.enabled!==false};}
function evaluateRules(rules,ctx={},state={}){const now=Number(ctx.now)||Date.now();
 const active=(Array.isArray(rules)?rules:[]).map(sanitizeRule).filter(r=>r.enabled&&r.profileId)
  .filter(r=>{const last=Number(state[r.id])||0;return now-last>=r.cooldownSec*1000;})
  .filter(r=>{const v=String(ctx[r.trigger]??'').toLowerCase();return !r.match||v.includes(r.match.toLowerCase());})
  .sort((a,b)=>b.priority-a.priority);
 return active[0]||null;}
const DISCORD_CLIENTS=[{id:'stable',name:'Discord Stable',process:'Discord.exe'},{id:'ptb',name:'Discord PTB',process:'DiscordPTB.exe'},{id:'canary',name:'Discord Canary',process:'DiscordCanary.exe'}];
function detectClients(processes=[]){const set=new Set(processes.map(p=>String(p).toLowerCase()));
 return DISCORD_CLIENTS.map(c=>({...c,running:set.has(c.process.toLowerCase())}));}
const INTEGRATIONS=[
 {id:'spotify',name:'Spotify / media session',kind:'media',privacy:'Local media session; title/artist shown only if you enable it',keyRequired:false},
 {id:'youtube',name:'YouTube watching',kind:'media',privacy:'Manual title/link; no account access',keyRequired:false},
 {id:'twitch',name:'Twitch live',kind:'creator',privacy:'Public channel status via official API',keyRequired:true},
 {id:'obs',name:'OBS Studio',kind:'creator',privacy:'Local OBS websocket; scene/stream state only',keyRequired:false},
 {id:'vscode',name:'VS Code coding',kind:'coding',privacy:'Local window/file name only',keyRequired:false},
 {id:'games',name:'Game detection',kind:'gaming',privacy:'Local process names only',keyRequired:false},
 {id:'anime',name:'Anime tracking',kind:'media',privacy:'Public list APIs (AniList/MyAnimeList) if you add username',keyRequired:false},
 {id:'weather',name:'Weather',kind:'ambient',privacy:'City-level location you enter; Open-Meteo',keyRequired:false},
 {id:'news',name:'News headlines',kind:'ambient',privacy:'Public RSS/API headlines',keyRequired:false},
 {id:'sports',name:'Sports scores',kind:'ambient',privacy:'Public score APIs, read-only',keyRequired:false},
 {id:'stocks',name:'Stocks',kind:'ambient',privacy:'Read-only quotes; not financial advice',keyRequired:true},
 {id:'crypto',name:'Crypto',kind:'ambient',privacy:'Read-only public prices',keyRequired:false}];
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function presenceCardSvg(activity={},opts={}){const a=core.sanitizeActivity(activity);const w=core.clamp(Number(opts.width)||640,320,1200),h=180;
 const title=esc(a.details||'Wicked RP'),state=esc(a.state||'');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" rx="18" fill="#1e1f22"/><circle cx="70" cy="90" r="42" fill="#5865f2"/><text x="135" y="82" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="#ffffff">${title}</text><text x="135" y="122" font-family="Arial,sans-serif" font-size="22" fill="#b5bac1">${state}</text><text x="${w-130}" y="${h-22}" font-family="Arial,sans-serif" font-size="16" fill="#80848e">Wicked RP</text></svg>`;}
function presenceCardHtml(activity={}){const a=core.sanitizeActivity(activity);
 return `<!doctype html><meta charset="utf-8"><title>${esc(a.details||'Wicked RP')}</title><body style="background:#1e1f22;color:#fff;font-family:Arial;padding:24px"><h1>${esc(a.details||'Wicked RP')}</h1><p>${esc(a.state||'')}</p><small>Presence by Wicked RP</small></body>`;}
function obsOverlayHtml(){return `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:transparent;color:#fff;font-family:Arial}.card{background:rgba(30,31,34,.88);border-radius:14px;padding:16px 20px;display:inline-block}</style><div class="card"><b id="d">Wicked RP</b><div id="s"></div></div><script>async function tick(){try{const r=await fetch('/api/status');const j=await r.json();d.textContent=j.details||'Wicked RP';s.textContent=j.state||'';}catch(e){}}setInterval(tick,3000);tick();</script>`;}
function checksum(data){return crypto.createHash('sha256').update(typeof data==='string'?data:JSON.stringify(data)).digest('hex');}
function makePack(name,templates=[]){const items=(Array.isArray(templates)?templates:[]).slice(0,100)
  .map((t,i)=>({id:core.str(t.id,64)||`tpl-${i}`,name:core.str(t.name,80)||'Template',activity:core.sanitizeActivity(t.activity)}))
  .filter(t=>core.validateActivity(t.activity).valid);
 const pack={format:'wicked-rp-pack',version:1,name:core.str(name,80)||'Pack',templates:items};
 return{...pack,checksum:checksum(pack)};}
function verifyPack(pack){if(!pack||pack.format!=='wicked-rp-pack')return{ok:false,error:'Not a Wicked RP pack'};
 const{checksum:given,...rest}=pack;if(given&&given!==checksum(rest))return{ok:false,error:'Checksum mismatch — pack may be corrupted or modified'};
 const rebuilt=makePack(pack.name,pack.templates);return{ok:true,pack:rebuilt,count:rebuilt.templates.length};}
function analytics(history=[]){const s=core.summarizeHistory(history);
 return{...s,hours:Math.round(s.totalMs/360000)/10,top:s.top.map(t=>({...t,hours:Math.round(t.ms/360000)/10}))};}
const ACCESSIBILITY={reducedMotion:'Respect prefers-reduced-motion; disable animated UI transitions',
 keyboard:'Full keyboard navigation with visible focus rings',contrast:'High-contrast + colorblind-safe themes',
 text:'Larger text option up to 150%',labels:'Screen-reader labels on all controls'};
function perfProfile(mode='balanced'){const modes={low:{pollMs:15000,changeOnly:true,cacheTtlMs:300000,startupDelayMs:3000},
 balanced:{pollMs:5000,changeOnly:true,cacheTtlMs:120000,startupDelayMs:0},
 realtime:{pollMs:1000,changeOnly:false,cacheTtlMs:30000,startupDelayMs:0}};
 return{mode:modes[mode]?mode:'balanced',...modes[mode]||modes.balanced};}
function rpcWarnings(activity={}){const a=core.sanitizeActivity(activity),w=[];
 if(a.details.length>128)w.push('Details over 128 chars will be truncated by Discord.');
 if(a.buttons.length>2)w.push('Discord allows max 2 buttons.');
 if(a.type===1&&!a.streamUrl)w.push('Streaming type needs a Twitch/YouTube stream URL.');
 if(a.largeImageKey&&!/^https:\/\//.test(a.largeImageKey)&&!/^[a-z0-9_-]+$/.test(a.largeImageKey))w.push('Image key should be a lowercase portal asset key or https URL.');
 return w;}
module.exports={VARIABLES,renderVars,macroPreview,RULE_TRIGGERS,sanitizeRule,evaluateRules,DISCORD_CLIENTS,detectClients,
 INTEGRATIONS,presenceCardSvg,presenceCardHtml,obsOverlayHtml,checksum,makePack,verifyPack,analytics,ACCESSIBILITY,perfProfile,rpcWarnings};

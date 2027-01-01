'use strict';
const core=require('./core');const accounts=require('./accounts');
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const TYPE_LABEL={0:'Playing',1:'Streaming',2:'Listening to',3:'Watching',4:'Custom Status',5:'Competing in'};
function elapsedLabel(activity,now=Date.now()){const a=core.sanitizeActivity(activity);
 if(a.endTimestamp&&a.endTimestamp>now){const s=Math.floor((a.endTimestamp-now)/1000);
  return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')} left`;}
 if(a.startTimestamp&&a.startTimestamp<=now){const s=Math.floor((now-a.startTimestamp)/1000);
  return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')} elapsed`;}
 return '';}
function profilePreviewModel({user,activity,clientName}={}){const a=core.sanitizeActivity(activity||{});
 const u=user||{username:'wicked',displayName:'Wicked'};
 return{clientName:clientName||'Discord',displayName:u.displayName||u.username,username:u.username,
  avatarUrl:accounts.avatarUrl(u,256),typeLabel:TYPE_LABEL[a.type]||'Playing',
  details:a.details,state:a.state,largeImageKey:a.largeImageKey,largeImageText:a.largeImageText,
  smallImageKey:a.smallImageKey,smallImageText:a.smallImageText,buttons:a.buttons,
  party:a.partyMax?`${a.partySize} of ${a.partyMax}`:'',elapsed:elapsedLabel(a)};}
function img(key,text,size){if(!key)return `<div style="width:${size}px;height:${size}px;border-radius:12px;background:#5865f2;display:flex;align-items:center;justify-content:center;font-size:${size/3}px">🎮</div>`;
 const src=/^https:\/\//.test(key)?key:''; 
 return src?`<img src="${esc(src)}" title="${esc(text||'')}" style="width:${size}px;height:${size}px;border-radius:12px;object-fit:cover">`
  :`<div title="${esc(text||key)}" style="width:${size}px;height:${size}px;border-radius:12px;background:#2b2d31;display:flex;align-items:center;justify-content:center;font-size:11px;color:#b5bac1;padding:4px;text-align:center">${esc(key)}</div>`;}
function profilePreviewHtml(input={}){const m=profilePreviewModel(input);
 const buttons=m.buttons.map(b=>`<a href="${esc(b.url)}" style="display:block;background:#4e5058;color:#fff;text-decoration:none;text-align:center;padding:9px;border-radius:6px;margin-top:8px;font-size:14px">${esc(b.label)}</a>`).join('');
 return `<!doctype html><meta charset="utf-8"><title>${esc(m.displayName)} — profile preview</title>
<body style="margin:0;background:#111214;font-family:Arial,sans-serif;display:flex;justify-content:center;padding:32px">
<div style="width:360px;background:#232428;border-radius:16px;overflow:hidden;color:#fff;box-shadow:0 12px 40px rgba(0,0,0,.5)">
<div style="height:90px;background:linear-gradient(135deg,#5865f2,#eb459e)"></div>
<div style="padding:0 18px 18px">
<img src="${esc(m.avatarUrl||'')}" style="width:92px;height:92px;border-radius:50%;border:7px solid #232428;margin-top:-46px;background:#5865f2">
<div style="font-size:24px;font-weight:800">${esc(m.displayName)}</div>
<div style="color:#b5bac1">@${esc(m.username)} · ${esc(m.clientName)}</div>
<div style="background:#1e1f22;border-radius:12px;padding:14px;margin-top:16px">
<div style="font-size:12px;font-weight:800;letter-spacing:.04em;color:#b5bac1">${esc(m.typeLabel.toUpperCase())}</div>
<div style="display:flex;gap:12px;margin-top:10px;align-items:center">
<div style="position:relative">${img(m.largeImageKey,m.largeImageText,76)}${m.smallImageKey?`<div style="position:absolute;right:-6px;bottom:-6px;border:3px solid #1e1f22;border-radius:50%">${img(m.smallImageKey,m.smallImageText,28)}</div>`:''}</div>
<div><div style="font-weight:800">${esc(m.details||'Wicked RP')}</div>
<div style="color:#dbdee1">${esc(m.state||'')}</div>
${m.party?`<div style="color:#b5bac1;font-size:13px">${esc(m.party)}</div>`:''}
${m.elapsed?`<div style="color:#b5bac1;font-size:13px">${esc(m.elapsed)}</div>`:''}</div></div>
${buttons}</div>
<div style="color:#80848e;font-size:12px;margin-top:12px">Full profile preview by Wicked RP — animated GIF/WebP image URLs animate here exactly like Discord.</div>
</div></div></body>`;}
module.exports={TYPE_LABEL,elapsedLabel,profilePreviewModel,profilePreviewHtml};
// ---- Live 3D preview helpers (pure, tested; renderer applies them) ----
// Pointer position inside the scene (-1..1) -> card tilt in degrees.
function tiltForPointer(x,y,maxDeg=14){
 const cx=core.clamp(Number(x)||0,-1,1),cy=core.clamp(Number(y)||0,-1,1);
 const m=core.clamp(Number(maxDeg)||14,0,30);
 return{rotateY:+(cx*m).toFixed(2),rotateX:+(-cy*m).toFixed(2),
  glareX:+((cx+1)/2*100).toFixed(1),glareY:+((cy+1)/2*100).toFixed(1),
  shadowX:Math.round(-cx*24),shadowY:Math.round(18-cy*14)};}
// Song/timer progress 0..1 for the live progress bar; null when no range.
function progressFraction(activity,now=Date.now()){
 const a=core.sanitizeActivity(activity||{});
 if(!a.startTimestamp||!a.endTimestamp||a.endTimestamp<=a.startTimestamp)return null;
 return +core.clamp((now-a.startTimestamp)/(a.endTimestamp-a.startTimestamp),0,1).toFixed(4);}
// How the same presence reads in Discord's member list + DM header.
function compactPreviewModels(input={}){
 const m=profilePreviewModel(input);
 const activityLine=m.details
  ?`${m.typeLabel} ${m.details}`.slice(0,80):'';
 return{memberList:{displayName:m.displayName,activityLine,
   statusDot:'online'},
  dmHeader:{displayName:m.displayName,username:m.username,
   activityLine,buttons:m.buttons.map(b=>b.label)}};}
module.exports.tiltForPointer=tiltForPointer;
module.exports.progressFraction=progressFraction;
module.exports.compactPreviewModels=compactPreviewModels;

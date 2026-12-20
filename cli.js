#!/usr/bin/env node
'use strict';
// Wicked RP CLI — talks to the local API (app must be running). Token: WICKED_RP_TOKEN env.
const base=process.env.WICKED_RP_URL||'http://127.0.0.1:47321';
async function call(path,method='GET',body){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(process.env.WICKED_RP_TOKEN?{'X-Wicked-Token':process.env.WICKED_RP_TOKEN}:{})},body:body?JSON.stringify(body):undefined});
 const j=await r.json().catch(()=>({}));console.log(JSON.stringify(j,null,2));if(!r.ok)process.exitCode=1;}
const [cmd,...a]=process.argv.slice(2);
(async()=>{try{
 if(cmd==='status')await call('/api/status');
 else if(cmd==='presence')await call('/api/presence','POST',{details:a[0]||'',state:a.slice(1).join(' ')});
 else if(cmd==='clear')await call('/api/clear','POST',{});
 else if(cmd==='profiles')await call('/api/profiles');
 else if(cmd==='apply')await call('/api/profiles/apply','POST',{name:a.join(' ')});
 else if(cmd==='templates')await call('/api/templates');
 else if(cmd==='stats')await call('/api/stats');
 else console.log('Usage: wicked-rp <status|presence "Details" "State"|clear|profiles|apply "Profile Name"|templates|stats>');
}catch(e){console.error('Wicked RP not reachable — is the app running?',e.message);process.exitCode=1;}})();

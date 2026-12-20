'use strict';
const core=require('./core');
// Links / redirects for presence buttons.
const PRESETS=[
 {label:'Join Server',hint:'https://discord.gg/your-invite'},
 {label:'Watch Stream',hint:'https://twitch.tv/yourname'},
 {label:'Watch Clip',hint:'https://youtube.com/watch?v=...'},
 {label:'My Website',hint:'https://your-site.com'},
 {label:'Shop',hint:'https://your-store.com'},
 {label:'Follow Me',hint:'https://instagram.com/yourname'}];
function validateLink(url){let u;try{u=new URL(String(url));}catch{return{ok:false,message:'Not a valid URL.'};}
 if(!['https:','http:'].includes(u.protocol))return{ok:false,message:'Use an http(s) link.'};
 const warnings=[];
 if(u.protocol==='http:')warnings.push('Use https so Discord users trust the link.');
 if(/(bit\.ly|tinyurl\.com|t\.co)/.test(u.hostname))warnings.push('Short/redirect links work, but full links look safer.');
 if(u.hostname==='discord.gg'&&u.pathname.length<3)warnings.push('Add your invite code after discord.gg/.');
 return{ok:true,url:u.toString(),host:u.hostname,warnings};}
function addLinkButton(activity,label,url){const v=validateLink(url);const a=core.sanitizeActivity(activity);
 if(!v.ok)return{ok:false,activity:a,message:v.message};
 if(a.buttons.length>=2)return{ok:false,activity:a,message:'Discord allows max 2 buttons. Remove one first.'};
 a.buttons=core.sanitizeButtons([...a.buttons,{label:core.str(label,32)||'Open Link',url:v.url}]);
 return{ok:true,activity:a,message:v.warnings.join(' ')||'Link button added.'};}
function redirectChainNote(url){const v=validateLink(url);
 return v.ok?`Button opens ${v.host} in browser. Redirects (short links, link-in-bio) work fine.`:'Invalid link.';}
module.exports={PRESETS,validateLink,addLinkButton,redirectChainNote};

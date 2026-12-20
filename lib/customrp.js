'use strict';
const core=require('./core');
// Features harvested from CustomRP (maximmax42/Discord-CustomRP, MIT):
// timestamp modes, auto-connect, ID-change reconnect, setup manual/FAQ,
// asset upload guidance, corrupted-settings recovery, config import.
const MAX_TIMESTAMP_MS=99999999999000;
function timestampFor(mode,opts={}){const now=Number(opts.now)||Date.now();
 switch(mode){
  case 'app-start':return Number(opts.appStart)||now;
  case 'last-update':return Number(opts.lastUpdate)||now;
  case 'local-time':{const d=new Date(now);d.setHours(0,0,0,0);return d.getTime();}
  case 'custom':{const t=Number(opts.custom);return Number.isFinite(t)?Math.min(Math.max(t,0),MAX_TIMESTAMP_MS):null;}
  case 'none':default:return null;}}
function importCustomRpConfig(cfg={}){const get=(...keys)=>{for(const k of keys)if(cfg[k]!=null)return cfg[k];return undefined;};
 const activity=core.sanitizeActivity({
  details:get('details','Details'),state:get('state','State'),
  partySize:get('partySize','PartySize','partyCurrent'),partyMax:get('partyMax','PartyMax'),
  largeImageKey:get('largeImageKey','LargeImageKey','largeImage'),largeImageText:get('largeImageText','LargeImageText'),
  smallImageKey:get('smallImageKey','SmallImageKey','smallImage'),smallImageText:get('smallImageText','SmallImageText'),
  buttons:[{label:get('button1Text','Button1Text'),url:get('button1Url','Button1Url')},
           {label:get('button2Text','Button2Text'),url:get('button2Url','Button2Url')}],
  startTimestamp:timestampFor(get('timestampMode','TimestampMode')||'none',{custom:get('customTimestamp','CustomTimestamp')})});
 return{appId:core.isAppId(get('id','ID','appId','ApplicationId'))?String(get('id','ID','appId','ApplicationId')):null,
  activity,autoConnect:!!get('autoConnect','AutoConnect'),runOnStartup:!!get('runOnStartup','RunOnStartup'),
  minimizeToTray:get('minimizeToTray','MinimizeToTray')!==false};}
function recoverSettings(raw,defaults={}){try{const parsed=typeof raw==='string'?JSON.parse(raw):raw;
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('bad');
  return{ok:true,recovered:false,settings:{...defaults,...parsed}};}
 catch{return{ok:true,recovered:true,settings:{...defaults}};}}
function idChangeAction(oldId,newId){if(!core.isAppId(newId))return{action:'invalid',message:'Application ID must be 17–20 digits.'};
 if(String(oldId)===String(newId))return{action:'none',message:'ID unchanged.'};
 return{action:'reconnect',message:'ID changed — reconnecting automatically, no manual disconnect needed.'};}
const MANUAL=[
 {q:'How do I get an Application ID?',a:'Discord Developer Portal → New Application → copy Application ID. The application name becomes your presence title.'},
 {q:'How do animated GIFs work?',a:'Paste a direct https GIF/WebP URL as the large/small image key. Portal-uploaded assets are stills only.'},
 {q:'Why is my presence not showing?',a:'Make sure Discord is open, Activity Privacy allows sharing, and Wicked RP shows your account name as connected.'},
 {q:'Multiple accounts?',a:'Open Discord + PTB + Canary, click the account button to switch. Each client keeps its own pipe and account.'},
 {q:'Buttons not clickable for me?',a:'Discord hides your own buttons from you; friends see and can click them.'}];
function manualText(){return MANUAL.map(m=>`Q: ${m.q}\nA: ${m.a}`).join('\n\n');}
module.exports={MAX_TIMESTAMP_MS,timestampFor,importCustomRpConfig,recoverSettings,idChangeAction,MANUAL,manualText};

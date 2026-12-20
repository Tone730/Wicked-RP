'use strict';
const core=require('./core');
// Round 6: live-data templates + onboarding.
function weatherPresence(w={}){return core.sanitizeActivity({type:3,
 details:`${core.str(w.city,40)||'Local'} weather`,
 state:`${Math.round(Number(w.temp)||0)}° ${core.str(w.condition,40)||''}`.trim()});}
function musicPresence(t={}){return core.sanitizeActivity({type:2,
 details:core.str(t.title,128)||'Music',state:core.str(t.artist,128),
 largeImageKey:core.isHttpUrl(t.coverUrl)?t.coverUrl:undefined,
 startTimestamp:Number(t.startedAt)||undefined,endTimestamp:Number(t.endsAt)||undefined});}
function streamPresence(s={}){const url=core.isHttpUrl(s.url)?s.url:'https://twitch.tv/';
 return core.sanitizeActivity({type:1,details:core.str(s.title,128)||'Live now',
  state:core.str(s.game,128),streamUrl:url,
  buttons:[{label:'Watch Stream',url}]});}
function countdownPresence(label,target,now=Date.now()){return core.sanitizeActivity({type:3,
 details:core.str(label,128)||'Countdown',state:'Counting down',
 startTimestamp:now,endTimestamp:Number(target)||now});}
function onboardingChecklist(state={}){return[
 {id:'app-id',label:'Add Discord Application ID',done:core.isAppId(state.appId)},
 {id:'connect',label:'Connect a Discord account',done:!!state.connected},
 {id:'profile',label:'Create first profile',done:(state.profileCount||0)>0},
 {id:'gif',label:'Try animated GIF presence',done:!!state.triedGif},
 {id:'multi',label:'Switch between accounts',done:!!state.switchedAccount},
 {id:'backup',label:'Export backup',done:!!state.backedUp}];}
module.exports={weatherPresence,musicPresence,streamPresence,countdownPresence,onboardingChecklist};

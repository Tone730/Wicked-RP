'use strict';
const core=require('./core');const round2=require('./round2');
// Round 5: game library, calendar focus, stats charts, pack install.
const GAME_LIBRARY=[
 {process:'valorant.exe',name:'Valorant',details:'Valorant',state:'Ranked grind',type:5},
 {process:'fortniteclient-win64-shipping.exe',name:'Fortnite',details:'Fortnite',state:'Battle Royale',type:0},
 {process:'minecraft.exe',name:'Minecraft',details:'Minecraft',state:'Building',type:0},
 {process:'robloxplayerbeta.exe',name:'Roblox',details:'Roblox',state:'Playing',type:0},
 {process:'gta5.exe',name:'GTA V',details:'Grand Theft Auto V',state:'Los Santos',type:0},
 {process:'league of legends.exe',name:'League of Legends',details:'League of Legends',state:'Summoner Rift',type:5},
 {process:'cs2.exe',name:'Counter-Strike 2',details:'Counter-Strike 2',state:'Competitive',type:5},
 {process:'code.exe',name:'VS Code',details:'Visual Studio Code',state:'Coding',type:0},
 {process:'obs64.exe',name:'OBS Studio',details:'OBS Studio',state:'Live',type:1,streamUrl:'https://twitch.tv/'},
 {process:'blender.exe',name:'Blender',details:'Blender',state:'3D modeling',type:0}];
function detectGame(processes=[]){const set=new Set(processes.map(p=>String(p).toLowerCase()));
 const hit=GAME_LIBRARY.find(g=>set.has(g.process));
 return hit?{...hit,activity:core.sanitizeActivity(hit)}:null;}
function calendarFocus(events=[],now=Date.now()){const current=(events||[]).find(e=>e&&e.start<=now&&now<e.end);
 if(!current)return null;
 return{details:'In a meeting',state:core.str(current.title,80)||'Focus mode',type:4,endsAt:current.end};}
function statsChart(history=[]){const a=round2.analytics(history);
 const max=Math.max(1,...a.top.map(t=>t.ms));
 return a.top.map(t=>({name:t.name,hours:t.hours,bar:Math.round(t.ms/max*100)}));}
function installPack(pack){const v=round2.verifyPack(pack);
 if(!v.ok)return v;
 return{ok:true,installed:v.count,templates:v.pack.templates,
  message:`Installed ${v.count} templates from ${v.pack.name}.`};}
function livePreviewState(form={},account={}){return{activity:core.sanitizeActivity(form),
 user:account.user||null,clientName:account.name||'Discord',updatedAt:Date.now()};}
module.exports={GAME_LIBRARY,detectGame,calendarFocus,statsChart,installPack,livePreviewState};

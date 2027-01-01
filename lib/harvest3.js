'use strict';
const core=require('./core');
// v3.9 harvest round 3 — ideas only, reimplemented (docs/HARVEST.md):
// Better Rich Presence / vscord (editor + language from window title),
// Discrakt / Perplex (movie/TV watching presence, minimal mode),
// Last.fm integrators (scrobble-style listening card + profile pill),
// geetRPCS (private-browsing mask, witty narrative, energy level, stats export).
const act=a=>core.sanitizeActivity(a);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));

// ---- Coding presence from an editor window title ----
// "main.js - Wicked-RP - Visual Studio Code", "renderer.js — Cursor",
// "index.ts – project – WebStorm", "Untitled-1 - Visual Studio Code"
const EDITORS=[['visual studio code','VS Code'],['vscode','VS Code'],['cursor','Cursor'],
 ['webstorm','WebStorm'],['intellij','IntelliJ IDEA'],['pycharm','PyCharm'],
 ['phpstorm','PhpStorm'],['rider','Rider'],['goland','GoLand'],['clion','CLion'],
 ['android studio','Android Studio'],['sublime text','Sublime Text'],['zed','Zed'],
 ['neovim','Neovim'],['vim','Vim'],['xcode','Xcode'],['visual studio','Visual Studio'],
 ['eclipse','Eclipse'],['notepad++','Notepad++']];
const LANGS={js:'JavaScript',mjs:'JavaScript',cjs:'JavaScript',jsx:'React JSX',
 ts:'TypeScript',tsx:'React TSX',py:'Python',rb:'Ruby',go:'Go',rs:'Rust',
 java:'Java',kt:'Kotlin',swift:'Swift',c:'C',h:'C',cpp:'C++',cc:'C++',cs:'C#',
 php:'PHP',html:'HTML',css:'CSS',scss:'SCSS',json:'JSON',md:'Markdown',
 yml:'YAML',yaml:'YAML',toml:'TOML',sh:'Shell',ps1:'PowerShell',sql:'SQL',
 lua:'Lua',vue:'Vue',svelte:'Svelte',dart:'Dart',ex:'Elixir',erl:'Erlang',hs:'Haskell'};
function languageForFile(file){
 const ext=String(file||'').split('.').pop().toLowerCase();
 return LANGS[ext]||null;}
function parseEditorTitle(title){
 const raw=String(title||'').trim();if(!raw)return null;
 const parts=raw.split(/\s+[-–—]\s+/).map(s=>s.trim()).filter(Boolean);
 let editor=null;
 for(const[needle,name]of EDITORS)
  if(raw.toLowerCase().includes(needle)){editor=name;break;}
 const file=parts.find(p=>/\.[a-z0-9]{1,8}$/i.test(p)&&!/^https?:/i.test(p))||null;
 const rest=parts.filter(p=>p!==file&&(!editor||!p.toLowerCase().includes(editor.toLowerCase().replace('vs code','visual studio code'))));
 const workspace=rest.length?rest[rest.length-1]:null;
 return{editor:editor||'Code editor',file,workspace,
  language:file?languageForFile(file):null};}
function codingPresence({title='',hideFile=false,hideWorkspace=false,repoUrl=''}={}){
 const p=parseEditorTitle(title);if(!p)return null;
 const bits=[];
 if(p.file&&!hideFile)bits.push(p.file);
 if(p.language)bits.push(p.language);
 if(p.workspace&&!hideWorkspace)bits.push('in '+p.workspace);
 const buttons=core.isHttpsUrl(repoUrl)?[{label:'💻 View Repo',url:repoUrl}]:[];
 return act({type:0,details:`💻 Coding in ${p.editor}`,
  state:bits.join(' · ')||'Building something wicked',
  largeImageText:p.editor,smallImageText:p.language||undefined,buttons});}

// ---- Movie / TV watching presence (Trakt/Plex/Jellyfin style) ----
function watchPresence({title='',kind='movie',season='',episode='',episodeTitle='',
 progressPct=null,posterUrl='',linkUrl='',minimal=false,now=Date.now()}={}){
 const name=core.str(title,100);if(!name)return null;
 const tv=String(kind).toLowerCase()==='tv'||season||episode;
 const se=(season&&episode)?`S${String(season).padStart(2,'0')}E${String(episode).padStart(2,'0')}`:'';
 const pct=progressPct==null||progressPct===''||!Number.isFinite(Number(progressPct))
  ?null:clamp(Math.round(Number(progressPct)),0,100);
 let state;
 if(minimal)state=tv?'Watching a show':'Watching a movie';
 else state=[se,core.str(episodeTitle,60),pct!=null?pct+'% watched':''].filter(Boolean).join(' · ')
  ||(tv?'Watching a show':'Watching a movie');
 const buttons=core.isHttpsUrl(linkUrl)?[{label:'🎬 View Title',url:linkUrl}]:[];
 return act({type:3,details:`${tv?'📺':'🎬'} ${name}`,state,
  largeImageKey:core.isHttpsUrl(posterUrl)?posterUrl:undefined,
  largeImageText:name,startTimestamp:now,buttons});}

// ---- Last.fm scrobble-style listening card ----
// No API key needed for the builder: paste the track, pills link out.
// (Live scrobble polling needs a Last.fm API key — not bundled.)
function lastfmPresence({username='',artist='',title='',album='',coverUrl=''}={}){
 const user=core.str(username,40).replace(/^@/,'');
 const song=core.str(title,100),art=core.str(artist,80);
 if(!song&&!art)return null;
 const buttons=[];
 if(user&&/^[A-Za-z0-9_-]+$/.test(user))
  buttons.push({label:'🎧 Last.fm Profile',url:`https://www.last.fm/user/${encodeURIComponent(user)}`});
 if(song||art)buttons.push({label:'▶ Find Song',
  url:'https://www.youtube.com/results?search_query='+encodeURIComponent(`${art} ${song}`.trim())});
 return act({type:2,details:song?`🎵 ${song}`:'🎵 Listening',
  state:[art,core.str(album,60)].filter(Boolean).join(' · ')||'Scrobbling',
  largeImageKey:core.isHttpsUrl(coverUrl)?coverUrl:undefined,
  largeImageText:core.str(album,80)||song||undefined,buttons:buttons.slice(0,2)});}

// ---- Private browsing detection + masking (geetRPCS idea) ----
const PRIVATE_MARKERS=['incognito','inprivate','private browsing','private window',
 'private tab','tor browser','guest mode'];
function isPrivateTitle(title){
 const t=String(title||'').toLowerCase();
 return PRIVATE_MARKERS.some(m=>t.includes(m));}
function maskTitle(title){
 return isPrivateTitle(title)?'**********':core.str(title,128);}

// ---- Witty narrative + energy level (geetRPCS ideas) ----
const WITTY=['{app} is my happy place','Powered by caffeine and {app}',
 'Just me and {app}','{app} understands me','One more minute in {app}…',
 'Professional {app} enjoyer','{app} arc in progress','Locked in: {app}'];
function wittyLine(app,seed=0){
 const name=core.str(app,60)||'Wicked RP';
 const i=Math.abs(Math.floor(Number(seed)||0))%WITTY.length;
 return WITTY[i].replace('{app}',name);}
function energyLevel(idleMinutes=0){
 const m=Math.max(0,Number(idleMinutes)||0);
 if(m>=60)return{level:'sleeping',label:'😴 Sleeping',emoji:'😴'};
 if(m>=20)return{level:'relaxing',label:'🌙 Relaxing',emoji:'🌙'};
 if(m>=5)return{level:'normal',label:'🙂 Normal',emoji:'🙂'};
 if(m>=1)return{level:'focused',label:'🎯 Focused',emoji:'🎯'};
 return{level:'rush',label:'🔥 Rush',emoji:'🔥'};}
function activityPresence({app='',title='',idleMinutes=0,witty=false,seed=0}={}){
 const name=core.str(app,60);if(!name)return null;
 const energy=energyLevel(idleMinutes);
 const shown=maskTitle(title);
 const state=isPrivateTitle(title)?'🔒 Private browsing'
  :(witty?wittyLine(name,seed):(shown||energy.label));
 return act({type:0,details:`${energy.emoji} ${name}`,state});}

// ---- Presence statistics export (CSV/JSON) ----
function statsSummary(history=[]){
 const rows=(Array.isArray(history)?history:[]).map(h=>({
  details:core.str(h&&h.details,128)||'—',state:core.str(h&&h.state,128),
  durationMs:Math.max(0,Number(h&&h.durationMs)||0),
  startedAt:Number(h&&h.startedAt)||null}));
 const totalMs=rows.reduce((s,r)=>s+r.durationMs,0);
 const byName={};
 for(const r of rows)byName[r.details]=(byName[r.details]||0)+r.durationMs;
 const top=Object.entries(byName).sort((a,b)=>b[1]-a[1]).slice(0,10)
  .map(([name,ms])=>({name,ms,minutes:Math.round(ms/60000)}));
 return{count:rows.length,totalMs,totalMinutes:Math.round(totalMs/60000),top,rows};}
const csvCell=v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`;
function statsCsv(history=[]){
 const s=statsSummary(history);
 const lines=['details,state,duration_minutes,started_at'];
 for(const r of s.rows)lines.push([csvCell(r.details),csvCell(r.state),
  Math.round(r.durationMs/60000),
  r.startedAt?new Date(r.startedAt).toISOString():''].join(','));
 return lines.join('\n');}
function statsJson(history=[]){
 const s=statsSummary(history);
 return JSON.stringify({count:s.count,totalMinutes:s.totalMinutes,top:s.top},null,2);}

module.exports={parseEditorTitle,languageForFile,codingPresence,watchPresence,
 lastfmPresence,isPrivateTitle,maskTitle,WITTY,wittyLine,energyLevel,
 activityPresence,statsSummary,statsCsv,statsJson};

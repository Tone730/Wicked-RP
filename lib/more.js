'use strict';
const core=require('./core');
// v3.5 "more ideas": presence lint, quick statuses, promo/shop/stream kits,
// countdown + goal presence, UTM tagging, asset-key helper, unicode styles,
// seasonal presets, duplicate/merge profiles, per-account assignment planner,
// music-link parser, break reminders, snapshot diff. All pure + tested.
const act=a=>core.sanitizeActivity(a);
function smartTruncate(text,max=128){const s=String(text||'').trim();if(s.length<=max)return s;
 const cut=s.slice(0,max-1);const sp=cut.lastIndexOf(' ');return (sp>max*0.6?cut.slice(0,sp):cut).trimEnd()+'…';}
function lintPresence(activity={}){const a=act(activity);const issues=[];let score=100;
 const raw=activity||{};
 if(!a.details&&a.type!==4){issues.push('No activity name/details — Discord shows a bare name.');score-=30;}
 if(a.details&&a.details.length<2){issues.push('Details under 2 characters get dropped by Discord.');score-=15;}
 if(String(raw.details||'').length>128){issues.push('Details over 128 characters will be cut.');score-=10;}
 if(!a.state){issues.push('No state line — add one for a fuller profile card.');score-=10;}
 if(!a.largeImageKey){issues.push('No large image/GIF — cards look plain without one.');score-=15;}
 if(a.largeImageKey&&!/^https:\/\//.test(a.largeImageKey)&&!/^[a-z0-9_-]+$/.test(a.largeImageKey)){issues.push('Large image key should be lowercase asset name or https URL.');score-=10;}
 if(!a.smallImageKey){issues.push('No small badge image (optional second slot).');score-=5;}
 if(!a.buttons.length){issues.push('No pill buttons — add Join Server / Website / Watch.');score-=15;}
 if(a.buttons.length===1){issues.push('One button used — a second pill is free promo.');score-=5;}
 if(!a.startTimestamp&&!a.endTimestamp){issues.push('No timer — elapsed/countdown makes it feel live.');score-=10;}
 if(a.type===1&&!a.streamUrl){issues.push('Streaming type needs a Twitch/YouTube URL or Discord rejects it.');score-=25;}
 score=Math.max(0,score);
 return{score,grade:score>=90?'S':score>=75?'A':score>=55?'B':score>=35?'C':'D',issues,activity:a};}
const QUICK_STATUSES=[
 {id:'afk',name:'🚶 AFK',activity:{type:4,state:'🚶 AFK — back soon'}},
 {id:'brb',name:'⏳ BRB',activity:{type:4,state:'⏳ BRB — 5 minutes'}},
 {id:'dnd',name:'🔴 Do Not Disturb',activity:{type:4,state:'🔴 Locked in — DMs later'}},
 {id:'open-dms',name:'💬 DMs Open',activity:{type:4,state:'💬 DMs open — say hi'}},
 {id:'live',name:'🔴 Live Now',activity:{type:1,details:'Live now — come hang',state:'Streaming'}},
 {id:'shop-open',name:'🛒 Shop Open',activity:{type:0,details:'🛒 Shop open',state:'DM to order'}},
 {id:'looking-team',name:'🎮 LFG',activity:{type:0,details:'🎮 Looking for team',state:'DM to squad up'}},
 {id:'grinding',name:'🔥 Grinding',activity:{type:0,details:'🔥 Grinding',state:'Locked in'}},
 {id:'chilling',name:'😎 Chilling',activity:{type:3,details:'😎 Chilling',state:'Vibing'}},
 {id:'working',name:'💻 Working',activity:{type:0,details:'💻 Working',state:'Building something wicked'}},
 {id:'studying',name:'📚 Studying',activity:{type:0,details:'📚 Studying',state:'Focus mode'}},
 {id:'sleeping',name:'🌙 Sleeping',activity:{type:4,state:'🌙 Sleeping — reply tomorrow'}}];
function assetKeySlug(name){return String(name||'').toLowerCase().replace(/\.[a-z0-9]+$/,'')
 .replace(/[^a-z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,64)||'asset';}
function utmTag(url,source='wicked-rp',medium='presence',campaign=''){try{const u=new URL(String(url));
 if(u.protocol!=='https:')return null;u.searchParams.set('utm_source',core.str(source,40)||'wicked-rp');
 u.searchParams.set('utm_medium',core.str(medium,40)||'presence');
 if(campaign)u.searchParams.set('utm_campaign',core.str(campaign,60));return u.toString();}catch{return null;}}
function countdownPresence({title='Big drop',at=null,url='',label='🔔 Get Notified',now=Date.now()}={}){
 const end=Number(at)||now+86400000;const btn=core.isHttpsUrl(url)?[{label:core.str(label,32),url}]:[];
 return act({type:0,details:smartTruncate(`⏳ ${title}`),state:end>now?'Counting down…':'It is live!',
  startTimestamp:now,endTimestamp:end>now?end:now+60000,buttons:btn});}
function goalPresence({label='Followers',current=0,goal=100,url=''}={}){
 const g=Math.max(1,Math.floor(Number(goal)||100));const c=core.clamp(Math.floor(Number(current)||0),0,g);
 const pct=Math.round(c/g*100);const btn=core.isHttpsUrl(url)?[{label:'🎯 Help Reach Goal',url}]:[];
 return act({type:0,details:smartTruncate(`🎯 ${label} goal`),state:`${c}/${g} (${pct}%)`,
  partySize:Math.max(1,c),partyMax:g,buttons:btn});}
function promoKit({server='WickzLeakz',invite='',website='',tagline='Tools, bots & community'}={}){
 const buttons=[];if(core.isHttpsUrl(invite))buttons.push({label:'🤝 Join Server',url:invite});
 if(core.isHttpsUrl(website))buttons.push({label:'🌐 Website',url:website});
 return{activity:act({type:0,details:smartTruncate(server),state:smartTruncate(tagline),buttons}),
  adText:`🤝 **${core.str(server,80)}** — ${core.str(tagline,160)}${invite?`\n🔗 ${invite}`:''}${website?`\n🌐 ${website}`:''}`};}
function shopDropPresence({product='New drop',price='',url='',endsAt=null,now=Date.now()}={}){
 const btn=core.isHttpsUrl(url)?[{label:'🛒 Shop Now',url}]:[];
 return act({type:0,details:smartTruncate(`🛒 ${product}`),state:price?smartTruncate(`Only ${price} — DM to order`):'DM to order',
  startTimestamp:now,endTimestamp:Number(endsAt)>now?Number(endsAt):undefined,buttons:btn});}
function streamKit({title='Live stream',url='',game=''}={}){
 return{activity:act({type:1,details:smartTruncate(title),state:smartTruncate(game||'Come hang'),
   streamUrl:core.validStreamUrl(url)||undefined,
   buttons:core.isHttpsUrl(url)?[{label:'🔴 Watch Live',url}]:[]}),
  checklist:['Title + game set','Presence applied on the right account','Join Server pill button added','VOD/clip link ready for after','Post go-live in #announcements']}; }
function seasonalPreset(date=new Date()){const m=date.getMonth()+1,d=date.getDate();
 const pick=(name,details,state)=>({id:'seasonal',name,activity:act({type:0,details,state})});
 if(m===12&&d>=20)return pick('🎄 Holidays','🎄 Holiday vibes','Merry everything');
 if(m===10&&d>=25)return pick('🎃 Halloween','🎃 Spooky season','Trick or treat');
 if(m===1&&d<=7)return pick('🎆 New Year','🎆 New year, new grind','Locked in for the year');
 if(m===2&&d>=10&&d<=15)return pick('💘 Valentines','💘 Valentines vibes','Spread love');
 if(m===7&&d<=7)return pick('🎇 July 4th','🎇 Fireworks season','Celebrating');
 if(m>=6&&m<=8)return pick('☀️ Summer','☀️ Summer grind','Sun out, locked in');
 if(m===12)return pick('❄️ Winter','❄️ Winter arc','Cold outside, grind inside');
 return pick('🔥 Wicked','🔥 Wicked mode','Always grinding');}
function duplicateProfiles(profiles=[]){const seen=new Map(),dups=[];
 for(const p of profiles||[]){const k=JSON.stringify(act(p&&p.activity));if(seen.has(k))dups.push({name:p.name,duplicates:seen.get(k)});else seen.set(k,p&&p.name);}
 return dups;}
function mergeProfiles(existing=[],incoming=[]){const out=[...(existing||[])];const names=new Set(out.map(p=>String(p.name).toLowerCase()));
 let added=0,renamed=0;for(const p of incoming||[]){if(!p||!p.name)continue;let name=p.name;
  if(names.has(name.toLowerCase())){let n=2;while(names.has(`${name} (${n})`.toLowerCase()))n++;name=`${name} (${n})`;renamed++;}
  names.add(name.toLowerCase());out.push({...p,name});added++;}
 return{profiles:out,added,renamed};}
function assignmentPlan(clients=[],profiles=[]){const list=(clients||[]).filter(c=>c&&c.id);
 const profs=(profiles||[]).filter(p=>p&&p.name);const warnings=[];const plan=[];
 const users=new Map();for(const c of list){if(c.userId){if(users.has(c.userId))warnings.push(`Same account on ${users.get(c.userId)} and ${c.id} — presence will mirror.`);else users.set(c.userId,c.id);}}
 list.forEach((c,i)=>plan.push({clientId:c.id,user:c.username||null,profile:profs.length?profs[i%profs.length].name:null}));
 if(list.length>profs.length&&profs.length)warnings.push('Fewer profiles than accounts — some accounts share a profile.');
 if(!profs.length)warnings.push('No profiles saved yet.');
 return{plan,warnings};}
function parseMusicLink(url){let u;try{u=new URL(String(url));}catch{return null;}
 const h=u.hostname.toLowerCase();
 if(/spotify\.com$/.test(h))return{service:'Spotify',activity:act({type:2,details:'🎵 Listening on Spotify',state:'Tap play',buttons:[{label:'▶ Play on Spotify',url:String(url)}]})};
 if(/soundcloud\.com$/.test(h))return{service:'SoundCloud',activity:act({type:2,details:'🎵 Listening on SoundCloud',state:'Tap play',buttons:[{label:'▶ Play on SoundCloud',url:String(url)}]})};
 if(/(youtube\.com|youtu\.be)$/.test(h))return{service:'YouTube',activity:act({type:3,details:'📺 Watching on YouTube',state:'Tap watch',buttons:[{label:'▶ Watch',url:String(url)}]})};
 return null;}
function breakReminder({startedAt=0,now=Date.now(),everyMin=90}={}){const start=startedAt==null?now:Number(startedAt);
 const mins=Math.floor((now-start)/60000);const every=core.clamp(Number(everyMin)||90,15,720);
 return{minutesIn:mins,due:mins>=every,nextInMin:Math.max(0,every-(mins%every||every)),
  message:mins>=every?`⏰ ${mins} min in — stretch, water, eyes off screen.`:'All good — keep going.'};}
const STYLE_MAPS={bold:'𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳',
 mono:'𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣'};
function unicodeStyle(text,style='bold'){const map=[...(STYLE_MAPS[style]||STYLE_MAPS.bold)];
 const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
 return String(text||'').split('').map(ch=>{const i=alpha.indexOf(ch);return i>=0?map[i]:ch;}).join('').slice(0,128);}
function snapshotDiff(a={},b={}){const x=act(a),y=act(b);const changes=[];
 for(const k of['details','state','type','largeImageKey','smallImageKey'])if(String(x[k]||'')!==String(y[k]||''))changes.push({field:k,from:x[k]||'',to:y[k]||''});
 if(JSON.stringify(x.buttons)!==JSON.stringify(y.buttons))changes.push({field:'buttons',from:x.buttons.map(v=>v.label).join(', '),to:y.buttons.map(v=>v.label).join(', ')});
 return{changed:changes.length>0,changes};}
function shuffleBag(items=[],rand=Math.random){const bag=[...(items||[])];
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
 let idx=0;return{next(){if(!bag.length)return null;if(idx>=bag.length)idx=0;return bag[idx++];},size:bag.length};}
module.exports={smartTruncate,lintPresence,QUICK_STATUSES,assetKeySlug,utmTag,countdownPresence,
 goalPresence,promoKit,shopDropPresence,streamKit,seasonalPreset,duplicateProfiles,mergeProfiles,
 assignmentPlan,parseMusicLink,breakReminder,unicodeStyle,snapshotDiff,shuffleBag};

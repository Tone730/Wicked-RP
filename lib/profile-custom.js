'use strict';
const core=require('./core');
// Profile customization studio: gradients, accents, avatar frames, name
// styles, bio templates, status packs, shareable profile pack JSON.
// Preview-only styling in Wicked RP + copy-paste text for Discord itself —
// RPC cannot change a real Discord profile's banner/avatar/bio.
const GRADIENTS=[
 {id:'wicked-red',name:'🔥 Wicked Red',css:'linear-gradient(135deg,#450a0a,#e11d48 55%,#f97316)',accent:'#f43f5e'},
 {id:'royal-purple',name:'👑 Royal Purple',css:'linear-gradient(135deg,#2e1065,#8b5cf6 55%,#ec4899)',accent:'#a78bfa'},
 {id:'ocean',name:'🌊 Ocean Deep',css:'linear-gradient(135deg,#082f49,#06b6d4 55%,#22d3ee)',accent:'#22d3ee'},
 {id:'matrix',name:'💻 Falling Code',css:'linear-gradient(135deg,#022c22,#16a34a 55%,#4ade80)',accent:'#4ade80'},
 {id:'gold',name:'🏆 Gold Rush',css:'linear-gradient(135deg,#451a03,#d97706 55%,#facc15)',accent:'#facc15'},
 {id:'sunset',name:'🌇 Sunset',css:'linear-gradient(135deg,#500724,#db2777 50%,#fb923c)',accent:'#fb923c'},
 {id:'ice',name:'❄️ Ice',css:'linear-gradient(135deg,#0c4a6e,#38bdf8 55%,#e0f2fe)',accent:'#7dd3fc'},
 {id:'mono',name:'🖤 Mono',css:'linear-gradient(135deg,#09090b,#3f3f46 55%,#a1a1aa)',accent:'#e5e7eb'},
];
const FRAMES=[
 {id:'none',name:'None',css:'none'},
 {id:'glow',name:'✨ Glow ring',css:'0 0 0 3px var(--profile-accent,#f43f5e),0 0 22px var(--profile-accent,#f43f5e)'},
 {id:'double',name:'⭕ Double ring',css:'0 0 0 3px #111,0 0 0 6px var(--profile-accent,#f43f5e)'},
 {id:'gold',name:'🏆 Gold ring',css:'0 0 0 3px #facc15,0 0 18px rgba(250,204,21,.65)'},
 {id:'neon',name:'💜 Neon ring',css:'0 0 0 3px #ec4899,0 0 26px #8b5cf6'},
];
function styleText(text,style){
 const s=String(text||'');
 const map=(lo,up,digits)=>s.split('').map(ch=>{
  if(ch>='a'&&ch<='z')return String.fromCodePoint(lo+ch.charCodeAt(0)-97);
  if(ch>='A'&&ch<='Z')return String.fromCodePoint(up+ch.charCodeAt(0)-65);
  if(digits&&ch>='0'&&ch<='9')return String.fromCodePoint(digits+ch.charCodeAt(0)-48);
  return ch;}).join('');
 switch(style){
  case 'bold':return map(0x1D41A,0x1D400,0x1D7CE);
  case 'mono':return map(0x1D68A,0x1D670,0x1D7F6);
  case 'script':return map(0x1D4EA,0x1D4D0,null);
  case 'smallcaps':return s.toUpperCase().split('').map(ch=>
   ({A:'ᴀ',B:'ʙ',C:'ᴄ',D:'ᴅ',E:'ᴇ',F:'ꜰ',G:'ɢ',H:'ʜ',I:'ɪ',J:'ᴊ',K:'ᴋ',L:'ʟ',M:'ᴍ',N:'ɴ',O:'ᴏ',P:'ᴘ',Q:'ǫ',R:'ʀ',S:'ꜱ',T:'ᴛ',U:'ᴜ',V:'ᴠ',W:'ᴡ',X:'x',Y:'ʏ',Z:'ᴢ'}[ch]||ch)).join('');
  case 'spaced':return s.split('').join(' ');
  case 'boxed':return s.toUpperCase().split('').map(ch=>
   ch>='A'&&ch<='Z'?String.fromCodePoint(0x1F130+ch.charCodeAt(0)-65):ch).join('');
  default:return s;}}
const NAME_STYLES=[{id:'plain',name:'Plain'},{id:'bold',name:'𝐁𝐨𝐥𝐝'},
 {id:'mono',name:'𝚖𝚘𝚗𝚘'},{id:'script',name:'𝓼𝓬𝓻𝓲𝓹𝓽'},
 {id:'smallcaps',name:'sᴍᴀʟʟ ᴄᴀᴘs'},{id:'spaced',name:'S p a c e d'},
 {id:'boxed',name:'🄱🄾🅇🄴🄳'}];
const BIO_TEMPLATES=[
 {id:'owner',name:'👑 Server Owner',text:'👑 Owner of {server}\n🔥 Tools · bots · community\n💬 DM for partnerships'},
 {id:'dev',name:'💻 Developer',text:'💻 Building {project}\n🛠️ Discord bots · apps · tools\n🤝 Open to collabs'},
 {id:'shop',name:'🛒 Shop',text:'🛒 {shop} — DM to order\n⭐ Vouched seller\n⏰ Replies fast'},
 {id:'gamer',name:'🎮 Gamer',text:'🎮 Grinding {game}\n🏆 LFG — DM to squad\n🎵 Music on, locked in'},
 {id:'minimal',name:'✨ Minimal',text:'✨ {name}\n🌙 vibes only'},
];
function bioText(id,vars={}){
 const t=BIO_TEMPLATES.find(b=>b.id===id)||BIO_TEMPLATES[0];
 return t.text.replace(/\{(\w+)\}/g,(_,k)=>core.str(vars[k],60)||k).slice(0,190);}
const STATUS_PACKS=[
 {id:'wicked',name:'🔥 Wicked pack',statuses:['🔥 Wicked mode','💻 Building something wicked','👑 WickzLeakz','🎵 Locked in']},
 {id:'chill',name:'🌙 Chill pack',statuses:['🌙 vibing','☕ coffee first','🎧 do not disturb the playlist','✨ soft hours']},
 {id:'grind',name:'🏆 Grind pack',statuses:['🏆 Grind never stops','🎯 Locked in','📈 Building daily','🔥 No days off']},
];
function sanitizeHex(v,fallback='#f43f5e'){
 const s=String(v||'').trim();
 return /^#[0-9a-f]{6}$/i.test(s)?s.toLowerCase():fallback;}
function profilePack({name='',gradient='wicked-red',accent='',frame='glow',
 nameStyle='plain',bio='',pronouns='',status=''}={}){
 const g=GRADIENTS.find(x=>x.id===gradient)||GRADIENTS[0];
 const f=FRAMES.find(x=>x.id===frame)||FRAMES[0];
 const display=core.str(name,32);
 return{v:1,kind:'wicked-profile-pack',name:display,
  styledName:styleText(display,nameStyle),nameStyle,
  gradient:g.id,gradientCss:g.css,accent:sanitizeHex(accent,g.accent),
  frame:f.id,frameCss:f.css,bio:core.str(bio,190),
  pronouns:core.str(pronouns,32),status:core.str(status,128)};}
function parseProfilePack(text){
 try{const d=typeof text==='string'?JSON.parse(text):text;
  if(!d||d.kind!=='wicked-profile-pack')return null;
  return profilePack(d);}catch{return null;}}
module.exports={GRADIENTS,FRAMES,NAME_STYLES,styleText,BIO_TEMPLATES,bioText,
 STATUS_PACKS,sanitizeHex,profilePack,parseProfilePack};

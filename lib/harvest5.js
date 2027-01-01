'use strict';
const core=require('./core');
// v3.11 harvest round 5 — ideas only, reimplemented (docs/HARVEST.md):
// reading/fitness/LFG/commission/tournament/mood/travel/clock/creative/
// link-in-bio presence cards seen across presence + profile tools.
// All click-to-load builders; nothing auto-applies, no accounts/tokens.
const act=a=>core.sanitizeActivity(a);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const num=(v,d=null)=>v==null||v===''||!Number.isFinite(Number(v))?d:Number(v);
const pill=(label,url)=>core.isHttpsUrl(url)?[{label,url:String(url).trim()}]:[];

// ---- Reading presence (book / manga / comic progress) ----
function readingPresence({title='',author='',chapter=null,page=null,totalPages=null,url='',cover=''}={}){
 const name=core.str(title,90);if(!name)return null;
 const pg=num(page),tot=num(totalPages),ch=num(chapter);
 const pct=pg!=null&&tot>0?clamp(Math.round(pg/tot*100),0,100):null;
 const bar=pct==null?'':' '+'▰'.repeat(Math.round(pct/20))+'▱'.repeat(5-Math.round(pct/20))+' '+pct+'%';
 return act({type:0,details:`📖 Reading: ${name}`,
  state:[core.str(author,50)?'by '+core.str(author,50):'',
   ch!=null?'Chapter '+Math.round(ch):'',
   pg!=null?'Page '+Math.round(pg)+(tot>0?'/'+Math.round(tot):''):''].filter(Boolean).join(' · ')+bar||'Reading',
  largeImageKey:core.isHttpsUrl(cover)?String(cover).trim():undefined,
  largeImageText:name,buttons:pill('📚 Book Link',url)});}

// ---- Workout / fitness presence ----
function workoutPresence({exercise='',sets=null,reps=null,streakDays=null,minutes=null,now=Date.now()}={}){
 const name=core.str(exercise,70)||'Workout';
 const s=num(sets),r=num(reps),streak=num(streakDays),mins=num(minutes);
 return act({type:0,details:`🏋️ ${name}`,
  state:[s!=null&&r!=null?Math.round(s)+'×'+Math.round(r):'',
   streak!=null&&streak>0?'🔥 '+Math.round(streak)+'-day streak':'',
   mins!=null?Math.round(mins)+' min session':''].filter(Boolean).join(' · ')||'Training',
  startTimestamp:now,
  endTimestamp:mins!=null&&mins>0?now+clamp(mins,1,1440)*60000:undefined});}

// ---- LFG / looking-for-group card (party size = spots filled) ----
function lfgPresence({game='',have=null,max=null,rank='',region='',joinUrl='',now=Date.now()}={}){
 const name=core.str(game,70);if(!name)return null;
 const pm=clamp(Math.round(num(max,5)),2,100);
 const ps=clamp(Math.round(num(have,1)),0,pm);
 const open=pm-ps;
 return act({type:0,details:`🔎 LFG: ${name}`,
  state:[open>0?'Need '+open+' more':'Squad full',
   core.str(rank,40)?'🏆 '+core.str(rank,40):'',
   core.str(region,30)].filter(Boolean).join(' · '),
  partySize:ps,partyMax:pm,startTimestamp:now,
  buttons:pill('🎮 Join Squad',joinUrl)});}

// ---- Commissions open card (art / dev / bot setups) ----
function commissionsPresence({skill='',slotsOpen=null,slotsTotal=null,priceFrom='',url=''}={}){
 const name=core.str(skill,70)||'Commissions';
 const open=num(slotsOpen),tot=num(slotsTotal);
 const full=open!=null&&open<=0;
 return act({type:0,details:`${full?'⛔':'✅'} Commissions ${full?'Closed':'Open'}: ${name}`,
  state:[open!=null?Math.max(0,Math.round(open))+(tot>0?'/'+Math.round(tot):'')+' slots open':'',
   core.str(priceFrom,30)?'from '+core.str(priceFrom,30):''].filter(Boolean).join(' · ')||'DM to order',
  buttons:pill(full?'📋 Waitlist':'🛒 Order Here',url)});}

// ---- Tournament bracket card ----
function tournamentPresence({name='',round='',opponent='',score='',url='',now=Date.now()}={}){
 const title=core.str(name,80);if(!title)return null;
 return act({type:5,details:`🏆 ${title}`,
  state:[core.str(round,40),core.str(opponent,50)?'vs '+core.str(opponent,50):'',
   core.str(score,30)].filter(Boolean).join(' · ')||'Competing',
  startTimestamp:now,buttons:pill('🏆 Bracket',url)});}

// ---- Mood card (1-5 scale or free label) ----
const MOODS=['','😴 Drained','😐 Meh','🙂 Okay','😄 Good','🔥 Locked In'];
function moodPresence({level=null,label='',note=''}={}){
 const lv=num(level);
 const mood=core.str(label,50)||(lv!=null?MOODS[clamp(Math.round(lv),1,5)]:'')||'🙂 Okay';
 return act({type:0,details:`Mood: ${mood}`,
  state:core.str(note,90)||'DMs open'});}

// ---- Travel / trip countdown card (manual entry, no live tracking) ----
function travelPresence({from='',to='',mode='',departMins=null,now=Date.now()}={}){
 const dest=core.str(to,60);if(!dest)return null;
 const icons={flight:'✈️',plane:'✈️',train:'🚆',car:'🚗',road:'🚗',bus:'🚌',boat:'⛴️'};
 const m=core.str(mode,30);
 const icon=icons[m.toLowerCase()]||'🧳';
 const mins=num(departMins);
 return act({type:0,details:`${icon} ${core.str(from,50)?core.str(from,50)+' → ':''}${dest}`,
  state:[m,mins!=null?(mins<=0?'departing now':'departs in '+Math.round(mins)+' min'):'']
   .filter(Boolean).join(' · ')||'On the way',
  startTimestamp:mins!=null&&mins>0?now:undefined,
  endTimestamp:mins!=null&&mins>0?now+clamp(mins,1,10080)*60000:undefined});}

// ---- World-clock / availability card (UTC offset, no location leak) ----
function clockPresence({city='',utcOffset=null,available='',now=Date.now()}={}){
 const place=core.str(city,60);if(!place)return null;
 const off=num(utcOffset);
 let time='';
 if(off!=null){const d=new Date(now+clamp(off,-12,14)*3600000);
  time=String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')+' local';}
 return act({type:0,details:`🕐 ${place}${time?' · '+time:''}`,
  state:core.str(available,90)||'Usually replies fast'});}

// ---- Creative / design presence (art, editing, 3D) ----
function creativePresence({tool='',project='',stage='',url='',now=Date.now()}={}){
 const name=core.str(project,80)||core.str(tool,60);if(!name)return null;
 return act({type:0,details:`🎨 Creating: ${name}`,
  state:[core.str(tool,50),core.str(stage,50)].filter(Boolean).join(' · ')||'In the studio',
  startTimestamp:now,buttons:pill('🎨 Portfolio',url)});}

// ---- Link-in-bio card (headline + up to 2 pill redirects) ----
function linkBioPresence({headline='',tagline='',links=[]}={}){
 const head=core.str(headline,90);if(!head)return null;
 const buttons=(Array.isArray(links)?links:[])
  .filter(l=>l&&core.str(l.label,32)&&core.isHttpsUrl(l.url))
  .slice(0,2).map(l=>({label:core.str(l.label,32),url:String(l.url).trim()}));
 return act({type:0,details:head,
  state:core.str(tagline,100)||'Tap a button below',buttons});}

module.exports={readingPresence,workoutPresence,lfgPresence,commissionsPresence,
 tournamentPresence,moodPresence,MOODS,travelPresence,clockPresence,
 creativePresence,linkBioPresence};

'use strict';
const core=require('./core');
// Round 7: suggestion engine, schedule conflicts, profile versions.
const MOODS={grind:['Locked in','Grinding','No distractions'],chill:['Chilling','Vibing','Lowkey'],
 live:['Live now','Streaming','Come hang'],study:['Studying','Deep focus','Learning']};
function suggestPresence({mood='grind',topic=''}={}){const lines=MOODS[mood]||MOODS.grind;
 return lines.map((line,i)=>core.sanitizeActivity({type:mood==='live'?1:0,
  details:topic?`${core.str(topic,80)} — ${line}`:line,state:lines[(i+1)%lines.length]}));}
function scheduleConflicts(rules=[]){const conflicts=[];
 for(let i=0;i<rules.length;i++)for(let j=i+1;j<rules.length;j++){
  const a=rules[i],b=rules[j];
  if(a.start<b.end&&b.start<a.end)conflicts.push({a:a.id,b:b.id,message:`${a.id} overlaps ${b.id}`});}
 return conflicts;}
function profileVersion(profile,versions=[]){const entry={at:Date.now(),
  snapshot:JSON.parse(JSON.stringify(profile))};
 return{versions:[...versions,entry].slice(-20),current:entry};}
function restoreVersion(versions,index){const v=versions[index];
 return v?JSON.parse(JSON.stringify(v.snapshot)):null;}
module.exports={MOODS,suggestPresence,scheduleConflicts,profileVersion,restoreVersion};

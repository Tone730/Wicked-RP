'use strict';
const core=require('./core');
// Round 8: themes + profile file import/export.
const THEMES=[
 {id:'wicked',name:'Wicked',accent:'#eb459e',bg:'#111214'},
 {id:'blurple',name:'Blurple',accent:'#5865f2',bg:'#1e1f22'},
 {id:'midnight',name:'Midnight',accent:'#00b0f4',bg:'#0b0d12'},
 {id:'sakura',name:'Sakura',accent:'#ff8fab',bg:'#1d1218'},
 {id:'matrix',name:'Matrix',accent:'#00ff88',bg:'#031007'}];
function exportProfileFile(profile){return JSON.stringify({wickedRpProfile:1,
 exportedAt:new Date().toISOString(),profile},null,2);}
function importProfileFile(text){try{const data=JSON.parse(text);
  const p=data.profile||data;if(!p||typeof p!=='object')throw new Error('bad');
  return{ok:true,profile:{name:core.str(p.name,80)||'Imported',
   activity:core.sanitizeActivity(p.activity||p)}};}
 catch{return{ok:false,message:'Not a valid Wicked RP profile file.'};}}
module.exports={THEMES,exportProfileFile,importProfileFile};

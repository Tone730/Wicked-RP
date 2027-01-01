'use strict';
// VFX presets for the live profile preview (CSS animations, no canvas cost).
// Modes map to classes in style.css; intensity scales animation speed/glow.
// Respects prefers-reduced-motion in CSS; toggle can turn it all off.
const VFX_MODES=[
 {id:'off',name:'Off'},
 {id:'glow',name:'✨ Glow pulse'},
 {id:'shine',name:'🌟 Shine sweep'},
 {id:'particles',name:'🫧 Floating orbs'},
 {id:'matrix',name:'💻 Falling code'},
 {id:'party',name:'🎉 Party (all of it)'},
];
function vfxMode(id){return VFX_MODES.find(m=>m.id===id)||VFX_MODES[1];}
function clampIntensity(v){
 const n=Number(v);return Number.isFinite(n)?Math.min(3,Math.max(0.25,n)):1;}
function vfxVars(mode='glow',intensity=1){
 const m=vfxMode(mode),i=clampIntensity(intensity);
 return{mode:m.id,className:m.id==='off'?'':'vfx-'+m.id,
  vars:{'--vfx-speed':(6/i).toFixed(2)+'s',
   '--vfx-glow':Math.round(14*i)+'px',
   '--vfx-opacity':String(Math.min(1,0.35*i))}};}
module.exports={VFX_MODES,vfxMode,clampIntensity,vfxVars};

'use strict';
const core=require('./core');
// Soundboard -> Discord the safe way: play sounds to a virtual cable OUTPUT
// device (VB-Cable / Voicemeeter) that Discord uses as its microphone input.
// No mic injection, no local server, no hooking Discord — the OS audio
// routing does the work, exactly like routing any other app's audio.
const VIRTUAL_MARKERS=['vb-audio','vb-cable','cable input','voicemeeter',
 'virtual audio cable','virtual cable','blackhole','loopback','soundflower',
 'vb audio','cable output'];
function isVirtualCable(label){
 const t=String(label||'').toLowerCase();
 return VIRTUAL_MARKERS.some(m=>t.includes(m));}
function outputDevices(devices=[]){
 return (Array.isArray(devices)?devices:[])
  .filter(d=>d&&d.kind==='audiooutput')
  .map(d=>({deviceId:String(d.deviceId||''),label:core.str(d.label,120)||'Audio output',
   virtual:isVirtualCable(d.label)}))
  .filter(d=>d.deviceId);}
function pickOutput(devices=[],savedId=''){
 const outs=outputDevices(devices);
 if(savedId){const hit=outs.find(d=>d.deviceId===savedId);if(hit)return hit;}
 return outs.find(d=>d.virtual)||outs.find(d=>d.deviceId==='default')||outs[0]||null;}
function sinkSupported(audioLike){
 return !!(audioLike&&typeof audioLike.setSinkId==='function');}
function routeStatus({devices=[],savedId='',sinkOk=false}={}){
 const outs=outputDevices(devices);
 const picked=pickOutput(devices,savedId);
 const virtual=outs.filter(d=>d.virtual);
 if(!sinkOk)return{ready:false,level:'unsupported',picked,virtualCount:virtual.length,
  message:'This build cannot route audio per-device (setSinkId missing) — sounds play on your default output. Set Windows default output to your virtual cable instead.'};
 if(!outs.length)return{ready:false,level:'none',picked:null,virtualCount:0,
  message:'No audio outputs found yet — click Refresh devices (labels may need mic permission once).'};
 if(picked&&picked.virtual)return{ready:true,level:'virtual',picked,virtualCount:virtual.length,
  message:`Routing sounds to ${picked.label}. In Discord set Input Device to the matching cable output and people in voice will hear the soundboard.`};
 return{ready:false,level:'no-virtual',picked,virtualCount:0,
  message:'No virtual cable found. Install VB-Cable (free) or Voicemeeter, then Refresh — sounds currently play only on this PC.'};}
const DISCORD_GUIDE=[
 'Install VB-Cable (free, vb-audio.com) or Voicemeeter, then restart Wicked RP.',
 'In Wicked RP → Soundboard, pick the cable as the Output device (e.g. CABLE Input).',
 'In Discord → Settings → Voice & Video, set Input Device to CABLE Output.',
 'Play a sound here — it goes into the cable, Discord hears it as your mic.',
 'To talk AND play sounds, use Voicemeeter: set your real mic as Hardware Input 1, Wicked RP output to Voicemeeter Input, Discord input to Voicemeeter Output.',
 'Turn Discord noise suppression / echo cancellation OFF for soundboard sounds or Discord may eat them.',
 'Keep sound volume moderate — clipping through a cable gets loud fast.',
];
const MIC_PASSTHROUGH_GUIDE=[
 'Voicemeeter (free) mixes your mic + soundboard into one Discord input — no injection.',
 'Voicemeeter → Hardware Input 1: pick your real microphone.',
 'Wicked RP → Soundboard → Output device: Voicemeeter Input (VAIO).',
 'Discord → Voice & Video → Input Device: Voicemeeter Output.',
 'In Voicemeeter, route both Hardware Input 1 and the VAIO strip to B1 (the Discord bus).',
 'Test in a private voice channel first: talk, then play a sound — both should come through.',
];
module.exports={VIRTUAL_MARKERS,isVirtualCable,outputDevices,pickOutput,
 sinkSupported,routeStatus,DISCORD_GUIDE,MIC_PASSTHROUGH_GUIDE};

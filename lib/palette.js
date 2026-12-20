'use strict';
// Command palette (Ctrl+K) actions + fuzzy search.
const ACTIONS=[
 {id:'switch-account',label:'Switch Discord account',hint:'Discord / PTB / Canary'},
 {id:'apply-profile',label:'Apply profile',hint:'Presence'},
 {id:'gif-presence',label:'Animated GIF presence',hint:'Media'},
 {id:'clip-to-gif',label:'Convert clip to GIF',hint:'Media'},
 {id:'add-link',label:'Add link button',hint:'Buttons'},
 {id:'preview',label:'Full profile preview',hint:'Preview'},
 {id:'backup',label:'Export backup',hint:'Settings'},
 {id:'health',label:'Health check',hint:'Diagnostics'}];
function searchActions(query=''){const q=String(query).toLowerCase().trim();
 if(!q)return ACTIONS;
 return ACTIONS.filter(a=>(a.label+' '+a.hint).toLowerCase().includes(q));}
module.exports={ACTIONS,searchActions};

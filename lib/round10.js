'use strict';
// Round 10: health check + update channel.
function healthCheck(state={}){const checks=[
 {id:'discord',label:'Discord client detected',ok:(state.clients||0)>0},
 {id:'account',label:'Account connected',ok:!!state.connectedAccount},
 {id:'app-id',label:'Application ID set',ok:/^\d{17,20}$/.test(String(state.appId||''))},
 {id:'profiles',label:'Profiles saved',ok:(state.profileCount||0)>0}];
 return{checks,healthy:checks.every(c=>c.ok),score:checks.filter(c=>c.ok).length+'/'+checks.length};}
function updateChannel(channel){return['stable','beta','canary'].includes(channel)?channel:'stable';}
module.exports={healthCheck,updateChannel};

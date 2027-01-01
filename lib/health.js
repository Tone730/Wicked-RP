'use strict';
// Plain-English presence health check: why presence may not be showing.
const accounts=require('./accounts');const core=require('./core');
function presenceHealth({instances=[],selectedId='discord',selectedIds=null,activity=null,appId=null,applyAll=false}={}){
 const list=accounts.registry(instances);const issues=[];const ok=[];
 const sel=list.find(i=>i.id===selectedId);
 if(!list.length)issues.push('No Discord client detected — open Discord, PTB, or Canary and log in.');
 if(list.length&&!sel)issues.push(`Selected client (${selectedId}) is not running — open it or pick a running account. Presence will NOT be sent to a different account.`);
 if(sel&&!sel.connected)issues.push(`${sel.name} is running but not connected yet — wait a few seconds or click its account button.`);
 if(sel&&sel.connected)ok.push(`Connected as ${sel.label}`);
 const ids=list.filter(i=>i.user).map(i=>String(i.user.id));
 if(new Set(ids).size!==ids.length)issues.push('Same account detected on more than one client — log into a different account in PTB/Canary for distinct presence.');
 const distinct=new Set(ids).size;
 if(distinct>1)ok.push(`${distinct} distinct accounts connected`);
 const selIds=accounts.normalizeSelectedIds(selectedIds,selectedId);
 if(selIds.length>1)ok.push(`Presence selected for ${selIds.length} accounts: ${selIds.join(', ')}`);
 if(appId&&!core.isAppId(appId))issues.push('Application ID must be 17-20 digits.');
 if(!activity)issues.push('No presence set yet — type what you are doing and hit Apply Presence.');
 else{const v=core.validateActivity(activity);if(!v.valid)issues.push(v.message);else ok.push('Presence payload is valid');}
 if(applyAll)ok.push('Apply-to-all-accounts is ON');
 return{healthy:issues.length===0,issues,ok,selected:sel?sel.label:null,selectedIds:selIds,accounts:list.map(i=>i.label),distinctAccounts:distinct,applyAll:!!applyAll};}
module.exports={presenceHealth};

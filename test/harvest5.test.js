'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const h=require('../lib/harvest5');
test('reading progress bar + workout timer',()=>{
 const r=h.readingPresence({title:'Dune',author:'Frank Herbert',chapter:12,page:200,totalPages:400,url:'https://example.com/dune'});
 assert.match(r.details,/Dune/);assert.match(r.state,/Chapter 12/);assert.match(r.state,/50%/);
 assert.equal(r.buttons[0].label,'📚 Book Link');assert.equal(h.readingPresence({}),null);
 const now=1700000000000;
 const w=h.workoutPresence({exercise:'Bench Press',sets:4,reps:8,streakDays:9,minutes:60,now});
 assert.match(w.state,/4×8/);assert.match(w.state,/9-day streak/);assert.equal(w.endTimestamp-now,3600000);});
test('lfg party spots + commissions slots',()=>{
 const l=h.lfgPresence({game:'FiveM',have:3,max:5,rank:'Diamond',region:'NA East',joinUrl:'https://example.com/join'});
 assert.match(l.state,/Need 2 more/);assert.equal(l.partySize,3);assert.equal(l.partyMax,5);
 const full=h.lfgPresence({game:'FiveM',have:9,max:5});assert.match(full.state,/Squad full/);assert.equal(full.partySize,5);
 const c=h.commissionsPresence({skill:'Discord Bots',slotsOpen:2,slotsTotal:3,priceFrom:'$40',url:'https://example.com/order'});
 assert.match(c.details,/Commissions Open: Discord Bots/);assert.match(c.state,/2\/3 slots/);assert.match(c.state,/from \$40/);
 const closed=h.commissionsPresence({skill:'Art',slotsOpen:0});assert.match(closed.details,/Closed/);});
test('tournament competing type + mood scale',()=>{
 const t=h.tournamentPresence({name:'Wickz Cup',round:'Semifinal',opponent:'NFX2',score:'2-1',url:'https://example.com/bracket'});
 assert.equal(t.type,5);assert.match(t.state,/vs NFX2/);assert.equal(h.tournamentPresence({}),null);
 assert.match(h.moodPresence({level:5,note:'Building all night'}).details,/Locked In/);
 assert.match(h.moodPresence({level:99}).details,/Locked In/);
 assert.match(h.moodPresence({label:'😎 Chilling'}).details,/Chilling/);});
test('travel countdown + world clock offset',()=>{
 const now=Date.UTC(2027,0,1,12,0,0);
 const tr=h.travelPresence({from:'Philadelphia',to:'Miami',mode:'flight',departMins:90,now});
 assert.match(tr.details,/✈️ Philadelphia → Miami/);assert.equal(tr.endTimestamp-now,90*60000);
 assert.equal(h.travelPresence({}),null);
 const ck=h.clockPresence({city:'Philadelphia',utcOffset:-5,available:'Online till midnight',now});
 assert.match(ck.details,/07:00 local/);assert.match(ck.state,/midnight/);
 assert.equal(h.clockPresence({}),null);});
test('creative card + link-in-bio caps buttons at 2',()=>{
 const c=h.creativePresence({tool:'Photoshop',project:'Server Banner',stage:'Final touches',url:'https://example.com/folio'});
 assert.match(c.details,/Server Banner/);assert.match(c.state,/Photoshop/);
 const bio=h.linkBioPresence({headline:'WickzLeakz',tagline:'Tools + bots',links:[
  {label:'🤝 Join Server',url:'https://discord.gg/example'},
  {label:'🌐 Website',url:'https://example.com'},
  {label:'▶️ YouTube',url:'https://youtube.com/@example'},
  {label:'Bad',url:'http://insecure.example'}]});
 assert.equal(bio.buttons.length,2);assert.equal(bio.buttons[0].label,'🤝 Join Server');
 assert.equal(h.linkBioPresence({}),null);});

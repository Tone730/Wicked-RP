'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round6');
test('live templates',()=>{assert.match(r.weatherPresence({city:'Tampa',temp:82,condition:'Sunny'}).state,/82/);
 assert.equal(r.musicPresence({title:'Song',artist:'Artist'}).type,2);
 assert.equal(r.streamPresence({title:'Live',url:'https://twitch.tv/x'}).buttons[0].label,'Watch Stream');
 assert.equal(r.countdownPresence('Launch',Date.now()+60000).type,3);});
test('onboarding',()=>{const c=r.onboardingChecklist({appId:'123456789012345678',connected:true});
 assert.equal(c.filter(x=>x.done).length,2);});

'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round8');
test('themes + profile file roundtrip',()=>{assert.equal(r.THEMES.length,5);
 const text=r.exportProfileFile({name:'P',activity:{details:'Hi'}});
 assert.equal(r.importProfileFile(text).profile.activity.details,'Hi');
 assert.equal(r.importProfileFile('nope').ok,false);});

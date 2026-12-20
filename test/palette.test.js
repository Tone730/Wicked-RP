'use strict';const test=require('node:test');const assert=require('node:assert/strict');const p=require('../lib/palette');
test('palette search',()=>{assert.equal(p.searchActions('gif').length,2);
 assert.equal(p.searchActions('').length,p.ACTIONS.length);});

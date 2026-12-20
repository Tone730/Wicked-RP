'use strict';const test=require('node:test');const assert=require('node:assert/strict');const l=require('../lib/links');
test('link validation + buttons',()=>{assert.equal(l.validateLink('https://discord.gg/abc').ok,true);
 assert.equal(l.validateLink('javascript:alert(1)').ok,false);
 const out=l.addLinkButton({details:'Hi'},'Join Server','https://discord.gg/abc');
 assert.equal(out.ok,true);assert.equal(out.activity.buttons.length,1);
 const full=l.addLinkButton({details:'Hi',buttons:[{label:'A',url:'https://a.test'},{label:'B',url:'https://b.test'}]},'C','https://c.test');
 assert.equal(full.ok,false);});

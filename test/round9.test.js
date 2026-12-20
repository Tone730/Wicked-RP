'use strict';const test=require('node:test');const assert=require('node:assert/strict');const r=require('../lib/round9');
test('i18n + accessibility',()=>{assert.equal(r.t('es','connect'),'Conectar');
 assert.equal(r.t('xx','connect'),'Connect');
 assert.equal(r.accessibilitySettings({largeText:true}).fontScale,1.25);});

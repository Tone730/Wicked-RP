'use strict';const test=require('node:test');const assert=require('node:assert/strict');const m=require('../lib/music');
test('music button + listening',()=>{const out=m.musicButton({details:'Hi'},'https://open.spotify.com/track/abc');
 assert.equal(out.ok,true);assert.match(out.activity.buttons[0].label,/Spotify/);
 assert.equal(m.listeningPresence({title:'Song',artist:'Artist'}).type,2);});

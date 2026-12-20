'use strict';const test=require('node:test');const assert=require('node:assert/strict');const e=require('../lib/embed');
test('embeds youtube/spotify/soundcloud',()=>{assert.match(e.embedUrl('https://youtube.com/watch?v=abc123'),/embed\/abc123/);
 assert.match(e.embedUrl('https://open.spotify.com/track/xyz789'),/embed\/track\/xyz789/);
 assert.match(e.embedUrl('https://soundcloud.com/artist/song'),/w\.soundcloud\.com/);
 assert.match(e.profilePageHtml({name:'John',mediaUrl:'https://youtu.be/abc123'}),/iframe/);});

test('playlist page',()=>{assert.match(e.playlistPageHtml({urls:['https://youtu.be/abc','https://open.spotify.com/track/xyz']}),/playlist/);});

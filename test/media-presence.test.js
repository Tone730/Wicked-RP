'use strict';const test=require('node:test');const assert=require('node:assert/strict');const m=require('../lib/media-presence');
test('classify gif/video/page',()=>{assert.equal(m.classifyMedia('https://x.test/a.gif').animated,true);
 assert.equal(m.classifyMedia('https://x.test/clip.mp4').kind,'video');
 assert.equal(m.classifyMedia('https://giphy.com/gifs/abc').kind,'gif-page');});
test('apply gif + clip button',()=>{const g=m.applyMedia({details:'Hi'},'https://x.test/a.gif');
 assert.equal(g.activity.largeImageKey,'https://x.test/a.gif');
 const v=m.applyMedia({details:'Hi'},'https://x.test/clip.mp4');
 assert.equal(v.mode,'clip-button');assert.equal(v.activity.buttons[0].label,'▶ Watch Clip');});
test('clip plan bounded',()=>{const p=m.clipPlan('in.mp4',{duration:99,width:9999,fps:99});
 assert.equal(p.duration,15);assert.equal(p.width,1024);assert.equal(p.fps,30);});
test('both animated slots + clip/stream buttons max',()=>{
 const pair=m.applyAnimatedPair({details:'Hi'},'https://x.test/big.gif','https://x.test/small.webp');
 assert.equal(pair.ok,true);assert.equal(pair.animatedSlots,2);
 assert.equal(pair.activity.largeImageKey,'https://x.test/big.gif');
 assert.equal(pair.activity.smallImageKey,'https://x.test/small.webp');
 const clip=m.applyMedia({details:'Hi',buttons:[{label:'Join',url:'https://discord.gg/x'}]},'https://youtube.com/watch?v=abc','large',{streaming:true});
 assert.equal(clip.activity.type,1);assert.equal(clip.activity.streamUrl,'https://youtube.com/watch?v=abc');
 assert.equal(clip.activity.buttons.length,2);});
test('playlist parse dedupes + shuffle no repeat',()=>{
 const urls=m.parsePlaylist('https://x.test/a.gif\nhttps://x.test/a.gif,https://x.test/b.webp\nhttps://x.test/clip.mp4');
 assert.deepEqual(urls,['https://x.test/a.gif','https://x.test/b.webp']);
 assert.equal(m.nextInPlaylist(urls,0,true,()=>0.9).value,'https://x.test/b.webp');});

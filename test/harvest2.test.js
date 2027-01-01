'use strict';
const test=require('node:test');const assert=require('node:assert');
const h=require('../lib/harvest2');
test('per-player overrides parse + resolve (override wins, global fallback)',()=>{
 const o=h.parsePlayerOverrides('Spotify: paused=off; lyrics=off\nChrome: share=on; template=📺 {title}\n# comment\nbadline');
 assert.equal(o.spotify.paused,false);assert.equal(o.chrome.template,'📺 {title}');
 const g={showPaused:true,lyrics:true,share:false,template:'🎵 {title}'};
 const s=h.resolvePlayerSettings(g,{app:'Spotify',sourceAppId:'SpotifyAB.SpotifyMusic_x!Spotify'},o);
 assert.equal(s.showPaused,false);assert.equal(s.lyrics,false);assert.equal(s.share,false);
 const c=h.resolvePlayerSettings(g,{app:'Chrome'},o);
 assert.equal(c.showPaused,true);assert.equal(c.share,true);assert.equal(c.template,'📺 {title}');});
test('exclude songs: title, artist-title, wildcard, comments',()=>{
 const list=h.parseExcludeSongs('# never show\nSecret Song\nThe Weeknd - Blinding Lights\n*remix*');
 assert.equal(h.isExcluded({title:'Secret Song',artist:'X'},list),true);
 assert.equal(h.isExcluded({title:'Blinding Lights',artist:'The Weeknd'},list),true);
 assert.equal(h.isExcluded({title:'Blinding Lights (Remix)',artist:'Y'},list),true);
 assert.equal(h.isExcluded({title:'Good Song',artist:'Z'},list),false);});
test('podcast detection + modes',()=>{
 assert.equal(h.isPodcast({title:'Ep 1',genres:['Podcast']}),true);
 assert.equal(h.isPodcast({title:'The Daily Podcast — News'}),true);
 assert.equal(h.isPodcast({title:'Song',artist:'A',durationSec:200}),false);
 assert.equal(h.podcastAllowed({title:'X Podcast'},'hide'),false);
 assert.equal(h.podcastAllowed({title:'Song',artist:'A'},'only'),false);
 assert.equal(h.podcastAllowed({title:'Song',artist:'A'},'show'),true);});
test('sticky paused keep + label',()=>{
 const now=1700000000000;
 const last={track:{title:'S',playbackStatus:5},pausedSince:now-30*60000};
 assert.equal(h.stickyKeep(last,now,0),true);
 assert.equal(h.stickyKeep(last,now,60),true);
 assert.equal(h.stickyKeep(last,now,10),false);
 assert.equal(h.stickyKeep({track:{title:'S',playbackStatus:4},pausedSince:now},now,0),false);
 assert.equal(h.pausedForLabel({},now-5*60000,now),'⏸ Paused 5m');});
test('animated artwork override + cover lookup parse + choose',()=>{
 const rules=h.parseArtworkOverrides('The Weeknd - Blinding Lights = https://cdn.example.com/bl.gif\nOther = https://x.example.com/a.png\nbad = notaurl');
 assert.equal(rules.length,2);
 assert.equal(h.isAnimatedArtUrl('https://x.example.com/a.gif?v=1'),true);
 assert.equal(h.isAnimatedArtUrl('https://x.example.com/a.png'),false);
 const track={title:'Blinding Lights',artist:'The Weeknd'};
 const a=h.chooseArtwork(track,{animated:true,overrides:rules,fetchedCover:'https://x.example.com/c.jpg',cover:true});
 assert.equal(a.animated,true);assert.match(a.url,/bl\.gif$/);
 const b=h.chooseArtwork(track,{animated:false,overrides:rules,fetchedCover:'https://x.example.com/c.jpg',cover:true});
 assert.equal(b.url,'https://x.example.com/c.jpg');
 assert.match(h.coverLookupUrls(track)[0],/itunes\.apple\.com/);
 assert.equal(h.parseCoverResponse({results:[{artworkUrl100:'https://is1.example.com/100x100bb.jpg'}]}),
  'https://is1.example.com/600x600bb.jpg');
 assert.equal(h.parseCoverResponse({data:[{album:{cover_xl:'https://dz.example.com/xl.jpg'}}]}),
  'https://dz.example.com/xl.jpg');});
test('factory presets: built-in + own saved IDs only, deduped, validated',()=>{
 const list=h.factoryPresets('1573677093601017927',
  'My Shop = 123456789012345678\nDup = 1573677093601017927\nBad = 123');
 assert.equal(list.length,2);assert.equal(list[0].factory,true);
 assert.equal(list[1].name,'My Shop');});
test('soundboard safe helpers + CSS presets',()=>{
 assert.equal(h.soundFileOk('airhorn.mp3'),true);
 assert.equal(h.soundFileOk('evil.exe'),false);
 assert.equal(h.clampVolume(2),1);assert.equal(h.clampVolume('x'),0.8);
 assert.equal(h.soundLabel('air-horn_loud.mp3'),'air horn loud');
 assert.ok(h.CSS_PRESETS.length>=6);
 for(const p of h.CSS_PRESETS){assert.ok(!/@import|url\(/i.test(p.css),p.id);}
 assert.equal(h.cssPreset('matrix-code').name,'Falling Code');});

'use strict';const test=require('node:test');const assert=require('node:assert/strict');const m=require('../lib/music');
test('music button + listening',()=>{const out=m.musicButton({details:'Hi'},'https://open.spotify.com/track/abc');
 assert.equal(out.ok,true);assert.match(out.activity.buttons[0].label,/Spotify/);
 assert.equal(m.listeningPresence({title:'Song',artist:'Artist'}).type,2);});
test('youtube parse all link shapes',()=>{
 const id='dQw4w9WgXcQ';
 for(const u of[`https://www.youtube.com/watch?v=${id}&t=1m30s`,`https://youtu.be/${id}?t=90`,
  `https://music.youtube.com/watch?v=${id}`,`https://www.youtube.com/shorts/${id}`,
  `https://www.youtube.com/live/${id}`,`https://m.youtube.com/watch?v=${id}`]){
  const p=m.parseYouTubeUrl(u);assert.equal(p.videoId,id,u);
  assert.equal(p.thumbnail,`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);}
 assert.equal(m.parseYouTubeUrl(`https://youtu.be/${id}?t=1m30s`).startSec,90);
 assert.equal(m.parseYouTubeUrl('https://www.youtube.com/playlist?list=PL1234567890abc').kind,'playlist');
 assert.equal(m.parseYouTubeUrl('https://evil-youtube.com/watch?v='+id),null);
 assert.equal(m.parseYouTubeUrl('https://www.youtube.com/watch?v=short'),null);});
test('youtube music presence max discord',()=>{
 const now=1700000000000;
 const a=m.youtubeMusicPresence({url:'https://music.youtube.com/watch?v=dQw4w9WgXcQ&t=30',
  title:'Song',artist:'Artist',durationSec:213,now});
 assert.equal(a.type,2);assert.match(a.details,/Song/);assert.equal(a.state,'Artist');
 assert.match(a.largeImageKey,/i\.ytimg\.com/);
 assert.equal(a.buttons.length,2);
 assert.match(a.buttons[0].label,/Play on YouTube/);
 assert.match(a.buttons[1].label,/YouTube Music/);
 assert.equal(a.endTimestamp-a.startTimestamp,213000);
 assert.equal(a.startTimestamp,now-30000);});
test('share text + now playing buttons + oembed',()=>{
 assert.match(m.shareText({title:'Song',artist:'Artist',url:'https://youtu.be/dQw4w9WgXcQ?t=5'}),/youtu\.be\/dQw4w9WgXcQ\?t=5/);
 const b=m.nowPlayingShareButtons({title:'My Song',artist:'Me'});
 assert.equal(b.length,2);assert.match(b[0].url,/youtube\.com\/results/);
 assert.match(b[1].url,/music\.youtube\.com\/search/);
 assert.match(m.oembedUrl('https://youtu.be/dQw4w9WgXcQ'),/oembed/);
 assert.deepEqual(m.parseOEmbed({title:'T',author_name:'A',thumbnail_url:'https://i.ytimg.com/x.jpg'}),
  {title:'T',artist:'A',coverUrl:'https://i.ytimg.com/x.jpg'});
 const r=m.parseMusicLink('https://youtu.be/dQw4w9WgXcQ',{title:'Song'});
 assert.equal(r.activity.type,2);assert.ok(r.shareText);});

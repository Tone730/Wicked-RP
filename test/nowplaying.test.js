'use strict';
const test=require('node:test');const assert=require('node:assert');
const np=require('../lib/nowplaying');
test('friendly app names from SMTC ids',()=>{
 assert.equal(np.friendlyApp('SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify'),'Spotify');
 assert.equal(np.friendlyApp('Chrome'),'Chrome');
 assert.equal(np.friendlyApp('MSEdge'),'Edge');});
test('allow/block lists, empty allow fails private',()=>{
 const spot={title:'Song',artist:'A',sourceAppId:'SpotifyAB.SpotifyMusic_x!Spotify'};
 const chrome={title:'Video',artist:'B',sourceAppId:'Chrome'};
 assert.equal(np.appAllowed(spot,{mode:'allow',list:'Spotify, VLC'}),true);
 assert.equal(np.appAllowed(chrome,{mode:'allow',list:'Spotify'}),false);
 assert.equal(np.appAllowed(chrome,{mode:'block',list:'chrome.exe'}),false);
 assert.equal(np.appAllowed(spot,{mode:'block',list:'Chrome'}),true);
 assert.equal(np.appAllowed(spot,{mode:'allow',list:''}),false);
 assert.equal(np.appAllowed(spot,{mode:'all',list:'Chrome'}),true);});
test('pick session prefers playing, paused only when opted in',()=>{
 const sessions=[
  {title:'Paused Song',artist:'A',sourceAppId:'Spotify',playbackStatus:5},
  {title:'Playing Song',artist:'B',sourceAppId:'Chrome',playbackStatus:4}];
 assert.equal(np.pickSession(sessions).title,'Playing Song');
 assert.equal(np.pickSession([sessions[0]]),null);
 assert.equal(np.pickSession([sessions[0]],{showPaused:true}).title,'Paused Song');
 assert.equal(np.pickSession(sessions,{mode:'allow',list:'Spotify'}),null);
 assert.equal(np.pickSession(sessions,{mode:'allow',list:'Spotify',showPaused:true}).title,'Paused Song');});
test('exact position timestamps, paused has no timer',()=>{
 const now=1700000000000;
 const t=np.positionTimestamps({title:'S',playbackStatus:4,positionSec:30,durationSec:200},now);
 assert.equal(t.startTimestamp,now-30000);
 assert.equal(t.endTimestamp,now+170000);
 assert.deepEqual(np.positionTimestamps({title:'S',playbackStatus:5,positionSec:30,durationSec:200},now),{});});
test('activity: lyrics line wins, paused label, share pills opt-in',()=>{
 const track={title:'Song',artist:'Artist',album:'Album',app:'Spotify',playbackStatus:4,positionSec:10,durationSec:100};
 const a=np.buildNowPlayingActivity(track,{now:1700000000000,lyricsLine:'sing along',shareButton:true});
 assert.equal(a.state,'🎤 sing along');assert.equal(a.buttons.length,2);
 const p=np.buildNowPlayingActivity({...track,playbackStatus:5},{});
 assert.match(p.state,/Paused/);assert.equal(p.buttons.length,0);});
test('LRCLIB urls + LRC parse + line at position',()=>{
 const urls=np.lyricsUrls({title:'Blinding Lights',artist:'The Weeknd',durationSec:202});
 assert.match(urls[0],/^https:\/\/lrclib\.net\/api\/get\?/);
 assert.match(urls[0],/duration=202/);
 const lines=np.parseLrc('[00:27.39]I been tryna call\n[00:30.00][01:00.00]Chorus\n[ar:Someone]\nplain');
 assert.equal(lines.length,3);
 assert.equal(np.lyricAt(lines,28),'I been tryna call');
 assert.equal(np.lyricAt(lines,61),'Chorus');
 assert.equal(np.lyricAt(lines,5),'');
 assert.deepEqual(np.parseLyricsResponse({instrumental:true,syncedLyrics:'[00:01.00]x'}),[]);
 assert.equal(np.parseLyricsResponse([{syncedLyrics:''},{syncedLyrics:'[00:02.00]hi'}]).length,1);});
test('asset browser parse + app id verdict',()=>{
 const appId='1573677093601017927';
 assert.equal(np.assetsUrl(appId),`https://discord.com/api/v10/oauth2/applications/${appId}/assets`);
 assert.equal(np.assetsUrl('nope'),null);
 const assets=np.parseAssets([{id:'1573692820110188574',name:'logo',type:1},{id:'bad',name:'x'}],appId);
 assert.equal(assets.length,1);
 assert.equal(assets[0].url,`https://cdn.discordapp.com/app-assets/${appId}/1573692820110188574.png`);
 assert.equal(np.appIdVerdict(appId,200,assets).ok,true);
 assert.equal(np.appIdVerdict(appId,404,[]).ok,false);
 assert.equal(np.appIdVerdict('123',200,[]).ok,false);});

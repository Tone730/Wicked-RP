'use strict';
const test=require('node:test');const assert=require('node:assert');
const g=require('../lib/gaps');

test('lastfm live url + parse now playing',()=>{
 assert.match(g.lastfmRecentUrl('john730','a'.repeat(32)),/getrecenttracks.*user=john730/);
 assert.strictEqual(g.lastfmRecentUrl('bad user!','a'.repeat(32)),null);
 assert.strictEqual(g.lastfmRecentUrl('john','short'),null);
 const r=g.parseLastfmRecent({recenttracks:{track:[{name:'Song',
  artist:{'#text':'Artist'},album:{'#text':'Album'},
  image:[{'#text':'https://img.example/c.jpg'}],
  '@attr':{nowplaying:'true'}}]}},'john730');
 assert.strictEqual(r.nowPlaying,true);
 assert.match(r.activity.details,/Song/);
 assert.strictEqual(g.parseLastfmRecent({}),null);});

test('trakt/plex/jellyfin watching parsers',()=>{
 const t=g.parseTraktWatching({type:'episode',progress:42.6,
  show:{title:'Show',ids:{slug:'show'}},episode:{season:2,number:3,title:'Ep'}});
 assert.match(t.details,/Show/);assert.match(t.state,/S02E03.*43% watched/);
 const p=g.parsePlexSessions({MediaContainer:{Metadata:[{type:'episode',
  title:'Ep',grandparentTitle:'Show',parentIndex:1,index:5,
  duration:1000,viewOffset:500}]}});
 assert.match(p.state,/S01E05.*50% watched/);
 const j=g.parseJellyfinSessions([{NowPlayingItem:{Name:'Ep',Type:'Episode',
  SeriesName:'Show',ParentIndexNumber:3,IndexNumber:1,RunTimeTicks:1000},
  PlayState:{PositionTicks:250}}]);
 assert.match(j.state,/S03E01.*25% watched/);
 assert.strictEqual(g.parseTraktWatching(null),null);
 assert.strictEqual(g.mediaServerUrl('plex','http://192.168.1.5:32400/'),
  'http://192.168.1.5:32400/status/sessions');
 assert.strictEqual(g.mediaServerUrl('plex','javascript:alert(1)'),null);});

test('twitch + obs live detection',()=>{
 const a=g.parseTwitchLive({data:[{type:'live',user_login:'wickz',
  title:'Grinding',viewer_count:1234}]});
 assert.strictEqual(a.type,1);assert.match(a.state,/1,234 watching/);
 assert.strictEqual(g.parseTwitchLive({data:[]}),null);
 assert.strictEqual(g.obsLivePresence({obsRunning:false,streamActive:true}),null);
 assert.match(g.obsLivePresence({obsRunning:true,scene:'Main'}).state,/not live/);
 assert.match(g.obsLivePresence({obsRunning:true,streamActive:true,
  channel:'wickz',url:'https://twitch.tv/wickz'}).details,/LIVE/);});

test('ics calendar import picks current then next',()=>{
 const ics=['BEGIN:VCALENDAR','BEGIN:VEVENT','SUMMARY:Stream night',
  'DTSTART:20270101T200000Z','DTEND:20270101T220000Z','LOCATION:Discord',
  'END:VEVENT','BEGIN:VEVENT','SUMMARY:Later thing',
  'DTSTART:20270102T200000Z','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const now=Date.UTC(2027,0,1,21,0,0);
 const parsed=g.parseIcs(ics,now);
 assert.strictEqual(parsed.current.title,'Stream night');
 assert.strictEqual(parsed.next.title,'Later thing');
 assert.match(g.icsPresence(ics,now).state,/happening now/);
 assert.match(g.icsPresence(ics,Date.UTC(2027,0,1,19,0,0)).state,/starts in 60 min|starts in 1h/);
 assert.strictEqual(g.icsPresence('junk',now),null);});

test('browser sync snippet + presence, incognito blocked',()=>{
 const s=g.browserSyncSnippet(47321);
 assert.match(s,/127\.0\.0\.1:47321\/api\/browser-media/);
 assert.match(s,/mediaSession/);
 assert.match(g.browserSyncPresence({service:'YouTube Music',title:'Song',
  artist:'Artist',url:'https://music.youtube.com/watch?v=x'}).details,/Song/);
 assert.strictEqual(g.browserSyncPresence({incognito:true,title:'Song'}),null);});

test('winget manifest + languages',()=>{
 const m=g.wingetManifest('3.13.0');
 assert.match(m,/PackageVersion: 3\.13\.0/);
 assert.match(m,/releases\/download\/v3\.13\.0\//);
 assert.match(m,/REPLACE_WITH_SHA256/);
 assert.strictEqual(g.wingetManifest('nope'),null);
 assert.ok(g.LANGUAGES.length>=15);});

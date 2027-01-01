'use strict';
const test=require('node:test');const assert=require('node:assert');
const m=require('../lib/more');
test('lint scores full presence high, empty low',()=>{
 const full=m.lintPresence({details:'WickzLeakz',state:'Tools',largeImageKey:'https://x.com/a.gif',smallImageKey:'badge',startTimestamp:Date.now(),buttons:[{label:'Join',url:'https://discord.gg/x'},{label:'Site',url:'https://x.com'}]});
 assert.ok(full.score>=90);assert.equal(full.grade,'S');
 const empty=m.lintPresence({});assert.ok(empty.score<50);assert.ok(empty.issues.length>=4);});
test('quick statuses valid',()=>{assert.ok(m.QUICK_STATUSES.length>=10);
 for(const q of m.QUICK_STATUSES)assert.ok(q.activity.details||q.activity.state);});
test('truncate/asset slug/utm',()=>{assert.ok(m.smartTruncate('word '.repeat(50)).length<=128);
 assert.equal(m.assetKeySlug('My Cool GIF!.GIF'),'my_cool_gif');
 assert.match(m.utmTag('https://x.com/a?b=1','discord','presence','drop'),/utm_campaign=drop/);
 assert.equal(m.utmTag('http://x.com'),null);});
test('countdown + goal presence',()=>{const now=1767225600000;
 const c=m.countdownPresence({title:'Drop',at:now+86400000,url:'https://x.com',now});
 assert.equal(c.endTimestamp,now+86400000);assert.equal(c.buttons.length,1);
 const g=m.goalPresence({label:'Members',current:750,goal:1000,url:'https://discord.gg/x'});
 assert.equal(g.partySize,750);assert.match(g.state,/75%/);});
test('promo/shop/stream kits',()=>{const p=m.promoKit({server:'WickzLeakz',invite:'https://discord.gg/x',website:'https://x.com'});
 assert.equal(p.activity.buttons.length,2);assert.match(p.adText,/WickzLeakz/);
 assert.match(m.shopDropPresence({product:'Keys',price:'$15'}).state,/\$15/);
 const s=m.streamKit({title:'Live',url:'https://twitch.tv/x'});assert.equal(s.activity.type,1);assert.ok(s.checklist.length>=4);});
test('seasonal presets',()=>{assert.match(m.seasonalPreset(new Date(2026,11,25)).name,/Holidays/);
 assert.match(m.seasonalPreset(new Date(2026,9,31)).name,/Halloween/);});
test('duplicate + merge profiles',()=>{const a={name:'A',activity:{details:'X'}};
 assert.equal(m.duplicateProfiles([a,{name:'B',activity:{details:'X'}}]).length,1);
 const merged=m.mergeProfiles([a],[{name:'A',activity:{details:'Y'}}]);
 assert.equal(merged.added,1);assert.equal(merged.renamed,1);assert.equal(merged.profiles[1].name,'A (2)');});
test('assignment plan warns duplicate account',()=>{
 const r=m.assignmentPlan([{id:'discord',userId:'1',username:'john'},{id:'discordptb',userId:'1',username:'john'}],[{name:'Main'}]);
 assert.equal(r.plan.length,2);assert.ok(r.warnings.some(w=>/Same account/.test(w)));});
test('music link + break + style + diff + bag',()=>{
 assert.equal(m.parseMusicLink('https://open.spotify.com/track/abc').service,'Spotify');
 assert.equal(m.parseMusicLink('https://example.com'),null);
 assert.equal(m.breakReminder({startedAt:0,now:100*60000,everyMin:90}).due,true);
 assert.notEqual(m.unicodeStyle('Wicked','bold'),'Wicked');
 assert.equal(m.snapshotDiff({details:'A'},{details:'B'}).changed,true);
 const bag=m.shuffleBag([1,2,3],()=>0);assert.equal(bag.size,3);assert.ok([1,2,3].includes(bag.next()));});

'use strict';const test=require('node:test');const assert=require('node:assert/strict');const ipc=require('../lib/discord-ipc');
test('pipe paths per client index',()=>{assert.match(ipc.pipePath(0,'win32'),/discord-ipc-0$/);
 assert.match(ipc.pipePath(2,'win32'),/discord-ipc-2$/);});
test('frame roundtrip + partial',()=>{const buf=ipc.encodeFrame(0,{v:1,client_id:'123'});
 const out=ipc.decodeFrames(Buffer.concat([buf,buf.subarray(0,4)]));
 assert.equal(out.frames.length,1);assert.equal(out.frames[0].payload.client_id,'123');assert.equal(out.rest.length,4);});
test('pick unused pipe so switching is not stuck on first client',()=>{
 assert.equal(ipc.pickPipe([0,1,2],[0]),1);assert.equal(ipc.pickPipe([0,1],[0,1]),null);});
test('PipeAllocator: concurrent clients never share a pipe',()=>{
 const a=new ipc.PipeAllocator();
 // Simulates Stable/PTB/Canary probing at once: available=[0,1,2] for all.
 assert.equal(a.claim('discord',[0,1,2]),0);
 assert.equal(a.claim('discordptb',[0,1,2]),1);
 assert.equal(a.claim('discordcanary',[0,1,2]),2);
 assert.equal(a.claim('discorddevelopment',[0,1,2]),null);
 a.release('discordptb');assert.equal(a.claim('discorddevelopment',[0,1,2]),1);});

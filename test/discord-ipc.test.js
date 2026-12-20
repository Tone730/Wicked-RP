'use strict';const test=require('node:test');const assert=require('node:assert/strict');const ipc=require('../lib/discord-ipc');
test('pipe paths per client index',()=>{assert.match(ipc.pipePath(0,'win32'),/discord-ipc-0$/);
 assert.match(ipc.pipePath(2,'win32'),/discord-ipc-2$/);});
test('frame roundtrip + partial',()=>{const buf=ipc.encodeFrame(0,{v:1,client_id:'123'});
 const out=ipc.decodeFrames(Buffer.concat([buf,buf.subarray(0,4)]));
 assert.equal(out.frames.length,1);assert.equal(out.frames[0].payload.client_id,'123');assert.equal(out.rest.length,4);});
test('pick unused pipe so switching is not stuck on first client',()=>{
 assert.equal(ipc.pickPipe([0,1,2],[0]),1);assert.equal(ipc.pickPipe([0,1],[0,1]),null);});

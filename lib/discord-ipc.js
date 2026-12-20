'use strict';
// Targeted Discord IPC client: connects to a SPECIFIC discord-ipc-N pipe so
// Stable/PTB/Canary each get their own account connection. The stock
// discord-rpc transport always scans from pipe 0, so every client lands on
// whichever Discord opened first — switching then appears stuck.
const net=require('net');const {EventEmitter}=require('events');const accounts=require('./accounts');
function pipePath(n,platform=process.platform,env=process.env){
 if(platform==='win32')return `\\\\?\\pipe\\discord-ipc-${n}`;
 const dir=env.XDG_RUNTIME_DIR||env.TMPDIR||'/tmp';return `${dir}/discord-ipc-${n}`;}
function encodeFrame(opcode,payload){const body=Buffer.from(JSON.stringify(payload),'utf8');
 const head=Buffer.alloc(8);head.writeInt32LE(opcode,0);head.writeInt32LE(body.length,4);
 return Buffer.concat([head,body]);}
function decodeFrames(buffer){const frames=[];let offset=0;
 while(buffer.length-offset>=8){const opcode=buffer.readInt32LE(offset),len=buffer.readInt32LE(offset+4);
  if(len<0||len>10*1024*1024)throw new Error('Invalid IPC frame length');
  if(buffer.length-offset-8<len)break;
  const body=buffer.subarray(offset+8,offset+8+len).toString('utf8');
  frames.push({opcode,payload:JSON.parse(body)});offset+=8+len;}
 return{frames,rest:buffer.subarray(offset)};}
function pickPipe(available=[],used=[]){const usedSet=new Set(used);
 return available.find(n=>!usedSet.has(n))??null;}
class DiscordIpcClient extends EventEmitter{
 constructor(){super();this.socket=null;this.user=null;this.pipe=null;this.buffer=Buffer.alloc(0);this.nonce=0;this.pending=new Map();}
 login({clientId,pipe=0}={}){return new Promise((resolve,reject)=>{
  this.pipe=pipe;const socket=net.createConnection(pipePath(pipe));this.socket=socket;
  const timer=setTimeout(()=>{socket.destroy();reject(new Error(`IPC pipe ${pipe} timeout`));},8000);
  socket.on('connect',()=>socket.write(encodeFrame(0,{v:1,client_id:String(clientId)})));
  socket.on('data',(chunk)=>{this.buffer=Buffer.concat([this.buffer,chunk]);
   let out;try{out=decodeFrames(this.buffer);}catch(e){clearTimeout(timer);reject(e);return;}
   this.buffer=out.rest;
   for(const f of out.frames){
    if(f.opcode===1&&f.payload.cmd==='DISPATCH'&&f.payload.evt==='READY'){
     this.user=accounts.parseReadyUser(f.payload.data);clearTimeout(timer);
     this.emit('ready');resolve(this.user);}
    else if(f.opcode===2){this.emit('disconnected');}
    else if(f.payload.nonce&&this.pending.has(f.payload.nonce)){const q=this.pending.get(f.payload.nonce);this.pending.delete(f.payload.nonce);if(f.payload.evt==='ERROR')q.reject(new Error(f.payload.data?.message||'Discord rejected presence'));else q.resolve(f.payload);}
    else this.emit('message',f.payload);}});
  socket.on('error',(err)=>{clearTimeout(timer);this.emit('error',err);reject(err);});
  socket.on('close',()=>this.emit('disconnected'));});}
 _send(payload){if(!this.socket||this.socket.destroyed)return Promise.reject(new Error('Not connected'));
  const nonce=String(++this.nonce);return new Promise((resolve,reject)=>{const t=setTimeout(()=>{this.pending.delete(nonce);resolve();},3000);
  this.pending.set(nonce,{resolve:v=>{clearTimeout(t);resolve(v);},reject:e=>{clearTimeout(t);reject(e);}});
  this.socket.write(encodeFrame(1,{...payload,nonce}));});}
 setActivity(activity){return this._send({cmd:'SET_ACTIVITY',args:{pid:process.pid,activity}});}
 clearActivity(){return this._send({cmd:'SET_ACTIVITY',args:{pid:process.pid,activity:null}});}
 destroy(){try{this.socket&&this.socket.end();}catch(e){}try{this.socket&&this.socket.destroy();}catch(e){}}
}
module.exports={DiscordIpcClient,pipePath,encodeFrame,decodeFrames,pickPipe};

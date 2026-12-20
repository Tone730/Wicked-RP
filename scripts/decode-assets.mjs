import fs from 'node:fs';import path from 'node:path';
const src='assets-b64',dst='assets';fs.mkdirSync(dst,{recursive:true});
for(const f of fs.readdirSync(src).filter(x=>x.endsWith('.b64'))){const out=path.join(dst,f.slice(0,-4));fs.writeFileSync(out,Buffer.from(fs.readFileSync(path.join(src,f),'utf8').trim(),'base64'));console.log('decoded',out);}

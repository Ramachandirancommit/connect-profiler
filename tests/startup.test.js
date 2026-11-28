import {it,expect} from 'vitest';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {resolve} from 'node:path';
import {root} from '../scripts/config.mjs';
it.skipIf(process.env.VERIFY_EXISTING_DB!=='employee_profile')('exits cleanly on an occupied port without starting the mail worker',async()=>{
 const listener=createServer((_req,res)=>res.end('occupied'));listener.listen(0,'127.0.0.1');await once(listener,'listening');
 let child;
 try{
  const port=listener.address().port;
  child=spawn(process.execPath,[resolve(root,'server/src/index.js')],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NODE_ENV:'development'},stdio:['ignore','pipe','pipe'],windowsHide:true});
  let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
  const timer=setTimeout(()=>child.kill(),8000);
  try{const [code]=await once(child,'exit');expect(code).toBe(1);expect(output).toContain('EADDRINUSE');expect(output).not.toContain('Email worker failed');expect(output).not.toContain('listening on port');}finally{clearTimeout(timer);}
 }finally{child?.kill();await new Promise(done=>listener.close(done));}
},10000);

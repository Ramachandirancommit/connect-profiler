import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { root, explainDatabaseError } from './config.mjs';
import { setupDatabase } from './setup-db.mjs';
import { migrate } from './migrate.mjs';
function build(){return new Promise((done,reject)=>{
 const child=spawn(process.execPath,[resolve(root,'node_modules/vite/bin/vite.js'),'build'],{cwd:resolve(root,'client'),stdio:'inherit'});
 child.on('error',reject);child.on('exit',code=>code===0?done():reject(new Error('Frontend build failed.')));
});}
try{
 await setupDatabase();
 await migrate();
 await build();
 process.env.OPEN_BROWSER ??= 'true';
 await import('../server/src/index.js');
}catch(error){console.error(error.code?explainDatabaseError(error):error.message);process.exitCode=1;}

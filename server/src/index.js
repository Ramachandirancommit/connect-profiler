import '../../scripts/config.mjs';
import mysql from 'mysql2/promise';
import { createApp } from './app.js';
import { startMailWorker } from './mail.js';
const db=mysql.createPool({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'profile_app',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'employee_profile',waitForConnections:true,connectionLimit:10,timezone:'Z',connectTimeout:8000});
try {
 await db.query('SELECT id FROM users LIMIT 1');
 await db.query('SELECT profile_id FROM employee_accounts LIMIT 1');
 const app=createApp(db);
 const port=Number(process.env.PORT||4000);
 let stopMail=()=>{};
 const server=app.listen(port,process.env.HOST||'127.0.0.1',()=>{
  console.log(`SyncCommit Profiler listening on port ${port}`);
  stopMail=startMailWorker(db);
 });
 server.on('error',async e=>{
  stopMail();
  console.error(e.code==='EADDRINUSE'?`Port ${port} is already in use (EADDRINUSE). Stop the existing SyncCommit API before starting another instance.`:`Server failed (${e.code}).`);
  await db.end();process.exitCode=1;
 });
 let closing=false;
 const shutdown=()=>{if(closing)return;closing=true;stopMail();server.close(async()=>{await db.end();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();};
 process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
}catch(e){console.error(`Startup failed (${e.code||e.message}). Check configuration and run npm run db:setup and npm run db:migrate.`);await db.end();process.exitCode=1;}

import mysql from 'mysql2/promise';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { databaseOptions } from './config.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const platformTables=['users','employee_accounts','sessions','auth_tokens','organizations','jobs','pipeline','interviews','offers','notifications','contact_enquiries','audit_logs','deletion_requests','mail_outbox','profile_access','business_profiles','business_job_details'];
export function reviewMigration(sql){
 const statements=sql.split(';').map(s=>s.trim()).filter(Boolean);
 const names=statements.map(statement=>{
  const match=statement.match(/^CREATE TABLE IF NOT EXISTS ([a-z_]+)\s*\(/i);
  if(!match||!platformTables.includes(match[1])||/\b(?:ALTER|DROP|TRUNCATE|UPDATE|DELETE|INSERT|USE|CREATE DATABASE)\b/i.test(statement.replace(/ON UPDATE CURRENT_TIMESTAMP|ON DELETE CASCADE/gi,'')))throw new Error('Migration contains an unexpected statement. No SQL was executed.');
  if(/\bREFERENCES\s+[^\s(]*\./i.test(statement))throw new Error('Cross-database reference refused.');
  return match[1];
 });
 if(names.length!==platformTables.length||new Set(names).size!==platformTables.length)throw new Error('Migration table allowlist does not match.');
 return statements;
}
async function snapshot(db){
 const result={};
 for(const [table,order] of [['profiles','id'],['profile_sections','profile_id,section_key']]){
  const [rows]=await db.query(`SELECT * FROM ${table} ORDER BY ${order}`);
  const [ddl]=await db.query(`SHOW CREATE TABLE ${table}`);
  result[table]={rows,definition:ddl[0]['Create Table']};
 }
 return result;
}
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export async function migrate(){
 const options=databaseOptions();
 if(options.database!=='employee_profile')throw new Error('Migration refused: DB_NAME must be employee_profile.');
 if(!process.env.DB_MIGRATION_USER||!process.env.DB_MIGRATION_PASSWORD)throw new Error('Set DB_MIGRATION_USER and DB_MIGRATION_PASSWORD in server/.env. Runtime-account fallback is disabled.');
 const statements=reviewMigration(await readFile(resolve(root,'server/sql/002-platform.sql'),'utf8'));
 const db=await mysql.createConnection({...options,user:process.env.DB_MIGRATION_USER,password:process.env.DB_MIGRATION_PASSWORD,dateStrings:true});
 let before,locked=false;
 try{
  const [identity]=await db.query('SELECT DATABASE() AS target,@@default_storage_engine AS engine');
  if(identity[0].target!=='employee_profile'||identity[0].engine.toLowerCase()!=='innodb')throw new Error('Expected employee_profile with InnoDB. No changes applied.');
  const [lock]=await db.query("SELECT GET_LOCK('employee_profile:platform-migration',10) AS acquired");
  if(lock[0].acquired!==1)throw new Error('Another migration is running. No changes applied.');locked=true;
  before=await snapshot(db);
  const directory=resolve(root,'.tmp/migration-snapshots');await mkdir(directory,{recursive:true});
  const backup=resolve(directory,`${new Date().toISOString().replace(/[:.]/g,'-')}.json`);
  await writeFile(backup,JSON.stringify(before,null,2),{flag:'wx',mode:0o600});
  console.log(`Pre-migration snapshot saved locally. profiles=${before.profiles.rows.length}, profile_sections=${before.profile_sections.rows.length}`);
  for(const statement of statements)await db.query(statement);
  const [tables]=await db.query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()');
  const actual=new Set(tables.map(t=>t.TABLE_NAME));
  if(platformTables.some(name=>!actual.has(name)))throw new Error('Post-migration table verification failed.');
  console.log(`Verified ${platformTables.length} platform tables in employee_profile.`);
 }finally{
  try{
   if(before){const after=await snapshot(db);if(hash(before)!==hash(after))throw new Error('Legacy profile snapshot differs. Investigate concurrent writes before proceeding.');console.log('Verified: legacy table definitions and every existing profile/section record are unchanged.');}
  }finally{if(locked)await db.query("SELECT RELEASE_LOCK('employee_profile:platform-migration')");await db.end();}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))migrate().catch(e=>{console.error(`Migration failed (${e.code||e.message}).`);process.exitCode=1;});


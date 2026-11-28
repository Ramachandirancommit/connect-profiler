import mysql from 'mysql2/promise';
import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root, envPath, databaseOptions, explainDatabaseError } from './config.mjs';
export async function setupDatabase(){
 const options=databaseOptions();
 if(!/^[a-zA-Z0-9_]+$/.test(options.database))throw new Error('DB_NAME must contain only letters, numbers and underscores.');
 const useAdmin=Boolean(process.env.DB_ADMIN_USER && process.env.DB_ADMIN_PASSWORD);
 if(!options.password&&!useAdmin)throw new Error('Set your MySQL credentials in server/.env. Use DB_ADMIN_USER and DB_ADMIN_PASSWORD for automatic setup, or DB_USER and DB_PASSWORD for an existing account.');
 const connection=await mysql.createConnection({...options,database:undefined,...(useAdmin?{user:process.env.DB_ADMIN_USER,password:process.env.DB_ADMIN_PASSWORD}:{})});
 try{
  const [databases]=await connection.query('SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME=?',[options.database]);
  if(!databases.length)await connection.query(`CREATE DATABASE \`${options.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.changeUser({database:options.database});
  const schema=await readFile(resolve(root,'server/sql/schema.sql'),'utf8');
  for(const statement of schema.split(';')){
   const sql=statement.replace(/^\s*--.*$/gm,'').trim();
   if(!sql||/^(CREATE DATABASE|USE )/i.test(sql))continue;
   const table=sql.match(/^CREATE TABLE IF NOT EXISTS (\w+)/i)?.[1];
   if(table){const [tables]=await connection.query('SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME=?',[options.database,table]);if(tables.length)continue;}
   await connection.query(sql);
  }
  if(useAdmin){
   if(!/^[a-zA-Z0-9_]+$/.test(options.user)||options.user==='root')throw new Error('Choose a dedicated DB_USER, such as profile_app, instead of root.');
   const password=options.password||randomBytes(32).toString('hex');
   const account=connection.escape(options.user)+"@'localhost'";
   const [accounts]=await connection.query('SELECT User FROM mysql.user WHERE User=? AND Host=?',[options.user,'localhost']);
   if(accounts.length&&!options.password)throw new Error('The app account already exists. Set its current DB_PASSWORD in server/.env; existing passwords are never reset automatically.');
   if(!accounts.length)await connection.query(`CREATE USER ${account} IDENTIFIED BY ${connection.escape(password)}`);
   await connection.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON \`${options.database}\`.* TO ${account}`);
   if(!options.password){let env=await readFile(envPath,'utf8');env=env.replace(/^DB_PASSWORD=.*$/m,`DB_PASSWORD=${password}`);await writeFile(envPath,env);process.env.DB_PASSWORD=password;}
  }
 }finally{await connection.end();}
 const appConnection=await mysql.createConnection(databaseOptions());
 try{await appConnection.query('SELECT id FROM profiles LIMIT 1');await appConnection.query('SELECT profile_id FROM profile_sections LIMIT 1');}finally{await appConnection.end();}
 console.log('MySQL ready: database, profile tables, and application credentials verified.');
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){setupDatabase().catch(error=>{console.error(error.code?explainDatabaseError(error):error.message);process.exitCode=1;});}

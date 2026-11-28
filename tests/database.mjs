import {rollbackDatabase} from './rollback-database.mjs';
import mysql from 'mysql2/promise';
import {readFile} from 'node:fs/promises';
export async function testDatabase(name='synccommit_test'){
 if(process.env.VERIFY_EXISTING_DB==='employee_profile')return rollbackDatabase({allowExisting:true});
 if(!/^synccommit_test(?:_[a-z]+)?$/.test(name))throw new Error('Test database name refused');
 const db=mysql.createPool({host:'127.0.0.1',port:Number(process.env.TEST_DB_PORT||33316),user:process.env.TEST_DB_USER||'root',password:process.env.TEST_DB_PASSWORD||'',database:undefined,timezone:'Z',connectionLimit:5});
 await db.query(`CREATE DATABASE IF NOT EXISTS ${name}`);
 const pool=mysql.createPool({host:'127.0.0.1',port:Number(process.env.TEST_DB_PORT||33316),user:process.env.TEST_DB_USER||'root',password:process.env.TEST_DB_PASSWORD||'',database:name,timezone:'Z',connectionLimit:5});await db.end();
 for(const filename of ['schema.sql','002-platform.sql']){const sql=await readFile(new URL('../server/sql/'+filename,import.meta.url),'utf8');for(const part of sql.split(';')){const s=part.replace(/^\s*--.*$/gm,'').trim();if(s&&!/^(CREATE DATABASE|USE )/i.test(s))await pool.query(s);}}
 await pool.query("INSERT IGNORE INTO profiles(slug,display_name) VALUES('my-profile','Legacy test fixture')");
 return pool;
}

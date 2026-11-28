import mysql from 'mysql2/promise';
import {createHash} from 'node:crypto';
import {databaseOptions} from '../scripts/config.mjs';
import {platformTables} from '../scripts/migrate.mjs';
export async function rollbackDatabase({allowExisting=false}={}){
 const options=databaseOptions();if(options.database!=='employee_profile')throw new Error('Rollback verification is restricted to employee_profile.');
 const c=await mysql.createConnection({...options,timezone:'Z',dateStrings:true});
 const tables=['profiles','profile_sections',...platformTables];
 const snapshot=async()=>{const result={};for(const name of tables){const [keys]=await c.query(`SHOW KEYS FROM ${name} WHERE Key_name='PRIMARY'`);const order=keys.sort((a,b)=>a.Seq_in_index-b.Seq_in_index).map(k=>'`'+k.Column_name+'`').join(',');const [rows]=await c.query(`SELECT * FROM ${name}${order?' ORDER BY '+order:''}`);result[name]=rows;}return JSON.stringify(result);};
 const before=await snapshot(),data=JSON.parse(before);
 if(!allowExisting&&platformTables.some(t=>data[t].length)){await c.end();throw new Error('Rollback test requires empty new platform tables; existing account data will not be touched.');}
 await c.beginTransaction();let sequence=0,ended=false;
 const query=(sql,args)=>{if(/\b(?:TRUNCATE|DROP\s+TABLE|ALTER\s+TABLE|CREATE\s+TABLE|CREATE\s+DATABASE|USE)\b/i.test(sql))throw new Error('DDL and database switching are forbidden during rollback verification.');return c.query(sql,args);};
 return {query,async getConnection(){const savepoint='verify_'+(++sequence);return {query,beginTransaction:()=>c.query('SAVEPOINT '+savepoint),commit:()=>c.query('RELEASE SAVEPOINT '+savepoint),rollback:()=>c.query('ROLLBACK TO SAVEPOINT '+savepoint),release(){}};},async end(){if(ended)return;ended=true;try{await c.rollback();const after=await snapshot();if(createHash('sha256').update(before).digest('hex')!==createHash('sha256').update(after).digest('hex'))throw new Error('Database rows changed during rollback verification.');console.log(`PASS: all ${tables.length} table row snapshots unchanged after test rollback.`);}finally{await c.end();}}};
}

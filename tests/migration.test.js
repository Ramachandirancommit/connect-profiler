import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {reviewMigration,platformTables} from '../scripts/migrate.mjs';
const sql=readFileSync(new URL('../server/sql/002-platform.sql',import.meta.url),'utf8');
describe('migration safety review',()=>{
 it('accepts exactly the prepared new-table allowlist',()=>{expect(reviewMigration(sql)).toHaveLength(platformTables.length);expect(platformTables).not.toContain('profiles');expect(platformTables).not.toContain('profile_sections');});
 it.each(['DROP TABLE profiles;','DELETE FROM profile_sections;','USE other_database;','ALTER TABLE profiles ADD bad INT;','CREATE DATABASE other_database;'])('rejects unexpected SQL: %s',statement=>{expect(()=>reviewMigration(sql+'\n'+statement)).toThrow();});
 it('rejects cross-database foreign keys',()=>{expect(()=>reviewMigration(sql.replace('REFERENCES profiles(id)','REFERENCES other_database.profiles(id)'))).toThrow();});
 it('rejects missing or duplicated tables',()=>{expect(()=>reviewMigration(sql.slice(sql.indexOf(';')+1))).toThrow();expect(()=>reviewMigration(sql+sql)).toThrow();});
});

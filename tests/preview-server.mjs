import {createServer} from 'node:http';
import {testDatabase} from './database.mjs';
import {rollbackDatabase} from './rollback-database.mjs';
import {createApp} from '../server/src/app.js';
import {hashPassword} from '../server/src/security.js';
process.env.NODE_ENV='test';process.env.CLIENT_ORIGIN='http://127.0.0.1:4011';process.env.APP_URL='http://127.0.0.1:4011';delete process.env.SMTP_HOST;
const db=process.env.VERIFY_EXISTING_DB==='employee_profile'?await rollbackDatabase({allowExisting:true}):await testDatabase('synccommit_test_browser');
const fixtureEmails=['employee@browser.test','new@browser.test','recruiter@browser.test','newrecruiter@browser.test'];
const [collisions]=await db.query('SELECT id FROM users WHERE email IN (?,?,?,?)',fixtureEmails);
if(collisions.length&&process.env.VERIFY_EXISTING_DB==='employee_profile'){await db.end();throw new Error('Existing account conflicts with browser fixture names; no account was changed.');}
const hash=await hashPassword('BrowserPassword123!');
const summary={displayName:'Browser Professional',headline:'Software Engineer',location:'Bengaluru',yearsExperience:'5',noticePeriod:'30 days',jobSearchStatus:'Open to opportunities',experienceSummary:'Building reliable professional software.',keyTechnologies:'React, Node.js',projectsDelivered:'4',domainExperience:'HR technology',highestQualification:'B.E. Computer Science',currentSalary:'Private salary',expectedSalary:'Private expectation',bio:'I enjoy building thoughtful products and solving practical engineering problems.'};
for(const [email,role] of [['employee@browser.test','employee'],['new@browser.test','employee'],['recruiter@browser.test','recruiter'],['newrecruiter@browser.test','recruiter']]){
 await db.query('INSERT INTO users(email,full_name,password_hash,role,email_verified) VALUES(?,?,?,?,TRUE) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash)',[email,'Browser Professional',hash,role]);const [rows]=await db.query('SELECT id FROM users WHERE email=?',[email]);const id=rows[0].id;
 if(role==='employee'){await db.query('INSERT IGNORE INTO profiles(slug,display_name) VALUES(?,?)',[`browser-${id}`,'Browser Professional']);const [p]=await db.query('SELECT id FROM profiles WHERE slug=?',[`browser-${id}`]);await db.query('INSERT INTO employee_accounts(user_id,profile_id,summary,onboarding_complete,discoverable,consent_at) VALUES(?,?,?,?,TRUE,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE summary=VALUES(summary),onboarding_complete=VALUES(onboarding_complete)',[id,p[0].id,JSON.stringify(summary),email.startsWith('new')?0:1]);}
 else if(email==='newrecruiter@browser.test')await db.query("INSERT INTO organizations(user_id,description) VALUES(?,'')",[id]);
 else await db.query("INSERT INTO organizations(user_id,name,industry,location,size,website,description,status) VALUES(?,'Browser Technologies','IT Services','Bengaluru','1–10','https://example.com','A test company for browser verification.','approved') ON DUPLICATE KEY UPDATE status='approved'",[id]);
}
const app=createApp(db);const server=createServer((req,res)=>{if(req.url==='/__test_shutdown'&&req.method==='POST'){res.end('bye');setTimeout(stop,100);return;}app(req,res);}).listen(4011,'127.0.0.1',()=>console.log('Test preview http://127.0.0.1:4011'));
const stop=()=>{server.closeAllConnections();server.close(async()=>{await db.end();process.exit(0);});};process.on('SIGTERM',stop);process.on('SIGINT',stop);

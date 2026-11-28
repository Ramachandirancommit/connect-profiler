import {describe,it,expect,beforeAll,afterAll} from 'vitest';
import request from 'supertest';
import {randomBytes} from 'node:crypto';
import {createApp} from '../server/src/app.js';
import {eraseRequestedEmployee} from '../server/src/erase.js';
import {hashPassword} from '../server/src/security.js';
import {businessSchema,openingSchema} from '../server/src/business.js';
import {rollbackDatabase} from './rollback-database.mjs';
import {testDatabase} from './database.mjs';
const suffix=randomBytes(6).toString('hex');
const company={name:'Fixture Business '+suffix,industry:'Software',location:'Chennai',size:'11-50',website:'https://example.test',description:'Software engineering and paid project delivery services.'};
const business={...businessSchema.parse({}),kind:'company_employee',purpose:'both',technologies:'React, Python',services:'Application development',domains:'Healthcare',contactEmail:'hiring@example.test'};
const job={title:'React Engineer '+suffix,location:'Remote',skills:'React',description:'Develop accessible business applications and reliable interfaces.',status:'published'};
const details={...openingSchema.parse({}),salary:'INR 18-24 LPA',employmentType:'Contract',workMode:'Remote',experience:'3-5 years',requirements:'React and API integration experience'};
let db,app,employee,other,employeeId,businessId,openingId;
const write=(actor,path,method,body)=>actor[method](path).set('x-csrf-token',actor.csrf).send(body);
beforeAll(async()=>{
 process.env.NODE_ENV='test';db=process.env.VERIFY_EXISTING_DB==='employee_profile'?await rollbackDatabase({allowExisting:true}):await testDatabase('synccommit_test_business');app=createApp(db);
 const hash=await hashPassword('BusinessFixturePassword123!');
 async function account(identity,role){
  const email=`business-${identity}-${suffix}@example.test`;
  const [result]=await db.query('INSERT INTO users(email,full_name,password_hash,role,email_verified) VALUES(?,?,?,?,TRUE)',[email,'Business Fixture',hash,role]);
  if(role==='employee'){const [profile]=await db.query('INSERT INTO profiles(slug,display_name) VALUES(?,?)',[`business-fixture-${suffix}`,'Business Fixture']);await db.query('INSERT INTO employee_accounts(user_id,profile_id,summary,onboarding_complete) VALUES(?,?,?,TRUE)',[result.insertId,profile.insertId,JSON.stringify({displayName:'Business Fixture'})]);}
  const agent=request.agent(app);expect((await agent.post('/api/auth/login').send({email,password:'BusinessFixturePassword123!'})).status).toBe(200);
  const me=await agent.get('/api/auth/me');agent.csrf=me.body.user.csrf;agent.userId=result.insertId;return agent;
 }
 employee=await account('employee','employee');employeeId=employee.userId;other=await account('vendor','recruiter');
});
afterAll(async()=>{await db?.end();});
describe.sequential('business pages and opportunities',()=>{
 it('requires authentication and keeps personal and business privileges separate',async()=>{expect((await request(app).get('/api/business/me')).status).toBe(401);expect((await employee.put('/api/business/me').send({company,business})).status).toBe(403);expect((await employee.get('/api/recruiter/candidates')).status).toBe(403);});
 it('creates company + employee details without replacing the employee account',async()=>{const saved=await write(employee,'/api/business/me','put',{company,business});expect(saved.status).toBe(200);businessId=saved.body.id;expect((await employee.get('/api/auth/me')).body.user.role).toBe('employee');expect((await employee.get('/api/employee/me')).status).toBe(200);const read=await employee.get('/api/business/me');expect(read.body.business.kind).toBe('company_employee');expect(read.body.company.name).toBe(company.name);});
 it('allows owner previews but hides private pages from other accounts and visitors',async()=>{expect((await employee.get(`/api/businesses/${businessId}?preview=1`)).status).toBe(200);expect((await other.get(`/api/businesses/${businessId}?preview=1`)).status).toBe(404);expect((await request(app).get(`/api/businesses/${businessId}`)).status).toBe(404);});
 it('saves salary and paid project metadata with owned openings',async()=>{const saved=await write(employee,'/api/business/jobs','post',{job,details});expect(saved.status).toBe(200);openingId=saved.body.id;const draft=await write(employee,'/api/business/jobs','post',{job:{...job,title:'Private draft '+suffix,status:'draft'},details});expect(draft.status).toBe(200);const read=await employee.get('/api/business/me');expect(read.body.jobs).toHaveLength(2);expect(read.body.jobs.find(row=>row.id===openingId).details.salary).toBe(details.salary);});
 it('supports vendor accounts and blocks editing another business opening',async()=>{expect((await write(other,'/api/business/me','put',{company:{...company,name:'Vendor Fixture '+suffix},business:{...business,kind:'vendor'}})).status).toBe(200);expect((await write(other,`/api/business/jobs/${openingId}`,'patch',{job,details})).status).toBe(404);});
 it('requires approval even when the owner selects public visibility',async()=>{expect((await write(employee,'/api/business/me','put',{company,business:{...business,visibility:'public'},submit:true})).status).toBe(200);expect((await request(app).get(`/api/businesses/${businessId}`)).status).toBe(404);const feed=await employee.get('/api/employee/jobs');expect(feed.body.jobs.some(row=>row.id===openingId)).toBe(false);});
 it('publishes company, salary and role details while keeping draft jobs and review notes private',async()=>{
  await db.query("UPDATE organizations SET status='approved',review_note='INTERNAL REVIEW NOTE' WHERE id=? AND user_id=?",[businessId,employeeId]);
  const publicView=await request(app).get(`/api/businesses/${businessId}`);expect(publicView.status).toBe(200);expect(publicView.body.jobs).toHaveLength(1);expect(publicView.body.jobs[0].details.salary).toBe(details.salary);expect(JSON.stringify(publicView.body)).not.toContain('INTERNAL REVIEW NOTE');expect(publicView.headers['cache-control']).toBe('no-store');
  const results=await request(app).get('/api/businesses?q='+encodeURIComponent(job.title));expect(results.body.businesses.some(row=>row.company.id===businessId)).toBe(true);
  expect((await employee.get('/api/employee/jobs')).body.jobs.some(row=>row.id===openingId)).toBe(true);
 });
 it('supports both workspaces in combined accounts with separate onboarding',async()=>{
  const me=(await employee.get('/api/auth/me')).body;expect(me.hasBusinessAccount).toBe(true);expect(me.hasEmployeeProfile).toBe(true);
  expect((await employee.get('/api/recruiter/company')).body.company.id).toBe(businessId);
  expect((await employee.get('/api/recruiter/jobs')).status).toBe(200);
  expect((await write(other,'/api/business/me','put',{company:{...company,name:'Combined Fixture '+suffix},business:{...business,kind:'company_employee'}})).status).toBe(200);
  const combined=(await other.get('/api/auth/me')).body;expect(combined.hasEmployeeProfile).toBe(true);expect(combined.employeeOnboardingComplete).toBe(false);
  const personal=(await other.get('/api/employee/me'));expect(personal.status).toBe(200);expect(personal.body.profile.id).not.toBe((await employee.get('/api/employee/me')).body.profile.id);
 });
 it('requires another review when an approved business profile changes',async()=>{
  expect((await write(employee,'/api/business/me','put',{company:{...company,description:company.description+' Updated.'},business:{...business,visibility:'public'}})).status).toBe(200);
  expect((await employee.get('/api/business/me')).body.company.status).toBe('pending');expect((await request(app).get(`/api/businesses/${businessId}`)).status).toBe(404);
  await db.query("UPDATE organizations SET status='approved' WHERE id=? AND user_id=?",[businessId,employeeId]);
 });
 it('erases only the requested combined fixture account and its owned business',async()=>{
  const created=await write(other,'/api/business/jobs','post',{job:{...job,title:'Vendor project '+suffix},details:{...details,engagement:'vendor_project',employmentType:'Vendor project'}});expect(created.status).toBe(200);
  const otherBusiness=(await other.get('/api/business/me')).body.company.id;
  expect((await write(other,'/api/employee/deletion-request','post',{})).status).toBe(200);
  expect(await eraseRequestedEmployee(db,other.userId,employeeId)).toBe(true);
  expect((await db.query('SELECT id FROM organizations WHERE id=?',[otherBusiness]))[0]).toHaveLength(0);
  expect((await db.query('SELECT job_id FROM business_job_details WHERE job_id=?',[created.body.id]))[0]).toHaveLength(0);
  expect((await employee.get('/api/business/me')).body.company.id).toBe(businessId);
 });
 it('archives openings and immediately removes an unpublished business from employee discovery',async()=>{expect((await write(employee,`/api/business/jobs/${openingId}`,'patch',{job:{...job,status:'archived'},details})).status).toBe(200);expect((await request(app).get(`/api/businesses/${businessId}`)).body.jobs).toHaveLength(0);expect((await write(employee,'/api/business/unpublish','post',{})).status).toBe(200);expect((await request(app).get(`/api/businesses/${businessId}`)).status).toBe(404);expect((await request(app).get('/api/businesses?q='+encodeURIComponent(company.name))).body.businesses).toHaveLength(0);});
});

import {z} from 'zod';
import {token} from './security.js';
import {companySchema,jobSchema} from './validation.js';
const route=handler=>(req,res,next)=>Promise.resolve(handler(req,res)).catch(next);
const text=(max=5000)=>z.string().trim().max(max).default('');
const web=z.union([z.literal(''),z.string().url().max(500).refine(value=>/^https?:\/\//i.test(value))]).default('');
export const businessSchema=z.object({kind:z.enum(['company','recruiter','vendor','company_employee']).default('company'),purpose:z.enum(['hiring','vendors','both']).default('hiring'),tagline:text(255),technologies:text(4000),services:text(),domains:text(1000),contactEmail:z.union([z.literal(''),z.string().email().max(254)]).default(''),phone:text(40),visibility:z.enum(['private','public']).default('private')}).strict();
export const openingSchema=z.object({engagement:z.enum(['job','vendor_project']).default('job'),salary:text(150),employmentType:z.enum(['Full time','Part time','Contract','Freelance','Internship','Vendor project']).default('Full time'),workMode:z.enum(['Onsite','Hybrid','Remote']).default('Onsite'),experience:text(100),openings:z.number().int().min(1).max(10000).default(1),requirements:text(),applicationUrl:web,applicationEmail:z.union([z.literal(''),z.string().email().max(254)]).default('')}).strict();
const parse=value=>typeof value==='string'?JSON.parse(value):value;
const visible="o.status='approved' AND JSON_UNQUOTE(JSON_EXTRACT(b.details,'$.visibility'))='public' AND NOT EXISTS (SELECT 1 FROM deletion_requests d WHERE d.user_id=o.user_id AND d.status='pending')";
const shapeCompany=(row,owner=false)=>({id:row.id,name:row.name,industry:row.industry,location:row.location,size:row.size,website:row.website,description:row.description,status:row.status,review_note:owner?row.review_note||'':''});
export function registerBusiness(app,db,{requireRole,audit}){
 const owner=async req=>{const [rows]=await db.query('SELECT * FROM organizations WHERE user_id=?',[req.user.id]);return rows[0];};
 const pending=async req=>{const [rows]=await db.query("SELECT user_id FROM deletion_requests WHERE user_id=? AND status='pending'",[req.user.id]);return rows.length>0;};
 const jobs=async(orgId,preview=false)=>{
  const [rows]=await db.query(`SELECT j.id,j.title,j.location,j.skills,j.description,j.status,d.details FROM jobs j LEFT JOIN business_job_details d ON d.job_id=j.id WHERE j.organization_id=? ${preview?'':"AND j.status='published'"} ORDER BY j.id DESC LIMIT 100`,[orgId]);
  return rows.map(row=>({...row,details:openingSchema.parse(row.details?parse(row.details):{})}));
 };
 app.get('/api/business/me',requireRole('employee','recruiter'),route(async(req,res)=>{
  const org=await owner(req);if(!org)return res.json({company:null,business:businessSchema.parse({}),jobs:[]});
  const [rows]=await db.query('SELECT details FROM business_profiles WHERE organization_id=?',[org.id]);
  res.set('Cache-Control','no-store').json({company:shapeCompany(org,true),business:businessSchema.parse(rows[0]?parse(rows[0].details):{}),jobs:await jobs(org.id,true)});
 }));
 app.put('/api/business/me',requireRole('employee','recruiter'),route(async(req,res)=>{
  if(await pending(req))return res.status(400).json({error:'Business changes are disabled while deletion is pending.'});
  const input=z.object({company:companySchema,business:businessSchema,submit:z.boolean().default(false)}).strict().parse(req.body);
  if(input.submit&&['name','industry','location','website','description'].some(key=>!input.company[key]))return res.status(400).json({error:'Complete company name, industry, location, website and description before submitting.'});
  const c=await db.getConnection();let orgId;
  try{
   await c.beginTransaction();const [existing]=await c.query('SELECT id,status FROM organizations WHERE user_id=? FOR UPDATE',[req.user.id]);
   const d=input.company,status=input.submit||existing[0]?.status==='approved'?'pending':existing[0]?.status||'draft';
   if(existing[0]){orgId=existing[0].id;await c.query('UPDATE organizations SET name=?,industry=?,location=?,size=?,website=?,description=?,status=? WHERE id=?',[d.name,d.industry,d.location,d.size,d.website,d.description,status,orgId]);}
   else{const [result]=await c.query('INSERT INTO organizations(user_id,name,industry,location,size,website,description,status) VALUES(?,?,?,?,?,?,?,?)',[req.user.id,d.name,d.industry,d.location,d.size,d.website,d.description,status]);orgId=result.insertId;}
   if(input.business.kind==='company_employee'){
    const [accounts]=await c.query('SELECT user_id FROM employee_accounts WHERE user_id=?',[req.user.id]);
    if(!accounts.length){const [profile]=await c.query('INSERT INTO profiles(slug,display_name,headline) VALUES(?,?,?)',[`employee-${req.user.id}-${token().slice(0,12)}`,req.user.fullName,'']);await c.query('INSERT INTO employee_accounts(user_id,profile_id,summary) VALUES(?,?,?)',[req.user.id,profile.insertId,JSON.stringify({displayName:req.user.fullName})]);}
   }
   await c.query('INSERT INTO business_profiles(organization_id,details) VALUES(?,?) ON DUPLICATE KEY UPDATE details=VALUES(details)',[orgId,JSON.stringify(input.business)]);await c.commit();
  }catch(error){await c.rollback();if(error.code==='ER_DUP_ENTRY')return res.status(409).json({error:'Business was created in another tab. Reload and try again.'});throw error;}finally{c.release();}
  await audit(req.user.id,'business_saved',orgId);res.json({success:true,id:orgId,path:`/business/${orgId}`});
 }));
 app.post('/api/business/unpublish',requireRole('employee','recruiter'),route(async(req,res)=>{
  const org=await owner(req);if(!org)return res.status(404).json({error:'Create your business first.'});
  await db.query("UPDATE business_profiles SET details=JSON_SET(details,'$.visibility','private') WHERE organization_id=?",[org.id]);await audit(req.user.id,'business_unpublished',org.id);res.json({success:true});
 }));
 const saveJob=async(req,res)=>{
  if(await pending(req))return res.status(400).json({error:'Business changes are disabled while deletion is pending.'});
  const org=await owner(req);if(!org)return res.status(400).json({error:'Save your business profile first.'});
  const {job,details}=z.object({job:jobSchema,details:openingSchema}).strict().parse(req.body);
  const c=await db.getConnection();let jobId;
  try{
   await c.beginTransaction();
   if(req.params.id){jobId=z.coerce.number().int().positive().parse(req.params.id);const [owned]=await c.query('SELECT id FROM jobs WHERE id=? AND organization_id=? FOR UPDATE',[jobId,org.id]);if(!owned.length){await c.rollback();return res.status(404).json({error:'Opening not found.'});}await c.query('UPDATE jobs SET title=?,location=?,skills=?,description=?,status=? WHERE id=? AND organization_id=?',[job.title,job.location,job.skills,job.description,job.status,jobId,org.id]);}
   else{const [result]=await c.query('INSERT INTO jobs(organization_id,title,location,skills,description,status) VALUES(?,?,?,?,?,?)',[org.id,job.title,job.location,job.skills,job.description,job.status]);jobId=result.insertId;}
   await c.query('INSERT INTO business_job_details(job_id,details) VALUES(?,?) ON DUPLICATE KEY UPDATE details=VALUES(details)',[jobId,JSON.stringify(details)]);await c.commit();
  }catch(error){await c.rollback();throw error;}finally{c.release();}
  await audit(req.user.id,'business_opening_saved',jobId);res.json({success:true,id:jobId});
 };
 app.post('/api/business/jobs',requireRole('employee','recruiter'),route(saveJob));
 app.patch('/api/business/jobs/:id',requireRole('employee','recruiter'),route(saveJob));
 app.get('/api/businesses',route(async(req,res)=>{
  const search=z.string().max(150).default('').parse(req.query.q).toLowerCase();
  const kind=z.enum(['all','company','recruiter','vendor','company_employee']).default('all').parse(req.query.kind);
  const page=z.coerce.number().int().min(1).max(1000).default(1).parse(req.query.page);
  const [rows]=await db.query(`SELECT o.id,o.name,o.industry,o.location,o.size,o.website,o.description,o.status,b.details,(SELECT COUNT(*) FROM jobs j WHERE j.organization_id=o.id AND j.status='published') AS openings FROM organizations o JOIN business_profiles b ON b.organization_id=o.id WHERE ${visible} AND (?='all' OR JSON_UNQUOTE(JSON_EXTRACT(b.details,'$.kind'))=?) AND (LOWER(o.name) LIKE ? OR LOWER(o.industry) LIKE ? OR LOWER(o.location) LIKE ? OR LOWER(CAST(b.details AS CHAR)) LIKE ? OR EXISTS (SELECT 1 FROM jobs j WHERE j.organization_id=o.id AND j.status='published' AND (LOWER(j.title) LIKE ? OR LOWER(j.skills) LIKE ?))) ORDER BY o.id DESC LIMIT 30 OFFSET ?`,[kind,kind,...Array(6).fill('%'+search+'%'),(page-1)*30]);
  res.set('Cache-Control','no-store').json({businesses:rows.map(row=>({company:shapeCompany(row),business:businessSchema.parse(parse(row.details)),openings:Number(row.openings)})),page});
 }));
 app.get('/api/businesses/:id',route(async(req,res)=>{
  const orgId=z.coerce.number().int().positive().parse(req.params.id);
  const preview=req.query.preview==='1';
  const [rows]=await db.query(`SELECT o.*,b.details FROM organizations o JOIN business_profiles b ON b.organization_id=o.id WHERE o.id=? AND (${visible} ${preview&&req.user?'OR o.user_id=?':''})`,preview&&req.user?[orgId,req.user.id]:[orgId]);
  if(!rows[0])return res.status(404).json({error:'This business page is not published or is unavailable.'});
  const row=rows[0],isOwner=preview&&req.user?.id===row.user_id;
  res.set('Cache-Control','no-store').json({company:shapeCompany(row),business:businessSchema.parse(parse(row.details)),jobs:await jobs(orgId,isOwner),preview:Boolean(isOwner)});
 }));
}

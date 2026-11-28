import { readFile } from 'node:fs/promises';
import {sendResumePdf} from './resume-pdf.js';
import { z } from 'zod';
import { SECTIONS, sanitizeSection } from './sections.js';
import { publicCandidate } from './validation.js';

const route=handler=>(req,res,next)=>Promise.resolve(handler(req,res)).catch(next);
const emailSchema=z.string().trim().email().max(254).transform(email=>email.toLowerCase());

// Explicitly select professional fields; never serialize the owner's full account.
export function sharedProfile(data){
 const sections=SECTIONS.map(section=>({...section,fields:section.fields.filter(field=>!(section.key==='preferences'&&field.key==='salary'))}));
 const content=Object.fromEntries(sections.map(section=>{
  const clean=sanitizeSection(section.key,data.content[section.key]);
  return [section.key,Object.fromEntries(section.fields.map(field=>[field.key,clean?.[field.key]??(field.type==='list'?[]:'')]))];
 }));
 const {id,...summary}=publicCandidate({summary:data.summary});
 const sharePath=data.profile?.slug?`/shared-profile/${data.profile.slug}`:null;
 const shareUrl=sharePath?new URL(sharePath,process.env.APP_URL||'http://localhost:5173').href:null;
 return {summary,sections,content,sharePath,shareUrl};
}

export function registerProfileSharing(app,db,{requireRole,profileData,audit}){
 app.get('/api/employee/resume.pdf',route(async(req,res)=>sendResumePdf(req,res,sharedProfile(await profileData(req)))));
 app.get('/api/employee/profile/resume-draft',route(async(req,res)=>{
  if(process.env.NODE_ENV==='production')return res.status(404).json({error:'Unavailable.'});
  let draft;
  try{draft=JSON.parse(await readFile(new URL('../../.tmp/resume-entry-data.json',import.meta.url),'utf8'));}
  catch{return res.status(404).json({error:'No supplied resume is available.'});}
  if(draft.accountEmail!==req.user.email.toLowerCase())return res.status(403).json({error:'This resume belongs to a different employee account.'});
  res.set('Cache-Control','no-store').json(draft);
 }));
 app.get('/api/employee/profile/access',route(async(req,res)=>{
  const data=await profileData(req);
  const [grants]=await db.query('SELECT viewer_email AS email,created_at AS createdAt FROM profile_access WHERE owner_id=? ORDER BY created_at DESC',[req.user.id]);
  res.set('Cache-Control','no-store').json({path:`/shared-profile/${data.profile.slug}`,visibility:data.profile.visibility,grants});
 }));
 app.patch('/api/employee/profile/access',route(async(req,res)=>{
  const {visibility}=z.object({visibility:z.enum(['private','public'])}).strict().parse(req.body);
  if(visibility==='public'){
   const [pending]=await db.query("SELECT user_id FROM deletion_requests WHERE user_id=? AND status='pending'",[req.user.id]);
   if(pending.length)return res.status(400).json({error:'Sharing is disabled while account deletion is pending.'});
  }
  await db.query('UPDATE profiles p JOIN employee_accounts e ON e.profile_id=p.id SET p.visibility=? WHERE e.user_id=?',[visibility,req.user.id]);
  await audit(req.user.id,'profile_visibility_updated',visibility);
  res.json({success:true,visibility});
 }));
 app.post('/api/employee/profile/access',route(async(req,res)=>{
  const {email}=z.object({email:emailSchema}).strict().parse(req.body);
  if(email===req.user.email.toLowerCase())return res.status(400).json({error:'You already have owner access.'});
  const [pending]=await db.query("SELECT user_id FROM deletion_requests WHERE user_id=? AND status='pending'",[req.user.id]);
  if(pending.length)return res.status(400).json({error:'Sharing is disabled while account deletion is pending.'});
  await db.query('INSERT IGNORE INTO profile_access(owner_id,viewer_email) VALUES(?,?)',[req.user.id,email]);
  await audit(req.user.id,'profile_access_granted');
  res.status(201).json({success:true});
 }));
 app.delete('/api/employee/profile/access',route(async(req,res)=>{
  const {email}=z.object({email:emailSchema}).strict().parse(req.body);
  await db.query('DELETE FROM profile_access WHERE owner_id=? AND viewer_email=?',[req.user.id,email]);
  await audit(req.user.id,'profile_access_revoked');
  res.json({success:true});
 }));
 app.get(['/api/shared-profiles/:slug','/api/shared-profiles/:slug/resume.pdf'],route(async(req,res)=>{
  res.set('Cache-Control','no-store');
  const slug=z.string().min(1).max(255).parse(req.params.slug);
  const [owners]=await db.query('SELECT e.user_id,p.visibility FROM employee_accounts e JOIN profiles p ON p.id=e.profile_id WHERE p.slug=?',[slug]);
  const owner=owners[0];
  if(!owner)return res.status(403).json({error:'Profile unavailable or access has not been granted.'});
  const [pending]=await db.query("SELECT user_id FROM deletion_requests WHERE user_id=? AND status='pending'",[owner.user_id]);
  if(pending.length)return res.status(403).json({error:'Profile unavailable or access has not been granted.'});
  if(owner.visibility!=='public'){
   if(!req.user)return res.status(401).json({error:'Sign in to view this restricted profile.'});
   if(!req.user.emailVerified)return res.status(403).json({error:'Verify your email before viewing a shared profile.'});
  }
  if(owner.visibility!=='public'&&owner.user_id!==req.user.id){
   const [grants]=await db.query('SELECT owner_id FROM profile_access WHERE owner_id=? AND viewer_email=?',[owner.user_id,req.user.email.toLowerCase()]);
   if(!grants.length)return res.status(403).json({error:'Profile unavailable or access has not been granted. Ask the owner to grant access to your sign-in email.'});
  }
  const data=sharedProfile(await profileData(req,owner.user_id));
  if(req.path.endsWith('/resume.pdf'))return sendResumePdf(req,res,data);
  res.json(data);
 }));
}

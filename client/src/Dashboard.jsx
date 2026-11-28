import React from 'react';
import { ArrowUpRight, BriefcaseBusiness, FolderKanban, Code2, ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { Chip } from '@mui/material';
export default function Dashboard({data,sections,active,onNavigate,onPreview}){
 if(active!=='overview')return null;
 const jobs=data.experience?.jobs||[],projects=data.projects?.projects||[],skills=data.technical?.skills||[];
 const essentials=['personal','summary','experience','technical','projects','contact'];
 return <div className="career-dashboard">
  <div className="metric-grid">{[[BriefcaseBusiness,data.overview?.yearsExperience||'0','Years of experience'],[FolderKanban,projects.length,'Featured projects'],[Code2,skills.length,'Technical skills']].map(([Icon,value,label])=><div className="metric" key={label}><div className="metric-icon"><Icon size={20}/></div><div><strong>{value}<span>{label==='Years of experience'?'+':''}</span></strong><p>{label}</p></div></div>)}</div>
  <div className="overview-grid"><section className="story-card"><div className="card-kicker">THE BIG PICTURE</div><h2>Experience that tells a story.</h2><p>{data.overview?.intro||'Introduce yourself and show what makes your work stand out. Start with your strengths and the problems you love solving.'}</p><div className="skill-tags">{skills.slice(0,6).map((skill,i)=><Chip key={i} label={skill.name} size="small" variant="outlined"/>)}</div><button className="text-action" onClick={onPreview}>See your candidate profile <ArrowUpRight size={17}/></button></section>
  <section className="checklist-card"><div className="card-kicker">BUILD YOUR FIRST IMPRESSION</div><h3>A little progress, a big difference.</h3>{essentials.map(key=>{const section=sections.find(s=>s.key===key);const filled=Object.values(data[key]||{}).some(v=>Array.isArray(v)?v.some(row=>Object.values(row).some(Boolean)):Boolean(v));return <button className="checklist-row" key={key} onClick={()=>onNavigate(key)}>{filled?<CheckCircle2 size={16} className="done"/>:<Circle size={16}/>}<span>{section?.label}</span><ArrowRight size={14}/></button>})}</section></div>
  {jobs.length>0&&<section className="experience-strip"><div><span className="card-kicker">CURRENT CHAPTER</span><h3>{jobs[0].title}</h3><p>{jobs[0].company} <span> / </span> {jobs[0].start} – {jobs[0].end}</p></div><button className="btn btn-outline" onClick={()=>onNavigate('experience')}>View experience <ArrowUpRight size={16}/></button></section>}
 </div>;
}

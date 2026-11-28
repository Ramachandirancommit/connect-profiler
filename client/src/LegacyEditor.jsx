import React, { useEffect, useMemo, useState } from 'react';
import { TextField, Alert } from '@mui/material';
import { SECTIONS } from '../../server/src/sections.js';
import { demoContent } from './demo.js';
import Dashboard from './Dashboard.jsx';
import { LayoutDashboard, UserRound, FileText, Target, BriefcaseBusiness, GraduationCap, Code2, BrainCircuit, Handshake, FolderKanban, Trophy, BadgeCheck, BookOpen, Medal, Wrench, UsersRound, Network, Languages, SlidersHorizontal, Mail, Menu, Search, Plus, Trash2, Save, Eye, Pencil, Download, CheckCircle2, AlertCircle, RefreshCw, ExternalLink, X, ChevronRight, PanelLeftClose, PanelLeftOpen, Globe2, Sparkles, ShieldCheck, ClipboardCheck } from 'lucide-react';

const ICONS = {LayoutDashboard,UserRound,FileText,Target,BriefcaseBusiness,GraduationCap,Code2,BrainCircuit,Handshake,FolderKanban,Trophy,BadgeCheck,BookOpen,Medal,Wrench,UsersRound,Network,Languages,SlidersHorizontal,Mail};
const API = '/api';
const emergencySections = [];
const empty = obj => JSON.parse(JSON.stringify(obj));
function hasValue(x){return Array.isArray(x)?x.some(item=>Object.values(item).some(v=>String(v).trim())):typeof x==='string'&&x.trim()!=='';}
function countFilled(section,data){return section.fields.filter(f=>hasValue(data?.[f.key])).length;}
function downloadJSON(data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='professional-profile.json';a.click();URL.revokeObjectURL(url);}
function labelText(val){return String(val||'').replace(/\n/g,' ').trim();}
function FormField({field,value,onChange}){
 const id = `field-${field.key}`;
 return <div className={`field ${field.type==='textarea'?'field-wide':''}`}><TextField fullWidth size="small" id={id} label={field.label} value={value||''} onChange={e=>onChange(e.target.value)} placeholder={`Enter ${field.label.toLowerCase()}`} multiline={field.type==='textarea'} minRows={field.type==='textarea'?4:undefined} type={['email','url','tel'].includes(field.type)?field.type:'text'} /></div>;
}
function Repeater({field,value,onChange}){
 const rows=Array.isArray(value)?value:[];
 const blank=()=>Object.fromEntries(field.fields.map(f=>[f.key,'']));
 return <div className="repeater"><div className="repeater-heading"><div><h3>{field.label}</h3><p>Add as many entries as you need.</p></div><button className="btn btn-outline" type="button" onClick={()=>onChange([...rows,blank()])}><Plus size={16}/> Add entry</button></div>
 {rows.length===0?<div className="blank-list"><div className="blank-list-icon"><Plus size={22}/></div><b>No entries added yet</b><span>Select “Add entry” to start building this section.</span></div>:rows.map((item,index)=><div className="repeat-card" key={index}><div className="repeat-header"><div className="repeat-count">{String(index+1).padStart(2,'0')}</div><b>{labelText(item[field.fields[0].key])||`Entry ${index+1}`}</b><button className="icon-button danger" aria-label="Remove entry" title="Remove entry" onClick={()=>onChange(rows.filter((_,i)=>i!==index))}><Trash2 size={17}/></button></div><div className="fields-grid">{field.fields.map(sub=><FormField key={`${index}-${sub.key}`} field={{...sub,key:`${field.key}-${index}-${sub.key}`}} value={item[sub.key]||''} onChange={v=>onChange(rows.map((r,i)=>i===index?{...r,[sub.key]:v}:r))}/>)}</div></div>)}
 </div>;
}
function Preview({sections,content,profile,onClose}){
 const title=content.overview?.displayName || profile?.displayName || 'Your Name';
 const sub=content.overview?.headline || profile?.headline || 'Professional profile';
 return <div className="preview-shell"><div className="preview-actions no-print"><button className="btn btn-outline" onClick={onClose}><Pencil size={16}/> Back to editor</button><button className="btn btn-primary" onClick={()=>window.print()}><Download size={16}/> Print / Save PDF</button></div><article className="print-document"><div className="preview-hero"><div className="avatar large">{title.trim().slice(0,1).toUpperCase()||'P'}</div><div><div className="preview-eyebrow">PROFESSIONAL PORTFOLIO</div><h1>{title}</h1><p>{sub}</p><span>{content.overview?.location||profile?.location||''}</span></div></div>{sections.map(section=>{
 const data=content[section.key]||{};
 const populated=section.fields.filter(f=>f.key!=='salary' && hasValue(data[f.key]));
 if(populated.length===0 || (section.key==='preferences' && section.fields.every(f=>!hasValue(data[f.key])))) return null;
 return <section className="preview-section" key={section.key}><h2>{section.label}</h2>{populated.map(field=>field.type==='list'?<div key={field.key} className="preview-list">{data[field.key].filter(item=>Object.values(item).some(hasValue)).map((item,i)=><div className="preview-item" key={i}>{field.fields.filter(sub=>hasValue(item[sub.key])).map((sub,idx)=><div key={sub.key} className={idx===0?'preview-item-title':'preview-line'}>{idx!==0&&<strong>{sub.label}: </strong>}{item[sub.key]}</div>)}</div>)}</div>:<div className="preview-field" key={field.key}><strong>{field.label}</strong><p>{data[field.key]}</p></div>)}</section>;
 })}<footer className="preview-footer">Information shared by the profile owner. Verify employment and qualifications independently.</footer></article></div>;
}
export default function App(){
 const [sections,setSections]=useState(emergencySections);
 const [demo,setDemo]=useState(false);
 const [savedData,setSavedData]=useState({});
 const [profile,setProfile]=useState(null);
 const [data,setData]=useState({});
 const [active,setActive]=useState('overview');
 const [search,setSearch]=useState('');
 const [mobileOpen,setMobileOpen]=useState(false);
 const [collapsed,setCollapsed]=useState(false);
 const [preview,setPreview]=useState(false);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [dirty,setDirty]=useState({});
 const [notice,setNotice]=useState(null);
 const [serverError,setServerError]=useState('');
 const [lastSaved,setLastSaved]=useState('');
 async function load(){setLoading(true);setServerError('');try{
  const [schemaResponse,profileResponse]=await Promise.all([fetch(`${API}/sections`),fetch(`${API}/profile`)]);
  if(!schemaResponse.ok||!profileResponse.ok)throw new Error('The API could not load the profile.');
  const schema=await schemaResponse.json(),result=await profileResponse.json();
  setSections(schema.sections);setProfile(result.profile);setData(result.content);setSavedData(empty(result.content));setDirty({});
 }catch(err){setServerError(`${err.message} Start MySQL and Node.js API, then try again.`);}finally{setLoading(false);}}
 function startDemo(){
  let content=demoContent;
  try {const stored=JSON.parse(localStorage.getItem('profile-studio-demo'));if(stored && typeof stored==='object')content={...demoContent,...stored};}catch{}
  setSections(SECTIONS);setData(empty(content));setSavedData(empty(content));setProfile({displayName:content.overview.displayName,headline:content.overview.headline,location:content.overview.location});setDemo(true);setServerError('');setLoading(false);setDirty({});
 }
 useEffect(()=>{load();},[]);
 useEffect(()=>{const handler=e=>{if(Object.values(dirty).some(Boolean)){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler);},[dirty]);
 const current=sections.find(x=>x.key===active)||sections[0];
 const currentData=data[current?.key]||{};
 const selectedIndex=sections.findIndex(x=>x.key===active);
 const filtered=sections.filter(x=>x.label.toLowerCase().includes(search.toLowerCase()));
 const complete=useMemo(()=>sections.filter(section=>countFilled(section,data[section.key])>0).length,[sections,data]);
 const completion=useMemo(()=>{const fields=sections.flatMap(section=>section.fields.map(field=>hasValue(data[section.key]?.[field.key])));return fields.length?Math.round(fields.filter(Boolean).length/fields.length*100):0;},[sections,data]);
 const setField=(key,value)=>{setData(prev=>({...prev,[active]:{...prev[active],[key]:value}}));setDirty(prev=>({...prev,[active]:true}));setNotice(null);};
 const openSection=key=>{setActive(key);setMobileOpen(false);setPreview(false);setNotice(null);};
 async function save(){if(!current||saving)return;setSaving(true);setNotice(null);try{
  if(demo){localStorage.setItem('profile-studio-demo',JSON.stringify({...savedData,[active]:currentData}));setSavedData(prev=>({...prev,[active]:empty(currentData)}));setDirty(prev=>({...prev,[active]:false}));setNotice({kind:'success',text:'Saved to this browser (demo mode)'});setLastSaved(new Date().toLocaleTimeString());return true;}
  const response=await fetch(`${API}/profile/${active}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(currentData)});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not save changes');
  setSavedData(prev=>({...prev,[active]:empty(result.content)}));setData(prev=>({...prev,[active]:result.content}));setDirty(prev=>({...prev,[active]:false}));setNotice({kind:'success',text:`${current.label} saved successfully`});setLastSaved(new Date().toLocaleTimeString());
  if(active==='overview')setProfile(p=>({...p,displayName:result.content.displayName,headline:result.content.headline,location:result.content.location}));
 return true;
 }catch(err){setNotice({kind:'error',text:err.message});return false;}finally{setSaving(false);}}
 const saveAndGoNext=async()=>{if(dirty[active] && !(await save()))return;if(selectedIndex<sections.length-1)openSection(sections[selectedIndex+1].key);};
 if(loading)return <div className="loading-page"><div className="loading-mark"><Sparkles size={24}/></div><h2>Loading Profile Studio</h2><p>Connecting to your profile database...</p></div>;
 if(serverError)return <div className="loading-page"><div className="error-mark"><AlertCircle size={30}/></div><h2>Connection needed</h2><p>{serverError}</p><button className="btn btn-primary" onClick={load}><RefreshCw size={16}/> Retry connection</button><button className="btn btn-outline" onClick={startDemo}>Explore demo profile</button><div className="error-hint">Make sure your MySQL database and backend are running. See README.md for setup instructions. Demo changes stay in this browser.</div></div>;
 return <div className={`app ${collapsed?'collapsed':''}`}>
 <div className={`scrim ${mobileOpen?'visible':''}`} onClick={()=>setMobileOpen(false)}></div>
 <aside className={`sidebar ${mobileOpen?'open':''}`}><div className="sidebar-top"><div className="brand-logo"><Sparkles size={21}/></div><div className="brand-name"><strong>Profile<span>Studio</span></strong><small>Professional portfolio</small></div><button className="icon-button sidebar-mobile-close" onClick={()=>setMobileOpen(false)}><X size={20}/></button></div>
 <div className="sidebar-search"><Search size={17}/><input aria-label="Search sections" placeholder="Find a section..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
 <div className="sidebar-caption">PROFILE SECTIONS <span>{sections.length}</span></div><nav className="nav-items" aria-label="Profile sections">{filtered.map((item)=>{const Icon=ICONS[item.icon]||FileText;const filled=countFilled(item,data[item.key]);return <button key={item.key} title={item.label} className={`nav-link ${active===item.key&&!preview?'selected':''}`} onClick={()=>openSection(item.key)}><Icon size={18} strokeWidth={1.9}/><span>{item.label}</span>{filled>0&&<span className="nav-check"><CheckCircle2 size={14}/></span>}</button>})}{filtered.length===0&&<p className="no-search">No matching sections</p>}</nav>
 <div className="sidebar-bottom"><div className="sidebar-info"><ShieldCheck size={17}/><span>Local workspace<br/><small>Private until you deploy</small></span></div><button className="collapse-button" onClick={()=>setCollapsed(c=>!c)} title="Collapse sidebar">{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}<span>Collapse sidebar</span></button></div>
 </aside>
 <main className="main"><header className="topbar"><div className="topbar-left"><button className="icon-button hamburger" onClick={()=>setMobileOpen(true)} aria-label="Open menu"><Menu size={22}/></button><span className="breadcrumbs">Workspace <ChevronRight size={15}/> <b>{preview?'Profile Preview':current?.label}</b></span></div><div className="top-actions"><span className="api-live"><span></span> {demo?'Browser demo':'API connected'}</span><button className="btn btn-outline top-export" onClick={()=>downloadJSON({profile,content:data})}><Download size={16}/> Export data</button><button className={`btn ${preview?'btn-outline':'btn-primary'}`} onClick={()=>setPreview(v=>!v)}>{preview?<Pencil size={16}/>:<Eye size={16}/>} {preview?'Edit profile':'Preview profile'}</button></div></header>
 {preview?<Preview sections={sections} content={data} profile={profile} onClose={()=>setPreview(false)}/>:<div className="page">{demo&&<Alert severity="info" sx={{mb:3}}>Demo workspace ? Sample candidate data. Saves stay in this browser.</Alert>}<div className="page-intro"><div className="eyebrow"><span className="eyebrow-dot"></span> YOUR CAREER, BEAUTIFULLY PRESENTED</div><h1>Your next chapter starts here.</h1><p>Turn your experience into a professional story that opens doors.</p></div>
 <div className="dashboard-row"><div className="identity-card"><div className="avatar">{(data.overview?.displayName||profile?.displayName||'Y').slice(0,1).toUpperCase()}</div><div className="identity-text"><div className="tiny-label">YOUR PROFILE</div><h2>{data.overview?.displayName||profile?.displayName||'Your Name'}</h2><p>{data.overview?.headline||profile?.headline||'Add your professional headline'}</p></div><div className="identity-icon"><UserRound size={20}/></div></div><div className="progress-card"><div className="progress-top"><span>Profile progress</span><strong>{completion}% <small>complete</small></strong></div><div className="progress-track"><span style={{width:`${completion}%`}}/></div><p>Complete sections to build your professional story.</p></div></div>
 <Dashboard data={data} sections={sections} active={active} onNavigate={openSection} onPreview={()=>setPreview(true)}/><div className="editor-card"><div className="editor-heading"><div className="section-icon">{current&&React.createElement(ICONS[current.icon]||FileText,{size:22})}</div><div className="editor-title"><div className="section-counter">SECTION {String(selectedIndex+1).padStart(2,'0')} OF {sections.length}</div><h2>{current?.label}</h2><p>{current?.description}</p></div>{dirty[active]?<span className="unsaved-pill">Unsaved changes</span>:<span className="saved-pill"><CheckCircle2 size={14}/> Ready to edit</span>}</div>
 <div className="editor-content">{current?.fields.map(field=>field.type==='list'?<Repeater key={field.key} field={field} value={currentData[field.key]} onChange={value=>setField(field.key,value)}/>:<FormField key={field.key} field={field} value={currentData[field.key]} onChange={value=>setField(field.key,value)}/>)}</div>
 <div className="editor-footer"><div className="save-status" role="status">{notice?<span className={notice.kind==='success'?'status-success':'status-error'}>{notice.kind==='success'?<CheckCircle2 size={16}/>:<AlertCircle size={16}/>} {notice.text}</span>:<span><ShieldCheck size={15}/> {demo?'Changes save to this browser.':'Changes save to your MySQL database.'}</span>}</div><div className="editor-buttons"><button className="btn btn-outline" disabled={!dirty[active]||saving} onClick={()=>{setData(prev=>({...prev,[active]:empty(savedData[active]||{})}));setDirty(prev=>({...prev,[active]:false}));setNotice(null);}}>Discard edits</button><button className="btn btn-outline" disabled={saving} onClick={saveAndGoNext}>Next section <ChevronRight size={16}/></button><button className="btn btn-primary" disabled={saving} onClick={save}>{saving?<RefreshCw className="spin" size={17}/>:<Save size={17}/>} {saving?'Saving...':'Save changes'}</button></div></div></div>
 <div className="tip"><div className="tip-icon"><ClipboardCheck size={20}/></div><div><b>Make your profile recruiter-friendly</b><p>Lead with measurable results, add live project links, and avoid publishing sensitive personal data or salary expectations.</p></div><button onClick={()=>setPreview(true)}>View preview <ExternalLink size={15}/></button></div>
 <footer className="footer"><span>© Profile Studio · Local full-stack demo</span><span>{lastSaved?`Last saved ${lastSaved}`:'20 editable sections · React + Express + MySQL'}</span></footer>
 </div>}</main></div>;
}

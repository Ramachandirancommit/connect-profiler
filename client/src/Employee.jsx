import React,{useEffect,useState} from 'react';



import {useNavigate,useParams} from 'react-router-dom';



import {useQuery} from '@tanstack/react-query';



import {Alert,Autocomplete,createFilterOptions,Avatar,Box,Button,Checkbox,Chip,Dialog,DialogTitle,DialogContent,FormControlLabel,MenuItem,Stack,Step,StepLabel,Stepper,Table,TableBody,TableCell,TableRow,TextField,Typography} from '@mui/material';



import {MapPin,Briefcase,Edit,Plus,Trash2,Download,ShieldCheck} from 'lucide-react';



import {api,download,queryClient} from './api';



import {BusinessManager,BusinessDirectory,JobOpportunities} from './Business';

import ResumeImport from './ResumeImport.jsx';

import AvailabilitySelect from './AvailabilitySelect';

import {profileAvailability} from './profileAvailability';

import TechnologyIcon from './TechnologyIcon';

import TechnologyPicker from './TechnologyPicker';

import {technologySearch,rankTechnologyMatches} from './technologyRegistry';

import {technicalOptions} from './technicalOptions';

import {ProfileAccess} from './Sharing';

import {downloadResume} from './resume';



import {Panel,Loading,ErrorMessage,useAuth} from './App';



import {SECTIONS,initialContent} from '../../server/src/sections';



export const summaryFields=[['displayName','Full Name'],['headline','Professional Title'],['location','Location'],['yearsExperience','Total Experience (years)'],['noticePeriod','Notice Period'],['jobSearchStatus','Availability'],['experienceSummary','Experience Summary'],['keyTechnologies','Key Technologies'],['projectsDelivered','Projects Delivered'],['domainExperience','Domain Experience'],['highestQualification','Highest Qualification'],['currentSalary','Current Salary Package'],['expectedSalary','Expected Salary'],['bio','Brief Bio']];



const blankSummary=Object.fromEntries(summaryFields.map(([key])=>[key,'']));



export function SummaryFields({value,onChange,keys}){return <div className="form-grid">{summaryFields.filter(([key])=>!keys||keys.includes(key)).map(([key,label])=>key==='jobSearchStatus'?<AvailabilitySelect key={key} value={value[key]} onChange={text=>onChange({...value,[key]:text})}/>:key==='keyTechnologies'?<TechnologyPicker key={key} value={value[key]} onChange={text=>onChange({...value,[key]:text})}/>:<TextField key={key} label={label} value={value[key]||''} onChange={e=>onChange({...value,[key]:e.target.value})} multiline={['bio','experienceSummary','keyTechnologies','projectsDelivered','domainExperience'].includes(key)} minRows={['bio','experienceSummary','keyTechnologies','projectsDelivered','domainExperience'].includes(key)?3:undefined} type={key==='yearsExperience'?'number':'text'} helperText={['currentSalary','expectedSalary'].includes(key)?'Private — excluded from recruiter discovery':['keyTechnologies','projectsDelivered','domainExperience'].includes(key)?`${(value[key]||'').length} / 4000 characters`:undefined} sx={['bio','experienceSummary','keyTechnologies','projectsDelivered','domainExperience'].includes(key)?{gridColumn:'1 / -1'}:{}}/>)}</div>;}



function Onboarding({data,refresh}){const navigate=useNavigate(),[step,setStep]=useState(data.step||0),[value,setValue]=useState({...blankSummary,...data.summary}),[discoverable,setDiscoverable]=useState(data.discoverable),[consent,setConsent]=useState(false),[error,setError]=useState(null),[saved,setSaved]=useState(false),[busy,setBusy]=useState(false);const groups=[['displayName','headline','location','yearsExperience'],['noticePeriod','jobSearchStatus','experienceSummary','keyTechnologies','projectsDelivered','domainExperience'],['highestQualification','currentSalary','expectedSalary'],['bio']];



 const save=async(complete=false,next=step)=>{setBusy(true);setError(null);try{await api(complete?'/employee/onboarding/complete':'/employee/onboarding',complete?'POST':'PATCH',{summary:value,step:next,discoverable,consent});setSaved(true);if(complete){await refresh();await queryClient.invalidateQueries({queryKey:['auth']});navigate('/employee/personal-summary');}else setStep(next);}catch(e){setError(e);}finally{setBusy(false);}};



 return <><Typography variant="h4">Let’s build your professional profile.</Typography><Typography color="text.secondary" sx={{mt:1,mb:3}}>Four simple steps. Save a draft and return whenever you’re ready.</Typography><Panel><Stepper activeStep={step} alternativeLabel sx={{mb:4}}>{['Basic Details','Career Details','Education & Compensation','Introduction'].map(s=><Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper><ErrorMessage error={error}/>{saved&&<Alert severity="success" sx={{mb:2}}>Draft saved to your account.</Alert>}<SummaryFields value={value} onChange={v=>{setValue(v);setSaved(false);}} keys={groups[step]}/>{step===3&&<Box sx={{mt:2}}><FormControlLabel control={<Checkbox checked={discoverable} onChange={e=>setDiscoverable(e.target.checked)}/>} label="Let approved recruiters discover my professional summary"/><Typography color="text.secondary">Compensation and private contact details remain private.</Typography><FormControlLabel control={<Checkbox checked={consent} onChange={e=>setConsent(e.target.checked)}/>} label="I confirm that my professional information is accurate."/></Box>}<Stack direction="row" sx={{gap:1,justifyContent:"space-between",flexWrap:"wrap",mt:4}}><Button disabled={busy} onClick={()=>save()}>Save draft</Button><Stack direction="row" sx={{gap:1}}><Button disabled={!step||busy} onClick={()=>setStep(step-1)}>Back</Button><Button variant="contained" disabled={busy} onClick={()=>save(step===3,Math.min(step+1,3))}>{step===3?'Complete profile':'Save & Continue'}</Button></Stack></Stack></Panel></>;



}



function Summary({data,refresh}){const [opportunities,setOpportunities]=useState(null),[opportunityError,setOpportunityError]=useState(null),[applicationMessage,setApplicationMessage]=useState(''),[legacy,setLegacy]=useState(false);const [importing,setImporting]=useState(false);const [editing,setEditing]=useState(false),[draft,setDraft]=useState({...blankSummary,...data.summary}),[error,setError]=useState(null),[busy,setBusy]=useState(false);const s=data.summary,content=data.content;const derived={keyTechnologies:content.technical?.skills?.map(x=>x.name).filter(Boolean).join(', '),projectsDelivered:content.projects?.projects?.length||'',highestQualification:content.education?.degrees?.[0]?.degree};const value=key=>s[key]||derived[key]||'Not provided';



 const save=async()=>{setBusy(true);try{await api('/employee/profile/summary','PATCH',{summary:draft});await refresh();setEditing(false);}catch(e){setError(e);}finally{setBusy(false);}};



 return <>{data.resumeImportAvailable&&<Button variant="outlined" sx={{mb:2}} onClick={()=>setImporting(true)}>Import supplied resume</Button>}<ResumeImport open={importing} onClose={()=>setImporting(false)} data={data} refresh={refresh}/><Stack direction="row" sx={{justifyContent:"space-between",alignItems:"center",flexWrap:'wrap',gap:1.5,mb:2}}><Typography variant="body2" color="text.secondary">Employee / Personal Summary</Typography><Button startIcon={<Edit size={16}/>} variant="outlined" onClick={()=>{setDraft({...blankSummary,...data.summary});setEditing(true);}}>Edit summary</Button><Button variant="contained" onClick={async()=>{try{setOpportunities((await api('/employee/jobs')).jobs);}catch(e){setOpportunityError(e);}}}>Job opportunities</Button></Stack><ErrorMessage error={opportunityError}/><ProfileAccess/><Panel><Stack direction="row" sx={{gap:2.5,alignItems:"center"}}><Avatar variant="rounded" sx={{width:88,height:88,bgcolor:'#e7efff',color:'primary.main',fontSize:36}}>{String(value('displayName'))[0]}</Avatar><div><Typography variant="h4" sx={{fontSize:{xs:24,md:30}}}>{value('displayName')}</Typography><Typography sx={{mt:.5,mb:1}}>{value('headline')}</Typography><Stack direction="row" sx={{gap:2,flexWrap:"wrap"}}><span className="inline-icon"><Briefcase size={16}/>{s.yearsExperience?`${s.yearsExperience} years experience`:'Experience not provided'}</span><span className="inline-icon"><MapPin size={16}/>{value('location')}</span><Chip size="small" color={data.discoverable?'success':'default'} label={data.discoverable?'Open to discovery':'Private profile'}/></Stack></div></Stack></Panel><Panel><Table aria-label="Personal Summary" className="summary-table"><TableBody>{summaryFields.slice(4,13).map(([key,label])=><TableRow key={key}><TableCell component="th" scope="row">{label}</TableCell><TableCell>{key==='keyTechnologies'&&value(key)!=='Not provided'?<Stack direction="row" sx={{gap:.7,flexWrap:"wrap"}}>{String(value(key)).split(',').filter(Boolean).map((v,i)=><Chip key={i} size="small" label={v.trim()}/>)}</Stack>:key==='jobSearchStatus'&&s[key]?<Chip size="small" color={profileAvailability(s[key]).color} label={profileAvailability(s[key]).color==='success'?'Available':profileAvailability(s[key]).color==='error'?'Not available':s[key]}/>:value(key)}</TableCell></TableRow>)}</TableBody></Table></Panel><Panel title="Brief Bio" action={<Button startIcon={<Edit size={15}/>} onClick={()=>{setDraft({...blankSummary,...data.summary});setEditing(true);}}>Edit</Button>}><Typography sx={{whiteSpace:'pre-wrap',lineHeight:1.8}}>{value('bio')}</Typography></Panel><Button sx={{mb:2}} onClick={()=>setLegacy(true)}>View / edit original Overview fields</Button><Dialog open={legacy} onClose={()=>setLegacy(false)} maxWidth="md" fullWidth><DialogTitle>Original Overview</DialogTitle><DialogContent><ModuleEditor section={SECTIONS[0]} initial={data.content.overview} onSaved={refresh}/></DialogContent></Dialog><Dialog open={opportunities!==null} onClose={()=>setOpportunities(null)} maxWidth="md" fullWidth><DialogTitle>Career Opportunities</DialogTitle><DialogContent>{applicationMessage&&<Alert sx={{mb:2}}>{applicationMessage}</Alert>}<ErrorMessage error={opportunityError}/>{opportunities?.length?opportunities.map(j=><Panel key={j.id} title={j.title}><Typography>{j.company} ? {j.location}</Typography><Typography color="text.secondary" sx={{my:1}}>{j.skills}</Typography><Typography sx={{whiteSpace:'pre-wrap',mb:2}}>{j.description}</Typography><Button variant="contained" onClick={async()=>{try{setApplicationMessage((await api('/employee/applications','POST',{jobId:j.id})).message);}catch(e){setOpportunityError(e);}}}>Apply with my professional summary</Button></Panel>):<Typography>No published opportunities yet. Check back after companies publish new roles.</Typography>}</DialogContent></Dialog><Dialog open={editing} onClose={()=>!busy&&setEditing(false)} fullWidth maxWidth="md"><DialogTitle>Edit Personal Summary</DialogTitle><DialogContent><Box sx={{pt:1}}><ErrorMessage error={error}/><SummaryFields value={draft} onChange={setDraft}/><Stack direction="row" sx={{gap:1,justifyContent:"flex-end",mt:3}}><Button onClick={()=>setEditing(false)} disabled={busy}>Cancel</Button><Button variant="contained" onClick={save} disabled={busy}>Save summary</Button></Stack></Box></DialogContent></Dialog></>;



}



const filterSuggestions=createFilterOptions({stringify:option=>typeof option==='string'?technologySearch(option):option.label,limit:100});

function Field({field,value,onChange,sectionKey}){

 const [selection,setSelection]=useState(value||''),[suggestionsOpen,setSuggestionsOpen]=useState(false),[photoError,setPhotoError]=useState('');

 const choose=option=>{const chosen=typeof option==='string'?option:option?.inputValue||'';setSelection(chosen);onChange(chosen);setSuggestionsOpen(false);};

 if(field.type==='photo')return <Box sx={{gridColumn:'1 / -1'}}><Typography fontWeight={700} sx={{mb:1}}>{field.label}</Typography>{value&&<Box component="img" src={value} alt="Profile portrait" sx={{width:96,height:96,objectFit:'cover',borderRadius:'50%',display:'block',mb:1}}/>}<Button component="label" variant="outlined">Upload profile photo<input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>{const file=event.target.files?.[0];if(!file)return;setPhotoError('');if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>220000){setPhotoError('Choose a PNG, JPEG or WebP image under 220 KB.');return;}const reader=new FileReader();reader.onload=()=>onChange(String(reader.result));reader.onerror=()=>setPhotoError('Could not read this photo.');reader.readAsDataURL(file);}}/></Button>{value&&<Button onClick={()=>onChange('')}>Remove photo</Button>}<Typography variant="caption" display="block">PNG, JPEG or WebP, up to 220 KB. Your photo appears on the shared profile.</Typography>{photoError&&<Alert severity="error">{photoError}</Alert>}</Box>;

 const options=sectionKey==='technical'?technicalOptions[field.key]:null;

 if(options)return <Autocomplete renderOption={(props,option)=>{const {key,...rest}=props;const label=typeof option==='string'?option:option.label;return <li key={key} {...rest}>{field.key==='name'&&<TechnologyIcon name={label}/>}<span style={{marginLeft:field.key==='name'?10:0}}>{label}</span></li>;}} open={suggestionsOpen} onOpen={()=>setSuggestionsOpen(true)} onClose={()=>setSuggestionsOpen(false)} onKeyDown={event=>{if(event.key!=='Enter'||event.nativeEvent.isComposing)return;event.defaultMuiPrevented=true;event.preventDefault();const active=document.getElementById(event.target.getAttribute('aria-activedescendant'));const label=active?.textContent;choose(label?(label.startsWith('Add "')?{inputValue:label.slice(5,-1)}:label):value||'');}} freeSolo autoHighlight selectOnFocus clearOnBlur={false} handleHomeEndKeys options={options} value={selection} inputValue={value||''} onInputChange={(_event,text,reason)=>{if(reason==='input'||reason==='clear')onChange(text);}} onChange={(_event,option)=>choose(option)} getOptionLabel={option=>typeof option==='string'?option:option.label} filterOptions={(items,params)=>{const matches=rankTechnologyMatches(filterSuggestions(items,params),params.inputValue);const input=params.inputValue.trim();if(input&&!items.some(item=>item.toLowerCase()===input.toLowerCase()))matches.push({inputValue:input,label:`Add "${input}"`});return matches;}} renderInput={params=><TextField {...params} label={field.label} slotProps={{...params.slotProps,input:{...params.slotProps?.input,startAdornment:<>{field.key==='name'&&value&&<TechnologyIcon name={value} size={22}/ >}{params.slotProps?.input?.startAdornment}</>}}} helperText="Search or type your own. Enter to select; Tab for the next field."/>}/>;

 return <TextField label={field.label} value={value||''} onChange={e=>onChange(e.target.value)} type={['email','url','tel'].includes(field.type)?field.type:'text'} multiline={field.type==='textarea'} minRows={field.type==='textarea'?3:undefined} sx={field.type==='textarea'?{gridColumn:'1/-1'}:{}}/>;}



export function ModuleEditor({section,initial,onSaved,readOnly=false}){const [value,setValue]=useState(initial),[error,setError]=useState(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);const [view,setView]=useState(true);



 const save=async()=>{setBusy(true);try{await api(`/employee/profile/sections/${section.key}`,'PATCH',value);setMessage('Changes saved.');await onSaved();setView(true);}catch(e){setError(e);}finally{setBusy(false);}};



 return <Panel title={section.label} action={readOnly?undefined:<Button startIcon={<Edit size={16}/>} onClick={()=>setView(!view)}>{view?'Edit':'View'}</Button>}><Typography color="text.secondary" sx={{mb:3}}>{section.description}</Typography><ErrorMessage error={error}/>{message&&<Alert severity="success" sx={{mb:2}}>{message}</Alert>}{section.fields.map(f=><Box key={f.key} sx={{mb:3}}>{f.type==='list'?<><Stack direction="row" sx={{justifyContent:"space-between",alignItems:"center",mb:1}}><Typography variant="h6">{f.label}</Typography>{!view&&<Button startIcon={<Plus size={16}/>} onClick={()=>setValue({...value,[f.key]:[...(value[f.key]||[]),Object.fromEntries(f.fields.map(s=>[s.key,'']))]})}>Add entry</Button>}</Stack>{!value[f.key]?.length&&<Alert severity="info">No entries yet. Select Edit, then Add entry.</Alert>}{value[f.key]?.map((row,index)=><Box key={index} sx={{p:2,mb:2,border:'1px solid #d8e3f5',borderRadius:2}}>{view?<div className="form-grid">{f.fields.map(sub=><div key={sub.key}><Typography variant="body2" color="text.secondary">{sub.label}</Typography><Typography sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row[sub.key]||'Not provided'}</Typography></div>)}</div>:<><div className="form-grid">{f.fields.map(sub=><Field key={sub.key} sectionKey={section.key} field={sub} value={row[sub.key]} onChange={v=>setValue({...value,[f.key]:value[f.key].map((r,i)=>i===index?{...r,[sub.key]:v}:r)})}/>)}</div><Button color="error" startIcon={<Trash2 size={16}/>} onClick={()=>setValue({...value,[f.key]:value[f.key].filter((_,i)=>i!==index)})}>Remove entry</Button></>}</Box>)}</>:view?<><Typography color="text.secondary" variant="body2">{f.label}</Typography>{f.type==='photo'&&value[f.key]?<Box component="img" src={value[f.key]} alt="Profile portrait" sx={{width:112,height:112,borderRadius:'50%',objectFit:'cover'}}/>:<Typography sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{value[f.key]||'Not provided'}</Typography>}</>:<Field field={f} value={value[f.key]} onChange={v=>setValue({...value,[f.key]:v})}/>}</Box>)}{!view&&<Stack direction="row" sx={{gap:1,justifyContent:"flex-end"}}><Button onClick={()=>{setValue(initial);setView(true);}}>Discard edits</Button><Button disabled={busy} onClick={save} variant="contained">{busy?'Saving…':'Save changes'}</Button></Stack>}</Panel>;



}



function Settings({data,refresh}){const [visible,setVisible]=useState(data.discoverable),[message,setMessage]=useState(''),[error,setError]=useState(null),[confirm,setConfirm]=useState(false);const perform=async fn=>{try{setError(null);await fn();}catch(e){setError(e);}};return <><Typography variant="h4" sx={{mb:3}}>Account Settings</Typography><Panel title="Privacy & discovery"><ErrorMessage error={error}/>{message&&<Alert severity="success" sx={{mb:2}}>{message}</Alert>}<FormControlLabel control={<Checkbox checked={visible} onChange={e=>setVisible(e.target.checked)}/>} label="Allow approved recruiters to discover my professional summary"/><Typography sx={{mb:2}} color="text.secondary">Your salary and private contact details are excluded from candidate search.</Typography><Button variant="contained" onClick={()=>perform(async()=>{await api('/employee/profile/summary','PATCH',{summary:{},discoverable:visible});await refresh();setMessage('Privacy preferences saved.');})}>Save privacy preferences</Button></Panel><Panel title="Your data"><Stack direction="row" sx={{gap:2,flexWrap:"wrap"}}><Button startIcon={<Download size={17}/>} onClick={()=>perform(async()=>download(await api('/employee/export'),'synccommit-account.json'))}>Export account data</Button><Button onClick={()=>perform(async()=>download(await api('/employee/resume'),'synccommit-resume.json'))}>Export resume data</Button><Button variant="outlined" onClick={()=>perform(async()=>{await downloadResume();})}>Download Resume PDF</Button><Button color="error" onClick={()=>setConfirm(true)}>Request account deletion</Button></Stack></Panel><Dialog open={confirm} onClose={()=>setConfirm(false)}><DialogTitle>Request deletion of your account?</DialogTitle><DialogContent><Typography sx={{mb:2}}>This immediately removes your profile from discovery. An administrator will process permanent deletion.</Typography><Button onClick={()=>setConfirm(false)}>Cancel</Button><Button color="error" onClick={()=>perform(async()=>{const d=await api('/employee/deletion-request','POST');setMessage(d.message);setVisible(false);setConfirm(false);await refresh();})}>Confirm deletion request</Button></DialogContent></Dialog></>;}



export default function Employee(){const {module}=useParams();const query=useQuery({queryKey:['employee'],queryFn:()=>api('/employee/me')});if(query.isPending)return <Loading/>;if(query.error)return <ErrorMessage error={query.error}/>;const refresh=()=>query.refetch();if(module==='business')return <BusinessManager/>;if(module==='businesses'||module==='jobs')return <JobOpportunities/>;if(module==='onboarding')return <Onboarding data={query.data} refresh={refresh}/>;if(module==='personal-summary')return <Summary data={query.data} refresh={refresh}/>;if(module==='settings')return <Settings data={query.data} refresh={refresh}/>;const section=SECTIONS.find(s=>s.key===module);if(!section)return <Alert severity="warning">Unknown profile section.</Alert>;return <ModuleEditor key={module} section={section} initial={query.data.content[module]||initialContent(section)} onSaved={refresh}/>;}




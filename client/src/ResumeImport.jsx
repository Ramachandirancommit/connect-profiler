import React,{useEffect,useState} from 'react';
import {Alert,Button,Dialog,DialogActions,DialogContent,DialogTitle,Stack,Typography} from '@mui/material';
import {api} from './api';
import {prepareResume} from './resumeImport';

export default function ResumeImport({open,onClose,data,refresh}){
 const [draft,setDraft]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[saved,setSaved]=useState([]),[done,setDone]=useState(false);
 useEffect(()=>{if(!open)return;let active=true;setDraft(null);setError('');setDone(false);setSaved([]);api('/employee/profile/resume-draft').then(result=>{if(active)setDraft(result);}).catch(error=>{if(active)setError(error.message);});return()=>{active=false;};},[open]);
 const plan=draft?prepareResume(draft,data):null;
 const save=async()=>{
  setBusy(true);setError('');const completed=[];
  try{
   await api('/employee/profile/summary','PATCH',{summary:plan.summary});completed.push('Personal Summary');setSaved([...completed]);
   for(const module of plan.modules){await api(`/employee/profile/sections/${module.key}`,'PATCH',module.content);completed.push(module.label);setSaved([...completed]);}
   await refresh();setDone(true);
  }catch(error){setError(`${error.message} Saved modules are listed below. You can retry to finish the import.`);}
  finally{setBusy(false);}
 };
 return <Dialog open={open} onClose={()=>!busy&&onClose()} fullWidth maxWidth="md"><DialogTitle>Import supplied resume</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}>{error&&<Alert severity="error">{error}</Alert>}{!plan&&!error&&<Typography>Loading your supplied resume…</Typography>}{plan&&!done&&<><Typography>Prepared for {draft.accountEmail}: Personal Summary and {plan.modules.length} modules. Matching entries will be updated; other existing entries and fields will be kept.</Typography><Alert severity="info">Your current sharing settings apply. Contact details in this resume will be visible through a public profile. Home address, date of birth, family details, and information not supplied in the resume are not added.</Alert>{plan.modules.map(module=><Typography key={module.key}>{module.label}{module.added||module.updated?`: ${module.added} new, ${module.updated} matching entries`:': profile fields'}</Typography>)}</>}{saved.length>0&&<Alert severity={done?'success':'info'}>{done?'Import complete. Saved and reloaded:':'Saved:'} {saved.join(', ')}.</Alert>}</Stack></DialogContent><DialogActions><Button disabled={busy} onClick={onClose}>{done?'Close':'Cancel'}</Button>{plan&&!done&&<Button variant="contained" disabled={busy} onClick={save}>{busy?'Saving resume…':'Save resume to my profile'}</Button>}</DialogActions></Dialog>;
}

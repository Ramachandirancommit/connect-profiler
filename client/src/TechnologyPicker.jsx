import React,{useState} from 'react';
import {Autocomplete,Chip,TextField,createFilterOptions} from '@mui/material';
import {technicalOptions} from './technicalOptions';
import {technologySearch,rankTechnologyMatches} from './technologyRegistry';
import TechnologyIcon from './TechnologyIcon';
const filter=createFilterOptions({stringify:technologySearch,limit:100});
export default function TechnologyPicker({value,onChange,label='Key Technologies'}){
 const [input,setInput]=useState('');
 const selected=String(value||'').split(/[,;\n]+/).map(text=>text.trim()).filter(Boolean);
 return <Autocomplete multiple freeSolo autoHighlight filterSelectedOptions options={technicalOptions.name} filterOptions={(items,params)=>rankTechnologyMatches(filter(items,params),params.inputValue)} value={selected} inputValue={input} onInputChange={(_event,text)=>setInput(text)} onChange={(_event,items)=>{onChange([...new Set(items.flatMap(item=>item.split(/[,;\n]+/)).map(text=>text.trim()).filter(Boolean))].join(', '));setInput('');}} onKeyDown={event=>{if(event.key!=='Enter'||event.nativeEvent.isComposing)return;event.defaultMuiPrevented=true;event.preventDefault();const active=document.getElementById(event.target.getAttribute('aria-activedescendant'));const chosen=active?.textContent||input.trim();if(chosen){onChange([...new Set([...selected,...chosen.split(/[,;\n]+/).map(text=>text.trim()).filter(Boolean)])].join(', '));setInput('');}}} renderOption={(props,name)=>{const {key,...rest}=props;return <li key={key} {...rest}><TechnologyIcon name={name}/><span style={{marginLeft:10}}>{name}</span></li>;}} renderValue={(items,getItemProps)=>items.map((name,index)=>{const {key,...props}=getItemProps({index});return <Chip key={key||name} {...props} icon={<TechnologyIcon name={name} size={19}/>} label={name}/>;})} renderInput={params=><TextField {...params} label={label} helperText="Search technologies, select with Enter, or add your own. All selected technologies appear on your shared profile."/>} sx={{gridColumn:'1 / -1'}}/>;
}

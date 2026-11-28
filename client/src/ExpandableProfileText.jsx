import React,{useId,useState} from 'react';
import {Eye,EyeOff} from 'lucide-react';
import {RichProfileText} from './ProfileText';

export default function ExpandableProfileText({label,value}){
 const [expanded,setExpanded]=useState(false),id=useId();
 return <div className="ai-expandable-text"><div id={id} className={`ai-expandable-content${expanded?' is-expanded':''}`}><RichProfileText value={value}/></div><button type="button" className="ai-text-eye" aria-label={expanded?`Collapse ${label}`:`View full ${label}`} title={expanded?'Collapse':'View full text'} aria-expanded={expanded} aria-controls={id} onClick={()=>setExpanded(!expanded)}>{expanded?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>;
}

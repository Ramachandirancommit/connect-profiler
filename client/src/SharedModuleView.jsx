import React from 'react';
import {UserRound,Mail,Phone,Globe,MapPin,CalendarDays,Briefcase,GraduationCap,Code2,Layers,FileText,Building2,Tag,Clock,Star,Link as LinkIcon,Image as ImageIcon} from 'lucide-react';
import {Icons} from './App';
import {RichProfileText} from './ProfileText';
import ExpandableProfileText from './ExpandableProfileText';
import TechnologyIcon from './TechnologyIcon';
export {RichProfileText} from './ProfileText';

const fieldIcons={preferredName:UserRound,displayName:UserRound,city:MapPin,address:MapPin,country:Globe,location:MapPin,locations:MapPin,email:Mail,phone:Phone,website:Globe,photo:ImageIcon,linkedin:LinkIcon,github:Code2,portfolio:Globe,company:Building2,institution:GraduationCap,degree:GraduationCap,field:GraduationCap,year:CalendarDays,start:CalendarDays,end:CalendarDays,date:CalendarDays,category:Tag,level:Star,proficiency:Star,years:Clock,teamSize:UserRound,industries:Layers,stack:Code2,link:LinkIcon,url:LinkIcon,noticePeriod:Clock,employmentType:Briefcase};
const tagFields=new Set(['category','level','proficiency','years','industries','specialization','targetDomain','preferredRoles','workMode','locations','employmentType','degree','field','year','grade','teamSize','noticePeriod']);
const tones=['module-lavender','module-mint','module-blue','module-lilac'];
function TechnologyTags({value}){return <div className="module-value-tags">{String(value||'').split(/[,;\n]+/).map(text=>text.trim()).filter(Boolean).map((name,index)=><span className="module-technology-tag" key={index}><TechnologyIcon name={name} size={21}/>{name}</span>)}</div>;}
function FieldValue({field,value,context}){
 const text=String(value||'');
 if(!text)return <span className="module-empty-value">Not provided</span>;
 if(field.type==='photo')return /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(text)?<img className="module-portrait" src={text} alt="Profile portrait"/>:<span className="module-empty-value">Not provided</span>;
 if(field.type==='url'&&/^https?:\/\//i.test(text))return <a className="module-value-link" href={text} target="_blank" rel="noopener noreferrer">{text}<LinkIcon size={15} aria-hidden="true"/></a>;
 if(field.type==='email'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))return <a className="module-value-link" href={`mailto:${text}`}>{text}</a>;
 if(field.type==='tel'&&/^\+?[\d ()-]{7,25}$/.test(text))return <a className="module-value-link" href={`tel:${text.replace(/[^+\d]/g,'')}`}>{text}</a>;
 if(field.key==='stack')return <TechnologyTags value={text}/>;
 if(field.type==='textarea'||text.length>160||text.includes('\n'))return <ExpandableProfileText label={context?`${context}: ${field.label}`:field.label} value={text}/>;
 if(tagFields.has(field.key))return <div className="module-value-tags">{text.split(/[,;\n]+/).map(item=>item.trim()).filter(Boolean).map((item,index)=><span key={index}>{item}</span>)}</div>;
 return <RichProfileText value={text}/>;
}

export function SharedFieldCard({label,value,type,fieldKey,index=0,icon:SectionIcon=FileText,context}){
 const Icon=fieldIcons[fieldKey]||SectionIcon;
 return <div className={`ai-profile-row shared-field-card shared-module-row ${tones[index%tones.length]}`}><dt><Icon aria-hidden="true"/><strong>{label}</strong></dt><dd><FieldValue field={{key:fieldKey,label,type}} value={value} context={context}/></dd></div>;
}

export default function SharedModuleView({section,content={},summary={}}){
 const Icon=Icons[section.icon]||FileText,fields=section.fields.filter(field=>field.type!=='list'),groups=section.fields.filter(field=>field.type==='list');
 const count=groups.reduce((total,group)=>total+(content[group.key]?.length||0),0);
 const compact=['technical','ai','tools','languages'].includes(section.key);
 return <section className="ai-profile-card shared-module-card" aria-label={section.label}><div className="ai-profile-wave" aria-hidden="true"/><header className="shared-module-header"><div className="shared-module-symbol"><Icon aria-hidden="true"/></div><div className="shared-module-heading">{summary.displayName&&<p className="shared-module-owner">{summary.displayName}</p>}<h1>{section.label}</h1><p>{section.description}</p></div><span className="shared-module-count">{groups.length?`${count} ${count===1?'entry':'entries'}`:`${fields.length} fields`}</span></header>{fields.length>0&&<dl className="ai-profile-details shared-module-fields">{fields.map((field,index)=><SharedFieldCard key={field.key} fieldKey={field.key} label={field.label} value={content[field.key]} type={field.type} index={index} icon={Icon}/>)}</dl>}{groups.map(group=><section key={group.key} className="shared-module-group"><h2>{group.label}</h2>{content[group.key]?.length?<div className={`shared-module-entries${compact?' compact-module-entries':''}`}>{content[group.key].map((row,index)=>{
 const primary=group.fields[0],name=row[primary.key]||'Untitled entry',technology=['technical','ai','tools'].includes(section.key);
 return <article key={index} className="shared-module-entry"><header className="shared-module-entry-header"><span className="module-entry-symbol">{technology?<TechnologyIcon name={name} size={28}/>:<Icon size={25} aria-hidden="true"/>}</span><div><span className="module-entry-label">{primary.label}</span><h3>{name}</h3></div></header><dl className="ai-profile-details shared-module-fields">{group.fields.slice(1).map((field,fieldIndex)=><SharedFieldCard key={field.key} fieldKey={field.key} label={field.label} value={row[field.key]} type={field.type} index={fieldIndex} icon={Icon} context={name}/>)}</dl></article>;
 })}</div>:<div className="shared-module-empty"><Icon size={30} aria-hidden="true"/><p>No entries provided yet.</p></div>}</section>)}</section>;
}

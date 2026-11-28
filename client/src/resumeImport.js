import {SECTIONS,initialContent} from '../../server/src/sections';
export const summaryLabels={displayName:'Full Name',headline:'Professional Title',location:'Location',experienceSummary:'Experience Summary',keyTechnologies:'Key Technologies',projectsDelivered:'Projects Delivered',highestQualification:'Highest Qualification',bio:'Brief Bio'};
const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/reactjs/g,'react').replace(/materialuimui/g,'materialui');
const matches=(a,b)=>{a=normalize(a);b=normalize(b);return a&&b&&(a===b||(Math.min(a.length,b.length)>=8&&(a.includes(b)||b.includes(a))));};
export function prepareResume(draft,current){
 const summary={};
 for(const [key,label] of Object.entries(summaryLabels))if(Object.hasOwn(draft.summary,label))summary[key]=draft.summary[label];
 const modules=Object.entries(draft.modules).map(([key,entry])=>{
  const section=SECTIONS.find(section=>section.key===key);
  if(!section)throw new Error(`Unknown module: ${key}`);
  const content={...initialContent(section),...current.content[key]};
  for(const [label,value] of Object.entries(entry.fields||{})){
   const field=section.fields.find(field=>field.label===label&&field.type!=='list');
   if(!field)throw new Error(`Unknown field: ${label}`);
   content[field.key]=value;
  }
  let added=0,updated=0;
  if(entry.rows){
   const group=section.fields.find(field=>field.type==='list'&&field.key===entry.list);
   if(!group||!group.fields.some(field=>field.key===entry.identity))throw new Error('Invalid resume list.');
   const rows=(content[group.key]||[]).map(row=>({...row}));
   for(const row of entry.rows){
    const index=rows.findIndex(existing=>matches(existing[entry.identity],row[entry.identity]));
    const values=Object.fromEntries(group.fields.filter(field=>Object.hasOwn(row,field.key)).map(field=>[field.key,row[field.key]]));
    if(index<0){rows.push({...Object.fromEntries(group.fields.map(field=>[field.key,''])),...values});added++;}
    else{rows[index]={...rows[index],...values};updated++;}
   }
   content[group.key]=rows;
  }
  return {key,label:section.label,content,added,updated};
 });
 return {summary,modules};
}

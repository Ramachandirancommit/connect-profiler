import React from 'react';
import {useQuery} from '@tanstack/react-query';
import {api} from './api';
import SharedOverview from './SharedOverview';
import SharedModuleView from './SharedModuleView';
export default function ResumeDocument(){
 const query=useQuery({queryKey:['resume-render-data'],queryFn:()=>api('/resume-render-data'),retry:false});
 if(!query.data)return <p>{query.error?'Resume document unavailable.':'Preparing resume…'}</p>;
 const data=query.data;
 const filled=section=>section.fields.some(field=>field.type==='list'?(data.content[section.key]?.[field.key]||[]).some(row=>Object.values(row).some(Boolean)):Boolean(data.content[section.key]?.[field.key]));
 return <main className="resume-document" data-resume-ready="true"><SharedOverview summary={data.summary} content={data.content} base={data.sharePath} shareUrl={data.shareUrl}/>{data.sections.filter(section=>section.key!=='overview'&&filled(section)).map(section=><div className="resume-section" key={section.key}><SharedModuleView section={section} content={data.content[section.key]} summary={data.summary}/></div>)}</main>;
}

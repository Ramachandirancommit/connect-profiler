// Saved summary values take precedence. Derived values are response-only fallbacks.
export function deriveSummary(summary,content,now=new Date()){
 const result={...summary};
 const fallback=(key,value)=>{if(!result[key]&&value!==undefined&&value!=='')result[key]=String(value);};
 fallback('displayName',content.overview?.displayName);fallback('headline',content.overview?.headline);
 fallback('location',content.overview?.location);fallback('bio',content.overview?.intro);
 fallback('experienceSummary',content.summary?.summary);fallback('noticePeriod',content.preferences?.noticePeriod);
 fallback('domainExperience',content.summary?.industries);
 fallback('keyTechnologies',content.technical?.skills?.map(s=>s.name).filter(Boolean).join(', '));
 if(content.projects?.projects?.length)fallback('projectsDelivered',content.projects.projects.length);
 fallback('highestQualification',content.education?.degrees?.[0]?.degree);
 const intervals=(content.experience?.jobs||[]).map(job=>{
  const month=value=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value||''))return null;return Number(value.slice(0,4))*12+Number(value.slice(5))-1;};
  const start=month(job.start),end=job.end?.toLowerCase()==='present'?now.getUTCFullYear()*12+now.getUTCMonth():month(job.end);
  return start!==null&&end!==null&&end>=start?[start,end]:null;
 }).filter(Boolean).sort((a,b)=>a[0]-b[0]);
 const merged=[];for(const [start,end] of intervals){const previous=merged.at(-1);if(previous&&start<=previous[1])previous[1]=Math.max(previous[1],end);else merged.push([start,end]);}
 if(merged.length)fallback('yearsExperience',(merged.reduce((sum,[a,b])=>sum+b-a,0)/12).toFixed(1));
 return result;
}

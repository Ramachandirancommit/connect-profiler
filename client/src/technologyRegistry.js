import catalog from './technologyCatalog.json';
const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={reactjs:'react',reactnative:'react',nodejs:'nodejs',node:'nodejs',aws:'amazonwebservices',amazonwebservices:'amazonwebservices',sql:'sql',ai:'ai',llm:'ai',generativeai:'ai',cicd:'cicd',databricks:'databricks',mcp:'ai',rag:'ai',restapis:'api',apinet:'dotnetcore',net:'dotnetcore',aspnetcore:'dotnetcore'};
const lookup=new Map();
for(const entry of catalog)for(const name of [entry.name,entry.slug,...entry.aliases])lookup.set(normalize(name),entry);
export function technologyInfo(name){const key=normalize(name),slug=aliases[key]||key;return lookup.get(slug)||lookup.get(key)||{name,slug,color:'#7040f4',tags:[],aliases:[]};}
export function technologySearch(name){const info=technologyInfo(name);return [name,info.slug,...info.aliases,...info.tags].join(' ');}
export const technologyNames=catalog.map(entry=>entry.name);
export const localSvgIcons=new Set(['react','nodejs','typescript','python','amazonwebservices','azure','docker','fastapi','kubernetes','javascript','mysql','postgresql','mongodb','git','github','nextjs','vuejs','angular','html5','css3']);

export function rankTechnologyMatches(items,input){
 const query=String(input||'').toLowerCase().trim();
 const score=item=>{const label=String(typeof item==='string'?item:item.label).toLowerCase();return label===query?0:label.startsWith(query)?1:label.includes(query)?2:3;};
 const popular=['React','React Native','Node.js','TypeScript','JavaScript','Python','AWS','Azure','Docker','SQL'];
 const priority=item=>{const index=popular.indexOf(typeof item==='string'?item:item.label);return index<0?100:index;};
 return [...items].sort((a,b)=>score(a)-score(b)||priority(a)-priority(b));
}

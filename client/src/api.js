import { QueryClient } from '@tanstack/react-query';
export const queryClient=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:15000,refetchOnWindowFocus:false}}});
let csrf='';
export function setCsrf(value){csrf=value||'';}
export async function api(path,method='GET',body){
 const response=await fetch('/api'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json',...(csrf?{'X-CSRF-Token':csrf}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const data=await response.json().catch(()=>({error:'Service unavailable. Please try again.'}));
 if(!response.ok)throw new Error(data.error+(data.fields?' '+Object.entries(data.fields).map(([k,v])=>`${k}: ${v.join(', ')}`).join('; '):''));
 return data;
}
export function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}

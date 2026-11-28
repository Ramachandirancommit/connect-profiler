export async function downloadResume(url='/api/employee/resume.pdf'){
 const response=await fetch(url,{credentials:'same-origin'});
 if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'Could not download the resume. Please try again.');}
 const blob=await response.blob();
 if(!response.headers.get('content-type')?.includes('application/pdf'))throw new Error('The server did not return a PDF.');
 const name=response.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1]||'Professional-Resume.pdf';
 const objectUrl=URL.createObjectURL(blob),link=document.createElement('a');link.href=objectUrl;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
}

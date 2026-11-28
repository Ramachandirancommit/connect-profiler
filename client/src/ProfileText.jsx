import React from 'react';
export function RichProfileText({value}){
 const text=String(value||'Not provided').replace(/\\r\\n|\\n/g,'\n').replace(/\r\n/g,'\n');
 return <div className="shared-rich-text">{text.split(/\n\s*\n/).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>;
}

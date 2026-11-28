export function profileAvailability(status){
 const text=String(status||'').trim();
 if(/\b(not|no longer|not currently)\s+(actively\s+|currently\s+)?(looking|seeking|available|open)|\b(closed|unavailable|not interested)\b/i.test(text))return {color:'error',label:'Not looking for opportunities'};
 if(/\b(open|looking|seeking|available|actively searching)\b/i.test(text))return {color:'success',label:'Looking for opportunities'};
 return {color:'default',label:text||'Job-search status not provided'};
}
export function noticePeriodLabel(value){
 const text=String(value||'').trim();
 return text?`Notice period: ${/^\d+$/.test(text)?`${text} days`:text}`:'Notice period not provided';
}

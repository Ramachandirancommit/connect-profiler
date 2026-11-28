export function formatProjectNames(value){
 return String(value||'').replace(/\r/g,'').split(/\n+|(?:^|\s)\d+[.)]\s+|[\u2022\u25cf\u25aa]+/).map(name=>name.replace(/^\s*(?:\d+[.)]\s+|[-\u2013\u2014]\s+)/,'').replace(/\s+/g,' ').replace(/^[,;\s]+|[,;:\s]+$/g,'')).filter(Boolean).join(', ');
}

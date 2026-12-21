// Small semantic assemblies shared by the Phosphor Observatory interiors.
// The canvas has no control or reading responsibility; both helpers create native DOM.
export function plate(parent,name){
 const n=document.createElement('div');n.className='hu-ip-'+name;
 if(parent)parent.append(n);return n;
}
export function folio(parent,title){
 const details=document.createElement('details'),summary=document.createElement('summary'),paper=document.createElement('div');
 details.className='hu-ip-ledger';paper.className='hu-ip-contents';summary.textContent=title;
 details.append(summary,paper);parent.append(details);
 return {details,summary,paper};
}

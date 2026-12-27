(()=>{
const get=id=>document.getElementById(id)
const user='Harshit-2118',projects=['llm-budget-lab','ReviewSense-IMDB','IPO-Analysis','quasi-hex-project','quantum-safe']
function node(tag,str='',css=''){let el=document.createElement(tag);el.textContent=str;if(css)el.className=css;return el}
function link(text,url){let el=node('a',text);el.href=url;return el}
function paint(data){
 if(!data||!data.days||!data.stats?.length||!Array.isArray(data.commits)||!data.credits||!Date.parse(data.updated))throw Error()
 const entries=Object.entries(data.days).sort(([a],[b])=>a.localeCompare(b)).filter(([k,v])=>/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isInteger(v)).slice(-30)
 if(entries.length!==30)throw Error()
 let sum=0,peak=Math.max(1,...entries.map(a=>a[1])),grid=get('days')
 grid.replaceChildren()
 let note=(date,v)=>get('dayInfo').textContent=date+' · '+v+' contribution'+(v===1?'':'s')
 entries.forEach(([date,v],i)=>{
  let day=node('button',date.slice(-2))
  day.style.color=v&&30+65*Math.sqrt(v/peak)>46?'black':'white'
  sum+=v;day.title=date+' · '+v;day.setAttribute('aria-label',date+', '+v+' contributions')
  day.tabIndex=i===entries.length-1?0:-1
  day.style.background=v?'hsl(0 0% '+(30+65*Math.sqrt(v/peak))+'%)':'#202020'
  day.onpointerenter=day.onclick=()=>note(date,v)
  day.onfocus=()=>{grid.querySelectorAll('[tabindex="0"]').forEach(d=>d.tabIndex=-1);day.tabIndex=0;note(date,v)}
  day.onkeydown=e=>{let columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;let delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:columns,ArrowUp:-columns}[e.key];if(delta){e.preventDefault();grid.children[i+delta]?.focus()}}
  grid.append(day)
 })
 get('count').textContent=sum.toLocaleString('en')+' contributions · '+entries[0][0]+' to '+entries.at(-1)[0]
 note(...entries.at(-1));get('scrollDays').scrollLeft=get('scrollDays').scrollWidth
 const stats=get('repos'),recent=get('recent')
 stats.replaceChildren();recent.replaceChildren()
 for(let p of data.stats){
  if(!projects.includes(p.name))continue
  let row=link('','https://github.com/'+user+'/'+p.name)
  row.append(node('b',p.name),node('small',(p.language||'')+' · '+p.stars+' ★ · '+p.forks+' forks'));stats.append(row)
 }
 for(let a of data.commits){
  if(a.date.slice(0,10)<entries[0][0]||!projects.includes(a.name)||!/^[a-f0-9]{40}$/.test(a.sha))continue
  let row=link('','https://github.com/'+user+'/'+a.name+'/commit/'+a.sha)
  row.append(node('small',a.date.slice(0,10)+' · '+a.name+' / '+a.sha.slice(0,7)),node('span',a.title));recent.append(row)
 }
 if(!recent.childElementCount)recent.textContent='No project commits in this period.'
 const known=new Set([...document.querySelectorAll('.credit:not(.auto) a[href*="/pull/"]')].map(a=>a.href.toLowerCase()))
 document.querySelectorAll('.credit.auto').forEach(a=>a.remove())
 let authored=2,co=2
 for(let item of data.credits.sort((a,b)=>b.date.localeCompare(a.date))){
  const parts=/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)$/.exec(item.url)
  if(!parts||known.has(item.url.toLowerCase())||!['author','co-author'].includes(item.role))continue
  let box=node('div','','credit auto'),col=node('div'),meta=node('small')
  if(item.role==='author'){authored++;meta.textContent='PR author'}
  else{if(!/^[a-f0-9]{40}$/.test(item.sha))continue;co++;meta.append(link('Co-author ↗','https://github.com/'+parts[1]+'/commit/'+item.sha))}
  known.add(item.url.toLowerCase());meta.append(' · '+item.date)
  col.append(node('b',parts[1]),meta);box.append(col,node('span',item.title),link('[ #'+parts[2]+' ↗ ]',item.url))
  get('moreCredits').append(box)
 }
 document.querySelector('#contributions span').textContent=known.size+' MERGED PULL REQUESTS'
 get('split').textContent=authored+' authored / '+co+' co-authored'
 get('stamp').textContent='GitHub snapshot · '+new Date(data.updated).toISOString().slice(0,16).replace('T',' ')+' UTC'+(data.coauthor_search_complete===false?' · co-author search partial':'')
 get('publicData').hidden=false;get('scrollDays').scrollLeft=get('scrollDays').scrollWidth
}
let current=0
async function sync(){
 for(let url of ['activity.json','https://raw.githubusercontent.com/Harshit-2118/harshit-2118.github.io/orbit-data/activity.json']){
  try{let res=await fetch(url,{credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(10000)});if(!res.ok)continue
   const data=await res.json();if(Date.parse(data.updated)>current){paint(data);current=Date.parse(data.updated)}
  }catch{}
 }
 if(!current)get('stamp').textContent='Activity unavailable · see GitHub ↗'
}
sync();setInterval(()=>{if(!document.hidden)sync()},3600000)
})()

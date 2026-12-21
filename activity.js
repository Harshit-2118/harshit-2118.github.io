(async()=>{
const {ACCOUNT:user,syncActivity}=await import('/hu/activity-source.js')
const get=id=>document.getElementById(id)
function node(tag,str='',css=''){let el=document.createElement(tag);el.textContent=str;if(css)el.className=css;return el}
function link(text,url){let el=node('a',text);el.href=url;return el}
function paint(data){
 const entries=data.days,knownDays=entries.filter(d=>d.count!==null)
 let sum=0,peak=Math.max(1,...knownDays.map(d=>d.count)),grid=get('days')
 const hadFocus=grid.contains(document.activeElement);
 const selectedDate=grid.querySelector('[tabindex="0"]')?.dataset.day;
 const selected=entries.findIndex(d=>d.date===selectedDate)
 grid.replaceChildren()
 let note=(date,v)=>get('dayInfo').textContent=date+' · '+(v===null?'No observation':v+' contribution'+(v===1?'':'s'))
 entries.forEach(({date,count:v},i)=>{
  let day=node('button',v===null?'?':date.slice(-2))
  day.dataset.day=date;day.dataset.count=v??''
  day.style.color=v&&30+65*Math.sqrt(v/peak)>46?'black':'white'
  if(v!==null)sum+=v
  day.title=date+' · '+(v===null?'No observation':v);day.setAttribute('aria-label',date+', '+(v===null?'no observation':v+' contributions'))
  day.tabIndex=i===(selected<0?entries.length-1:selected)?0:-1
  day.style.background=v?'hsl(0 0% '+(30+65*Math.sqrt(v/peak))+'%)':'#202020'
  day.onpointerenter=day.onclick=()=>note(date,v)
  day.onfocus=()=>{grid.querySelectorAll('[tabindex="0"]').forEach(d=>d.tabIndex=-1);day.tabIndex=0;note(date,v)}
  day.onkeydown=e=>{let columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;let delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:columns,ArrowUp:-columns}[e.key];if(delta){e.preventDefault();grid.children[i+delta]?.focus()}}
  grid.append(day)
 })
 const range=entries[0].date+' to '+entries.at(-1).date+' UTC'
 get('count').textContent=knownDays.length?sum.toLocaleString('en')+' recorded contributions across '+knownDays.length+' of 30 dates · '+range:'No observations in this 30-day window · '+range
 const day=entries[selected<0?entries.length-1:selected];note(day.date,day.count);
 get('scrollDays').scrollLeft=get('scrollDays').scrollWidth
 const stats=get('repos'),recent=get('recent')
 stats.replaceChildren();recent.replaceChildren()
 for(let p of data.stats){
  let row=link('','https://github.com/'+user+'/'+p.name)
  row.append(node('b',p.name),node('small',(typeof p.language==='string'?p.language+' · ':'')+p.stars+' ★ · '+p.forks+' forks'));stats.append(row)
 }
 for(let a of data.commits){
  let row=link('','https://github.com/'+user+'/'+a.name+'/commit/'+a.sha)
  row.append(node('small',a.date.slice(0,10)+' · '+a.name+' / '+a.sha.slice(0,7)),node('span',a.title));recent.append(row)
 }
 if(!recent.childElementCount)recent.textContent=knownDays.length?'No captured project commits in this period.':'Recent commits cannot be confirmed from this snapshot.'
 const known=new Set([...document.querySelectorAll('.credit:not(.auto) a[href*="/pull/"]')].map(a=>a.href.toLowerCase()))
 document.querySelectorAll('.credit.auto').forEach(a=>a.remove())
 let authored=2,co=2
 for(let item of [...data.credits].sort((a,b)=>b.date.localeCompare(a.date))){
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
 get('stamp').textContent=(data.stale?'Stale GitHub snapshot · ':'GitHub snapshot · ')+new Date(data.updated).toISOString().slice(0,16).replace('T',' ')+' UTC'
 get('publicData').hidden=false;get('scrollDays').scrollLeft=get('scrollDays').scrollWidth
 if(hadFocus)grid.children[selected<0?entries.length-1:selected].focus({preventScroll:true})
}
let current=null,loading=false;
async function sync(){
 if(loading)return;
 loading=true;
 try{
   const found=await syncActivity({current,update(data){paint(data);current=data;}});
   if(!found&&!current)get('stamp').textContent='Activity unavailable · see GitHub ↗'
 }finally{loading=false;}
}
sync();setInterval(()=>{if(!document.hidden)sync()},3600000)
})().catch(()=>{const stamp=document.getElementById('stamp');if(stamp)stamp.textContent='Activity unavailable · see GitHub ↗';})

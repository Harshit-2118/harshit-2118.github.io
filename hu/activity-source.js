// Both presentation modes read the same 30 UTC days. Missing observations
// are null, never silently converted into zeros.
export const ACCOUNT='Harshit-2118';
const DAY=86400000, PROJECTS=new Set(['llm-budget-lab','ReviewSense-IMDB','IPO-Analysis','quasi-hex-project','quantum-safe']);
const REMOTE='https://raw.githubusercontent.com/'+ACCOUNT+'/harshit-2118.github.io/orbit-data/activity.json';
const isoDay=t=>new Date(t).toISOString().slice(0,10);

export function activitySnapshot(data,now=Date.now()){
 if(!data||typeof data.days!=='object'||!data.days||Array.isArray(data.days)||!Array.isArray(data.commits)||!Array.isArray(data.stats))throw Error('Invalid snapshot');
 const updated=Date.parse(data.updated);
 if(!Number.isFinite(updated)||updated>now+5*60000)throw Error('Invalid snapshot timestamp');
 const end=Date.parse(isoDay(now)),start=end-29*DAY;
 const lastObserved=isoDay(updated);
 const days=Array.from({length:30},(_,i)=>{
   const at=start+i*DAY,date=isoDay(at),v=Object.hasOwn(data.days,date)?data.days[date]:undefined;
   return {at,date,count:date<=lastObserved&&Number.isSafeInteger(v)&&v>=0?v:null};
 });
 const seen=new Set();
 const commits=data.commits.filter(c=>{
   if(!c||!PROJECTS.has(c.name)||!/^[a-f0-9]{40}$/.test(c.sha)||typeof c.title!=='string')return false;
   const t=Date.parse(c.date);if(!Number.isFinite(t)||t<start||t>now||t>updated||seen.has(c.sha))return false;
   seen.add(c.sha);return true;
 }).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 const stats=data.stats.filter(r=>r&&PROJECTS.has(r.name)&&Number.isSafeInteger(r.stars)&&r.stars>=0&&Number.isSafeInteger(r.forks)&&r.forks>=0);
 const credits=Array.isArray(data.credits)?data.credits.filter(c=>c&&typeof c.title==='string'&&typeof c.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(c.date)&&c.date<=lastObserved):[];
 return {updated,days,commits,stats,credits,stale:now-updated>=2*DAY};
}

export async function syncActivity({signal,current=null,update}){
 // Local and public downloads run independently so a slow remote endpoint
 // doesn't delay the packaged result. Late/older responses never overwrite newer data.
 const request=new AbortController();
 const abort=()=>request.abort();
 if(signal?.aborted)return false;
 signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,8000);
 let found=false;
 try{
   await Promise.all(['/activity.json',REMOTE].map(async url=>{
     let data;
     try{
       const response=await fetch(url,{credentials:'omit',cache:'no-cache',signal:request.signal});
       if(!response.ok)return;
       data=activitySnapshot(await response.json());
     }catch{return;}
     if(request.signal.aborted)return;
     found=true;
     if(!current||data.updated>current.updated||
        (data.updated===current.updated&&(data.stale!==current.stale||data.days.at(-1).date!==current.days.at(-1).date))){
       current=data;
       update(data);
     }
   }));
   return found;
 }finally{
   clearTimeout(timer);
   signal?.removeEventListener('abort',abort);
 }
}

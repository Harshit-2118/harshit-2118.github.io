// Fixed city coordinates. No geolocation, API keys or paid services.
const endpoint='https://api.open-meteo.com/v1/forecast?latitude=12.9716&longitude=77.5946&current=precipitation,weather_code,wind_speed_10m,is_day&daily=sunrise,sunset&timezone=Asia%2FKolkata&forecast_days=1';
export function weather(update){
 let obs=null,expires=0,retry=0,busy=false;
 function sky(){
  const now=Date.now(),ist=new Date(now+19800000),h=ist.getUTCHours()+ist.getUTCMinutes()/60;
  const live=now<expires?obs:null;
  const hour=str=>str?Number(str.slice(11,13))+Number(str.slice(14,16))/60:NaN;
  const rise=hour(live?.daily?.sunrise?.[0])||6.25,set=hour(live?.daily?.sunset?.[0])||18.25;
  const c=live?.current,day=h>=rise&&h<set;
  const rain=!!c&&(c.precipitation>0||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(c.weather_code));
  update({day,rain,wind:c?.wind_speed_10m??7,cloud:c?.weather_code>=3,twilight:Math.min(Math.abs(h-rise),Math.abs(h-set))<.72,
    live:!!c,clock:ist.toISOString().slice(11,16)});
 }
 async function check(){
  if(document.hidden)return;
  sky();
  if(Date.now()<retry||busy)return;
  busy=true;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
  try{
   const res=await fetch(endpoint,{signal:controller.signal,referrerPolicy:'no-referrer',credentials:'omit'});
   if(!res.ok)throw Error();
   const data=await res.json(),at=Date.parse(data.current.time+'+05:30');
   if(!Number.isFinite(at)||Math.abs(Date.now()-at)>3600000||!Number.isFinite(data.current.precipitation))throw Error();
   obs=data;expires=at+3600000;retry=Date.now()+900000;sky();
  }catch{retry=Date.now()+300000}
  finally{clearTimeout(timer);busy=false}
 }
 check();setInterval(check,30000);document.addEventListener('visibilitychange',check);
}

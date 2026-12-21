import { projection, roomGeometry } from './room-geometry.js';
import { paintLightField } from './phosphor.js';
const chars=' .,:;-=+*x#%@';
function fallback(g,{width,height,pixels},mono){
 g.clear();
 for(let y=0;y<g.ny;y++)for(let x=0;x<g.nx;x++){
   const u=Math.min(width-1,Math.floor((x+.5)*width/g.nx)),v=Math.min(height-1,Math.floor((y+.5)*height/g.ny)),i=(v*width+u)*4;
   const r=pixels[i],q=pixels[i+1],b=pixels[i+2],l=.25*r+.57*q+.18*b;
   if(l<17)continue;
   const shade=Math.max(0,Math.min(4,Math.round((l-17)/34)));
   const palette=r>b*1.21&&r>q*1.12?10:b>r*1.27?30:b>q*1.14?15:q>r*1.16?5:20;
   const ch=chars[Math.max(1,Math.min(chars.length-1,Math.round((l-16)/15)))];
   const tone=mono?Math.min(31,Math.round((l-2)/6)):palette+shade;
   g.put(x,y,ch,tone);
 }
 g.paint(mono?'mono':'color',mono?'#080808':'#080709');
}

const frames=new WeakMap();
const round=Math.round;
const rect=(p,w,h,g)=>{
  const x=p[0]*g.w/g.step,y=p[1]*g.h/g.line,rx=w/g.step/2,ry=h/g.line/2;
  return [round(x-rx),round(y-ry),Math.ceil(w/g.step),Math.ceil(h/g.line)];
};
function bounds(q,g){
 const x=q.map(p=>p[0]*g.w/g.step),y=q.map(p=>p[1]*g.h/g.line);
 const a=Math.min(...x),b=Math.min(...y);
 return [a,b,Math.max(...x)-a,Math.max(...y)-b];
}
export function layout(g){
 const p=projection(g.w,g.h);
 const wx=p.win.map(q=>q[0]),wy=p.win.map(q=>q[1]);
 const win=[Math.min(...wx)*g.w/g.step,Math.min(...wy)*g.h/g.line,
  (Math.max(...wx)-Math.min(...wx))*g.w/g.step,(Math.max(...wy)-Math.min(...wy))*g.h/g.line];
 return {
   mobile:p.mobile,win,crt:bounds(p.front,g),crtGlass:bounds(p.screen,g),
   crtCenter:[p.crtCenter[0]*g.w/g.step,p.crtCenter[1]*g.h/g.line],
   power:rect(p.power,p.mobile?46:55,48,g),lamp:rect(p.lamp,52,49,g),
   clock:rect(p.clock,p.mobile?48:57,48,g),notebook:bounds(p.note,g),desk:bounds(p.desk,g)
 };
}
export function room(g,t=0,{mono=false,boot=0,still=false,pointer=[.5,.5],lamp=true,rain=false,day=false,wind=7,twilight=false,cloud=false,analog=false,now=Date.now()}={}){
 const key=[g.w,g.h,g.step,g.line].join(':');
 let state=frames.get(g);
 if(!state||state.key!==key){state={key,source:roomGeometry(g)};frames.set(g,state);
   const field=state.source.field;field.className='hu-light';field.setAttribute('aria-hidden','true');
   g.canvas.parentElement.querySelector('.hu-light')?.remove();g.canvas.after(field);}
 const rgba=state.source.frame(t,{mono,boot,still,pointer,lamp,rain,day,wind,twilight,cloud,analog,now});
 try {
   paintLightField(g,{...rgba,mode:mono?'mono':'color',black:mono?.054:.069,exposure:mono?1.38:1.35,detail:.78});
   g.paint(mono?'mono':'phosphor',mono?'#080808':lamp?'desk-lit':'desk-dim');
 }catch {
   fallback(g,rgba,mono);
 }
}

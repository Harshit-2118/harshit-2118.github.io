// One transparent layer, on the portfolio's clock. Coordinates are CSS pixels.
import {hash} from './art.js';
import {projection} from './room-geometry.js';
const {sin,cos,PI,abs}=Math,wrap=(x,m)=>((x%m)+m)%m;
export function createTide(art){
 const layer=document.createElement('canvas'),c=layer.getContext('2d');
 layer.className='hu-tide';layer.setAttribute('aria-hidden','true');art.parentElement.append(layer);
 // Repeat a small glyph screen rather than re-rasterizing the whole sky.
 const mask=document.createElement('canvas');mask.width=180;mask.height=132;
 const ink=mask.getContext('2d');ink.font='10px monospace';ink.fillStyle='#0e103870';
 for(let j=0;j<12;j++)for(let i=0;i<30;i++)ink.fillText('.,:~=-+'[Math.floor(hash(i,j,73)*7)],6*i,10+j*11);
 const hatch=c.createPattern(mask,'repeat');
 let w,h,px=.5,py=.5,last=0;
 function line(x,y,X,Y,color,size=1){
  c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 }
 function stars(t,room,mouse,cam,active){
  const dx=px-.5,dy=py-.5,count=room?105:Math.min(650,Math.round(210+w*h/3400));
  c.font='12px monospace';
  for(let i=0;i<count;i++){
   const z=.22+.78*hash(i,8),a=hash(i,3)*6.28;
   let x=wrap(hash(i,1)*w+t*z*(room?13:6)+sin(t+a)*5-z*(dx*90+cam.x*.32),w);
   let y=wrap(hash(i,2)*h+t*z*(room?-14:2)+cos(t*.8+a)*6-z*(dy*75+cam.y*.32),h);
   const u=x-mouse[0]*w,v=y-mouse[1]*h;
   const k=active?Math.max(0,1-Math.sqrt(u*u+v*v)/165):0;
   x+=u*k*1.5;y+=v*k*1.5;
   c.globalAlpha=Math.min(1,.14+z*(.42+.28*sin(t*(1+z)+a))+k);
   c.fillStyle=room?'#ffda92':'#fff';
   if(i%21===0||k>.58)c.fillText(i%2?'+':'*',x,y);
   else c.fillRect(x,y,z*1.7+.55,z*1.7+.55);
  }
  c.globalAlpha=1;
  if(active){
   for(let i=0;i<20;i++){
    const a=t*(1+i%3)+i*2.4,r=13+hash(i,4)*56;
    c.fillStyle=room?'#ffdc99':'#fff';
    c.globalAlpha=.35+.48*hash(i,10);
    c.fillText(i%4?'.':'+',w*px+cos(a)*r,h*py+sin(a)*r*.69);
   }
   c.globalAlpha=1;
  }
  if(!room){
   const n=Math.floor(t/4.3),age=t%4.3;
   for(let i=0;i<2;i++){
    const u=(age-.25-i*.59)/1.36;if(u<0||u>1)continue;
    const x=w*(.05+hash(n,i,45)*.26+u*.67),y=h*(.05+hash(n,i,75)*.32+u*.42);
    c.globalAlpha=Math.min(1,u*8,(1-u)*5);
    const l=c.createLinearGradient(x-w*.18,y-h*.113,x,y);
    l.addColorStop(0,'#ffffff00');l.addColorStop(1,'#fff');
    line(x-w*.18,y-h*.113,x,y,l,1.6);
    c.fillText('✦',x-4,y+4);
    for(let j=1;j<13;j++)c.fillRect(x-j*w*.013,y-j*h*.00815+sin(j*34)*3,1.5,1.5);
   }
   c.globalAlpha=1;
  }
 }
 function sea(t,o){
  const p=projection(w,h),m=p.mobile;
  const W=w*(m?.63:.408),H=h*(m?.37:.47),X=w*(m?.34:.552),Y=h*(m?.213:.064);
  const sun=o.day,wet=o.rain,dusk=o.twilight,wind=.75+Math.min(1.3,o.wind/18);
  const sx=W*(.65+(px-.5)*.055),sy=H*.286;
  c.save();
  // Hide the sea behind the monitor and the front of the desk.
  c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h*.535);
  for(const [x,y] of [p.side[2],p.top[1],p.top[0],p.front[0]])c.lineTo(x*w,y*h);
  c.lineTo(0,h*.42);c.closePath();c.clip();c.translate(X,Y);
  function arch(gap){
   c.beginPath();c.moveTo(-gap,H);c.lineTo(-gap,H*.25);
   c.ellipse(W/2,H*.25,W/2+gap,H*.25+gap,0,PI,2*PI);
   c.lineTo(W+gap,H);c.closePath();
  }
  for(const [d,col] of [[14,'#382941'],[10,'#af7778'],[6,'#ffe1b3'],[3,'#453249']]){
   arch(d);c.fillStyle=col;c.fill();
  }
  arch(0);c.clip();
  const sky=c.createLinearGradient(0,0,0,H*.40);
  const colors=wet?['#212a55','#516398','#b4dae6']:dusk?['#372276','#eb5681','#ffce7a']:sun?['#245fc4','#4dbbff','#fff7d4']:['#100e38','#32378e','#a688dc'];
  colors.forEach((v,i)=>sky.addColorStop(i*.5,v));c.fillStyle=sky;c.fillRect(0,0,W,H);
  const R=Math.min(W,H)*.066;
  const halo=c.createRadialGradient(sx,sy,0,sx,sy,R*3.8);
  halo.addColorStop(0,sun?'#fff7c7':'#c1edff');halo.addColorStop(1,'#fffbdd00');
  c.fillStyle=halo;c.fillRect(0,0,W,H);
  c.fillStyle=sun?'#fffbd6':'#eefaff';c.beginPath();c.arc(sx,sy,R,0,PI*2);c.fill();
  if(!sun){c.fillStyle='#5552a1';c.beginPath();c.arc(sx+R*.39,sy-R*.34,R*.87,0,PI*2);c.fill()}
  c.font='bold 11px monospace';
  for(let i=0;i<185;i++){
   const x=wrap(hash(i,4)*W+t*(i%3+1)*wind*3,W),y=hash(i,3)*H*.37;
   c.fillStyle=hash(i,5)>.6?'#ffffffaf':'#fff7';
   if(!sun&&!wet)c.fillText(i%19?'.':'+',x,y);
   if(y>H*.21&&sin(x*.03-t*.78+y*.06)>.18)c.fillText(wet?'==':'~~',x,y);
  }
  const water=c.createLinearGradient(0,H*.39,0,H*.83);
  water.addColorStop(0,sun?'#207fc1':'#334ca4');water.addColorStop(1,sun?'#00c7cb':'#101a48');
  c.fillStyle=water;c.fillRect(0,H*.39,W,H);
  line(0,H*.39,W,H*.39,'#fff9da',1.6);
  for(let i=0;i<440;i++){
   const v=hash(i,49),y=H*(.396+v*.43),x=wrap(hash(i,7)*W+sin(t*2+v*31)*13,W);
   const light=abs(x-sx+sin(y*.18+t)*12)<W*(.025+.19*v);
   c.fillStyle=light?(sun?'#fffcd5':'#e8f6ff'):'#8cdcff';
   c.globalAlpha=.5+.48*sin(i*9+t*3.7+v);
   c.fillText(i%3?'~':'---',x,y);
  }
  c.globalAlpha=1;
  c.fillStyle=hatch;c.fillRect(0,0,W,H);
  const fly=(t%5.4-.18)/1.27;
  if(!o.still&&fly>0&&fly<1){
   const x=W*(.09+.78*fly),y=H*(.043+.29*fly);
   c.globalAlpha=sin(PI*fly);line(x-W*.16,y-H*.059,x,y,'#fff9d7',2);
   c.fillStyle='#fff';c.fillText('✦',x-4,y+4);c.globalAlpha=1;
  }
  const frame='#302842';
  for(let j=1;j<8;j++)line(W/2,H*.19,W/2+cos(j*PI/8)*W*.58,H*.19-sin(j*PI/8)*H*.3,frame,3);
  line(0,H*.19,W,H*.19,frame,6);
  for(let i=0;i<5;i++){
   const x=wrap(t*W*.063+i*20,W*1.4)-W*.19,y=H*.31+sin(i*4+t)*8;
   const beat=sin(t*5+i)*4;
   line(x-6,y-2+beat,x,y,frame,1.6);line(x,y,x+6,y-2+beat,frame,1.6);
  }
  line(0,H*.64,W,H*.64,frame,5);
  for(let i=0;i<24;i++)line(i*W/24,H*.64,i*W/24,H,frame,2);
  for(const side of [0,1]){
   const x=side*W,k=side?-1:1;
   line(x,H*.19,x+k*W*.112,H*.27,'#ffeac6',4);
   line(x+k*W*.112,H*.27,x+k*W*.112,H,'#ffeac6',4);
   line(x,H*.51,x+k*W*.112,H*.54,'#ffeac6',3);
  }
  if(wet)for(let i=0;i<140;i++){
   const y=wrap(t*(180+i%90)+hash(i,11)*H,H),x=hash(i,17)*W-y*.16;
   line(x,y,x-3,y+14,'#d4f4ffb0');
  }
  c.restore();
  // Each folded strip lags the moving hem. The rail remains anchored.
  c.save();c.translate(X,Y);
  for(let i=0;i<22;i++){
   const x=W*(.903+i*.006),f=cos(i*.95),sway=(v)=>W*v*(.052*sin(t*wind*1.65-v*4+i*.028)+.032*sin(t*2.4-v*6)-.04);
   c.beginPath();
   for(let j=0;j<=24;j++){const v=j/24;c.lineTo(x+sway(v),H*(.07+v*(.94+f*.018)))}
   c.strokeStyle='hsl('+(dusk?17:338)+' 68% '+(68+f*20)+'%)';c.lineWidth=W*.0085;c.stroke();c.strokeStyle=hatch;c.stroke();
   if(i%3===0){c.fillStyle='#fff9';for(let k=2;k<24;k++)c.fillText(':',x+sway(k/24),k*H/25+H*.07)}
  }
  c.restore();
 }
 return (phase,t,o,cam,active)=>{
  const boot=phase==='boot'&&art.style.transform!=='';
  const room=phase==='room'||boot;
  layer.style.transform=boot?art.style.transform:'';
  layer.style.transformOrigin=boot?art.style.transformOrigin:'';
  layer.style.filter=boot?'grayscale(1)':'';
  layer.style.display=room||phase==='galaxy'?'block':'none';if(!room&&phase!=='galaxy')return;
  if(w!==art.clientWidth||h!==art.clientHeight){layer.width=w=art.clientWidth;layer.height=h=art.clientHeight}
  const ease=1-Math.exp(-Math.max(0,t-last)*9);last=t;
  px+=(o.pointer[0]-px)*ease;py+=(o.pointer[1]-py)*ease;
  c.clearRect(0,0,w,h);
  if(room)sea(t,o);
  if(!o.still&&!boot)stars(t,room,o.pointer,cam,active);
 };
}

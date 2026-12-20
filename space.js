(()=>{
'use strict'
const $=id=>document.getElementById(id), motion=matchMedia('(prefers-reduced-motion: reduce)')
const sky=document.createElement('canvas'),g=sky.getContext('2d'),lost=$('singularity'),scene=$('scene')
sky.id='stars';sky.ariaHidden='true';document.body.prepend(sky)
const {sin,cos,exp,hypot,PI}=Math
let mouseX=-999,mouseY=-999,lastInput=0,stop=motion.matches,stars=[],width,height,prev=-1,time=0,next=4.7,meteor=null,dirty=true
const rand=Math.random
function setup(){
 width=innerWidth;height=innerHeight
 let d=Math.min(devicePixelRatio,1.5)
 sky.width=width*d;sky.height=height*d;g.setTransform(d,0,0,d,0,0)
 let count=Math.min(850,Math.ceil(width*height/(width<700?1130:1610)))
 stars=Array.from({length:count},(_,i)=>({x:rand()*width,y:rand()*height,r:.38+Math.pow(rand(),5)*1.16,phase:rand()*6.28,shine:i%39===0}))
 dirty=true
}
setup();addEventListener('resize',setup)
addEventListener('pointermove',e=>{mouseX=e.clientX;mouseY=e.clientY;lastInput=performance.now()},{passive:true})
addEventListener('pointerout',e=>{if(!e.relatedTarget)mouseX=mouseY=-999})
addEventListener('scroll',()=>{mouseX=mouseY=-999;lastInput=performance.now()},{passive:true})
function starfield(){
 g.clearRect(0,0,width,height);g.fillStyle='#fff'
 for(const s of stars){
  let x=s.x,y=((s.y+height+time*s.r*.9-(stop?0:scrollY)*.037*s.r)%height+height)%height
  let dx=mouseX-x,dy=mouseY-y,pull=stop?0:Math.max(0,1-hypot(dx,dy)/125)
  x+=dx*pull*.43;y+=dy*pull*.43
  const edge=x<width*.09||x>width*.91
  g.globalAlpha=Math.min(.91,(edge?.38:.21)+s.r*.20+.115*sin(time*(.6+s.r)+s.phase)+pull*.35)
  g.beginPath();g.arc(x,y,s.r+.6*pull,0,PI*2);g.fill()
  if(s.shine){g.fillRect(x-3.5,y-.4,7,.8);g.fillRect(x-.4,y-3.5,.8,7)}
 }
 // Small constellations at the edges of the viewport.
 for(let side=0;side<2;side++){
  const gap=Math.min(1,width/1100),origin=(scrollY*(stop?0:-.083)+side*height*.53+height*.24+time*1.4)%(height+235)
  const y0=origin< -140?origin+height+235:origin
  const drawX=x=>side?width-x*gap:x*gap
  g.strokeStyle='white';g.lineWidth=.65;g.globalAlpha=.19;g.beginPath()
  let cluster=[[10,7],[41,33],[25,71],[65,118],[74,82],[25,71]]
  for(let [x,y] of cluster)g.lineTo(drawX(x),y0+y*gap)
  g.stroke()
  for(let [x,y] of cluster){g.globalAlpha=.63;g.beginPath();g.arc(drawX(x),y0+y*gap,1.15,0,PI*2);g.fill()}
 }
 if(stop)return
 if(time>=next){
  meteor={t:time,x:width*(.24+rand()*.74),y:height*(.02+rand()*.68),s:.24+rand()*.46}
  next=time+6+rand()*7
 }
 if(!meteor)return
 let f=(time-meteor.t)/1.45
 if(f>=1){meteor=null;return}
 const length=Math.min(450,width*.66),x=meteor.x-f*length,y=meteor.y+f*length*meteor.s,tail=Math.min(138,length*.41)
 g.globalAlpha=.76*sin(f*PI)
 let glow=g.createLinearGradient(x,y,x+tail,y-tail*meteor.s)
 glow.addColorStop(0,'white');glow.addColorStop(.3,'#ffffff66');glow.addColorStop(1,'#ffffff00')
 g.strokeStyle=glow;g.lineWidth=1.25;g.beginPath();g.moveTo(x,y);g.lineTo(x+tail,y-tail*meteor.s);g.stroke()
 g.beginPath();g.arc(x,y,1.65,0,PI*2);g.fill()
}
const glyph=' .,:;~+=*o%#8@'
function ink(ctx,x,y,b){
 let k=Math.max(0,Math.min(13,Math.round(b*13)))
 if(!k)return
 ctx.globalAlpha=.42+.044*k;ctx.fillText(glyph[k],x,y)
}
function miniSaturn(ctx){
 for(let j=-16;j<=16;j++)for(let i=-36;i<=36;i++){
  let x=i*7,y=j*11,u=.945*x-.327*y,v=.327*x+.945*y,R=hypot(u,4.8*v),r=hypot(u,v)
  const ring=R>140&&R<249&&(v>0||r>119)&&Math.abs(R-200)>6
  if(ring||r<=119)ink(ctx,x,y,ring?.7+.26*sin(R*.29+time*.4):.52-u*.004-v*.003+.18*cos(v*.22+time))
 }
}
function draw(node,kind,phase=0){
 const rect=node.getBoundingClientRect()
 if(rect.width<1||rect.bottom<0||rect.top>innerHeight)return
 let w=Math.round(rect.width*Math.min(2,devicePixelRatio)),h=Math.round(rect.height*Math.min(2,devicePixelRatio))
 if(node.width!==w||node.height!==h){node.width=w;node.height=h}
 let c=node.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
 const scale=Math.min(w/520,h/366)
 c.setTransform(scale,0,0,scale,w/2,h/2);c.fillStyle='white';c.textAlign='center';c.textBaseline='middle'
 c.font='bold 6px monospace'
 if(kind==='mini'){c.font='bold 12px monospace';miniSaturn(c);return}
 let mx=mouseX-rect.left,my=mouseY-rect.top,active=!stop&&mx>=0&&my>=0&&mx<rect.width&&my<rect.height
 let ox=active?mx/rect.width-.5:0,oy=active?my/rect.height-.5:0
 const T=time*.52,land=kind==='landscape',a=.18+oy*.58
 const spacing=rect.width<450?4.5:3.4
 c.font='bold '+spacing*1.84+'px monospace'
 for(let y=-178;y<180;y+=spacing*1.55)for(let x=-252;x<252;x+=spacing){
  let v=0
  if(land){
   if(hypot(x-27-ox*39,y+54)<82&&(y<-68||Math.floor(y/6)%3))v=.94-(y+144)*.0027
   for(let k=0;k<24;k++){
    let f=k/24,q=x-ox*55*f
    let b=2+172*f-55*sin(q*.019+f*5+.38*sin(T))*cos(q*.006+.35*cos(T))-22*sin(q*.039-f*5+.36*sin(T))-33*cos(q*.009+f*6)+oy*f*23
    if(y>b)v=(y-b<4.3||Math.abs(sin(q*.064+f*2))<.07)?.9-f*.29:0
   }
   v*=Math.min(1,(180-y)/40,(254-Math.abs(x))/46)
  }else{
   let u=x*cos(a)-y*sin(a),b=x*sin(a)+y*cos(a),r=hypot(u,b),phi=Math.atan2(b,u)
   let beam=exp(-Math.abs(b-5*cos(u/73))/(4+Math.abs(u)*.05))*(1.4-Math.abs(u)/220)
   let arc=exp(-Math.abs(r-94)/(10+5*sin(5*phi+T)))*(b<0)
   let lower=exp(-Math.abs(b-55*Math.pow(Math.max(0,1-(u/110)**2),1.5))/7)*Math.min(1,Math.max(0,(110-Math.abs(u))/22))
   v=(.82+.21*sin(.44*r+3*phi+T*2)+.09*cos(.85*r+T*3))*(arc+beam*1.65+.64*lower+.9*exp(-Math.abs(r-74)/3))*Math.min(1,(250-Math.abs(u))/45)
  }
  if(v<.04)continue
  const seed=sin(x*36.27+y*5.33)*7643,bits=seed-Math.floor(seed)
  if(phase>bits)continue
  ink(c,x+phase*95*sin(seed),y+phase*96*cos(seed),v)
 }
 if(!land)for(let i=0;i<104;i++){
  let f=(time*.155+i*.61803)%1,r=69+(1-f)**2*163,ang=10*i+f*f*5+ox
  let x=cos(ang)*r,y=sin(ang)*r*.71
  if(hypot(x,y)>70&&phase<.35)ink(c,x,y,.25+.5*f)
 }
}
let mode='',to='',start=0,old=0
function open(kind){
 if(!scene.open){scene.showModal();document.body.classList.add('viewing');mode='';$('sceneClose').focus()}
 to=kind;start=performance.now();dirty=true
}
function sceneFrame(now){
 let f=stop?1:Math.min(1,(now-start)/780)
 if(f>=.5){mode=to;$('titleScene').textContent=mode==='landscape'?'02 / LUNAR TERRAIN':'01 / EVENT HORIZON'}
 draw($('vista'),mode||to,mode===to?1-f:f*2)
}
if(scene){
 document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>open(b.dataset.scene))
 $('sceneClose').onclick=()=>scene.close()
 scene.onclose=()=>{document.body.classList.remove('viewing');dirty=true}
}
function setPause(v){
 stop=v;dirty=true;document.body.classList.toggle('still',v)
 if(lost)$('freeze').textContent=stop?'[ resume motion ]':'[ pause motion ]'
}
if(lost){
 $('freeze').onclick=()=>setPause(!stop)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')location.assign('/')})
}
setPause(stop);motion.addEventListener('change',()=>setPause(motion.matches))
function loop(now){
 requestAnimationFrame(loop)
 if(document.hidden||(!dirty&&stop)||now-prev<(innerWidth<700?55:38))return
 if(!stop)time+=Math.min(80,now-prev)/1000
 prev=now;starfield()
 if(dirty||now-old>72){
  old=now
  if(lost)draw(lost,'blackhole')
  if(scene?.open)sceneFrame(now)
  if($('tiny'))draw($('tiny'),'mini')
 }
 dirty=false
}
window.spaceArt={open,setPause,refresh(){dirty=true},idle:()=>stop?0:Math.min(1,Math.max(0,(performance.now()-lastInput-2000)/1400)),attract(x,y){
 if(stop)return 0
 return Math.max(0,1-hypot(x-mouseX,y-mouseY)/94)
},get pointer(){return [mouseX,mouseY]}}
requestAnimationFrame(loop)
})()

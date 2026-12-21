const $=s=>document.querySelector(s), canvas=$('#planet'), c=canvas.getContext('2d'), main=$('main'),skip=$('#skip'),pause=$('#pause'),reduce=matchMedia('(prefers-reduced-motion: reduce)'),dialog=$('dialog[aria-label]')
const space=window.spaceArt;let px=0,py=0,tilt=0,pan=0,W,H,r,boot=false,start=0,last=0,paused=reduce.matches,angle=0,points=[],seed=42
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const {sin,cos,sqrt,atan2,PI,exp,hypot}=Math
function resize(){
 W=innerWidth;H=innerHeight;let d=Math.min(W<760?1.5:2,devicePixelRatio)
 canvas.width=W*d;canvas.height=H*d;canvas.style.width=W+'px';canvas.style.height=H+'px';c.setTransform(d,0,0,d,0,0)
 r=$('#target').getBoundingClientRect();last=-100
}
const res=innerWidth<620?49:79
for(let j=-Math.ceil(res*.47);j<=res*.47;j++)for(let i=-res;i<=res;i++){
 let x=i/res,y=j*1.57/res,u=.94*x-.342*y,v=.342*x+.94*y,R=Math.hypot(u,v*4.8),z=sqrt(.232-u*u-v*v),ring=R>.58&&R<.995&&(v>0||isNaN(z))&&(R<.801||R>.84),star=!ring&&isNaN(z)

 if(star&&random()>.006)continue
 points.push({x,y,u,v,z,R,ring,star,lon:atan2(u,z),a:random()*2-1,b:random()*2-1,n:random()})
}
function smooth(t){return .5-.5*cos(PI*Math.max(0,Math.min(1,t)))}
function finish(){boot=false;main.style.clipPath="none";main.inert=false;skip.hidden=true;last=-100;try{sessionStorage.orbitVisited='1'}catch{}}
function play(){scrollTo(0,0);resize();boot=true;start=performance.now();main.style.clipPath="inset(0 100% 0 0)";skip.hidden=false;last=-100}
function frame(now){
 requestAnimationFrame(frame)
 if(document.hidden||!rain.hidden||$('#scene').open)return
 let ms=now-start
 if(boot&&ms>=3500)finish()
 if(boot&&last>=0&&now-last<39)return
 if(!boot&&(r.bottom<0||r.top>H||dialog.open)){if(last!==-2)c.clearRect(0,0,W,H);last=-2;return}
 if(!boot&&last>=0&&(paused||now-last<(W<760?80:55)))return
 if(!paused&&!boot){tilt+=(py*.15-tilt)*.18;pan+=(px*12-pan)*.18}
 if(!paused&&last>=0)angle+=Math.min(100,now-last)*.00032
 last=now;c.clearRect(0,0,W,H)
 let move=boot?smooth((ms-2450)/1050):1
 let size=Math.min(W*.91,H*1.08,740)*(1-move)+r.width*move
 let X=W/2*(1-move)+(r.left+r.width/2)*move,Y=H*.46*(1-move)+(r.top+r.height/2)*move
 if(boot){
 main.style.clipPath="inset(0 "+(100-100*move)+"% 0 0)"; c.save()
 let w=W*smooth(ms/260),h=2+H*smooth((ms-230)/490)
 if(ms<720){
 c.shadowBlur=15;c.shadowColor='white';c.fillStyle='rgba(255,255,255,'+(1-smooth((ms-480)/240))+')'
 for(let k of [-1,1])c.fillRect((W-w)/2,(H+k*h)/2,w,2)
 c.shadowBlur=0;c.beginPath();c.rect((W-w)/2,(H-h)/2,w,h);c.clip()
 c.fillStyle='#181818';for(let i=0;i<3000;i++)c.fillRect(Math.random()*W,Math.random()*H,4,1)
 }
 }
 c.font='bold '+(size/(res*1.21))+'px monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff'
 const stillness=space.idle(),[mx,my]=space.pointer
 if(!boot){c.save();c.translate(X+pan+stillness*5*sin(angle*.83),Y+stillness*7*cos(angle*1.3));c.rotate(tilt);c.translate(-X,-Y)}
 for(let p of points){
 let {x,y,u,v,z,R,ring,star,lon,a,b,n}=p
 let f=boot?1-smooth((ms-650-a*120)/1550):0,t=f*(2.6+a)
 let dx=(x*cos(t)-y*sin(t))*(1+f)+a*f,dy=(y*cos(t)+x*sin(t))*(1+f)+b*f*.72
 const radius=hypot(u,v),light=Math.min(1,Math.max(.035,.30-u*1.48-v*.94+z*.28))
 const bands=sin(v*64+z*8+.35*sin(3*lon+angle))+.52*sin(v*181+z*26)+.36*cos(9*lon+angle*2+v*37)
 const shadow=v>0&&v<.28&&hypot(u,(v-.19*z)*4.8)>.58?.46:1
 const brightness=star?.38:ring?(.66+.19*sin(R*179)+.23*cos(R*64)+.15*sin(atan2(v*4.8,u)*5+angle+R*10)+.13*n)*(u>.28&&v<0?.27:1):
 (.79+.14*bands+.15*n)*light*shadow+.7*exp(-Math.abs(radius-.482)/.009)
 const xx=X+dx*size/2.1,yy=Y+dy*size/2.1,pull=boot?0:space.attract(xx,yy)*.22
 c.globalAlpha=(.97-.32*f)*(star?.75:1)
 c.fillText(f>.55?'.':star?n>.87?'+':'.':' .,:;~+=*o%#8@'[Math.max(0,Math.min(13,Math.round(brightness*13)))],xx+(mx-xx)*pull,yy+(my-yy)*pull)
 }
 if(!boot)c.restore();c.globalAlpha=1
 if(boot){
 c.restore();c.font='13px monospace';c.textAlign='center';c.fillStyle='rgba(255,255,255,'+smooth((ms-680)/240)*(1-smooth((ms-2440)/300))+')'
 c.fillText(ms<2160?'[ ACQUIRING ORBIT ]':'[ ORBIT LOCKED ]',W/2,Math.min(H*.84,H*.46+size*.32+25))
 }
}
function toggle(v){paused=v;space.setPause(v);pause.textContent=paused?'[ resume motion ]':'[ pause motion ]';last=-100}
toggle(paused);pause.onclick=()=>toggle(!paused);skip.onclick=finish;main.addEventListener('pointerdown',()=>{if(boot)finish()});$('#replay').onclick=play
addEventListener('resize',resize);addEventListener('scroll',()=>{r=$('#target').getBoundingClientRect();last=-100})
reduce.onchange=()=>{toggle(reduce.matches);if(reduce.matches)finish()}
resize();let first=false; // Plain view is immediate.
if(first&&!paused&&!location.hash)play()
addEventListener('scroll',()=>{if(boot&&scrollY>5)finish()},{passive:true})
function revealProject(){
 const a=document.getElementById(location.hash.slice(1))
 if(a?.matches('article[id]')&&a.closest('details')){a.closest('details').open=true;a.scrollIntoView()}
}
addEventListener('hashchange',revealProject);revealProject()
requestAnimationFrame(frame)
$('#reach').onclick=()=>dialog.showModal();$('#close').onclick=()=>dialog.close()
$('#target').onpointermove=e=>{if(e.pointerType==='mouse'){px=(e.clientX-r.left)/r.width*2-1;py=(e.clientY-r.top)/r.height*2-1}}
$('#target').onpointerleave=()=>{px=py=0}
$('#copy').onclick=async()=>{let url='https://harshit-2118.github.io/';try{await navigator.clipboard.writeText(url);$('#notice').textContent='Link copied.'}catch{$('#notice').textContent=url}}
function crt(on){document.body.classList.toggle('crt',on);$('#crt').textContent=on?'[ CRT on ]':'[ CRT off ]';$('#crt').setAttribute('aria-pressed',String(on));try{localStorage.orbitCRT=on?'1':'0'}catch{}}
$('#crt').onclick=()=>crt(!document.body.classList.contains('crt'));try{crt(localStorage.orbitCRT==='1')}catch{}
const log=$('#log'),cmd=$('#cmd')
const rain=$('#rain'),drops=$('#drops'),ink=drops.getContext('2d')
let timer
function rainEnd(){clearInterval(timer);rain.hidden=true;main.inert=false;cmd.focus()}
function rainStart(){
 const w=drops.width=innerWidth,h=drops.height=innerHeight
 rain.hidden=false;main.inert=true;$('#endRain').focus()
 const streams=Array.from({length:Math.ceil(w/17)},()=>Math.random()*h)
 function step(){
  ink.fillStyle='rgba(0,0,0,.13)';ink.fillRect(0,0,w,h);ink.font='14px monospace'
  streams.forEach((y,i)=>{ink.fillStyle=i%3?'#bbb':'#fff';ink.fillText('01#*+%$@:.'.charAt(Math.floor(Math.random()*10)),17*i,y);streams[i]=y>h+100?-Math.random()*150:y+16})
 }
 for(let i=0;i<18;i++)step()
 if(!paused)timer=setInterval(step,72)
}
$('#endRain').onclick=rainEnd
const past=[],names='help whoami about projects contributions experience research cv resume skills contact github linkedin replay pause resume-motion clear history neofetch activity matrix landscape blackhole theme exit'.split(' ').concat(['theme crt','theme normal'])
let pos=0,draft=''
cmd.onkeydown=e=>{
 if(e.key==='Tab'&&!e.shiftKey&&cmd.value.trim()){
 let matches=names.filter(n=>n.startsWith(cmd.value.toLowerCase()))
 if(matches.length===1&&matches[0]!==cmd.value){e.preventDefault();cmd.value=matches[0]}
 else if(matches.length>1&&!matches.includes(cmd.value)){log.textContent=matches.join('  ')}
 }
 if(['ArrowUp','ArrowDown'].includes(e.key)&&past.length){e.preventDefault();if(pos===past.length)draft=cmd.value;pos=Math.min(past.length,Math.max(0,pos+(e.key==='ArrowUp'?-1:1)));cmd.value=past[pos]??draft}
}
const shutdown=$('#shutdown')
$('#exitBtn').onclick=()=>run('exit')
$('#reconnect').onclick=()=>shutdown.close()
let exitFrame,exitEffects=[]
function resetExit(){
 cancelAnimationFrame(exitFrame)
 exitEffects.forEach(effect=>effect.cancel())
 exitEffects=[]
 $('#collapse').width=1
}
shutdown.addEventListener('close',resetExit)
function disconnect(){
 resetExit()
 shutdown.showModal()
 if(paused||reduce.matches)return
 const screen=$('#collapse'),ctx=screen.getContext('2d')
 const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2)
 screen.width=w*dpr;screen.height=h*dpr
 const scale=Math.min(w/420,h/340,1.4)
 ctx.setTransform(scale*dpr,0,0,scale*dpr,w*dpr/2,h*dpr/2)
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 8px monospace'
 // Keep the visible slice of the document centered even at the bottom of the page.
 for(const layer of [main,$('#stars'),canvas]){
  const box=layer.getBoundingClientRect()
  const origin=(w/2-box.x)+'px '+(h/2-box.y)+'px'
  const clip='inset('+[-box.y,box.right-w,box.bottom-h,-box.x].map(v=>Math.max(0,v)+'px').join(' ')+')'
  exitEffects.push(layer.animate([
   {transform:'rotate(0deg) scale(1)',opacity:1},
   {transform:'rotate(-12deg) scale(.81)',opacity:.88,offset:.38},
   {transform:'rotate(-78deg) scale(.28)',opacity:.65,offset:.74},
   {transform:'rotate(-195deg) scale(0)',opacity:0}
  ].map(k=>({...k,transformOrigin:origin,clipPath:clip})),{duration:960,fill:'forwards'}))
 }
 exitEffects.push(shutdown.animate([{backgroundColor:'transparent'},{backgroundColor:'transparent',offset:.94},{backgroundColor:'#000'}],1000))
 exitEffects.push($('#reconnect').animate([{opacity:0},{opacity:0}],1000))
 const start=performance.now()
 function frame(now){
  if(!shutdown.open)return
  const t=Math.max(0,Math.min(1,(now-start)/1000))
  ctx.clearRect(-w/scale,-h/scale,2*w/scale,2*h/scale)
  if(t===1)return
  ctx.save()
  const size=Math.min(1,.1+t*4)*(1-Math.pow(t,8))
  ctx.scale(size,size)
  ctx.rotate(-.22-t*t*.65)
  ctx.fillStyle='#000';ctx.beginPath();ctx.arc(0,0,44,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#fff'
  for(let i=0;i<650;i++){
   const r=46+(i%47)*2.1,a=i*2.4-(t+t*t)*230/r
   const x=Math.cos(a)*r,y=Math.sin(a)*r*(i%4?.22:.91)
   if(Math.hypot(x,y)<44)continue
   ctx.globalAlpha=.22+.78*(i%13)/12
   ctx.fillText(' .:+*#'[i%6],x,y)
  }
  ctx.globalAlpha=1
  for(let i=0;i<76;i++){
   const a=i*Math.PI/38-t*3
   ctx.fillText(i%3?'*':'@',44*Math.cos(a),44*Math.sin(a))
  }
  ctx.restore()
  exitFrame=requestAnimationFrame(frame)
 }
 frame(start)
}
function run(s){
 s=s.toLowerCase().trim();cmd.value=''
 if(!s)return
 $('#profileArt').hidden=s!=='neofetch'
 past.push(s);if(past.length>50)past.shift();pos=past.length
 if(s==='exit'){disconnect();return}
 if(s==='theme crt'||s==='theme normal')crt(s==='theme crt')
 if(s==='sudo hire-me'){$('#reach').click();return}
 if(s==='42'){log.textContent='42 — Signal received. Welcome, hitchhiker.';return}
 if(s==='neofetch'){
 $('#summaryPR').textContent=$('#split').textContent;log.textContent='';space.refresh();cmd.focus();$('#profileArt').scrollIntoView({block:'center'});return
 }
 const actions={landscape:()=>space.open('landscape'),blackhole:()=>space.open('blackhole'),activity:()=>{$('#activity').focus();$('#activity').scrollIntoView()},matrix:rainStart,about:()=>$('#about').scrollIntoView(),research:()=>$('#research').scrollIntoView(),experience:()=>$('#experience').scrollIntoView(),cv:()=>$('#cv').click(),resume:()=>$('#cv').click(),contributions:()=>$('#contributions').scrollIntoView(),projects:()=>$('#work').scrollIntoView(),contact:()=>dialog.showModal(),replay:play,pause:()=>toggle(true),'resume-motion':()=>toggle(false),clear:()=>log.textContent=''}
 if(Object.hasOwn(actions,s)){actions[s]();const dest=$(s==='projects'?'#work':'#'+(s==='about'||s==='experience'||s==='research'||s==='contributions'?s:'cmd'));if(dest!==cmd)dest.focus();return}
 const info={help:names.join('  ')+'\nHidden signal: try 42.',history:past.map((v,i)=>(i+1)+'  '+v).join('\n'),theme:'theme crt  /  theme normal','theme crt':'CRT enabled','theme normal':'CRT disabled',whoami:'Harshit Upadhyay — Python and ML testing',skills:'Python · regression testing · ML evaluation · scientific computing',github:$('#gh').href,linkedin:$('#li').href}
 log.textContent='$ '+s+'\n'+(Object.hasOwn(info,s)?info[s]:'Unknown command. Type help.');cmd.focus();log.scrollIntoView({block:'nearest'})
}
$('#fetchBtn').onclick=()=>run('neofetch')
 $('form').onsubmit=e=>{e.preventDefault();run(cmd.value)};$('#help').onclick=()=>run('help')
addEventListener('keydown',e=>{
 if(!rain.hidden){if(e.key==='Escape'){e.preventDefault();rainEnd()}return}
 if(boot&&e.key==='Tab')finish()
 if(boot){if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();finish()}return}
 if(shutdown.open||dialog.open||$('#scene').open)return
 if(['F1','F2','F3'].includes(e.key)){e.preventDefault();$('nav').querySelectorAll('a,button')[Number(e.key[1])-1].click()}
})

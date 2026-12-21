import {createTide} from "./tide.js";
import {Grid,effectArt} from './art.js';
import {room as drawRoom,layout} from './cinematic-room.js';
import {galaxy,tunnel,bodyArt} from './cinematic-space.js';
import {city as cityArt} from './cinematic-city.js';
import {weather} from './bengaluru.js';
import {foldScene} from './cinematics.js';
import {loadModule,moduleFor,tourSequence,notebook} from './milestone-b.js';

const $=(s,scope=document)=>scope.querySelector(s), $$=(s,scope=document)=>Array.from(scope.querySelectorAll(s));
const worlds=[
 {id:'about',label:'About',body:'Saturn',kind:'saturn',x:0,y:0,rad:.183},
 {id:'projects',label:'Projects',body:'Earth',kind:'earth',x:-.66,y:.30,rad:.116},
 {id:'contributions',label:'Open source',body:'Moon',kind:'moon',x:-.86,y:-.17,rad:.092,path:'/open-source/'},
 {id:'experience',label:'Experience',body:'Sun',kind:'sun',x:.52,y:-.53,rad:.103},
 {id:'research',label:'Research',body:'Black hole',kind:'void',x:.83,y:.07,rad:.094,path:'/research/'},
 {id:'github',label:'GitHub',body:'Satellite',kind:'satellite',x:-.48,y:-.56,rad:.085},
 {id:'contact',label:'Contact',body:'Space station',kind:'station',x:.48,y:.55,rad:.107},
 {id:'notes',label:'Notes',body:'Asteroid belt',kind:'belt',x:-.24,y:.67,rad:.093,path:'/notes/'}
];
const projects=[
 {id:'llm-budget-lab',label:'LLM Budget Lab',tag:'MODEL ROUTING',short:'Budget Lab',kind:0},
 {id:'reviewsense-imdb',label:'ReviewSense',tag:'SENTIMENT + LIME',short:'ReviewSense',kind:1},
 {id:'ipo-analysis',label:'IPO Atlas',tag:'MARKET BACKTEST',short:'IPO Atlas',kind:2},
 {id:'quasi-hex-project',label:'Quasi-Hex',tag:'GEOSPATIAL GRID',short:'Quasi-Hex',kind:3},
 {id:'quantum-safe',label:'QuantumSafe Scanner',tag:'STATIC INVENTORY',short:'QuantumSafe',kind:4}
];
const notes=['onnx','zarr','lowercase','routing'];
const getWorld=id=>worlds.find(n=>n.id===id),getProject=id=>projects.find(n=>n.id===id);
const canonical='https://harshit-2118.github.io';
const read=k=>{try{return sessionStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const classicFirst=document.documentElement.dataset.huDefault==='classic';
const route=s=>{
 if(s.view==='room'||s.view==='galaxy')return s.view==='room'?(classicFirst?'/?hu=room':'/'):'/?hu=galaxy';
 const q=new URLSearchParams({hu:s.world});if(s.item)q.set('item',s.item);return '/?'+q;
};
const fromURL=q=>{
 const w=q.get('hu'),item=q.get('item');
 if(w==='galaxy')return {view:'galaxy'};
 if(getWorld(w)&&item&&((w==='projects'&&getProject(item))||(w==='notes'&&notes.includes(item))))return {view:'detail',world:w,item};
 return getWorld(w)?{view:'world',world:w}:{view:'room'};
};
function appendScript(path,onload){const s=document.createElement('script');s.src=path;s.onload=onload;document.head.append(s);}
function plain(){appendScript('/space.js',()=>appendScript('/hu/plain-terminal.js'));appendScript('/activity.js');}
let app;
const query=new URLSearchParams(location.search);
try{if(query.get('view')==='plain'||(!query.has('hu')&&(location.hash||classicFirst)))plain();else start(query)}
catch(e){console.warn('HU.EXE fell back to the original portfolio.',e);app?.remove();document.documentElement.classList.remove('hu-live');document.documentElement.removeAttribute('data-hu-first-paint');plain()}

function start(q){
 const original=$('main#home');
 const links={github:$('#gh',original).href,linkedin:$('#li',original).href,cv:'/Harshit-Upadhyay-CV.pdf',portfolio:canonical};
 const a=(url,label,attrs='')=>'<a class="hu-control hu-bordered" href="'+esc(url)+'" '+attrs+'>'+label+'</a>';
 const b=(action,text,attrs='')=>'<button class="hu-control hu-bordered" type="button" data-do="'+action+'" '+attrs+'>'+text+'</button>';
 app=document.createElement('div');app.id='hu-app';app.dataset.theme='room';app.dataset.phase='room';
 app.innerHTML=
 '<a class="hu-skip" href="#hu-main-focus" data-do="skip-content">Skip to main controls</a>'+
 '<div class="hu-viewport" role="main"><canvas class="hu-art" aria-hidden="true"></canvas><div class="hu-safe" aria-hidden="true"></div>'+
 '<header class="hu-chrome"><div class="hu-brand"><strong>HU.EXE</strong><span class="hu-brand-detail hu-hint">/ phosphor observatory</span></div>'+
 '<div class="hu-tabs"><button class="hu-control" data-do="home" hidden>Galaxy</button><button class="hu-control" data-do="terminal" hidden aria-label="Terminal">[&gt;_]</button><button class="hu-control hu-bordered" data-do="menu" aria-expanded="false" aria-controls="hu-menu">Menu</button>'+a('/?view=plain','Classic view','aria-label="Classic view"')+'</div></header>'+
 '<div class="hu-room"><div class="hu-signature"><span class="hu-hint">Bengaluru / IST</span><h1>Harshit <br>Upadhyay</h1><p>I evaluate language models and fix bugs in scientific Python libraries.</p><div class="hu-identity-links">'+a(links.cv,'CV ↓','download')+a(links.github,'GitHub ↗')+a(links.linkedin,'LinkedIn ↗')+'</div><div class="hu-opening-actions"><button class="hu-start" type="button" data-do="power">Power on <span aria-hidden="true">↗</span></button><a class="hu-project-shortcut" href="/?hu=projects" data-world="projects">See projects <span aria-hidden="true">→</span></a></div></div>'+
 '<button class="hu-power" type="button" data-do="power" aria-label="Power on and enter galaxy"><span aria-hidden="true">⏻</span></button>'+
 '<div class="hu-room-hotspots" aria-hidden="true">'+['lamp','rain','clock','sketch'].map(n=>'<button type="button" class="hu-desk-hit" data-do="'+n+'" data-hit="'+n+'" tabindex="-1" title="'+n+'"></button>').join('')+'</div>'+
 '<div class="hu-room-footer"><a class="hu-hint hu-room-wordmark" href="https://open-meteo.com/" target="_blank" rel="noopener">Weather by Open-Meteo</a><details class="hu-room-details"><summary>Desk controls</summary><div class="hu-room-tools" aria-label="Bedroom controls">'+b('lamp','Lamp','aria-pressed="true"')+b('rain','Rain','aria-pressed="false"')+b('clock','Clock: digital','aria-label="Switch IST clock mode" aria-pressed="false"')+b('sketch','Notebook','aria-expanded="false"')+b('motion','Pause motion','aria-pressed="false"')+'</div></details></div></div>'+
 '<aside class="hu-sketch" role="dialog" aria-label="Notebook sketch" hidden><div class="hu-menu-head"><span class="hu-hint">DESK / FIELD NOTES</span>'+b('sketch-close','Close')+'</div><h2>Notes from the window</h2><pre aria-hidden="true">         .      *\n       .----.     .\n  --===( SAT )====--- .\n       &apos;----&apos;    \n   .         ~  .      *</pre><p class="hu-notebook-status"></p>'+b('power','Open the chart')+'</aside>'+
 '<div class="hu-boot" hidden><div><span class="hu-hint">HU.EXE / boot sequence</span><b class="hu-boot-status">Waking CRT</b><div class="hu-boot-track" aria-hidden="true"><span></span></div></div>'+b('skip','Skip')+'</div>'+
 '<div id="hu-main-focus" tabindex="0" class="hu-map" role="region" aria-label="Galaxy map. Arrow keys pan, plus and minus zoom, Home centers." hidden><div class="hu-map-labels">'+worlds.map(n=>'<button class="hu-planet" id="planet-'+n.id+'" data-world="'+n.id+'" type="button" aria-label="'+esc(n.label+' — '+n.body)+'"><span class="hu-tag"><i>[ </i>'+esc(n.label)+'<i> ]</i></span></button>').join('')+'</div></div>'+
 '<div class="hu-map-heading" hidden><span class="hu-hint">Phosphor observatory</span><h2>The galaxy</h2><p><span class="hu-map-instructions">Pan and zoom to explore. </span>Pick a body or open Menu.</p></div>'+
 '<div class="hu-hud" hidden><div class="hu-telemetry"><button class="hu-radar hu-bordered" data-do="radar" aria-label="Radar: click to travel; press Enter to center"><span class="hu-radar-frame"></span>'+worlds.map(n=>'<span data-beacon="'+n.id+'" style="left:'+Math.round(50+n.x*48)+'%;top:'+Math.round(50+n.y*53)+'%"></span>').join('')+'<span class="hu-radar-label">RADAR</span></button><span class="hu-coords">CENTER / 100%</span></div><div class="hu-controls">'+b('minus','−','aria-label="Zoom out"')+b('plus','+','aria-label="Zoom in"')+b('center','Center')+b('exit','Exit')+'</div></div>'+
 '<div class="hu-city" hidden><div class="hu-city-heading" tabindex="-1"><span class="hu-hint">EARTH / PROJECT DISTRICT</span><h2>Projects after dark</h2><p>Enter a landmark to see the architecture, evidence and project notes.</p></div>'+
 '<div class="hu-buildings">'+projects.map(n=>'<button class="hu-building" data-project="'+n.id+'" id="building-'+n.id+'" type="button" aria-label="Open '+esc(n.label)+'"><span aria-hidden="true">'+esc(n.short)+'</span></button>').join('')+'</div>'+
 '<div class="hu-dock"><span class="hu-hint">LANDMARK DIRECTORY</span><div>'+projects.map(n=>'<a href="/projects/'+n.id+'/" data-project="'+n.id+'">'+esc(n.label)+'<span>'+esc(n.tag)+'</span></a>').join('')+'</div></div></div>'+
 '<div class="hu-world" role="region" aria-labelledby="hu-destination-name" tabindex="-1" hidden><div class="hu-world-heading"><span class="hu-hint hu-world-coordinates"></span><h1 id="hu-destination-name" class="hu-world-title"></h1><div class="hu-world-local-links"></div></div><div class="hu-world-stage"></div></div>'+
 '<div class="hu-tour" role="region" aria-label="Optional guided tour" hidden><div><span class="hu-hint hu-tour-step"></span><strong class="hu-tour-title"></strong><p class="hu-tour-copy"></p></div><div class="hu-actions">'+b('tour-toggle','Pause')+b('tour-next','Skip stop')+b('tour-stop','Exit tour')+'</div></div>'+
 '<div class="hu-reader" tabindex="-1" role="region" aria-label="Portfolio reading panel" hidden><div class="hu-paper"><div class="hu-panel-head"><span class="hu-hint hu-panel-location"></span><div class="hu-actions">'+b('back','Back')+b('home','Return to galaxy')+'</div></div><div class="hu-reading"></div></div></div>'+
 '<div class="hu-menu-screen" data-do="menu-close" aria-hidden="true" hidden></div>'+
 '<aside id="hu-menu" class="hu-menu" aria-labelledby="hu-menu-title" hidden><div class="hu-menu-head"><strong id="hu-menu-title">Destinations</strong>'+b('menu-close','Close','aria-label="Close destination menu"')+'</div><div class="hu-destination-links" role="navigation" aria-label="Destinations">'+worlds.map(n=>'<a href="'+esc(n.path||route({view:'world',world:n.id}))+'" data-world="'+n.id+'">'+esc(n.label)+' <span>'+esc(n.body)+'</span></a>').join('')+'</div>'+
 '<div class="hu-actions">'+b('motion','Pause motion','aria-pressed="false"')+b('last-stop','Last stop','hidden')+b('tour-start','Guided tour')+b('room','Room')+b('replay','Replay')+b('exit','Exit')+'</div></aside>'+
 '<aside class="hu-term" aria-label="HU.EXE command console" hidden><div class="hu-menu-head"><strong>&gt;_ Console</strong>'+b('term-close','Close','aria-label="Close console"')+'</div><output class="hu-term-log">help · tour · warp projects · home · exit</output><form class="hu-command-form"><label for="hu-command">~ $</label><input id="hu-command" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Terminal command"><button type="submit" class="hu-control">Run</button></form></aside><div class="hu-scan" aria-hidden="true" hidden></div></div>'+
 '<div class="hu-tv" aria-hidden="true" hidden><div class="hu-tv-line"></div></div><canvas class="hu-effect" aria-hidden="true" hidden></canvas>'+
 '<div class="hu-reconnect" hidden><button type="button" data-do="reconnect">reconnect</button></div><div role="status" aria-live="polite" class="hu-sr"></div>';
 document.body.append(app);document.documentElement.classList.add('hu-live');document.documentElement.removeAttribute('data-hu-first-paint');
 const sel=s=>$(s,app),all=s=>$$(s,app),viewport=sel('.hu-viewport'),map=sel('.hu-map'),reader=sel('.hu-reader');
 const room=sel('.hu-room'),city=sel('.hu-city'),menu=sel('.hu-menu'),menuScreen=sel('.hu-menu-screen'),term=sel('.hu-term'),paper=sel('.hu-reading');
 const reconnect=sel('.hu-reconnect'),tv=sel('.hu-tv'),input=sel('#hu-command'),out=sel('.hu-term-log');
 const portrait=(w,h)=>w<690&&h>w*.95;
 const fineProfile={cellWidth:(w,h)=>portrait(w,h)?3.6:6,maxDpr:(w,h)=>portrait(w,h)?1.25:1.6,lineFactor:1.46};
 const balancedProfile={cellWidth:(w,h)=>portrait(w,h)?3.95:6.65,maxDpr:(w,h)=>portrait(w,h)?1.14:1.4,lineFactor:1.46};
 const art=new Grid(sel('.hu-art'),false,fineProfile),fxCanvas=sel('.hu-effect');
 const media=matchMedia('(prefers-reduced-motion: reduce)'),durations={boot:3500,return:500,approach:800,unfold:740,exit:1000,reconnect:950,room:360};
 let fx,fold=null,paused=read('hu-motion')==='off',gravity=read('hu-gravity')!=='off',crt=read('hu-crt')==='on';
 let restoredVisits=[];
 try{const v=JSON.parse(read('hu-visits')||'[]');if(Array.isArray(v))restoredVisits=v.filter(n=>!!getWorld(n));}catch{}
 let worldAbort=null,worldInstance=null,sampleDt=0,projectInstance=null;
 let tour=null,tourToken=0;
 const worldView=sel('.hu-world'),worldStage=sel('.hu-world-stage');
 let cam={x:0,y:0,z:1},pointer=[.5,.5],trail=[],visits=new Set(restoredVisits),state={view:'room'},phase='room',serial=0,active=null;
 let dirty=true,frame=0,prev=0,vTime=0,bootStart=0,viewAbort=null,showScene='',target='',menuFocus=null,termFocus=null;
 let motionPressure=0,qualityMode='fine',timeInScene=0;
 let grab=null,inGesture=false,dragSuppress=0,lastWheel=0,lastStop=null;
 let lastAim=-10000;let coast={x:0,y:0},approach=null,sketchFocus=null,ship=null,aim=null,hoverPlanet=null,orbitClock=0;
 const roomPrefs={lamp:read('hu-lamp')!=='off',rain:false,analog:read('hu-clock')==='analog'};
 const telemetry={frames:0,lastDrawMs:0,averageDrawMs:0,maxDrawMs:0,hiddenSkips:0,quality:'fine'};
 Object.defineProperty(app,'huTelemetry',{get:()=>({...telemetry})});
 const artCanvas=sel('.hu-art');
 const tide=createTide(artCanvas);
 const touches=new Map(),cache=new Map(),cmdHistory=[],readingScroll=new Map();
 let historyAt=0;
 let optIn=false;const reduce=()=>paused||(media.matches&&!optIn),mobile=()=>art.w<650&&art.h>art.w*.95,time=()=>performance.now();
 const say=text=>{const live=sel('.hu-sr[role=status]');if(live&&live.textContent!==text)live.textContent=text;};
 const focus=el=>{if(el&&!el.hidden)el.focus({preventScroll:true})};
 const acts=name=>all('[data-do="'+name+'"]');
 function roomPlace(){
   const l=layout(art), set=(el,[x,y,w,h])=>Object.assign(el.style,{left:x*art.step+'px',top:y*art.line+'px',width:w*art.step+'px',height:h*art.line+'px'});
   set(sel('.hu-power'),l.power||l.crt);
   for(const [key,ref] of [['lamp','lamp'],['rain','win'],['clock','clock'],['sketch','notebook']])set(sel('[data-hit="'+key+'"]'),l[ref]);
 }
 const placements={
   wide:{about:[.59,.465,.096],projects:[.255,.690,.049],contributions:[.314,.392,.032],experience:[.775,.204,.039],research:[.88,.477,.036],github:[.46,.183,.027],contact:[.724,.742,.042],notes:[.438,.822,.039]},
   tall:{about:[.50,.451,.188],projects:[.204,.643,.090],contributions:[.181,.318,.066],experience:[.779,.285,.079],research:[.834,.631,.074],github:[.818,.163,.061],contact:[.701,.763,.081],notes:[.257,.790,.078]},
   horizon:{about:[.563,.488,.102],projects:[.221,.636,.057],contributions:[.105,.527,.045],experience:[.823,.295,.056],research:[.901,.542,.049],github:[.425,.238,.034],contact:[.733,.689,.055],notes:[.315,.428,.043]}
 };
 const speeds=[.12,.20,.27,.12,.095,.34,.22,.15];
 function cameraProfile(){return art.w>art.h&&art.h<=500?'horizon':art.w<=768&&art.h>=art.w?'tall':'wide';}
 function cameraHome(){return placements[cameraProfile()].about;}
 function project(t){
   const model=cameraProfile(),base=placements[model],m=model==='tall',W=art.w,H=art.h,unit=Math.min(W*(m?.57:.48),H*(m?.39:.57));
   const [cx,cy]=cameraHome(),orb=reduce()?0:orbitClock;
   return {unit,pos:Object.fromEntries(worlds.map((n,i)=>{
     const [x,y,r]=base[n.id],jx=i?Math.sin(orb*speeds[i])*unit*.008:0,jy=i?Math.sin(orb*speeds[i]+i)*unit*.005:0;
     const R=n.id==='about'&&m?Math.min(W*r,H*.204,116):Math.min(W*r,H*(n.id==='about'?.204:.095));
     return [n.id,{x:W*cx+((x-cx)*W+jx-cam.x)*cam.z,y:H*cy+((y-cy)*H+jy-cam.y)*cam.z,r:R*cam.z}];
   }))};
 }
 const placed=new WeakMap();
 let radarLayout='',radarBox='';
 function mapPlace(pr){
   const focused=document.activeElement;
   for(const n of worlds){
     const {x,y,r}=pr.pos[n.id],el=sel('#planet-'+n.id);
     const hero=n.id==='about',W=Math.round(Math.max(44,Math.min(hero?340:111,r*(hero?1.97:1.55)))),H=Math.round(Math.max(44,Math.min(hero?248:114,r*(hero?1.68:1.42))));
     const held=focused===el,offscreen=held&&!active&&(x+W/2<=0||y+H/2<=0||x-W/2>=art.w||y-H/2>=art.h);
     if(offscreen)focus(map);
     const visible=(x>2&&y>4&&x<art.w-2&&y<art.h-5)||(held&&!offscreen);
     const values=[Math.round(x),Math.round(y),W,H,Math.round(Math.max(17,Math.min(hero?144:76,r*(hero?1.04:.91)+7))),visible];
     const old=placed.get(el);
     if(!old||values.some((n,i)=>old[i]!==n)){
       const [X,Y,W,H,B,V]=values;el.tabIndex=V?0:-1;el.style.visibility=V?'visible':'hidden';
       Object.assign(el.style,{left:X+'px',top:Y+'px',width:W+'px',height:H+'px'});
       el.style.setProperty('--below',B+'px');placed.set(el,values);
     }
   }
   const model=cameraProfile();
   if(model!==radarLayout){radarLayout=model;for(const el of all('[data-beacon]')){const [bx,by]=placements[model][el.dataset.beacon];el.style.left=bx*100+'%';el.style.top=by*100+'%';}}
   const s=sel('.hu-radar-frame'),w=clamp(43/cam.z,14,74),h=clamp(43/cam.z,12,74);
   const rad=[w,h,clamp(50+cam.x/pr.unit*19-w/2,2,98-w),clamp(50+cam.y/pr.unit*22-h/2,2,98-h)].map(n=>n.toFixed(2)+'%').join('|');
   if(rad!==radarBox){radarBox=rad;const [width,height,left,top]=rad.split('|');Object.assign(s.style,{width,height,left,top});}
   const explored=Math.abs(cam.z-1)>.09||Math.hypot(cam.x,cam.y)>pr.unit*.19;
   const chartMode=explored?'detail':'home';
   if(app.dataset.chartMode!==chartMode)app.dataset.chartMode=chartMode;
   const coords=(Math.abs(cam.x)+Math.abs(cam.y)>pr.unit*.85?'↖ CENTER':'ZOOM')+' / '+Math.round(cam.z*100)+'%';
   if(sel('.hu-coords').textContent!==coords)sel('.hu-coords').textContent=coords;
 }
 // Hit boxes share one immutable layout with the city art until resize.
 let cityLayout=null,placedCity=null;
 function blocks(){
   const m=mobile(),W=art.w,H=art.h;
   if(cityLayout?.W===W&&cityLayout.H===H&&cityLayout.m===m)return cityLayout.nodes;
   const xs=m?[.12,.305,.50,.695,.88]:[.155,.323,.50,.684,.848],hs=[.31,.33,.29,.24,.28];
   const nodes=projects.map((n,i)=>({...n,x:W*xs[i],y:H*(m?.571:.724),width:W*(m?.158:.149),height:H*hs[i]*(m?.73:1)}));
   cityLayout={W,H,m,nodes};return nodes;
 }
 function placeCity(nodes){
   if(placedCity===nodes)return;
   for(const n of nodes){
     const el=sel('#building-'+n.id),w=Math.max(n.width,44),h=Math.max(n.height,44);
     Object.assign(el.style,{left:n.x-w/2+'px',top:n.y-h+'px',width:w+'px',height:h+'px'});
   }
   placedCity=nodes;
 }
 function resetArt(){artCanvas.style.transform='';artCanvas.style.transformOrigin='';}
 function draw(t){
   dirty=false;const v=reduce()?0:t, begin=time();
   const options={...roomPrefs,still:reduce(),pointer,visits:visits.size};
   if(phase==='room'){resetArt();drawRoom(art,v,options);}
   else if(phase==='boot'){
     const seconds=clamp((time()-bootStart)/1000,0,3.5),f=seconds/3.5;
     if(seconds<1.60){
       const l=layout(art),[x,y,w,h]=l.crtGlass||l.crt;
       const [cx,cy]=l.crtCenter||[x+w*.5,y+h*.5];
       const ax=cx*art.step,ay=cy*art.line,u=clamp((seconds-.75)/.85,0,1),e=u*u*(3-2*u);
       const fit=clamp(Math.max(art.w/Math.max(1,w*art.step),art.h/Math.max(1,h*art.line))*1.09,2.02,6.2);
       artCanvas.style.transformOrigin=ax+'px '+ay+'px';
       const dx=(art.w*.51-ax)*e,dy=(art.h*.51-ay)*e;
       artCanvas.style.transform='translate('+dx+'px,'+dy+'px) scale('+(1+e*(fit-1))+')';
       drawRoom(art,v,{...options,mono:true,boot:f});
     }else{
       resetArt();const pr=project(v),u=clamp((seconds-1.60)/1.30,0,1),settle=clamp((seconds-2.90)/.60,0,1);
       const q=seconds<2.90?.91*u:.91+.09*settle;
       tunnel(art,v,{...cam,unit:pr.unit},worlds,pr.pos,q,{heroX:.51,heroY:.51,aperture:1-u});
     }
     const message=seconds<.20?'Power on':seconds<.75?'Waking the phosphor':seconds<1.60?'Through the glass':seconds<2.90?'Resolving Saturn':'Chart online';
     if(sel('.hu-boot-status').textContent!==message)sel('.hu-boot-status').textContent=message;
     sel('.hu-boot-track span').style.width=f*100+'%';
   }else if(showScene){
     art.clear();
     for(let x=0;x<art.nx;x++)for(let y=0;y<art.ny;y++){
       const ran=Math.abs(Math.sin(x*25.36+y*18.45+Math.floor(v*4))*427.16%1);
       if(showScene==='matrix'){
         const head=(x*29+Math.round(v*8))%art.ny;
         if((head-y+art.ny)%art.ny<13&&x%3===0)art.put(x,y,Math.floor(ran*10).toString(),26-((head-y+art.ny)%art.ny));
       }else if(showScene==='landscape'){
         const rid=art.ny*(.47+.14*Math.sin(x*.07)+.05*Math.cos(x*.30));
         if(Math.abs(y-rid)<1.1||y>rid&&y%5===0)art.put(x,y,y>rid+2?'.':'/',y>rid+2?9:23);
       }
     }
     if(showScene==='blackhole')effectArt(art,.56+.10*Math.sin(v),'collapse');else art.paint('mono','#060606');
   }else if(phase==='world'&&worldInstance?.draw){
     try{worldInstance.draw(art,{time:v,still:reduce(),dt:sampleDt});}
     catch(e){console.warn('HU.EXE world art fallback',state.world,e);const pr=project(v);galaxy(art,v,{...cam,unit:pr.unit},worlds,pr.pos,{still:true,gravity:false});}
   }else if(phase==='city'){
     const n=blocks();placeCity(n);cityArt(art,v,n,{mobile:mobile()});
   }else{
     const pr=project(v);if(phase==='galaxy'&&!active)mapPlace(pr);
     const focusId=document.activeElement?.closest('.hu-planet')?.dataset.world;
     galaxy(art,v,{...cam,unit:pr.unit},worlds,pr.pos,{gravity,still:reduce(),focus:focusId,trace:phase==='galaxy'&&!reduce()&&time()-lastWheel>50?trail:null});
   }
   tide(showScene?"hidden":phase,v,options,cam,time()-lastAim<1250);
   telemetry.frames++;
   const cost=time()-begin;telemetry.lastDrawMs=cost;
   telemetry.averageDrawMs+=(cost-telemetry.averageDrawMs)/telemetry.frames;
   telemetry.maxDrawMs=Math.max(telemetry.maxDrawMs,cost);
 }
 function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(loop)}
 function loop(ms){
   frame=0;if(document.hidden||phase==='exit'&&!active)return;
   if(active){
     // Keep an actual viewport snapshot; do not repaint hidden starfields
     // while a compositor transition owns the frame.
     if(active.tick)active.tick(ms);
     schedule();return;
   }
   // Integrate only the elapsed time that will be displayed.
   const dt=Math.max(0,ms-prev);
   const fastMap=phase==="galaxy" && qualityMode!=="balanced" && telemetry.averageDrawMs<8;
   const cadence=art.w<700 && !fastMap?31:15;
   if(!dirty && !reduce() && dt<cadence){schedule();return;}
   if(phase==='galaxy'&&!reduce()&&!hoverPlanet&&!inGesture&&!touches.size&&!document.activeElement?.closest('.hu-map')&&time()-lastWheel>350)orbitClock+=Math.min(dt,34)/1000;
   if(aim&&ms-lastAim>600){trail.pop();if(!trail.length)aim=ship=null;}
   if(phase==='galaxy'&&!reduce()&&aim&&ms-lastAim<=600){
     if(!ship)ship=[...aim];
     const ease=1-Math.exp(-Math.min(dt,50)/106);
     const x=ship[0]+(aim[0]-ship[0])*ease,y=ship[1]+(aim[1]-ship[1])*ease;
     if(!trail.length||Math.hypot(x-trail[0][0],y-trail[0][1])>7)trail=[[x,y],...trail].slice(0,11);
     ship=[x,y];
   }
   if(phase==='galaxy'&&!reduce()&&!active&&!touches.size&&Math.hypot(coast.x,coast.y)>.014){
     const k=Math.exp(-clamp(dt,0,50)/145),dt0=145*(1-k);
     cam.x=clamp(cam.x+coast.x*dt0/cam.z,-art.w*2.2,art.w*2.2);
     cam.y=clamp(cam.y+coast.y*dt0/cam.z,-art.h*2.2,art.h*2.2);
     coast.x*=k;coast.y*=k;if(Math.hypot(coast.x,coast.y)<.02)remember();
   }
   if((dirty||!reduce())&&(dt>=cadence||dirty)){
      // A conservative one-way per-scene quality step. Reduced motion keeps the detailed composed still.
      if(!reduce()&&!dirty&&(phase==='room'||phase==='galaxy')&&qualityMode==='fine'&&dt>0&&dt<90){
        timeInScene+=dt;
        const slow=dt>(cadence===31?43:25);
        motionPressure=clamp(motionPressure+(slow?2:-1),0,64);
        if(timeInScene>2200&&motionPressure>=49){
          qualityMode='balanced';telemetry.quality='balanced';
          if(art.setProfile(balancedProfile)&&phase==='room')roomPlace();
        }
      }
      prev=ms;sampleDt=Math.min(.056,Math.max(0,dt/1000));if(!reduce())vTime+=sampleDt;draw(vTime);
   }
   if(!reduce()||active||dirty)schedule();
 }
 function refresh(){dirty=true;schedule();}
 function stop(done=false){
   if(!active)return;
   const old=active;active=null;clearTimeout(old.timer);old.anim.forEach(a=>a.cancel());
   viewport.style.removeProperty('will-change');viewport.style.removeProperty('transform-origin');
   if(fold){fold.dispose();fold=null;}
   tv.hidden=true;fxCanvas.hidden=true;fxCanvas.style.opacity='';delete app.dataset.transition;
   if(done)old.end();
 }
 function animate(name,done){
   stop();if(reduce()||typeof viewport.animate!=='function'){done();return}
   const dur=durations[name],id=++serial,began=time(),ani=[];
   app.dataset.transition=name;
   viewport.style.willChange='transform, opacity, clip-path';
   const wa=(el,k)=>ani.push(el.animate(k,{duration:dur,fill:'both'}));
   let tick=null;
   if(name==='return'){
     tv.hidden=false;
     wa(viewport,[{transform:'scale(1)',opacity:1},{transform:'scaleY(.07)',opacity:.95,offset:.28},{transform:'scaleY(.004)',opacity:.04,offset:.40},{transform:'scale(.001)',opacity:0,offset:.82},{transform:'scale(0)',opacity:0}]);
     wa(sel('.hu-tv-line'),[{opacity:0,transform:'scaleX(1)'},{opacity:0,transform:'scaleX(1)',offset:.33},{opacity:1,transform:'scaleX(1)',offset:.40},{opacity:.95,transform:'scaleX(.012)',offset:.82},{opacity:0,transform:'scaleX(0)'}]);
   }else if(name==='exit'){
     fxCanvas.hidden=false;fx=new Grid(fxCanvas,true);
     if(typeof CSS!=='undefined'&&CSS.supports('clip-path','polygon(0% 0%,100% 0%,0% 100%)')){
       fold=foldScene(app,viewport);
       wa(viewport,[{opacity:1},{opacity:0,offset:.19},{opacity:0}]);
       tick=ms=>{const f=clamp((ms-began)/dur,0,1);fold?.paint(f);effectArt(fx,f,'collapse');};
     }else{
       wa(viewport,[{transform:'scale(1)',opacity:1},{transform:'rotate(-90deg) scale(.45)',opacity:.8,offset:.66},{transform:'rotate(-200deg) scale(.001)',opacity:0}]);
       tick=ms=>effectArt(fx,clamp((ms-began)/dur,0,1),'collapse');
     }
   }else if(name==='unfold'){
     fxCanvas.hidden=false;fx=new Grid(fxCanvas,true);
     wa(viewport,[{transform:'rotate(-100deg) scale(.001)',opacity:0},{transform:'rotate(-22deg) scale(.37)',opacity:.65,offset:.46},{transform:'rotate(-2deg) scale(.95)',opacity:1,offset:.8},{transform:'none',opacity:1}]);
     tick=ms=>{const u=clamp((ms-began)/dur,0,1);effectArt(fx,1-u,'collapse');fxCanvas.style.opacity=String(Math.min(1,(1-u)*4))};
   }else if(name==='reconnect'){
     fxCanvas.hidden=false;fx=new Grid(fxCanvas,true);viewport.style.visibility='hidden';
     tick=ms=>effectArt(fx,clamp((ms-began)/dur,0,1),'reconnect');
   }else if(name==='approach'){
     const p=approach&&project(vTime).pos[approach];
     if(p){
       viewport.style.transformOrigin=p.x+'px '+p.y+'px';
       const dx=art.w*.50-p.x,dy=art.h*.50-p.y;
       const scale=clamp(Math.max(art.w*.65,art.h*.9)/(p.r*1.8),3.25,9.2);
       const at=(k,z)=>'translate('+dx*k+'px,'+dy*k+'px) scale('+z+')';
       wa(viewport,[{transform:at(0,1),opacity:1,easing:'cubic-bezier(.39,.13,.62,.89)'},{transform:at(.24,1+scale*.12),opacity:1,offset:.36},{transform:at(.83,scale*.72),opacity:1,offset:.75},{transform:at(.98,scale*.93),opacity:.88,offset:.90},{transform:at(1,scale),opacity:0}]);
       wa(sel('.hu-map-labels'),[{opacity:1},{opacity:0,offset:.29},{opacity:0}]);
       wa(sel('.hu-map-heading'),[{opacity:1},{opacity:0,offset:.33},{opacity:0}]);
     }else wa(viewport,[{transform:'scale(1)',opacity:1},{transform:'scale(2.4)',opacity:0}]);
   }else if(name==='room'){
     wa(viewport,[{transform:'scale(1)',opacity:1},{transform:'scale(.9)',opacity:.45},{transform:'scale(.73)',opacity:0}]);
   }
   const finish=()=>{if(active?.id!==id)return;stop(true);refresh()};
   active={id,anim:ani,tick,end:done,timer:setTimeout(finish,Math.max(0,dur-(time()-began)))};
   if(tick)tick(began);refresh();
 }
 reader.addEventListener('scroll',()=>{if(phase==='reader')readingScroll.set(route(state),reader.scrollTop);},{passive:true});
 const cameraState=()=>({...cam,w:art.w,h:art.h});
 function remember(){if(state.view!=='room')write('hu-last',JSON.stringify({...state,cam:cameraState(),target}));}
 const snapshot=()=>({...state,cam:cameraState(),target});
 function replace(next,url=location.href){try{history.replaceState({huA:next},'',url)}catch{}}
 function stash(){replace(snapshot());remember()}
 function chrome(){
   acts('motion').forEach(n=>{n.textContent=reduce()?'Resume motion':'Pause motion';n.setAttribute('aria-pressed',String(reduce()));});
   acts('terminal').forEach(n=>n.hidden=phase==='room'||phase==='boot');
   acts('exit').filter(n=>n.closest('.hu-menu')).forEach(n=>n.hidden=phase==='room');
   acts('last-stop').forEach(n=>n.hidden=!lastStop||phase==='room');
   acts('home').filter(n=>n.closest('.hu-tabs')).forEach(n=>n.hidden=['room','boot','galaxy','reader'].includes(phase));
   sel('.hu-scan').hidden=!crt||phase==='room'||phase==='exit';
 }
 function closeAll(){closeMenu(false);term.hidden=true;sel('.hu-sketch').hidden=true;showScene='';acts('sketch').forEach(n=>n.setAttribute('aria-expanded','false'));termFocus=null;}
 function customCtx(id,stage,signal){
   return {id,stage,original,signal,motion:()=>!reduce(),refresh,navigate:nav,announce:say,links,text:String,enhanced:true};
 }
 function leaveWorld(){
   worldAbort?.abort();worldAbort=null;
   try{worldInstance?.dispose?.();}catch(e){console.warn('World cleanup',e)}
   try{projectInstance?.dispose?.();}catch(e){console.warn('Project cleanup',e)}
   worldInstance=null;projectInstance=null;worldStage.replaceChildren();
 }
 function standalone(world){
   return world.path||'/?view=plain'+({about:'#home',experience:'#experience',github:'#activity',contact:'#contact'}[world.id]||'');
 }
 function fallbackWorld(w){
   const d=document.createElement('div');d.className='hu-world-copy hu-world-fallback';
   const h=document.createElement('h2');h.textContent=w.label;d.append(h);
   const p=document.createElement('p');p.textContent='The interactive environment is unavailable. The original portfolio remains accessible.';d.append(p);
   const l=document.createElement('a');l.href=standalone(w);l.className='hu-control hu-bordered';l.textContent='Open original';d.append(l);
   worldStage.replaceChildren(d);
 }
 function loadWorld(id){
   const w=getWorld(id);
   const ac=new AbortController();worldAbort=ac;
   sel('.hu-world-title').textContent=({about:'Orbital observatory',experience:'Automation factory',contributions:'Contribution constellation',github:'Orbital mission control',research:'Black-hole observatory',contact:'Communication station',notes:'Asteroid archive'})[id]||w.label;
   sel('.hu-world-coordinates').textContent=w.body+' / '+w.label;
   sel('.hu-world-local-links').innerHTML=a(standalone(w),'Text view','aria-label="Read the original '+esc(w.label)+' page"');
   worldView.dataset.world=id;
   const status=document.createElement('p');status.className='hu-world-status';status.textContent='Opening environment…';status.setAttribute('role','status');worldStage.replaceChildren(status);
   loadModule(moduleFor(id)).then(mod=>{
     if(ac.signal.aborted)return;
     worldStage.replaceChildren();
     worldInstance=mod.mount(customCtx(id,worldStage,ac.signal))||null;
     if(typeof worldInstance?.draw!=='function')throw new Error('Missing world renderer');
     say(w.label+' ready');refresh();
   }).catch(e=>{
     if(ac.signal.aborted)return;
     console.warn('HU.EXE could not load world',id,e);fallbackWorld(w);say('Original content available');refresh();
   });
 }
 function projectEnhancement(item,ac){
   const stage=document.createElement('div');stage.className='hu-project-enhancement';
   const article=paper.querySelector('header');
   if(article)article.after(stage);else paper.prepend(stage);
   loadModule('projects').then(mod=>{
     if(ac.signal.aborted||!stage.isConnected)return;
     projectInstance=mod.enhanceProject(customCtx(item,stage,ac.signal))||null;
     refresh();
   }).catch(e=>{if(!ac.signal.aborted)console.warn('Project demonstration unavailable; canonical content remains',e);stage.remove();});
 }
 function show(next,opts={}){
   viewAbort?.abort();viewAbort=null;leaveWorld();
   state={view:next.view,world:next.world,item:next.item};
   app.dataset.world=state.world||'';
   if(next.cam&&[next.cam.x,next.cam.y,next.cam.z].every(Number.isFinite)){
     const {x,y,z,w,h}=next.cam;
     cam={x:clamp(w>0?x*art.w/w:x,-art.w*2.2,art.w*2.2),y:clamp(h>0?y*art.h/h:y,-art.h*2.2,art.h*2.2),z:clamp(z,.5,3)};
   }
   if(next.target)target=next.target;
   phase=state.view==='world'&&state.world==='projects'?'city':state.view==='world'&&moduleFor(state.world)?'world':state.view==='detail'?'reader':state.view;
   const cinematic=phase==='room'||phase==='galaxy';
   qualityMode=cinematic?'fine':'standard';telemetry.quality=qualityMode;motionPressure=0;timeInScene=0;
   art.setProfile(cinematic?fineProfile:null);
   app.dataset.theme=phase==='room'?'room':'mono';app.dataset.phase=phase;
   viewport.style.visibility='visible';viewport.inert=false;reconnect.hidden=true;sel('.hu-skip').hidden=false;resetArt();closeAll();coast={x:0,y:0};
   room.hidden=phase!=='room';sel('.hu-boot').hidden=true;city.hidden=phase!=='city';reader.hidden=phase!=='reader';worldView.hidden=phase!=='world';
   if(reader.hidden)paper.replaceChildren();
   map.hidden=phase!=='galaxy';sel('.hu-map-heading').hidden=map.hidden;sel('.hu-hud').hidden=map.hidden;
   if(phase==='room'){roomPlace();controlsRoom();if(!opts.initial)focus(sel('.hu-power'))}
   if(phase==='galaxy'){mapPlace(project(vTime));const n=target&&sel('#planet-'+target);if(!opts.initial){focus(n&&n.style.visibility!=='hidden'?n:map);say('Galaxy ready')}}
   if(phase==='city'){
     placeCity(blocks());if(!opts.initial)focus(next.focus?sel('#'+next.focus):sel('#building-llm-budget-lab'));say('Projects district');
   }
   if(phase==='reader'){
     const readRoute=route(state),saved=opts.pop||opts.initial?readingScroll.get(readRoute)||0:0;
     reader.scrollTop=0;
     Promise.resolve(content(state)).then(()=>{
       if(saved>0&&phase==='reader'&&route(state)===readRoute)
         requestAnimationFrame(()=>{if(phase==='reader'&&route(state)===readRoute)reader.scrollTop=saved;});
     });
     if(!opts.initial)focus(reader);
   }
   if(phase==='world'){loadWorld(state.world);if(!opts.initial)focus(worldView);}
   if(next.world){visits.add(next.world);write('hu-visits',JSON.stringify([...visits]));}
   chrome();remember();refresh();
 }
 function nav(next,opts={}){
   if((active||phase==='boot'||phase==='exit')&&!opts.pop)return;
   if(tour&&!opts.tour)stopTour();
   if(phase==='reader')readingScroll.set(route(state),reader.scrollTop);
   if(opts.pop){stop();viewport.style.visibility='visible';if(phase==='boot')++serial;}
   else if(!opts.prestashed)stash();
   const prior=state;
   const returning=next.view==='galaxy'&&(prior.view==='world'||prior.view==='detail'),entering=prior.view==='galaxy'&&(next.view==='world'||next.view==='detail');
   const n={...next,cam:next.cam||cameraState(),target:next.target||target};
   if(!opts.pop&&next.view==='detail'&&!opts.replace)n.parent=true;
   if(!opts.pop){
     if(opts.replace||opts.room||route(n)===location.pathname+location.search)replace(n,route(n));
     else try{history.pushState({huA:n},'',route(n))}catch{}
   }
   if(returning)animate('exit',()=>{
     show(n,opts);
     if(!reduce()){draw(vTime);animate('unfold',()=>refresh());}
   });
   else if(entering&&!opts.instant){approach=n.world;animate('approach',()=>{approach=null;show(n,opts)});}
   else if(opts.room)animate('room',()=>show(n,opts));
   else show(n,opts);
 }
 function home(){
   if(phase==='room'){nav({view:'galaxy'},{replace:true,instant:true});return}
   if(phase==='galaxy'){center();return}
   nav({view:'galaxy'});
 }
 function endBoot(){
   ++serial;write('hu-booted','1');const n={view:'galaxy',cam:cameraState(),target};replace(n,route(n));show(n);
 }
 function power(replay=false){
   if(active||phase==='boot'||phase==='exit')return;
   if(reduce()){endBoot();return}
   const id=++serial;phase='boot';bootStart=time();app.dataset.phase='boot';app.dataset.theme='mono';
   room.hidden=map.hidden=city.hidden=reader.hidden=worldView.hidden=sel('.hu-map-heading').hidden=sel('.hu-hud').hidden=true;closeAll();
   sel('.hu-boot').hidden=false;chrome();focus(sel('.hu-boot [data-do=skip]'));draw(vTime);refresh();
   setTimeout(()=>{if(serial===id&&phase==='boot')endBoot()},Math.max(0,3500-(time()-bootStart)));
 }
 function exit(){
   if(active||phase==='boot'||phase==='exit'||phase==='room')return;
   if(state.world)lastStop=snapshot();
   stopTour();stash();
   animate('exit',()=>{closeAll();phase='exit';app.dataset.phase='exit';app.dataset.theme='mono';viewport.inert=true;viewport.style.visibility='hidden';sel('.hu-skip').hidden=true;reconnect.hidden=false;focus(sel('.hu-reconnect button'));});
 }
 function online(){
   if(phase!=='exit'||active)return;
   reconnect.hidden=true;
   const next={view:'galaxy',cam:cameraState(),target};
   replace(next,route(next));animate('reconnect',()=>show(next));
 }
 function world(id){if(!getWorld(id)||active||phase==='boot')return;target=id;nav({view:'world',world:id});}
 function proj(id){
   if(!getProject(id)||active)return;
   if(state.world==='projects'){replace({...snapshot(),focus:'building-'+id});remember();}
   nav({view:'detail',world:'projects',item:id},{prestashed:true});
 }
 function back(){
   if(phase==='reader'&&state.view==='detail'){
     if(history.state?.huA?.parent){history.back();return;}
     const fromNote=state.world==='notes'&&state.item==='routing';
     if(fromNote&&read('hu-note-parent')){
       const id=read('hu-note-parent');write('hu-note-parent','');nav({view:'detail',world:'projects',item:id},{replace:true,instant:true});return;
     }
     nav({view:'world',world:state.world,focus:state.world==='projects'?'building-'+state.item:null},{replace:true,instant:true});return;
   }
   if(phase==='reader'||phase==='city'||phase==='world')home();
 }
 addEventListener('popstate',e=>nav(e.state?.huA||fromURL(new URLSearchParams(location.search)),{pop:true,instant:true}));
 addEventListener('pageshow',e=>{if(e.persisted){stop();touches.clear();grab=null;inGesture=false;show(history.state?.huA||fromURL(new URLSearchParams(location.search)),{initial:true})}});
 function clone(n){
   if(!n)return null;
   const c=n.cloneNode(true);
   for(const el of [c,...$$('*',c)])for(const x of Array.from(el.attributes||[]))if(x.name==='id'||x.name.startsWith('on'))el.removeAttribute(x.name);
   $$('script,style,iframe,object,embed',c).forEach(x=>x.remove());return c;
 }
 function heading(s){paper.replaceChildren();const h=document.createElement('h1');h.textContent=s;paper.append(h)}
 function buttons(path){
   const box=document.createElement('div');box.className='hu-article-primary';
   box.innerHTML=a(path,'Open standalone')+' <button type="button" class="hu-control hu-bordered" data-copy="'+esc(path)+'">Copy canonical link</button>';
   paper.append(box);
 }
 function originalSection(id){
   for(let n=$('#'+id,original)?.nextElementSibling;n&&!n.matches('h2.bar');n=n.nextElementSibling){if(!n.hidden)paper.append(clone(n))}
 }
 async function content(s){
   const ac=new AbortController();viewAbort=ac;
   const w=getWorld(s.world);if(!w)return;
   const isProject=w.id==='projects'&&s.view==='detail',isNote=w.id==='notes'&&s.view==='detail';
   const n=getProject(s.item),path=isProject?'/projects/'+n.id+'/':isNote?'/notes/'+s.item+'/':w.path;
   sel('.hu-panel-location').textContent=w.label+' / '+(isProject?'PROJECT':isNote?'ARTICLE':w.body.toUpperCase());
   heading(n?.label||w.label);
   if(path){
     buttons(path);const fallback=n?clone($('#'+n.id,original)):null;if(fallback)paper.append(fallback);
     try{
       let raw=cache.get(path);
       if(!raw){
         const r=await fetch(path,{signal:ac.signal,credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);
         const doc=new DOMParser().parseFromString(await r.text(),'text/html');raw=$('main article',doc)||$('main',doc);
         if(!raw)throw Error('Missing article');cache.set(path,raw);
       }
       if(ac.signal.aborted)return;
       paper.replaceChildren(clone(raw));
       if(isProject){
         const kicker=$('article > header > small',paper);
         if(kicker&&/\bproject \d+$/i.test(kicker.textContent.trim()))kicker.textContent=n.tag;
       }
       buttons(path);if(isProject)projectEnhancement(s.item,ac);
       for(const link of $$('article a[href]',paper)){
         const parent=link.parentElement;
         const isLinkRow=parent.matches('article,.links,.end,nav') ||
           (parent.matches('p,li,div,figure')&&Array.from(parent.childNodes)
             .every(n=>n===link||(n.nodeType===Node.TEXT_NODE&&!n.textContent.trim())));
         if(isLinkRow)link.classList.add('hu-reader-link');
       }
       $$('a[href^="/notes/"]',paper).forEach(el=>{const m=el.getAttribute('href').match(/^\/notes\/([^/]+)\/$/);if(m&&notes.includes(m[1]))el.dataset.note=m[1]});
     }catch(e){if(!ac.signal.aborted&&!fallback)paper.insertAdjacentHTML('beforeend','<p>Could not load the in-world reader. The standalone link above still works.</p>');}
   }else if(w.id==='about'){
     originalSection('about');paper.insertAdjacentHTML('beforeend','<div class="hu-article-primary">'+a(links.github,'GitHub')+a(links.linkedin,'LinkedIn')+a(links.cv,'Public CV')+'</div>');
   }else if(w.id==='experience')originalSection('experience');
   else if(w.id==='contact'){
     paper.insertAdjacentHTML('beforeend','<p>Use the existing public profiles, or copy the portfolio address.</p><div class="hu-article-primary">'+a(links.linkedin,'LinkedIn ↗')+a(links.github,'GitHub ↗')+a(links.cv,'Public CV ↓')+'<button class="hu-control hu-bordered" type="button" data-copy="/">Copy portfolio link</button></div>');
   }else if(w.id==='github'){
     paper.insertAdjacentHTML('beforeend','<p><a href="'+esc(links.github)+'">View Harshit’s GitHub profile ↗</a></p><p class="hu-activity-status" role="status">Loading the local 30-day snapshot…</p>');
     try{
       const r=await fetch('/activity.json',{signal:ac.signal,credentials:'same-origin'});if(!r.ok)throw Error('unavailable');
       const data=await r.json();if(ac.signal.aborted)return;
       if(!data.updated||!data.days)throw Error('missing data');
       const until=new Date(data.updated),since=new Date(until.getTime()-29*86400000).toISOString().slice(0,10);
       const end=until.toISOString().slice(0,10),days=Object.entries(data.days).filter(([k])=>k>=since&&k<=end);
       const stale=Date.now()-until.getTime()>3*86400000;
       $('.hu-activity-status',paper).textContent=(stale?'Stale snapshot':'Local snapshot')+' · '+until.toISOString().slice(0,16).replace('T',' ')+' UTC · '+days.length+' days recorded';
       const ul=document.createElement('ul');
       (data.commits||[]).filter(x=>x.date&&x.date.slice(0,10)>=since&&x.date.slice(0,10)<=end).slice(0,8).forEach(x=>{
         if(!/^[\da-f]{7,40}$/i.test(x.sha)||!/^[\w.-]+$/.test(x.name))return;
         const li=document.createElement('li'),el=document.createElement('a');el.href=links.github+'/'+x.name+'/commit/'+x.sha;
         el.textContent=x.date.slice(0,10)+' · '+x.title;li.append(el);ul.append(li);
       });paper.append(ul);
     }catch(e){if(!ac.signal.aborted)$('.hu-activity-status',paper).textContent='Activity unavailable. The GitHub profile is still available above.';}
   }
 }
 function center(){cam={x:0,y:0,z:1};coast={x:0,y:0};trail=[];lastWheel=time();refresh();remember()}
 function pan(dx,dy){cam.x=clamp(cam.x+dx/cam.z,-art.w*2.2,art.w*2.2);cam.y=clamp(cam.y+dy/cam.z,-art.h*2.2,art.h*2.2);refresh()}
 function zoom(f,x,y,persist=true){
   coast={x:0,y:0};
   const [cx,cy]=cameraHome(),X=art.w*cx,Y=art.h*cy,z=cam.z,n=clamp(z*f,.5,3);
   cam.x+=((x??X)-X)*(1/z-1/n);cam.y+=((y??Y)-Y)*(1/z-1/n);cam.z=n;lastWheel=time();refresh();if(persist)remember();
 }
 function controlsRoom(){
   const labels={'lamp':roomPrefs.lamp,'rain':roomPrefs.rain,'clock':roomPrefs.analog};
   for(const [key,value] of Object.entries(labels))acts(key).forEach(n=>{
     n.setAttribute('aria-pressed',String(value));
     if(key==='rain'&&!n.dataset.hit)n.textContent=rainOverride===null?(value?'Preview dry':'Preview rain'):'Use local weather';
     if(key==='clock'&&!n.dataset.hit)n.textContent=value?'Clock: analog':'Clock: digital';
   });
 }
 function deskAction(key){
   if(phase!=='room')return;
   if(key==='lamp'){roomPrefs.lamp=!roomPrefs.lamp;write('hu-lamp',roomPrefs.lamp?'on':'off');say(roomPrefs.lamp?'Desk lamp on':'Desk lamp off');}
   if(key==='rain'){rainOverride=rainOverride===null?!roomPrefs.rain:null;applySky();say(roomPrefs.rain?'Rain on the window':'Clear window');}
   if(key==='clock'){roomPrefs.analog=!roomPrefs.analog;write('hu-clock',roomPrefs.analog?'analog':'digital');say((roomPrefs.analog?'Analog':'Digital')+' clock, '+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date())+' IST');}
   controlsRoom();refresh();
 }
 function sketch(opener){
   const el=sel('.hu-sketch'),open=el.hidden;
   if(open){sketchFocus=opener;closeMenu(false);}
   el.hidden=!open;
   acts('sketch').forEach(n=>n.setAttribute('aria-expanded',String(open)));
   if(open){
     const map=notebook(visits);sel('.hu-sketch pre').textContent=map.chart;sel('.hu-notebook-status').textContent=map.status;
     focus(sel('.hu-sketch [data-do=sketch-close]'));
   }else{focus(sketchFocus);sketchFocus=null;}
 }
 function radar(e,el){
   if(e.detail===0){center();return;}
   const b=el.getBoundingClientRect(),u=(e.clientX-b.left)/b.width,v=(e.clientY-b.top)/b.height;
   const p=project(vTime),n=worlds.find(n=>n.id===e.target.dataset.beacon);
   if(n){
     const point=p.pos[n.id],[cx,cy]=cameraHome();cam.x+=(point.x-art.w*cx)/cam.z;cam.y+=(point.y-art.h*cy)/cam.z;
     target=n.id;
   }else{const [cx,cy]=cameraHome();cam.x=(u-cx)*art.w;cam.y=(v-cy)*art.h;}
   coast={x:0,y:0};refresh();remember();
 }
 function closeTerm(){if(!term.hidden){term.hidden=true;focus(termFocus);termFocus=null}}
 function closeMenu(restore=true){
   const wasOpen=!menu.hidden,opener=menuFocus;
   menu.hidden=menuScreen.hidden=true;
   menuFocus=null;acts('menu').forEach(n=>n.setAttribute('aria-expanded','false'));
   if(restore&&wasOpen)focus(opener?.getClientRects().length?opener:acts('menu')[0]);
 }
 function openMenu(el){
   if(!menu.hidden){closeMenu();return}
   closeTerm();menuFocus=el;
   for(const link of $$('[data-world]',menu)){
     if(state.world===link.dataset.world)link.setAttribute('aria-current','page');
     else link.removeAttribute('aria-current');
   }
   menu.hidden=menuScreen.hidden=false;menu.scrollTop=0;
   acts('menu').forEach(n=>n.setAttribute('aria-expanded','true'));
   focus($('[data-do=menu-close]',menu));
 }
 // This is a navigation disclosure, not a modal dialog. If keyboard or
 // assistive-technology focus leaves it, dismiss without stealing focus.
 app.addEventListener('focusin',e=>{
   if(!menu.hidden&&!menu.contains(e.target)&&e.target!==menuFocus)closeMenu(false);
 });
 function consoleToggle(el){
   if(phase==='exit'||phase==='boot'||phase==='room')return;
   if(!term.hidden){closeTerm();return}
   closeMenu(false);termFocus=el||document.activeElement;term.hidden=false;focus(input);
 }
 function motion(on){
   optIn=on&&media.matches;paused=!on;write('hu-motion',paused?'off':'on');
   if(reduce()&&active)stop(true);if(reduce()&&phase==='boot')endBoot();
   trail=[];ship=null;aim=null;chrome();refresh();
 }
 function tourUI(){
   const el=sel('.hu-tour');el.hidden=!tour;
   if(!tour)return;
   const [id,copy]=tourSequence[tour.index];
   sel('.hu-tour-step').textContent='GUIDED TOUR / '+(tour.index+1)+' OF '+tourSequence.length;
   sel('.hu-tour-title').textContent=getWorld(id).label;
   sel('.hu-tour-copy').textContent=copy;
   acts('tour-toggle')[0].textContent=tour.paused?'Continue':'Pause';
 }
 function stopTour(){
   if(!tour)return;
   clearTimeout(tour.timer);tour=null;++tourToken;tourUI();
 }
 function tourSchedule(ms){
   if(!tour||tour.paused||document.hidden)return;
   const version=++tourToken;tour.remaining=ms;tour.scheduled=time();
   tour.timer=setTimeout(()=>{if(tour&&version===tourToken)tourNext();},ms);
 }
 function tourStopAt(index){
   if(!tour)return;
   clearTimeout(tour.timer);++tourToken;
   if(index>=tourSequence.length){stopTour();say('Guided tour complete. Explore freely.');return;}
   tour.index=index;tour.remaining=7480;
   if(active)stop(true);
   const id=tourSequence[index][0];target=id;
   nav({view:'world',world:id},{tour:true,replace:index>0,instant:index>0});tourUI();
   tourSchedule(7480);
 }
 function startTour(){
   if(tour||phase==='boot'||phase==='exit'||active)return;
   closeAll();tour={index:0,paused:false,timer:0,remaining:7480,scheduled:0};tourStopAt(0);
   setTimeout(()=>{if(tour&&!sel('.hu-tour').hidden)focus(acts('tour-toggle')[0]);},780);
 }
 function tourNext(){if(tour)tourStopAt(tour.index+1);}
 function tourPause(){
   if(!tour)return;
   if(!tour.paused){clearTimeout(tour.timer);++tourToken;tour.remaining=Math.max(0,tour.remaining-(time()-tour.scheduled));tour.paused=true;}
   else{tour.paused=false;tourSchedule(tour.remaining);}
   tourUI();
 }
 function cmd(value){
   const s=value.trim().toLowerCase();if(!s)return;
   if(cmdHistory.at(-1)!==s)cmdHistory.push(s);if(cmdHistory.length>50)cmdHistory.shift();historyAt=cmdHistory.length;
   if(s==='tour'){startTour();return}if(s==='tour stop'){stopTour();return}if(s==='tour pause'||s==='tour continue'){if(tour&&tour.paused===(s==='tour continue'))tourPause();return}if(s==='tour skip'){tourNext();return}
   if(s==='exit'){exit();return}if(s==='reconnect'||s==='orbit'||s==='home'){closeTerm();home();return}
   if(s==='room'){closeTerm();nav({view:'room'},{room:true,replace:true});return}
   if(s==='replay'){closeTerm();power(true);return}
   if(s==='center'){center();out.textContent='Map centered.';return}
   if(s==='map'){openMenu(input);return}
   if(s==='scan'){out.textContent=worlds.map(n=>n.label+' / '+n.body).join('\n');return}
   if(s==='pause'||s==='resume-motion'){motion(s==='resume-motion');out.textContent=reduce()?'Motion limited':'Motion on';return}
   if(s==='gravity off'||s==='gravity on'){gravity=s.endsWith('on');write('hu-gravity',gravity?'on':'off');trail=[];refresh();out.textContent=s;return}
   if(s==='theme crt'||s==='theme normal'){crt=s==='theme crt';write('hu-crt',crt?'on':'off');chrome();out.textContent=s;return}
   if(['matrix','landscape','blackhole'].includes(s)){showScene=s;refresh();out.textContent='Scene active. Escape returns.';return}
   if(s==='cv'||s==='resume'){location.assign(links.cv);return}
   if(s==='42'||s==='voyager'||s==='supernova'){out.textContent=s==='42'?'42 — Signal received.':s==='voyager'?'A faint probe signal beyond Saturn.':'A quiet pulse crosses the system.';return}
   const k=s.replace(/^warp\s+/,'');
   const targetId={activity:'github','open source':'contributions','sudo hire-me':'contact'}[k]||k;
   if(getWorld(targetId)){closeTerm();world(targetId);return}
   const info={clear:'',linkedin:links.linkedin,theme:'theme crt  /  theme normal',history:cmdHistory.join('\n'),whoami:'Harshit Upadhyay · AI & machine learning developer',neofetch:'HU.EXE · Bengaluru · Python / PyTorch / scikit-learn\nResearch, regression tests and model evaluation.',skills:'Python · scientific computing · LLM evaluation · regression testing',help:'warp '+worlds.map(n=>n.id).join(' / ')+'\nmap · scan · center · room · replay · home · exit · reconnect\ngravity on/off · theme · theme crt/normal · pause · resume-motion\ntour · tour pause/continue/skip/stop\nneofetch · matrix · landscape · blackhole · cv · linkedin · 42 · history'};
   out.textContent=Object.hasOwn(info,s)?info[s]:'Unknown command. Try help.';
 }
 sel('.hu-command-form').addEventListener('submit',e=>{e.preventDefault();const v=input.value;input.value='';cmd(v)});
 input.addEventListener('keydown',e=>{
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){
     e.preventDefault();historyAt=clamp(historyAt+(e.key==='ArrowUp'?-1:1),0,cmdHistory.length);input.value=cmdHistory[historyAt]||'';
   }else if(e.key==='Tab'&&input.value.trim()){
     const v=input.value.toLowerCase(),choices=['help','history','home','map','exit','center','neofetch','matrix','landscape','blackhole','theme','theme crt','theme normal','linkedin','gravity on','gravity off',...worlds.map(n=>'warp '+n.id)];
     const hits=choices.filter(x=>x.startsWith(v));if(hits.length){e.preventDefault();if(hits.length===1)input.value=hits[0];else out.textContent=hits.join('  ')}
   }
 });
 app.addEventListener('click',e=>{
   const el=e.target.closest('[data-do],button[data-world],a[data-world],[data-project],[data-note],[data-copy]');if(!el)return;
   if(el.tagName==='A'&&(e.altKey||e.shiftKey||e.metaKey||e.ctrlKey||e.button!==0))return;
   if(el.dataset.world){
     e.preventDefault();if(time()>=dragSuppress||!el.closest('.hu-map'))world(el.dataset.world);return;
   }
   if(el.dataset.project){e.preventDefault();proj(el.dataset.project);return;}
   if(el.dataset.note){
     e.preventDefault();write('hu-note-parent',state.world==='projects'?state.item||'':'');nav({view:'detail',world:'notes',item:el.dataset.note});return;
   }
   if(el.dataset.copy){
     const url=canonical+el.dataset.copy;
     if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(()=>{el.textContent='Copied';say('Link copied')},()=>{el.textContent=url});
     else el.textContent=url;return;
   }
   const actions={power:()=>power(),skip:()=>phase==='boot'&&endBoot(),home,back,menu:()=>openMenu(el),'menu-close':()=>closeMenu(),terminal:()=>consoleToggle(el),'term-close':closeTerm,
     exit,reconnect:online,'tour-start':startTour,'tour-toggle':tourPause,'tour-next':tourNext,'tour-stop':()=>{stopTour();say('Guided tour stopped');},plus:()=>zoom(1.18),minus:()=>zoom(1/1.18),center,'last-stop':()=>lastStop&&nav(lastStop),lamp:()=>deskAction('lamp'),rain:()=>deskAction('rain'),clock:()=>deskAction('clock'),sketch:()=>sketch(el),'sketch-close':()=>sketch(el),radar:()=>radar(e,el),room:()=>nav({view:'room'},{room:true,replace:true}),replay:()=>power(true),motion:()=>motion(reduce()),'skip-content':()=>focus(({room:()=>sel('.hu-start'),boot:()=>sel('.hu-boot button'),city:()=>sel('.hu-city-heading'),reader:()=>reader,world:()=>worldView,exit:()=>sel('.hu-reconnect button')})[phase]?.()||map)};
   if(actions[el.dataset.do]){e.preventDefault();actions[el.dataset.do]()}
 });
 const xy=e=>[e.clientX,e.clientY];
 app.addEventListener('pointermove',e=>{
   pointer=[e.clientX/art.w,e.clientY/art.h];
   if(!reduce()&&e.pointerType==='mouse'){lastAim=time();if(phase==='galaxy'&&gravity)aim=xy(e);}
   if(phase==='room'||phase==='galaxy')refresh();
 },{passive:true});
 map.addEventListener('pointerdown',e=>{
   if(active||phase!=='galaxy'||e.pointerType==='mouse'&&e.button!==0)return;
   if(!touches.size){dragSuppress=0;coast={x:0,y:0};}
   touches.set(e.pointerId,xy(e));
   if(touches.size===1){grab={start:xy(e),last:xy(e),at:time(),threshold:e.pointerType==='touch'?10:6};inGesture=false}
   if(touches.size>1){inGesture=true;dragSuppress=time()+250}
 });
 addEventListener('pointermove',e=>{
   if(!touches.has(e.pointerId)||phase!=='galaxy')return;
   const old=[...touches.values()],point=xy(e);touches.set(e.pointerId,point);
   const next=[...touches.values()];
   if(next.length>1){
     const [a,b]=old,[c,d]=next,cent=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
     const first=cent(a,b),last=cent(c,d),before=Math.hypot(a[0]-b[0],a[1]-b[1]),after=Math.hypot(c[0]-d[0],c[1]-d[1]);
     // Scale about the previous midpoint, then shift it to the new midpoint.
     // The same sampled point remains under the fingers while both translate.
     if(before>4&&after>4)zoom(after/before,first[0],first[1],false);
     pan(first[0]-last[0],first[1]-last[1]);dragSuppress=time()+250;return;
   }
   if(!grab)return;
   const d=Math.hypot(point[0]-grab.start[0],point[1]-grab.start[1]);
   if(!inGesture&&d>=grab.threshold){
     inGesture=true;map.classList.add('hu-drag');try{map.setPointerCapture(e.pointerId)}catch{}
   }
   if(inGesture){
     const dx=grab.last[0]-point[0],dy=grab.last[1]-point[1],dt=Math.max(9,time()-(grab.at||time()-17));
     pan(dx,dy);coast=reduce()?{x:0,y:0}:{x:clamp(dx/dt,-1.12,1.12),y:clamp(dy/dt,-1.12,1.12)};dragSuppress=time()+250;
   }
   grab.last=point;grab.at=time();
 },{passive:true});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])addEventListener(name,e=>{
   if(!touches.delete(e.pointerId))return;
   if(inGesture)dragSuppress=time()+250;
   if(touches.size===1){const p=[...touches.values()][0];grab={start:p,last:p,threshold:10};}
   else if(!touches.size){grab=null;inGesture=false;map.classList.remove('hu-drag');remember();}
 });
 map.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey||phase!=='galaxy'||active)return;
   e.preventDefault();lastWheel=time();
   if(e.deltaMode===1||Math.abs(e.deltaY)>=80&&e.deltaX===0&&Number.isInteger(e.deltaY))zoom(Math.exp(-e.deltaY*(e.deltaMode===1?.075:.00145)),e.clientX,e.clientY);
   else pan(e.deltaX,e.deltaY);
   remember();
 },{passive:false});
 map.addEventListener('pointerover',e=>{const target=e.target.closest('.hu-planet');if(target)hoverPlanet=target.dataset.world;});
 map.addEventListener('pointerout',e=>{const old=e.target.closest('.hu-planet'),next=e.relatedTarget instanceof Element?e.relatedTarget.closest('.hu-planet'):null;if(old&&old!==next)hoverPlanet=null;});
 map.addEventListener('focusin',refresh);map.addEventListener('focusout',refresh);
 addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(phase==='boot'&&['Escape',' ','Enter'].includes(e.key)){
     if(e.repeat||e.key!=='Enter'){e.preventDefault();if(!e.repeat)endBoot();return;}
   }
   if(e.key==='Escape'){
     if(!sel('.hu-sketch').hidden){e.preventDefault();sketch(sketchFocus);return;}
     if(active){e.preventDefault();stop(true);refresh();return;}
     if(!menu.hidden){e.preventDefault();openMenu(menuFocus);return;}
     if(showScene){e.preventDefault();showScene='';refresh();return;}
     if(!term.hidden){e.preventDefault();closeTerm();return;}
     if(tour){e.preventDefault();stopTour();say('Guided tour stopped');return;}
     if(phase==='reader'||phase==='city'||phase==='world'){e.preventDefault();back();return;}
   }
   if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable]'))return;
   if(e.code==='Backquote'&&phase!=='exit'){e.preventDefault();consoleToggle();return}
   if(phase==='exit')return;
   if(e.key==='F1'){e.preventDefault();home();return}
   if(e.key==='F2'){e.preventDefault();world('projects');return}
   if(e.key==='F3'){e.preventDefault();world('contact');return}
   if(phase!=='galaxy'||!map.contains(document.activeElement))return;
   const dir={ArrowLeft:[-30,0],a:[-30,0],ArrowRight:[30,0],d:[30,0],ArrowUp:[0,-30],w:[0,-30],ArrowDown:[0,30],s:[0,30]}[e.key];
   if(dir){e.preventDefault();pan(...dir);remember()}
   else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.16)}
   else if(e.key==='-'){e.preventDefault();zoom(1/1.16)}
   else if(e.key==='Home'){e.preventDefault();center()}
 });
 function release(){coast={x:0,y:0};touches.clear();grab=null;inGesture=false;trail=[];ship=null;aim=null;map.classList.remove('hu-drag');refresh()}
 addEventListener('blur',release);
 addEventListener('resize',()=>{
   const w=art.w,h=art.h;art.resize();
   if(w>0&&h>0){cam.x*=art.w/w;cam.y*=art.h/h;}
   if(!fxCanvas.hidden)fx?.resize();roomPlace();refresh();
 },{passive:true});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){if(tour&&!tour.paused){clearTimeout(tour.timer);++tourToken;tour.remaining=Math.max(0,tour.remaining-(time()-tour.scheduled));}telemetry.hiddenSkips++;if(frame)cancelAnimationFrame(frame);frame=0;release();}
   else{prev=time();if(tour&&!tour.paused)tourSchedule(tour.remaining);refresh();}
 });
 media.addEventListener('change',()=>{optIn=false;if(reduce()){if(phase==='boot')endBoot();if(active)stop(true);if(qualityMode==='balanced'){qualityMode='fine';telemetry.quality='fine';if(art.setProfile(fineProfile)&&phase==='room')roomPlace();}}chrome();refresh();});
 let initial=fromURL(q),saved=null;
 try{saved=JSON.parse(read('hu-last')||'null')}catch{}
 const ok=saved&&['galaxy','world','detail'].includes(saved.view)&&(saved.view==='galaxy'||getWorld(saved.world))&&
   (saved.view!=='detail'||(saved.world==='projects'&&getProject(saved.item))||(saved.world==='notes'&&notes.includes(saved.item)));
 // Respect the requested entry route on every refresh. A saved camera can
 // follow the visitor into the chart, but it must not replace the homepage.
 if(ok){
   if(saved.view!=='galaxy')lastStop=saved;
   initial={...initial,cam:saved.cam,target:getWorld(saved.target)?.id};
 }
 if(!initial.cam)initial.cam=cameraState();
 let sky=null,rainOverride=null;
 function applySky(){
   if(!sky)return;
   Object.assign(roomPrefs,sky,{rain:rainOverride??sky.rain});
   sel('.hu-signature .hu-hint').textContent='Bengaluru / '+sky.clock+' IST';
   sel('.hu-room-wordmark').textContent=(rainOverride!==null?'Preview · ':sky.live?'':'Time only · ')+(roomPrefs.rain?'Rain':sky.twilight?'Twilight':sky.day?'Day':'Night')+' / Open-Meteo';
   controlsRoom();if(phase==='room')refresh();
 }
 replace(initial);show(initial,{initial:true});
 weather(data=>{sky=data;applySky()});
}

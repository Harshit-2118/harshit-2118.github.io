import {clamp, hash} from '../art.js';
import {CHECKED, RECORDS} from './publicwork-records.js';
import {plate,folio} from './interior.js';
import {ACCOUNT,syncActivity} from '../activity-source.js';

const GH='https://github.com/';
const FILTERS=[
 ['all','All',()=>true],['author','Authored',r=>['author','open','closed'].includes(r.kind)],
 ['coauthor','Co-authored',r=>r.kind==='coauthor'],['merged','Merged',r=>r.status==='Merged'],
 ['open','Open',r=>r.kind==='open'||r.kind==='technical'],['technical','Technical',r=>r.kind==='technical'],
 ['closed','Closed',r=>r.kind==='closed']
];
const MARK={author:'*',coauthor:'O',open:'^',technical:'+',closed:'x'};
const ROLE={author:'PR author',coauthor:'Credited co-author',open:'PR author',technical:'Independent technical commenter',closed:'PR author'};
const CURVES={author:'-',coauthor:'=',open:':',technical:'.',closed:'x'};
const LAYOUT={
 12038:[.22,.24],4696:[.22,.70],4514:[.58,.19],13789:[.75,.62],7306:[.83,.32],
 12856:[.16,.47],1551:[.46,.41],1443:[.52,.56],7574:[.49,.77]
};
const UTC=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const UTC_SHORT=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const UTC_TIME=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
const timeLabel=t=>UTC.format(t)+' '+UTC_TIME.format(t)+' UTC';
const prUrl=r=>GH+r.repo+'/pull/'+r.pr;

function el(tag,value,cls){
 const n=document.createElement(tag);
 if(value!=null)n.textContent=value;
 if(cls)n.className=cls;
 return n;
}
function link(href,title){
 const a=el('a',title);a.href=href;return a;
}
function button(label,cls){
 const b=el('button',label,cls);b.type='button';return b;
}
function mountedCopy(ctx,code,title,intro){
 const copy=el('div',null,'hu-world-copy hu-pw-copy hu-interior hu-ip-'+ctx.id);
 plate(copy,'title').append(el('p',code,'hu-world-kicker'),el('h2',title,'hu-pw-panel-title'),el('p',intro,'hu-pw-intro'));
 ctx.stage.append(copy);return copy;
}
function legendItem(mark,label){
 const li=el('li'),symbol=el('span',mark,'hu-pw-mark');
 symbol.setAttribute('aria-hidden','true');li.append(symbol,document.createTextNode(label));
 return li;
}
function shell(g,kind){
 g.clear();
 const small=g.w<=760||g.h<=540;
 const cockpit=kind==='mission',horizon=g.w>g.h&&g.h<=500;
 const left=Math.round(g.nx*(horizon?.026:small?.022:cockpit?.355:.048)),right=Math.round(g.nx*(horizon?.462:small?.978:.94));
 const top=Math.round(g.ny*(horizon?.275:small?.14:cockpit?.19:.306)),bot=Math.round(g.ny*(horizon?.931:small?(cockpit?.443:.42):cockpit?.816:.815));
 const cx=(left+right)/2,cy=(top+bot)/2,w=right-left,h=bot-top;
 return {left,right,top,bot,cx,cy,small,w,h};
}
function cockpit(g,b,t){
 const {left,right,top,bot,cx,cy,small}=b;
 const W=g.nx,H=g.ny;
 const px=cx+(small?0:W*.04),py=cy-(small?0:H*.023),rX=b.w*.53,rY=b.h*.52;
 const glYPH=' .,:;+=vo#%';
 for(let y=Math.max(0,top-4);y<=bot+4;y++)for(let x=Math.max(0,left-9);x<=right+8;x++){
   const ux=(x-px)/rX,uy=(y-py)/rY,R=Math.hypot(ux,uy*.97+.02*ux);
   if(R<.945||R>1.26)continue;
   const n=hash(x,y,98);
   const edge=R<1.013?1:Math.exp(-Math.max(0,R-1)*12)*.78;
   const shine=clamp(.48-.29*ux+.35*uy+.12*Math.cos(uy*2),.14,1);
   const shade=clamp(Math.floor((shine*edge+n*.14)*glYPH.length),1,glYPH.length-1);
   if(n>.20||R<1.028)g.put(x,y,glYPH[shade],clamp(Math.round(5+24*shine*edge),3,29));
 }
 for(const dir of [-1,1]){
   const endX=dir<0?left-8:right+10;
   g.lineTo(px+dir*rX*.78,py+rY*.68,endX,bot+1,dir<0?'/':'\\',17);
   g.lineTo(px+dir*rX*.78,py-rY*.67,endX,top-3,dir<0?'\\':'/',13);
 }
 // Stepped inside gasket, short brushed glints and a few recessed fasteners.
 for(let i=0;i<138;i++){
   const a=2*Math.PI*i/138, cs=Math.cos(a), sn=Math.sin(a);
   const xx=px+cs*rX*.935, yy=py+sn*rY*.935;
   if(xx<left-5||xx>right+5||yy<top-3||yy>bot+2)continue;
   const light=.55-.22*cs+.37*sn;
   if(i%3||light>.62)g.put(xx,yy,Math.abs(sn)>.72?'_':Math.abs(cs)>.87?'|':cs*sn>0?'/':'\\',Math.round(8+light*13));
   if(i%17===0)g.put(px+cs*rX*1.022,py+sn*rY*1.022,'o',Math.round(14+light*15));
 }
 const y=bot-1;
 for(let i=0;i<7;i++){
   const ix=left+4+i*(b.w*.045);
   if(ix<right-3)g.str(ix,y,'::',Math.floor(10+6*(.5+.5*Math.sin(t*.49+i))));
 }
}
function glowCore(g,x,y,k,tone){
 const w=k==='author'?4:k==='coauthor'?3.4:k==='open'?3:2.5;
 for(let j=-2;j<=2;j++)for(let i=-Math.ceil(w);i<=Math.ceil(w);i++){
   const d=Math.hypot(i/(w+.1),j/2.1);
   if(d<=1){const mark=d>.85?'.':d>.60?'+':'*';g.put(x+i,y+j,mark,clamp(Math.round(tone*(1-d*.64)),5,31));}
 }
}

function orbit(g,cx,cy,rx,ry,base,phase=0,tilt=0){
 const step=2*Math.PI/Math.max(46,Math.round(rx*10)),cos=Math.cos(tilt),sin=Math.sin(tilt);
 for(let a=0;a<2*Math.PI;a+=step){
   const px=Math.cos(a)*rx,py=Math.sin(a)*ry;
   const tone=base+Math.round(3*(.5+.5*Math.sin(2*a+phase)));
   g.put(cx+px*cos-py*sin,cy+(px*sin+py*cos),':',tone);
 }
}
function starfield(g,b,time){
 for(let i=0;i<(b.small?120:230);i++){
   const x=b.left+2+hash(i,1,83)*(b.w-4),y=b.top+2+hash(i,7,42)*(b.h-4);
   const bright=i%28===0;g.put(x,y,bright?'+':i%4===0?',':'.',bright?10+Math.round(Math.sin(i+time)*3):3+i%4);
 }
}
function points(record,b){
 const [x,y]=LAYOUT[record.pr];
 return [b.left+x*b.w,b.top+y*b.h];
}
function connect(g,from,to,ch,tone){
 const [x,y]=from,[u,v]=to,step=Math.hypot(u-x,v-y)*1.2;
 for(let i=0;i<step;i++){
   if(ch==='-'||ch==='='||i%3===0)g.put(x+(u-x)*i/step,y+(v-y)*i/step,ch,tone);
 }
}
function glyph(g,x,y,key,tone){
 const [l,m,r]=key==='author'?['<','*','>']:key==='coauthor'?['(','O',')']:key==='open'?['/','^','\\']:key==='technical'?['[','+',']']:['[','x',']'];
 g.str(x-1,y,l+m+r,tone);
}
function terms(record){
 return [
  ['Problem',record.problem],['Engineering',record.solution],['Validation',record.evidence]
 ];
}
function mountContributions(ctx){
 const copy=mountedCopy(ctx,'OPEN SOURCE ATLAS','Contribution constellation','Selected pull requests, reviews and co-author credits. Choose a signal to see its source.');
 copy.classList.add('hu-pw-contrib');
 const toolbar=el('div',null,'hu-pw-filters'),legend=el('ul',null,'hu-pw-legend'),list=el('ul',null,'hu-pw-records');
 const details=el('div',null,'hu-pw-detail'),count=el('p',null,'hu-pw-meta');
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Filter open-source contributions');
 legend.setAttribute('aria-label','Constellation symbol key');
 legend.append(...Object.entries(MARK).map(([id,mark],i)=>legendItem(mark,['Authored merge','Co-authored merge','Open authored PR','Technical comment','Closed unmerged'][i])));
 list.setAttribute('aria-label','Contribution map signals');
 details.setAttribute('role','region');details.setAttribute('aria-label','Selected contribution');details.tabIndex=-1;
 const rail=plate(copy,'rail');
 const mask=el('div',null,'hu-ip-slot');mask.append(toolbar);
 rail.append(mask);
 if(!ctx.enhanced)rail.append(link('/open-source/','Merged contribution record ↗'));
 rail.append(legend,count);
 const ledger=folio(rail,'Open contribution records');
 ledger.paper.append(list,details);
 let filter='all',shown=RECORDS,selected=RECORDS[0];
 const filterButtons=new Map(),recordButtons=new Map(),pins=new Map();
 const map=el('div',null,'hu-pw-map');map.setAttribute('aria-hidden','true');ctx.stage.prepend(map);
 let lastGeometry='';
 for(const r of RECORDS){
   const pin=el('span',null,'hu-pw-star');pin.dataset.pr=String(r.pr);pins.set(r,pin);map.append(pin);
   pin.addEventListener('click',()=>{ledger.details.open=true;select(r);details.scrollIntoView({block:'nearest',inline:'nearest'});},{signal:ctx.signal});
 }
 for(const [id,label] of FILTERS){
   const b=button(label);filterButtons.set(id,b);toolbar.append(b);
   b.addEventListener('click',()=>setFilter(id),{signal:ctx.signal});
 }
 for(const row of RECORDS){
   const li=el('li'),label=button();
   const symbol=el('b',MARK[row.kind],'hu-pw-mark'),desc=el('span',row.system+' #'+row.pr),status=el('small',row.status);
   symbol.setAttribute('aria-hidden','true');label.append(symbol,desc,status);
   label.addEventListener('click',()=>{select(row);details.focus({preventScroll:true});details.scrollIntoView({block:'nearest',inline:'nearest'});},{signal:ctx.signal});
   li.append(label);list.append(li);recordButtons.set(row,li);
 }
 function select(row,announce=true){
   selected=row;
   for(const [r,li] of recordButtons)li.firstChild.setAttribute('aria-pressed',String(r===row));
   details.replaceChildren();
   if(row){
     const id=el('p',row.repo+' #'+row.pr,'hu-pw-meta'),heading=el('h2',row.title);
     const role=el('p',ROLE[row.kind]+' · '+row.status,'hu-pw-role');
     const date=el('p',row.event+' '+UTC.format(Date.parse(row.date))+' · Status checked '+UTC.format(Date.parse(CHECKED)),'hu-pw-meta');
     const dl=el('dl');
     for(const [label,value] of terms(row))dl.append(el('dt',label),el('dd',value));
     const actions=el('div',null,'hu-world-actions hu-pw-actions');
     actions.append(link(prUrl(row),'View PR #'+row.pr+' ↗'));
     if(row.credit)actions.append(link(GH+row.repo+'/commit/'+row.credit,'Co-author credit ↗'));
     if(row.note)actions.append(link(row.note,'Engineering note →'));
     details.append(id,heading,role,date,dl,actions);
     if(announce)ctx.announce(row.system+' #'+row.pr+' selected. '+row.status+'.');
   }
   ctx.refresh();
 }
 function setFilter(id,announce=true){
   filter=id;const current=FILTERS.find(f=>f[0]===id);
   shown=RECORDS.filter(current[2]);
   for(const [key,b] of filterButtons)b.setAttribute('aria-pressed',String(key===filter));
   for(const [record,li] of recordButtons){const hidden=!shown.includes(record);li.hidden=hidden;pins.get(record).hidden=hidden;}
   count.textContent=shown.length+' '+(shown.length===1?'signal':'signals')+' in this view. Four selected records are merged; this is not an account total.';
   select(shown.includes(selected)?selected:shown[0],false);
   if(announce)ctx.announce(shown.length+' contribution '+(shown.length===1?'signal':'signals')+' under '+current[1]+'.');
 }
 setFilter('all',false);
 return {draw(g,{time,still}){
   const t=still?0:time,b=shell(g,'atlas');
   starfield(g,b,t);
   const bandY=b.cy+b.h*.12;
   for(let i=0;i<470;i++){
     const u=hash(i,21,390),v=hash(i,90,127),x=b.left+u*b.w,y=bandY+Math.sin((u-.5)*4)*b.h*.31+(v-.5)*b.h*.31*v;
     if(y>=b.top&&y<=b.bot)g.put(x,y,v>.93?'*':u>.48?':':'.',v>.93?17:5+Math.floor(u*4));
   }
   const hub=[b.cx,b.cy+b.h*.04],geometry=[g.nx,g.ny,g.w,g.h,g.step,g.line].join(':');
   if(geometry!==lastGeometry){
     lastGeometry=geometry;map.hidden=g.h<455;
     for(const [r,pin] of pins){const [x,y]=points(r,b);pin.style.left=x*g.step+'px';pin.style.top=(y+.72)*g.line+'px';}
   }
   orbit(g,...hub,b.w*.18,b.h*.31,5,0,.04);
   orbit(g,...hub,b.w*.33,b.h*.38,7,0,-.10);
   orbit(g,...hub,b.w*.43,b.h*.43,5,0,.07);
   // Broken rails are a depth cue around the chart rather than another data layer.
   for(const [u,v,span] of [[.67,.13,.13],[.25,.82,.094],[.82,.65,.067]]){
     const ox=b.left+b.w*u,oy=b.top+b.h*v;
     for(let k=0;k<Math.round(b.w*span);k++){
       if(k%5>1)g.put(ox+k,oy+Math.cos(k*.27)*b.h*.026,k%9===0?'*':':',k%9===0?14:6+k%4);
     }
   }
   for(const r of shown){
     const q=points(r,b);connect(g,hub,q,CURVES[r.kind],r===selected?22:12);
     if(r.repo==='huggingface/lighteval'&&r.pr===1443&&shown.some(x=>x.pr===1551))connect(g,points(RECORDS.find(x=>x.pr===1551),b),q,':',13);
   }
   g.put(...hub,'@',18);
   for(const r of shown){
     const tone=r===selected?31:r.kind==='closed'?18:25;
     const [x,y]=points(r,b);
     glowCore(g,x,y,r.kind,r===selected?26:17);
     glyph(g,x,y,r.kind,tone);
     if(r===selected){
       const pulse=still?3:Math.round(3+1.2*Math.sin(t*2));
       orbit(g,x,y,Math.max(5,pulse+2),Math.max(1.7,Math.min(3,pulse*.62)),22,t);
     }
     const label=b.small?'#'+r.pr:r.system==='Sentence Transformers'?'SENTENCE TRANSFORMERS':r.system.toUpperCase();
     const lx=clamp(Math.round(x-label.length/2),b.left+2,b.right-2-label.length);
     g.str(lx,y+2,label,tone-3);
   }

   if(!b.small){
     // Protect the text’s optical field; chart filaments fade out, never intersect the copy.
     const quietX=Math.round(g.nx*.39),quietY=Math.round(g.ny*.387);
     for(let y=b.top;y<quietY;y++)for(let x=b.left;x<quietX;x++){
       const idx=y*g.nx+x;
       const fade=Math.max((x-b.left)/(quietX-b.left),(y-b.top)/(quietY-b.top));
       g.tone[idx]=Math.min(g.tone[idx],Math.round(2+fade**3*5));
     }
   }
   g.paint('mono','#040404');
 }};
}

function graph(g,b,days,pick){
 const x=Math.round(b.left+b.w*.15),end=Math.round(b.right-b.w*.13);
 const bot=Math.round(b.bot-b.h*.087),top=Math.max(b.top+4,Math.round(b.bot-b.h*.28));
 if(bot-top<2)return;
 g.lineTo(x,bot,end,bot,'-',12);g.str(x+2,top,'30 UTC DAYS',15);
 const h=bot-top-1,peak=Math.max(1,...days.map(d=>d.count??0));
 for(let ix=x+1;ix<end;ix++)for(let iy=top+1;iy<bot;iy++){
   if((ix-x)%5===0||iy===bot-1)g.put(ix,iy,'.',5);
 }
 if(!days.length){ g.str(x+2,top+1,'NO SNAPSHOT',14);return; }
 const span=end-x-3;let prev=null;
 days.forEach((day,i)=>{
   const dx=x+1+i*span/29,dy=bot-1-Math.round((h-1)*(day.count??0)/peak);
   if(day.count===null){
     g.put(dx,bot-1,'?',i===pick?28:13);prev=null;return;
   }
   if(prev)g.lineTo(...prev,dx,dy,'-',22);
   g.put(dx,dy,i===pick?'@':'+',i===pick?31:23);prev=[dx,dy];
 });
}
function radar(g,b,t,commits){
 const cx=Math.round(b.left+b.w*.70),cy=Math.round(b.top+b.h*.36);
 const rx=b.w*.208,ry=Math.max(3,b.h*.24);
 for(let i=1;i<=3;i++){
   orbit(g,cx,cy,rx*i/3,ry*i/3,i===3?16:11);
 }
 g.lineTo(cx-rx,cy,cx+rx,cy,'.',9);g.lineTo(cx,cy-ry,cx,cy+ry,'.',9);
 const a=t*.85-1;
 for(let j=8;j>=0;j--){
   const ang=a-j*.08,r=1-j*.01;
   g.lineTo(cx,cy,cx+rx*Math.cos(ang)*r,cy+ry*Math.sin(ang)*r,j%2?':':'.',Math.max(8,28-j*2.4)|0);
 }
 for(const c of commits.slice(0,8)){
   const n=parseInt(c.sha.slice(0,6),16)/16777215,angle=n*2*Math.PI,r=.30+(parseInt(c.sha.slice(6,8),16)/255)*.63;
   const delta=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));
   g.put(cx+rx*r*Math.cos(angle),cy+ry*r*Math.sin(angle),'*',Math.abs(delta)<.38?31:15);
 }
 g.put(cx,cy,'+',22);
 return {cx,cy,rx,ry};
}
function station(g,b,t,target){
 const x=Math.round(b.left+b.w*.26),y=Math.round(b.top+b.h*.37),r=Math.max(6,b.w*.12);
 const theta=-.23+.43*Math.sin(t*.53),ax=Math.cos(theta),ay=Math.sin(theta);
 const bodyWidth=b.small?6:8;
 const pedestalY=y+5;
 g.str(x-bodyWidth,pedestalY,'['+'='.repeat(bodyWidth*2-1)+']',25);
 g.str(x-bodyWidth+2,pedestalY+1,'+'+'-'.repeat(bodyWidth*2-5)+'+',15);
 g.lineTo(x-5,pedestalY-1,x-1,y-2,'/',21);g.lineTo(x+5,pedestalY-1,x+1,y-2,'\\',21);
 g.lineTo(x-4,pedestalY-1,x+4,pedestalY-1,'=',17);
 g.str(x-2,y+2,'[###]',22);
 const tip=[x+r*.63*ax,y+r*.43*ay],rim=[];
 for(let i=0;i<=r*4;i++){
   const u=i/(r*2)-1,axial=(u*u*.96-.26)*r,side=u*r*.69;
   const dx=x+axial*ax-side*ay,dy=y+(axial*ay+side*ax)*.61;
   rim.push([dx,dy]);
   g.put(dx-1,dy+1,':',18);
   if(i%(b.small?7:4)===0)g.lineTo(dx,dy,...tip,i%2?'.':':',b.small?14:17);
 }
 for(let i=1;i<rim.length;i++)g.lineTo(...rim[i-1],...rim[i],i%4===0?'#':i%4===1?'=':'+',i%3===0?31:25);
 g.str(tip[0]-1,tip[1],'-*>',31);
 const q=[target.cx-target.rx*.87,target.cy];
 if(q[0]>tip[0]+2){
   connect(g,tip,q,'.',10);
   for(let i=0;i<3;i++){
     const p=(t*.45+i/3)%1;
     const xx=tip[0]+(q[0]-tip[0])*p,yy=tip[1]+(q[1]-tip[1])*p;
     g.put(xx,yy,'>',22+i*4);
   }
 }
 if(!b.small)g.str(x-9,y+8,' ARRAY / RX-01 ',18);
}
function missionDraw(g,frame,bookmark){
 const b=shell(g,'mission');
 const t=frame.still?0:frame.time;
 starfield(g,b,0);
 const target=radar(g,b,t,bookmark.snapshot?.commits||[]);
 station(g,b,t,target);
 cockpit(g,b,t);
 graph(g,b,bookmark.snapshot?.days||[],bookmark.pick);

 g.paint('mono','#040404');
}
function mountGithub(ctx){
 const copy=mountedCopy(ctx,'PUBLIC TELEMETRY','Orbital mission control','Inspect thirty UTC calendar dates of public GitHub activity and the latest captured commits from selected project repositories.');
 copy.classList.add('hu-pw-github');
 const rail=plate(copy,'rail');
 const profile=link(GH+ACCOUNT,'Open GitHub profile ↗');
 const status=el('p','Loading the public activity snapshot…','hu-pw-status'),retry=button('Retry snapshot');
 status.setAttribute('role','status');retry.hidden=true;
 const panel=el('div'),summary=el('p',null,'hu-pw-meta'),calTitle=el('h2','30-day contribution calendar'),calendar=el('div',null,'hu-pw-calendar'),reading=el('output',null,'hu-pw-reading');
 calendar.setAttribute('role','group');calendar.setAttribute('aria-label','Thirty UTC dates. Use arrow keys to move between days.');
 reading.setAttribute('aria-live','off');
 const calHelp=el('small','Brighter cells have more captured contributions. A question mark means no observation, not zero.');
 const repoSelect=el('select');repoSelect.id='hu-pw-repo';
 const repoLabel=el('label','Filter commits by project');repoLabel.htmlFor=repoSelect.id;
 const feed=el('ul',null,'hu-pw-feed'),count=el('p',null,'hu-pw-meta'),repos=el('ul',null,'hu-pw-feed');
 const hint=el('p','The graph plots calendar observations; the dish and packet motion are illustrative, not live traffic.','hu-pw-meta');
 panel.hidden=true;
 panel.append(calTitle,calendar,reading,calHelp,el('h2','Captured public commits'),repoLabel,repoSelect,count,feed,el('h2','Project repositories'),repos,hint);
 rail.append(status,profile,summary,retry);
 const ledger=folio(rail,'Inspect 30-day calendar and commit feed');
 ledger.paper.append(panel);panel.classList.add('hu-ip-github-data');
 retry.addEventListener('click',()=>{ledger.details.open=true;},{signal:ctx.signal});
 let snapshot=null,chosen=29,loading=false,hover=-1;
 const dateReading=i=>{
   if(!snapshot||!snapshot.days[i])return;
   const d=snapshot.days[i];
   reading.textContent=UTC.format(d.at)+' · '+(d.count===null?'No observation':d.count+' recorded contribution'+(d.count===1?'':'s'));
 };
 function choose(index){
   if(!calendar.children[index])return;
   if(calendar.children[chosen]){calendar.children[chosen].tabIndex=-1;calendar.children[chosen].setAttribute('aria-pressed','false');}
   chosen=index;calendar.children[chosen].tabIndex=0;calendar.children[chosen].setAttribute('aria-pressed','true');
   dateReading(hover<0?chosen:hover);ctx.refresh();
 }
 function repoURL(project){return GH+ACCOUNT+'/'+project;}
 function updateFeed(){
   if(!snapshot)return;
   const name=repoSelect.value,rows=snapshot.commits.filter(c=>!name||c.name===name);
   feed.replaceChildren();
   for(const c of rows){
     const li=el('li'),a=link(repoURL(c.name)+'/commit/'+c.sha,c.title);
     li.append(a,el('small',timeLabel(Date.parse(c.date))+' · '+c.name+' · '+c.sha.slice(0,7)));feed.append(li);
   }
   if(rows.length)count.textContent=rows.length+' captured commit'+(rows.length===1?'':'s')+' in the displayed window.';
   else if(!snapshot.days.some(d=>d.count!==null))count.textContent='No snapshot observations in this window; recent commits cannot be confirmed.';
   else count.textContent='No captured commits for '+(name||'these selected projects')+' in the displayed window.';
 }
 function render(){
   const {days,stale,updated,stats}=snapshot;
   status.textContent=(stale?'Stale snapshot. ':'Public snapshot. ')+'Last successful sync: '+timeLabel(updated)+'.';
   panel.hidden=false;
   retry.hidden=!stale;retry.textContent='Recheck snapshot';
   const known=days.filter(d=>d.count!==null),sum=known.reduce((n,d)=>n+d.count,0),peak=Math.max(1,...known.map(d=>d.count));
   const range=UTC_SHORT.format(days[0].at)+' – '+UTC.format(days.at(-1).at);
   summary.textContent=range+' UTC · '+(known.length?
     (sum?sum.toLocaleString('en')+' recorded contributions':'No contributions recorded')+' across '+known.length+' of 30 dates.':
     'No observations in this 30-day window.');
   const hadFocus=calendar.contains(document.activeElement);
   const priorDate=calendar.children[chosen]?.dataset.day;
   const next=days.findIndex(day=>day.date===priorDate);
   calendar.replaceChildren();hover=-1;
   days.forEach((d,i)=>{
     const b=button(d.count===null?'?':String(new Date(d.at).getUTCDate()));
     const date=UTC.format(d.at),quantity=d.count===null?'no observation':d.count+' recorded contribution'+(d.count===1?'':'s');
     b.setAttribute('aria-label',date+', '+quantity);b.title=date+' · '+quantity;
     b.tabIndex=-1;b.setAttribute('aria-pressed','false');
     b.dataset.day=d.date;b.dataset.count=d.count??'';
     b.style.setProperty('--hu-pw-level',String(d.count==null?.045:.09+.82*Math.sqrt(d.count/peak)));
     b.style.setProperty('--hu-pw-ink',d.count!=null&&d.count/peak>.24?'#080808':'#fff');
     b.addEventListener('pointerenter',()=>{hover=i;dateReading(i);ctx.refresh()},{signal:ctx.signal});
     b.addEventListener('pointerleave',()=>{hover=-1;dateReading(chosen);ctx.refresh()},{signal:ctx.signal});
     b.addEventListener('click',()=>{hover=-1;choose(i)},{signal:ctx.signal});
     b.addEventListener('focus',()=>{hover=-1;choose(i)},{signal:ctx.signal});
     b.addEventListener('keydown',e=>{
       const cols=getComputedStyle(calendar).gridTemplateColumns.trim().split(/\s+/).length;
       const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols};
       if(e.key in delta||e.key==='Home'||e.key==='End'){
         e.preventDefault();const dest=e.key==='Home'?0:e.key==='End'?29:clamp(i+delta[e.key],0,29);
         calendar.children[dest].focus();
       }
     },{signal:ctx.signal});
     calendar.append(b);
   });
   chosen=-1;choose(next<0?29:next);
   if(hadFocus)calendar.children[chosen].focus({preventScroll:true});
   const selected=repoSelect.value,all=el('option','All selected projects');all.value='';
   const projects=[...new Set([...stats.map(r=>r.name),...snapshot.commits.map(c=>c.name)])];
   repoSelect.replaceChildren(all);
   for(const name of projects){const option=el('option',name);option.value=name;repoSelect.append(option);}
   if(projects.includes(selected))repoSelect.value=selected;
   repos.replaceChildren();
   for(const r of stats){
     const li=el('li');li.append(link(repoURL(r.name),r.name+' ↗'),el('small',[(typeof r.language==='string'?r.language:null),r.stars+' stars',r.forks+' forks'].filter(Boolean).join(' · ')));repos.append(li);
   }
   if(!repos.childElementCount)repos.append(el('li','Repository statistics were not present in this snapshot.'));
   updateFeed();
 }
 async function load(manual=false){
   if(loading||ctx.signal.aborted)return;
   loading=true;retry.disabled=true;
   if(manual)status.textContent=snapshot?'Checking for a newer public snapshot…':'Loading the public activity snapshot…';
   try {
     const found=await syncActivity({signal:ctx.signal,current:snapshot,update(data){snapshot=data;render();ctx.refresh();}});
     if(ctx.signal.aborted)return;
     if(!found){
       status.textContent=snapshot?'Refresh unavailable. Showing the last successful snapshot from '+timeLabel(snapshot.updated)+'.':'Public activity is unavailable. The GitHub profile link still works.';
       retry.hidden=false;retry.textContent='Retry snapshot';
     }else if(manual&&snapshot){
       const stale=Date.now()-snapshot.updated>=2*86400000;
       status.textContent=(stale?'Stale snapshot. ':'Public snapshot. ')+'Last successful sync: '+timeLabel(snapshot.updated)+'.';
       retry.hidden=!stale;retry.textContent='Recheck snapshot';
     }
   }finally {
     loading=false;retry.disabled=false;
   }
 }
 repoSelect.addEventListener('change',updateFeed,{signal:ctx.signal});
 retry.addEventListener('click',()=>load(true),{signal:ctx.signal});
 const syncTimer=setInterval(()=>{if(!document.hidden)load();},3600000);
 ctx.signal.addEventListener('abort',()=>clearInterval(syncTimer),{once:true});
 load();
 return {draw(g,frame){missionDraw(g,frame,{snapshot,pick:hover<0?chosen:hover});}};
}
export function mount(ctx){
 if(ctx.id==='contributions')return mountContributions(ctx);
 if(ctx.id==='github')return mountGithub(ctx);
 throw Error('Unknown public-work world: '+ctx.id);
}

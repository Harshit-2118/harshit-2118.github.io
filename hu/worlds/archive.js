import { clamp, hash } from '../art.js';
import {plate,folio} from './interior.js';

const TAU = Math.PI * 2;
const PAPER = 'Privacy Aware Intrusion Detection in Encrypted East-West Cloud Traffic Using Machine Learning';
const NOTES = [
  { id:'onnx', title:'Testing ONNX name collisions on CPU', tag:'EXPORT REGRESSION', body:'A successful PyTorch export can still produce a graph that fails the ONNX checker. A regression test needs to inspect the exported graph.' },
  { id:'zarr', title:'Why a deleted Zarr array could still open', tag:'CACHE INVALIDATION', body:'A directory listing showed an empty group. Reading the deleted array through the same cache could still return data.' },
  { id:'lowercase', title:'What survives a Sentence Transformers save and reload?', tag:'MODEL ROUND TRIP', body:'A model can load successfully and still process mixed-case text differently. The regression test needs a string that exposes the difference.' },
  { id:'routing', title:'When should a small classifier call an LLM?', tag:'MODEL EVALUATION', body:'On BANKING77, routing low-confidence queries to Qwen gained just 0.17 percentage points of macro accuracy on average. I stopped the sweep.' },
];

function node(tag, value='', attrs={}) {
  const el=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
  if(value)el.textContent=value;
  return el;
}
const link=(href, text, attrs={})=>node('a',text,{href,...attrs});
const code=n=>String(n+1).padStart(2,'0');
function pane(ctx, kicker, title, intro) {
  const copy=node('div','',{'class':'hu-world-copy hu-archive-copy hu-interior hu-ip-'+ctx.id});
  plate(copy,'title').append(node('p',kicker,{'class':'hu-world-kicker'}),node('h2',title),node('p',intro,{'class':'hu-archive-intro'}));
  ctx.stage.append(copy);
  return copy;
}
function actions() { return node('div','',{'class':'hu-world-actions hu-archive-actions'}); }
function schematic(g,kind='notes') {
  const mobile=g.w<=760||g.h<=540, nx=g.nx, ny=g.ny;
  const radio=kind==='contact', hole=kind==='research';
  if(g.w>g.h&&g.h<=500){
    const left=nx*.016,right=nx*.461,top=ny*.275,bottom=ny*.955;
    const x=nx*.237,y=ny*(radio?.582:.551);
    const U=Math.min(nx*(hole?.365:radio?.346:.406),(bottom-top)*1.98);
    return {mobile:true,left,right,top,bottom,x,y,U};
  }
  const left=nx*(mobile?.005:hole?.265:radio?.43:.43),right=nx*(mobile?.995:.993);
  const top=ny*(mobile?.144:hole?.13:radio?.135:.11),bottom=ny*(mobile?(hole?.461:radio?.488:.435):hole?.875:radio?.875:.89);
  const x=nx*(mobile?.53:hole?.721:radio?.721:.732),y=ny*(mobile?(hole?.318:radio?.334:.303):hole?.54:radio?.51:.515);
  const U=Math.min(nx*(mobile?(hole?.89:radio?.81:.79):hole?.68:radio?.64:.59),(bottom-top)*(mobile?2.55:1.59));
  return {mobile,left,right,top,bottom,x,y,U};
}

function starfield(g,b,seed,n=135,twinkle=0) {
  for(let i=0;i<n;i++){
    const x=b.left+3+hash(i,9,seed)*(b.right-b.left-6),y=b.top+3+hash(i,16,seed)*(b.bottom-b.top-6);
    const bright=hash(i,7,seed);g.put(x,y,bright>.98?'+':bright>.91?'*':'.',Math.floor(3+bright*10+twinkle));
  }
}
function plotLine(g,points,glyph,tone,skip=()=>false) {
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i], [px,py]=points[i-1];
    if(!skip(x,y)&&!skip(px,py))g.lineTo(px,py,x,y,glyph,tone);
  }
}

function observation(g,t, tilt, scale, guides) {
  const b=schematic(g,'research'),{x,y,U}=b,r=U*.191*scale,sy=g.step/g.line;
  const inHole=(a,c)=>Math.hypot(a-x,(c-y)/sy)<r*.945;
  g.clear();
  // A small subset of the distant field is deflected around the central silhouette.
  for(let i=0;i<(b.mobile?135:370);i++){
    const q=hash(i,46,421),xx=b.left+q*(b.right-b.left),yy=b.top+hash(i,15,56)*(b.bottom-b.top);
    const u=xx-x,v=(yy-y)/sy,d=Math.hypot(u,v),bend=d>0?Math.min(r*.83,r*r*.34/d):0;
    const a=Math.atan2(v,u),px=xx+Math.cos(a)*bend,py=yy+Math.sin(a)*bend*sy;
    if(inHole(px,py))continue;
    const star=hash(i,21,487);g.put(px,py,star>.973?'+':star>.88?'*':'.',Math.round(6+star*11));
  }
  if(guides){
    for(let axis=0;axis<2;axis++) for(let band=-4;band<=4;band++){
      if(band===0)continue;
      const pts=[];
      for(let i=-28;i<=28;i++){
        const u=i/28*r*2.48, v=band*r*.475;
        const a=axis?v:u,c=axis?u:v;
        const dist=Math.hypot(a,c), bend=1-r*r*.48/(dist*dist+r*r*.5);
        const gx=x+a*bend,gy=y+c*sy*bend;
        if(gx>b.left+2&&gx<b.right-2&&gy>b.top+2&&gy<b.bottom-2)pts.push([gx,gy]);
      }
      plotLine(g,pts,axis?':':'.',6, inHole);
    }
  }
  // Inclined disk: back arc lensed above the hole, foreground arc below;
  // planet-black center is invariant. Spatially correlated glyphs build matter rather than sparse points.
  const angle=tilt*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
  const spread=.16+Math.abs(sn)*.36,span=r*2.38;
  const samples=' .,:;~-+=ivxn*#%@';
  g.rect(x-span,y-r*1.35,x+span,y+r*1.35,(a,bx)=>{
    const u=(a-x)*cs+(bx-y)/sy*sn*.54;
    const v=(bx-y)/sy*cs-(a-x)*sn*.29;
    const d=Math.hypot(a-x,(bx-y)/sy);
    const xx=u/r,yy=v/r,core=Math.sqrt(Math.max(0,1.26-xx*xx*.66)),fold=Math.exp(-Math.abs(xx)*.81);
    const front=.13+.58*core+.12*fold,back=-.13-.94*core;
    const pa=Math.abs(yy-front),pb=Math.abs(yy-back);
    const distance=d<r*.95?pa+.019:Math.min(pa,(pb*.89)+(Math.abs(xx)>1.63?.31:0));
    const flatten=Math.hypot(xx,yy/(.43+spread));
    const band=.61+.39*Math.cos(flatten*30-xx*3.6-t*.2+Math.sin(xx*11-yy*3)*.7);
    const heat=Math.exp(-distance*10.9)*Math.exp(-Math.abs(xx)*.36)*(.51+.49*band);
    const sheared=Math.abs(xx)>.83&&d>r*1.02;
    const dustLane=sheared?Math.exp(-Math.abs(yy-front-.14-.04*Math.sin(xx*8))*26)*Math.max(0,1-Math.abs(xx)*.38)*.24:0;
    const outer=Math.exp(-distance*5.45)*Math.max(0,1-Math.abs(xx)*.38)*(d<r*.95?.080:.215)+dustLane;
    const lens=d<r*.955?0:Math.exp(-Math.abs(d/r-1.015)*42)*(.39+.56*(.5+.5*Math.cos(Math.atan2(yy,xx)-2.95))**1.45);
    const sides=.88-.25*Math.tanh(xx*.72),noise=hash(a,bx,730);
    const lensAngle=Math.atan2((bx-y)/sy,a-x);
    const reflected=lens*Math.max(0,Math.cos(lensAngle-2.60))**2*.21;
    const lux=(heat*sides+outer+lens*.71+reflected)*(.95+noise*.105);
    if(lux<(d<r*.95?.18:.025))return;
    const id=clamp(Math.round(lux*(samples.length-1)*1.37),1,samples.length-1);
    // The thin near band is a moving filament, not a spray of independent stars.
    const streak=sheared&&pa<.038&&Math.abs(xx)>1.01&&id>3&&Math.sin(xx*16+distance*8)>.22;
    g.put(a,bx,streak?(tilt>9?'/':tilt < -9?'\\':'='):samples[id],clamp(Math.round(5+lux*34),4,31));
  });
  for(let i=0;i<22;i++){
    const a=t*(.12+hash(i,31,87)*.26)+i*2.399,rr=r*(1.15+hash(i,20,88)*1.14);
    const u=Math.cos(a)*rr,v=Math.sin(a)*rr*(.18+spread);
    const gx=x+u*cs-v*sn*.34,gy=y+(v*cs+u*sn*.31)*sy;
    if(!inHole(gx,gy)&&gx>b.left&&gx<b.right&&gy>b.top&&gy<b.bottom)g.put(gx,gy,i%3?'*':'+',19+i%11);
  }
  g.paint('mono','#040404');
}
function research(ctx) {
  const copy=pane(ctx,'EVENT HORIZON','Black hole observatory','An accretion disk bends around a dark center. This is an artistic view, not telescope data.');
  const controls=node('fieldset','',{'class':'hu-archive-instrument'});
  controls.append(node('legend','Observation controls'));
  const changed=(title,id,min,max,val,format)=>{
    const input=node('input','',{type:'range',min,max,value:val,id});
    const reading=node('output',format(val),{for:id});
    const row=node('div','',{'class':'hu-archive-range'});
    row.append(node('label',title,{for:id}),reading,input); controls.append(row);
    input.addEventListener('input',()=>{reading.value=format(Number(input.value));ctx.refresh();},{signal:ctx.signal});
    return input;
  };
  const tilt=changed('Disk tilt','hu-obs-tilt',-32,32,18,v=>`${v}°`);
  const zoom=changed('Magnification','hu-obs-zoom',80,110,100,v=>`${(v/100).toFixed(2)}×`);
  const toggle=node('label','',{'class':'hu-archive-check'});
  const grid=node('input','',{type:'checkbox'});toggle.append(grid,document.createTextNode(' Show curved reference grid'));controls.append(toggle);
  grid.addEventListener('change',()=>ctx.refresh(),{signal:ctx.signal});
  const terminal=node('div','',{'class':'hu-archive-terminal',role:'group','aria-label':'Publication record'});
  terminal.append(node('p','IEEE CSNT 2027',{'class':'hu-archive-terminal-tag'}),node('h3',PAPER));
  const source=ctx.original?.querySelector('#csnt-2027');
  const citation=source?.querySelector('p');
  if(citation){const p=citation.cloneNode(true);p.removeAttribute('style');p.className='hu-archive-citation';terminal.append(p);}
  const status=source?.querySelector('div:nth-child(2) small');
  if(status)terminal.append(node('small',status.textContent));
  const more=actions();
  if(!ctx.enhanced)more.append(link('/research/','Read standalone research record ↗'));
  more.append(link('/feed.xml','Engineering notes RSS ↗'));
  const lens=plate(copy,'lens');
  const lensFolio=folio(lens,'Adjust the lens');lensFolio.paper.append(controls);
  const caption=plate(copy,'caption');
  const publication=folio(caption,'Read the publication citation');
  publication.paper.append(terminal);
  caption.append(more);
  return {draw(g,{time,still}){observation(g,still?0:time,Number(tilt.value),Number(zoom.value)/100,grid.checked);}};
}

const CHANNELS=[
  ['LINKEDIN','LinkedIn',2.72,'Open the public profile to send a message yourself.'],
  ['GITHUB','GitHub',4.19,'Open Harshit’s public repositories and contribution activity.'],
  ['PUBLIC CV','Public CV',5.58,'Download the portfolio’s existing public PDF.'],
  ['PORTFOLIO','Portfolio link',6.14,'Copy the canonical portfolio address.'],
];
function station(g,t,active,pulse) {
  g.clear();const b=schematic(g,'contact'),{x,y,U}=b; const sy=g.step/g.line;
  starfield(g,b,445,b.mobile?70:170);
  const r=U*(b.mobile?.343:.385), y0=y-U*.046*sy;
  // Sweep rings originate at the feed horn; the wireframe dish faces upper right.
  const fx=x+.24*r,fy=y0-.35*r*sy;
  for(let ring=0;ring<5;ring++){
    const age=(ring/5+t*(pulse?.42:.133))%1;
    const rr=r*(.14+age*1.4);
    for(let i=0;i<=26;i++){
      const a=-1.38+i*.054;
      const xx=fx+Math.cos(a)*rr,yy=fy+Math.sin(a)*rr*sy;
      if(yy>b.top+2 && xx<b.right-3)g.put(xx,yy,i%5===0?'+':'.',Math.round(6+(1-age)*(pulse?20:14)));
    }
  }
  const a=-.66, c=Math.cos(a),s=Math.sin(a);
  function dish(h,l){return [x+r*(h*c-l*s),y0+r*(h*s+l*c)*sy];}
  // Receiver dish has a shaded continuous bowl under its thin mechanical ribs.
  const h=.42*r,w=.86*r;
  g.rect(x-w,y0-w*sy,x+w,y0+w*sy,(px,py)=>{
    const ix=(px-x)/r,iy=(py-y0)/(r*sy);
    const u=ix*c+iy*s,v=-ix*s+iy*c;
    const q=(u+.193*(1-v*v))/.51,ny=v/.91,d=q*q+ny*ny;
    if(d>1)return;
    const noise=hash(px,py,79);
    const bevel=Math.max(0,(d-.76)*3.3)*Math.max(0,-ny*.40-q*.66);
    const seam=Math.abs(Math.sin((ny+q*.12)*19))<.20&&d<.88;
    const shade=clamp(.45-.23*q-.16*ny+.19*Math.sqrt(1-d)+bevel*.17+(noise-.5)*.09-(seam?.09:0),0,1);
    const material=' .,:;~+vxo*#%@';
    g.put(px,py,material[Math.min(material.length-1,Math.round(shade*material.length*.93))],clamp(Math.round(6+shade*22),6,31));
  });
  for(let ring=1;ring<=6;ring++){
    const q=ring/6, pts=[];
    for(let j=0;j<=48;j++){
      const k=j/48*TAU;
      pts.push(dish(-.63*(1-q*q)+.39*q*Math.cos(k),.89*q*Math.sin(k)));
    }
    plotLine(g,pts,ring===6?'=':ring%2?':':'.',ring===6?29:9+ring*2);
  }
  for(let beam=0;beam<11;beam++){
    const k=beam/11*TAU;
    const pts=[];
    for(let j=0;j<=14;j++){
      const q=j/14;
      pts.push(dish(-.63*(1-q*q)+.39*q*Math.cos(k),.89*q*Math.sin(k)));
    }
    plotLine(g,pts,beam%3===0?'/':':',beam>5?23:15);
  }
  for(let j=0;j<32;j++){
    const k=2.38+j/31*1.68;
    const [dx,dy]=dish(.414*Math.cos(k),.915*Math.sin(k));
    g.put(dx,dy,Math.sin(k)<-.49?'_':':',Math.round(18+8*Math.sin(j/31*Math.PI)));
  }
  const [ox,oy]=dish(-.63,0);
  g.lineTo(ox,oy,fx,fy,'-',27);g.put(fx,fy,'*',31);
  const by=y0+r*.82*sy, hx=ox-r*.34;
  g.lineTo(ox,oy,hx,by,'/',25);g.lineTo(hx,by,ox+r*.23,by,'=',23);g.lineTo(ox+r*.23,by,ox,oy,'\\',18);
  const baseY=Math.min(by+3,b.bottom-3);
  g.lineTo(hx-r*.33,baseY,ox+r*.49,baseY,'=',25);
  for(let j=0;j<7;j++){
    const xx=hx+j*r*.081;
    g.lineTo(xx,baseY,xx+r*.04,baseY+2,'/',13+j%3);
  }
  if(!b.mobile){
    // Reinforce the receiver's lower mechanical plane without filling the quiet sky.
    const footL=hx-r*.32,footR=ox+r*.44,deckY=Math.min(baseY+3,b.bottom-2);
    for(const direction of [-1,1]){
      const xx=direction<0?footL+r*.12:footR-r*.12;
      g.lineTo(xx,baseY,xx+direction*r*.11,deckY,direction<0?'/':'\\',17);
      g.str(xx+direction*r*.11-2,deckY,'[=]',23);
    }
    g.lineTo(footL,deckY+1,footR,deckY+1,'.',7);
    g.lineTo(ox,oy,ox-r*.27,by-1,':',15);
    g.str(ox-1,oy,'(o)',25);
  }
  const baseline=b.bottom-4;
  const end=b.left+(b.right-b.left)*.42;
  for(let i=0;i<end-b.left-4;i++){
    const xx=b.left+3+i;
    const envelope=.36+.64*Math.sin(i*.28+t)**2;
    const wave=Math.sin(i*CHANNELS[active][2]*.15-t*3)*envelope*(pulse?2.35:1.4);
    const yy=baseline+wave;
    g.put(xx,baseline,'.',7);g.put(xx,yy,'*',pulse?29:20);
  }
  const meterX=end+2, count=Math.max(2,Math.min(10,Math.floor(b.right-meterX-3)));
  for(let i=0;i<count;i++)for(let j=0;j<=i%4;j++)g.put(meterX+i,baseline+1-j,'#',i/count<(.48+active*.115)?19:7);
  g.paint('mono','#040404');
}
function contact(ctx) {
  const copy=pane(ctx,'RELAY ARRAY','Communication station','Find Harshit’s code, download his CV or open LinkedIn to get in touch.');
  const fallback=(ctx.original?.ownerDocument || document).querySelector('link[rel="canonical"]')?.href || 'https://harshit-2118.github.io/';
  const url=new URL(ctx.links?.portfolio || fallback, location.href).href;
  const info=node('output','',{'class':'hu-archive-radio-info',role:'status'});
  const fields=node('fieldset','',{'class':'hu-archive-instrument'});fields.append(node('legend','Channel preview'));
  const row=node('div','',{'class':'hu-archive-frequencies'});
  const feedback=node('p','Visual preview only. No message is sent.',{'class':'hu-archive-small'});
  let current=0, flashUntil=0;
  function show(i,flash){
    current=i;flashUntil=flash?performance.now()+790:0;
    info.value=CHANNELS[i][3];
    if(flash)ctx.refresh();
  }
  CHANNELS.forEach((v,i)=>{
    const label=node('label'); const radio=node('input','',{type:'radio',name:'hu-radio-channel',value:String(i)});radio.checked=i===0;
    label.append(radio,node('span',v[1])); row.append(label);
    radio.addEventListener('change',()=>{if(radio.checked)show(i,true);},{signal:ctx.signal});
  });
  show(0,false); fields.append(row,info,feedback);
  const direct=actions();
  const copyBtn=node('button','Copy portfolio link',{type:'button'});
  const copyMsg=node('p','',{'class':'hu-archive-small',role:'status'});
  const manual=node('input','',{'class':'hu-archive-copy-url',type:'url',readonly:'','aria-label':'Portfolio address'});manual.value=url;manual.hidden=true;
  copyBtn.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(url);if(!ctx.signal.aborted){manual.hidden=true;copyMsg.textContent='Portfolio link copied.';}}
    catch{if(!ctx.signal.aborted){manual.hidden=false;manual.focus();manual.select();copyMsg.textContent='Clipboard unavailable. Copy the selected address.';}}
  },{signal:ctx.signal});
  direct.append(link(ctx.links?.linkedin||'https://www.linkedin.com/in/harshit-upadhyay-260659296/','LinkedIn profile ↗'),link(ctx.links?.github||'https://github.com/Harshit-2118','GitHub profile ↗'),link(ctx.links?.cv||'/Harshit-Upadhyay-CV.pdf','Download CV ↓',{download:''}),copyBtn);
  if(!ctx.enhanced)direct.append(link('/?view=plain#contact','Standalone contact ↗'));
  plate(copy,'radio').append(fields,direct,copyMsg,manual);
  return {draw(g,{time,still}){station(g,still?0:time,current,!still&&performance.now()<flashUntil);}};
}

const ROCKS=[
  [-.22,-.096,.184,.43,521,'ONNX'],
  [.172,-.112,.106,.43,441,'ZARR'],
  [-.061,.089,.224,.91,849,'LOWERCASE'],
  [.234,.128,.084,.27,116,'ROUTING'],
];
function asteroidPlace(b,t,record) {
  const [px,py,size,depth,seed]=record;
  return [b.x+b.U*(px+Math.sin(t*.13+seed)*.017*depth),b.y+b.U*(py+Math.cos(t*.098+seed)*.013*depth),b.U*size*(.92+.10*depth)];
}
function rock(g, x, y, r, t, record, selected, visible) {
  const [,,,depth,seed,tag]=record, sy=.69;
  const phi=t*(.11+depth*.043)+seed;
  const profile=a=>.81+.10*Math.cos(3*a+.6*seed)+.11*Math.sin((seed%4+2)*a+seed)+.055*Math.cos(7*a-seed);
  const crater=[[.22,-.43,.24,1],[-.27,.30,.21,.78],[-.49,-.12,.16,1.30],[.45,.23,.14,1.30]].slice(0,2+seed%3);
  const aspect=.66+(seed%7)*.055;
  const samples=' .,:;~=vxn*#%@';
  g.rect(x-r*1.15,y-r*.87,x+r*1.15,y+r*.87,(i,j)=>{
    const u=(i-x)/Math.max(1,r),v=(j-y)/Math.max(1,r*sy);
    const rx=u*Math.cos(phi)+v*Math.sin(phi),ry=(-u*Math.sin(phi)+v*Math.cos(phi))/aspect;
    const angle=Math.atan2(ry,rx), rho=Math.hypot(rx,ry), edge=profile(angle);
    if(rho>edge)return;
    const noise=hash(Math.floor(rx*25),Math.floor(ry*25),seed);
    const stratum=Math.sin((rx*.83+ry*.32)*21+Math.sin(ry*7+seed)*.83);
    const plane=Math.floor((angle+.35)/.62)%3;
    let lux=.23-u*.40-v*.35+(1-rho)*.37+(noise-.5)*.22+plane*.031;
    if(stratum>.76&&u<.25)lux+=.12+Math.max(0,-u)*.075;
    if(stratum<-.69)lux-=.082;
    for(const [cx,cy,rad,e] of crater){
      const d=Math.hypot(rx-cx,(ry-cy)*e);
      if(d<rad){
        const deep=1-d/rad, facing=(rx-cx)-(ry-cy)*.7;
        lux-=.18+.16*deep;
        if(deep<.43)lux+=facing>0?.34:.065;
      }
    }
    if(edge-rho<.10)lux+=.14*(u<0?1:-.32);
    const idx=clamp(Math.floor(lux*10),visible?2:1,samples.length-1);
    g.put(i,j,samples[idx],visible?Math.round((selected?13:9)+idx*2.0):2+Math.min(6,idx));
  });
  if(!visible)return;
  const left=x-r*.98, right=x+r*.98, top=y-r*sy*.81, bottom=y+r*sy*.81;
  if(selected){
    for(const [xx,dir] of [[left,1],[right,-1]])for(const [yy,s] of [[top,1],[bottom,-1]]){
      g.put(xx,yy,'+',24);g.put(xx+dir,yy,'-',17);g.put(xx,yy+s,'|',16);
    }
  }
  g.str(x-tag.length*.5,bottom+1,tag,selected?30:20);
}
function belt(g,t,filter,active) {
  const b=schematic(g,'notes'); g.clear(); starfield(g,b,109,b.mobile?100:280,.1);
  for(let i=0;i<42;i++){
    const lens=hash(i,4,453), depth=hash(i,2,817);
    const az=hash(i,19,660)*TAU+t*(.004+depth*.016), vy=(hash(i,40,561)-.5)*b.U*.11;
    const xx=b.x+Math.cos(az)*b.U*(.16+lens*.304), yy=b.y+Math.sin(az)*b.U*(.058+lens*.064)+vy;
    if(xx>b.left+3&&xx<b.right-3&&yy>b.top+2&&yy<b.bottom-2)g.put(xx,yy,i%8?'.':'*',6+Math.floor(depth*8));
  }
  ROCKS.map((record,i)=>[record,i]).sort((a,c)=>a[0][3]-c[0][3]).forEach(([record,i])=>{
    const [x,y,r]=asteroidPlace(b,t,record);
    rock(g,x,y,r,t,record,active===i,filter.includes(i));
  });
  g.paint('mono','#040404');
}
function archive(ctx){
  const copy=pane(ctx,'ASTEROID ARCHIVE','Engineering notes','Each asteroid is a note. Find one by title, project or topic.');
  const label=node('label','Search engineering notes',{for:'hu-archive-query'});
  const search=node('input','',{id:'hu-archive-query',type:'search',placeholder:'Try ONNX or model evaluation',autocomplete:'off'});
  const help=node('p','Choose a result to read. Arrow keys move through the list.',{'class':'hu-archive-small',id:'hu-archive-help'});
  const index=node('ul','',{'class':'hu-archive-index','aria-label':'Engineering notes results','aria-describedby':'hu-archive-help'});
  const status=node('p','',{'class':'hu-archive-small','role':'status'});
  const preview=node('p','',{'class':'hu-archive-excerpt'});
  const primary=actions(); const bare=link('/notes/onnx/','Open standalone article ↗');
  primary.append(bare);
  if(!ctx.enhanced)primary.append(link('/notes/','Standalone index ↗'));
  primary.append(link('/feed.xml','Subscribe via RSS ↗'));
  plate(copy,'index').append(label,search,status,help,index,preview,primary);
  let filter=NOTES.map((_,i)=>i),active=0, view=null;
  const artSurface=node('div','',{'class':'hu-archive-belt-surface','aria-hidden':'true'});
  ctx.stage.prepend(artSurface);
  function hit(e){
    if(!view)return -1;
    const {g,t,b}=view, dim=g.canvas.getBoundingClientRect();
    const ax=(e.clientX-dim.left)/g.step, ay=(e.clientY-dim.top)/g.line;
    const inside=filter.map(i=>{
      const [x,y,r]=asteroidPlace(b,t,ROCKS[i]);
      return [i,Math.hypot((ax-x)/r,(ay-y)/(r*.74))];
    }).filter(a=>a[1]<1.05).sort((a,c)=>a[1]-c[1]);
    return inside[0]?.[0]??-1;
  }
  artSurface.addEventListener('pointermove',e=>{
    const i=hit(e), cursor=i>=0?'pointer':'';
    if(artSurface.style.cursor!==cursor)artSurface.style.cursor=cursor;
  },{signal:ctx.signal});
  artSurface.addEventListener('click',e=>{
    const i=hit(e);
    if(i<0||!ctx.enhanced)return;
    select(i);ctx.navigate({view:'detail',world:'notes',item:NOTES[i].id});
  },{signal:ctx.signal});
  function select(i){
    active=i;
    for(const [j,item] of matches.entries()){
      if(j===i)item.anchor.setAttribute('aria-current','true');else item.anchor.removeAttribute('aria-current');
    }
    preview.textContent=NOTES[i]?.body||'';bare.hidden=i<0;
    if(i>=0)bare.href=`/notes/${NOTES[i].id}/`;
    ctx.refresh();
  }
  const matches=NOTES.map((item,i)=>{
    const li=node('li'), href=`/notes/${item.id}/`;
    const anchor=link(href,'');anchor.setAttribute('aria-label',item.title);
    anchor.append(node('span',code(i),{'class':'hu-archive-number','aria-hidden':'true'}),node('span',item.title));
    anchor.addEventListener('click',e=>{
      if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0||!ctx.enhanced)return;
      e.preventDefault();ctx.navigate({view:'detail',world:'notes',item:item.id});
    },{signal:ctx.signal});
    anchor.addEventListener('focus',()=>select(i),{signal:ctx.signal});
    li.append(anchor);index.append(li);return {li,anchor};
  });
  function update(){
    const parts=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    filter=NOTES.flatMap((item,i)=>{
      const hay=[item.id,item.title,item.tag,item.body].join(' ').toLowerCase();
      return parts.every(p=>hay.includes(p))?[i]:[];
    });
    matches.forEach((item,i)=>{item.li.hidden=!filter.includes(i);});
    status.textContent=filter.length===0?'No notes match that search.':`${filter.length} ${filter.length===1?'note':'notes'}`;
    select(filter.includes(active)?active:(filter[0]??-1));
  }
  search.addEventListener('input',update,{signal:ctx.signal});
  function next(e){
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||filter.length===0||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    if(e.currentTarget===search && !['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const at=filter.indexOf(active), step=e.key==='ArrowUp'?-1:1;
    const j=e.key==='Home'?0:e.key==='End'?filter.length-1:e.currentTarget===search?(step===1?0:filter.length-1):(filter.length+at+step)%filter.length;
    matches[filter[j]].anchor.focus();
  }
  index.addEventListener('keydown',next,{signal:ctx.signal});search.addEventListener('keydown',next,{signal:ctx.signal});
  update();
  return {draw(g,{time,still}){const t=still?0:time;view={g,t,b:schematic(g)};belt(g,t,filter,active);}};
}

export function mount(ctx){
  if(ctx.id==='research')return research(ctx);
  if(ctx.id==='contact')return contact(ctx);
  if(ctx.id==='notes')return archive(ctx);
  throw new Error(`Unrecognized archive world: ${ctx.id}`);
}

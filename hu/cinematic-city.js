import {hash,clamp,mix} from './art.js';

// The city has a fixed painted plate (reused per geometry) and a small layer of
// street motion. Every light is either attached to a room or reflected on a plane.
const plate=new WeakMap();
const R=Math.round,F=Math.floor, A=Math.abs, S=Math.sin;
const FACADE_MATERIAL=[4,3,5,1,2];
const ROOF_DETAIL=[.42,.41,.38,.40,.43];
const PALETTES=[' .,:;+x%',' .,:ix%#',' .;v+X#%',' .,:~oO#',' .,:;=x#',' ..,:+=#'];
const put=(g,x,y,c,l)=>g.put(x,y,c,R(clamp(l,0,31)));
function tex(g,x,y,l,n,kind=0){
 const palette=PALETTES[kind];

 const index=F(clamp((l+n*.14)*palette.length,0,palette.length-1));
 put(g,x,y,palette[index],l*29+n*2.4);
}
function facade(g,n,compact){
 const pools=[[.25,.82,.41,.43],[.33,.63,.41,.40],[.24,.72,.42,.34],[.30,.59,.44,.35],[.21,.74,.37,.35]];
 const x0=R(n.x/g.step), base=R(n.y/g.line), H=Math.max(9,R(n.height/g.line));
 const W=Math.max(4,R(n.width/g.step*.45)), k=n.kind, y0=base-H;
 const over=[.36,.34,.30,.31,.28][k];
 for(let y=0;y<=H;y++){
  const v=y/H;
  let w=1, shift=0, blank=false;
  if(k===0){w=v<.24?.42:v<.44?.65:v<.59?.84:1;shift=v<.24?-.16:v<.44?-.08:0;}
  if(k===1){blank=v<.27;w=v<.38?.89:v<.54?.96:.74;shift=-.03;}
  if(k===2){w=v<.18?.43:v<.28?.65:v<.40?.89:1;}
  if(k===3){w=v<.27?.55+v*1.60:v>.67?1-(v-.67)*1.05:1;}
  if(k===4){blank=v<.105;w=v<.29?.63:v<.43?.82:1;shift=v<.29?-.12:0;}
  if(blank)continue;
  const xa=R((shift-w)*W), xb=R((shift+w)*W), depth=Math.max(2,R(W*over));
  const prev=(y===0||k===1&&A(v-.27)<.50/H||k===4&&A(v-.105)<.50/H);
  const step=(k===0&&[.24,.44,.59].some(s=>A(v-s)<.53/H))||(k===2&&[.18,.28,.40].some(s=>A(v-s)<.53/H))||(k===4&&[.29,.43].some(s=>A(v-s)<.53/H));
  // Side face, sunk from the front; sample cell centres rather than tracing outlines.
  for(let i=xb+1;i<=xb+depth;i++){
   const a=(i-xb)/depth, yy=y-R((1-v)*a*2.9);
   const n=hash(x0+i,y,k+47);
   if(y===0||prev||step)put(g,x0+i,y0+yy,i%2===0?'_':'.',10+n*4+(i===xb+1?2:0));
   else if((y+1)%5===0&&n>.29)put(g,x0+i,y0+yy,'_',7+a*4);
   else if(y%5===2&&a>.23&&a<.76)put(g,x0+i,y0+yy,n>.81?'+':':',n>.81?15:6+n*4);
   else tex(g,x0+i,y0+yy,.26+.015*(i%2)-.066*a+(i===xb+1?.11:0),n*.52,k===0?4:1);
  }
  for(let i=xa;i<=xb;i++){
   const u=(i-xa)/Math.max(1,xb-xa),s=i/W,n=hash(x0+i,y,k+95);
   if(k===3&&v>.78&&A(s)<.35){
    // An open underpass: readable negative space at both scales.
    const v2=(v-.78)/.22;
    const radius=.25+.12*Math.min(1,v2*3.5);
    if(A(s)<radius) {
     put(g,x0+i,y0+y,n>.77&&v>.89?'.':' ',5);
     if(n>.93&&v>.89)put(g,x0+i,y0+y,':',15);
     continue;
    }
   }
   if(k===4&&v>.69&&A(s)<.37){
    const interior=v>.72&&v<.777&&A(s)<.29;
    put(g,x0+i,y0+y,interior?i%2?'_':'.':y===H-1&&n>.54?':':' ',interior?13+n*5:6);
    continue;
   }
   if(k<3&&v>.83&&A(s-(k===1?.15:0))<(k===2?.43:.32)){
    const upper=v<.88,gate=k===2&&A(s)<.19;
    const glyph=upper?'_':v>.93&&v<.975?'_':gate&&v>.9?' ':n>.70?'.':' ';
    put(g,x0+i,y0+y,glyph,upper?16+n*7:v>.93?9+n*5:6);
    continue;
   }
   // A lamp on the near-left side creates a narrow rake across the masonry.
   // Three normalized masks expose different rise and reach for each building.
   const [cx,cy,rx,ry]=pools[k], falloff=1-Math.min(1,((u-cx)/rx)**2+((v-cy)/ry)**2);
   let light=.35+.21*(1-u)+.153*falloff+.020*S(u*8+v*4)+n*.05;
   // Distinct material grain: relay glass, dish concrete, exchange masonry,
   // chamfered shells, and the archive's corrugated cladding.
   if(k===0)light+=.030*((i%2+2)%2)-.033*S(y*.52);
   else if(k===1)light-=.078*(A(s)>.55)+.018*S(y*1.15+.3*i);
   else if(k===2)light+=.053*S(u*27)*S(u*27)+.022*(y%3===0);
   else if(k===3)light+=.064*S(y*.68+i*.29);
   else light-=.023*((y+1)%3)+.029*S(i*1.6);
   const rowH=compact?4:k===1?5:4, colW=compact?2:k===3?4:3;
   const floor=F(y/rowH), col=F((i+W)/colW);
   const sill=y%rowH, reveal=(i+W)%colW, occ=hash(col,floor,k+101);
   const inRoom=sill===1||sill===2;
   // A few occupied floors have a cluster of lit rooms rather than isolated
   // sparkles; jog their placement per building to avoid a shared marquee.
   const cluster=(F(floor/2)+k)%5===2 && A(u-(k%2?.48:.37))<.29 && v>.30 && v<.84;
   const featureStrip=A(v-ROOF_DETAIL[k])<.027 && u>.20 && u<.81;
   if(inRoom&&reveal<colW-1&&A(s)<w-.044&&v>.18&&v<.87){
    if(cluster||occ> (k===1?.61:.65)){
     // Upper pane, occupant/blind, and projecting sill give each lit room depth.
     const partiallyClosed=(occ>.89&&u>.18&&sill===2);
     put(g,x0+i,y0+y,partiallyClosed?'-':sill===1?'=':reveal===0?'+':'*',partiallyClosed?12:21+(occ-.62)*26+(sill===1?-1.8:2.1)+(cluster?3:0));
    }else put(g,x0+i,y0+y,sill===2?'_':'.',5+n*2.9+(k===0?2:0));
   }else if(prev||step)put(g,x0+i,y0+y,i%3===0?'-':'_',13+(1-u)*9+n*3);
   else if(i===xa||i===xb){
    put(g,x0+i,y0+y,n>.78?'i':(v>.31&&v<.90&&i===xa?'|':':'),9+(i===xa?7:0)+n*5+falloff*3);
   }else if(sill===3&&n>.49){
    put(g,x0+i,y0+y,k===4?'=':'_',11+light*12);
   }else if(reveal===colW-1&&v>.43&&k!==3)put(g,x0+i,y0+y,n>.76?'i':':',light*24+3);
   else tex(g,x0+i,y0+y,light,n*.48,FACADE_MATERIAL[k]);
  }
 }
 const P=(u,v,c,l)=>put(g,x0+u*W,y0+v*H,c,l);
 const L=(a,b,c,d,ch,l)=>g.lineTo(x0+a*W,y0+b*H,x0+c*W,y0+d*H,ch,l);
 // Recessed entrances and planted focal lights on the plaza.
 L(-.90,1.02,.94,1.02,'_',13);
 for(const s of [-.82,.80]){P(s,.96,'o',23);P(s,1.08,':',10);}
 for(const sign of [-1,1]){
  if(k<3){
   const shift=k===1?.15:0,u=shift+sign*(k===2?.44:.34);
   L(u,.86,u,.96,'|',sign<0?21:17);
   P(u,.87,'+',25);
  }
 }
 if(k===0){
  // Stepped exchange mast / relay stack, deliberately asymmetric.
  L(-.14,-.14,-.14,.12,'|',19);P(-.14,-.16,'+',29);P(-.14,-.15,':',24);L(-.53,0,.26,0,'_',23);L(-.54,.02,-.54,.215,'|',21);
  L(-.14,-.04,.34,-.04,'-',16);L(.33,-.06,.33,.07,'|',14);
  for(const [u,v,w] of [[-.68,.24,.45],[-.82,.44,.39],[-.99,.615,.49]]){
   L(u,v,u+w,v,'_',25);P(u+w*.5,v+.035,'#',14);
  }
 }else if(k===1){
  // Dish in profile: a single supported basin, not a second tower outline.
  const rr=Math.max(4,R(W*.80));
  for(let i=-rr;i<=rr;i++){
   const u=i/rr,v=.155-.121*u*u-.055*u;
   P(u*.92,v,'#',i<0?25:19);P(u*.92,v+.029,i%2===0?'x':'+',15);
   if(i%2===0)P(u*.88,v+.055,'_',14);
  }
  L(.08,.133,.08,.269,'|',19);L(-.14,.184,.08,.255,'\\',12);
  L(.08,.255,.27,.182,'/',14);L(-.25,.257,.32,.257,'=',18);L(-.88,.284,-.44,.284,'_',24);
  L(.08,.123,-.29,-.035,'/',14);P(-.29,-.04,'*',27);
  L(-.64,.36,.69,.36,'_',21);
  for(const u of [-.58,-.36,.38,.58])P(u,.53,':',25);
 }else if(k===2){
  // Classical exchange: framed pediment, clock, and heavy pilasters.
  L(-.96,.41,-.42,.11,'/',25);L(-.42,.11,.42,.11,'_',23);
  L(.42,.11,.96,.41,'\\',16);L(-.96,.42,.98,.42,'=',21);
  P(0,.28,'O',27);
  for(const u of [-.78,-.38,.37,.78]){
   L(u,.47,u,.79,'I',u<0?20:15);
   P(u,.46,'=',u<0?23:18);P(u,.81,'_',20);
  }
  L(-.92,.83,.92,.83,'_',21);
 }else if(k===3){
  // Tessellated angular shells catch light on the upper-left bevels.
  const span=Math.max(2,R(W*.27));
  for(let row=0;row<3;row++){
   for(let j=-1;j<=1;j++){
    if(row===0&&j!==0)continue;
    const x=R(x0+(j*.52+(row===1?.11:0))*W), y=R(y0+(.16+row*.19)*H);
    const high=j===-1||row===0?25:21;
    g.str(x-span,y,'_'.repeat(span),high);put(g,x-span-1,y+1,'/',high);
    put(g,x,y+1,'\\',high-5);put(g,x-span-1,y+2,'\\',high-4);
    g.str(x-span,y+2,'_'.repeat(span)+'/',high-6);
    if((row+j)%2===0)put(g,x-span+1,y+1,'+',24);
    if(!compact&&row+j>0)put(g,x-span+2,y+1,'.',high-4);
   }
  }
  L(-.56,.83,-.56,.97,'|',23);L(.56,.83,.56,.97,'|',18);L(-.42,0,.39,0,'_',23);
  for(const u of [-.53,.53])P(u,.81,'*',26);
 }else{
  // Industrial gantry, roof plant, and ribbed archive loading portal.
  L(-.74,.19,-.74,.02,'|',19);L(-.74,.02,.79,.02,'-',22);L(.79,.02,.79,.36,'|',17);
  L(-.63,.08,-.33,.08,'_',23);L(.14,.13,.56,.13,'=',18);
  P(.72,.03,'+',26);P(-.72,.03,'+',19);
  for(const u of [-.88,-.66,.66,.88])L(u,.49,u,.97,'#',u<0?17:12);
  L(-.43,.70,.43,.70,'=',25);
  L(-.44,.72,-.44,.92,'|',18);L(.44,.72,.44,.92,'|',14);
  for(const u of [-.53,-.28,.28,.53])P(u,.37,'=',u<0?19:15);
 }
}
function landscape(g,nodes,compact){
 g.clear();
 const W=g.nx,H=g.ny,van=W*.52;
 const base=R((nodes[0]?.y??g.h*.7)/g.line);
 const horizon=base-R(H*(compact?.044:.066));
 // Leave the editorial title field above the buildings mostly black.
 for(let y=3;y<horizon;y++)for(let x=0;x<W;x++){
  const n=hash(x,y,17),v=y/H;
  if(n>.989&&v>.06)put(g,x,y,n>.998?'+':'.',n>.998?14:7);
  if(v>.27&&n>.78&&(n>.97||S(x*.075+y*.12)+S(x*.045-y*.16)>1.31))put(g,x,y,'.',3+n*4);
 }
 // Three progressively more legible skylines keep the far mass from looking like wireframe.
 for(let layer=0;layer<3;layer++){
  const step=compact?4+layer:5+layer*2;
  for(let i=-1;i<=1+Math.ceil(W/step);i++){
   const q=hash(i,layer,844),n=hash(i,layer,802),x0=i*step+layer*2+R(q*2);
   const y1=horizon+layer*2, top=y1-Math.max(3,R((.29+n*.68)*H*(compact?.074+layer*.019:.12+layer*.027)));
   const width=step-R(q*2.8)+1;
   for(let y=top;y<=y1;y++)for(let j=0;j<width;j++){
    const x=x0+j,s=hash(j,y,i+layer*13),band=(y-top)%3;
    if(y===top&&s>.67)put(g,x,y,'_',6+layer*2);
    else if(j%2===1&&band===1&&s>.49)put(g,x,y,s>.93?'*':':',7+layer*2+s*3);
    else tex(g,x,y,.158+layer*.029+s*.033,s*.7);
   }
   if(n>.68&&width>2){g.lineTo(x0+1,top-3,x0+1,top,'|',8+layer);if(q>.45)put(g,x0+1,top-3,'.',15);}
  }
 }
 // Distant windows and wet paving align to the same perspective. The two roads cut
 // across the foreground; ripples span horizontally and trail toward the viewer.
 const z0=horizon-1;
 const curb=base+1;
 const at=(u,d)=>van+u*W*(.05+d*.95);
 for(let y=Math.max(0,base);y<H;y++){
  const d=(y-z0)/Math.max(8,H-z0),z=(y-base)/Math.max(1,H-base);
  for(let x=0;x<W;x++){
   const a=hash(x,y,65),road=x>at(-.34,d)&&x<at(.34,d);
   const stripe=S(x*.13+y*.65)*S(x*.061-y*.8);
   if(a>.63+(road?.21:0)||stripe>.68&&a>.55)tex(g,x,y,.107+a*.125+(stripe>.62?.15:0)-z*.11,a*.57);
   if( (z>.31&&z<.40||z>.45&&z<.49) && road && x%4<2)
    put(g,x,y,a>.67?'_':'.',5+a*7);
  }
  for(const side of [-1,1]){
   if(y%3!==0)put(g,at(side*.34,d),y,side<0?'/':'\\',11+4*d);
   if(y%6<2)put(g,at(side*.42,d),y,'_',9);
   if(y%5===0&&z<.79)put(g,at(side*.07,d),y,'_',6);
  }
 }
 // Low pavement datum under the whole block; fix the skyline to the curb.
 for(let x=0;x<W;x++){
  const q=hash(x,base,38);if(q>.32)put(g,x,curb,q>.56?'_':'.',7+q*4);
 }
 for(const n of nodes){
  const x=R(n.x/g.step),W0=Math.max(3,R(n.width/g.step*.54)),k=n.kind;
  // Contact shade first, then broken reflections of the lateral entrance lights.
  for(let j=0;j<3;j++)for(let i=-W0;i<W0;i++)if(hash(i,j,k+52)>.21)put(g,x+i,base+j,j===0?' ':'.',4+j);
  for(const side of [-1,1])for(let j=0;j<Math.max(6,H*.17);j++){
   const v=j/Math.max(6,H*.17),u=x+side*W0*.73+(x-van)*v*.08,span=2+v*W0*.55;
   for(let i=-span|0;i<=span;i++){
    const q=hash(F(i),j,k+287+3*side),a=(1-v)*(1-A(i)/(span+1));
    if(q>.35+v*.43)put(g,u+i,base+2+j,q>.88?'-':q>.69?'_':'.',4+a*12+q*3);
   }
  }
  facade(g,n,compact);
  // Window banks, skylight catching west faces, and a few staggered night shifts.
  const roof=base-R(n.height/g.line),ww=R(n.width/g.step*.45);
  for(let j=Math.max(0,roof);j<base;j++)for(let i=-ww;i<=ww;i++){
   if(x+i<0||x+i>=W)continue;
   const idx=j*W+x+i,level=g.tone[idx];
   if(g.ink[idx]<=32||level<5)continue;
   const bay=hash(F((i+ww)/3),F((base-j)/2),k+74);
   const lift=(i<0?1.29:1.09)+(j-roof<3?.24:0);
   g.tone[idx]=Math.min(31,R(level*lift+(bay>.74?6:1)));
  }
  const M=Math.floor(H*.16),x1=Math.max(0,x-W0),x2=Math.min(W-1,x+W0);
  for(let y=2;y<M;y++){
   const ySource=base-F(y*.91), wet=(1-y/Math.max(1,M))*.83;
   if(ySource<0)break;
   for(let u=x1;u<=x2;u++){
    const sample=ySource*W+u,lum=g.tone[sample],ch=g.ink[sample];
    if(lum<15||ch===32)continue;
    const q=hash(u,y,k+83);
    if(q>.71||lum>22&&q>.53){
     const dstX=u+(x-van)*y*.0027+(q>.94?1:q<.78?-1:0);
     const paint=lum*wet*(.69+q*.50);
     if(paint>5.5)put(g,dstX,base+2+y,q>.93?'_':q>.8?'-':y<5?':':'.',paint);
    }
   }
  }
 }
 // Obliquely lit near pylons help ground the lamp pools and separate the road plane.
 for(const side of [-1,1]){
  const x0=side<0?0:W-1, dir=side<0?1:-1, y0=base+R(H*.05);
  const width=Math.max(2,R(W*(compact?.034:.047)));
  for(let y=y0;y<H;y++){
   const v=(y-y0)/Math.max(1,H-y0),w=R(1+v*width);
   for(let i=0;i<=w;i++){
    const q=hash(i,y,12+side);
    put(g,x0+dir*i,y,i===w&&q>.29?':':q>.61?'.':' ',i===w?9:5);
   }
  }
 }
 const lampDepths=compact?[[-.65,.32],[.68,.34]]:[[-.68,.30],[.68,.34],[-.55,.72],[.55,.68]];
 for(const [u,d] of lampDepths){
  const x=R(at(u,d)),y=R(z0+(H-z0)*d),h=R(3+7*d),dir=u<0?1:-1;
  g.lineTo(x,y,x,y-h,'|',10);
  g.lineTo(x,y-h,x+dir*2,y-h,'-',18);put(g,x+dir*3,y-h,'o',26);
  for(let j=-1;j<4;j++)for(let i=-5;i<=5;i++){
   const r=Math.hypot(i/5.2,j/4),n=hash(i,j,x+kLampSeed);
   if(r<1&&n>.40)put(g,x+i+dir*2,y+j,n>.74?'_':'.',7+(1-r)*8+n*3);
  }
 }
 return {ink:g.ink.slice(),tone:g.tone.slice(),base};
}
const kLampSeed=245;
export function city(g,t,nodes,{mobile=false}={}){
 const old=plate.get(g), modelKey=nodes.map(n=>[n.id,n.x,n.y,n.width,n.height,n.kind].join('/')).join('|');
 const key=[g.nx,g.ny,g.step,g.line,mobile,modelKey].join(':');
 let cached=old;
 if(!old||old.key!==key){cached={key,...landscape(g,nodes,mobile)};plate.set(g,cached);}
 else {g.ink.set(cached.ink);g.tone.set(cached.tone);}
 const {base}=cached,W=g.nx,H=g.ny;
 // Brief off-axis transit, not persistent moving labels or full-facade flicker.
 if(t>0){
  for(let i=0;i<2;i++){
   const tt=(t+i*13.1)%26;
   if(tt>6.4)continue;
   const right=i===0,x=right?mix(-8,W+5,tt/6.4):mix(W+5,-8,tt/6.4);
   const y=R(base+(H-base)*(right?.42:.49));
   g.str(x,y,right?'_o-o>':'<o-o_',19);
   g.str(x+(right?4:-1),y+1,'_..',10);
  }
 }
 if(t>0){
   // Low wavelets only under actual light sources.
   for(const n of nodes){
    const x=R(n.x/g.step),w=n.width/g.step;
    for(let j=0;j<9;j++){
     const seed=hash(j,x,78),f=t*(1.3+seed)+j*9+x;
     const y=base+3+R(seed*H*.116),u=x+R((hash(j,x,96)-.5)*w*.84+S(f)*1.7);
     if(y<H&&u>=0&&u<W&&g.tone[y*W+u]<11)put(g,u,y,j%2?'-':'_',8+6*S(f));
    }
   }
 }
 g.paint('mono','rain:'+base/H);
}

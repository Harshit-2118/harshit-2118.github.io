import {clamp,hash,ellipse,mix} from './art.js';
import {glyphSampler} from './phosphor.js';

const pi=Math.PI,tau=2*pi,S=Math.sin,C=Math.cos,A=Math.abs,H=Math.hypot;
const mod=(x,n)=>((x%n)+n)%n,smooth=t=>t*t*(3-2*t);
// Preserve the exact legacy integer curve. Only the bins crossing a shade
// threshold evaluate the analytic curve; all other buckets are exact.
const rawTone=x=>2+(Math.pow(x,.79)*29|0);
const toneBins=2048,toneLUT=new Uint8Array(toneBins);
for(let i=0;i<toneBins;i++){
 const lo=rawTone(i/toneBins),hi=rawTone((i+1)/toneBins);
 toneLUT[i]=lo===hi?lo:0;
}
const tone=n=>n>=1?31:!(n>0)?2:toneLUT[n*toneBins|0]||rawTone(n);
// Increasing occupied area as well as luminance keeps the far side legible without making it gray.
const glyph=' .,:;~-+=*oxO%#@';
const light=[-.57,-.48,.667], unit=n=>clamp(n,0,1);
const lit=(x,y,z)=>x*light[0]+y*light[1]+z*light[2];
const density=(n,x,y,detail)=>glyph[clamp(Math.floor(n*(glyph.length-1)+hash(x,y,85)*.8),1,detail>.63?glyph.length-1:12)];
function noise(x,y,seed=0){
 const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
 return mix(mix(hash(a,b,seed),hash(a+1,b,seed),u),mix(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v);
}
export function fbm(x,y,s=0){return .58*noise(x,y,s)+.28*noise(2*x,2*y,s+11)+.14*noise(4*x,4*y,s+37)}
function pixel(g,x,y,ch,t){g.put(x/g.step,y/g.line,ch,t)}
const universe=new WeakMap();
function catalog(g){
 const prior=universe.get(g);if(prior?.w===g.w&&prior.h===g.h)return prior;
 const stars=[],count=clamp(Math.round(g.w*g.h/2180),260,720);
 for(let i=0;i<count;i++){
   const x=hash(i,1,41)*g.w,n=hash(i,10,27),band=hash(i,29,74),layer=i%5;
   const y=(i%5<2?clamp(.56-.26*(x/g.w)+(n-.5)*.43+S(i*1.6)*.07,.02,.98):n)*g.h;
   stars.push({x,y,layer,l:2+Math.floor(band*band*(layer+11)),phase:hash(i,17,12)*tau,binary:i%53===0,g:i%127===0?'*':i%26===0?'+':i%9===0?':':'.'});
 }
 const dust=[],sx=g.w<700?1:2;
 for(let y=0;y<g.ny;y++)for(let x=0;x<g.nx;x+=sx){
   const u=x/g.nx,v=y/g.ny;
   const d1=Math.exp(-(((u-.77)*3.15)**2+((v-.60+(u-.77)*.57)*7.7)**2));
   const d2=Math.exp(-(((u-.28)*6.5)**2+((v-.78+(u-.28)*.20)*7.2)**2));
   const curl=fbm(u*5+4,v*4-9,31),n=fbm(u*12+curl*3,v*11-curl*2,19);
   const rift=noise(u*21-curl*3,v*20+curl*4,97);
   const edge=(d1*.84+d2*.56)*unit((n-.23)*1.68)*(.42+.58*rift);
   if(edge>.14&&hash(x,y,37)<edge*1.24)dust.push({x:x*g.step,y:y*g.line,g:edge>.37?':':'.',t:Math.floor(3+edge*20),b:hash(x,y,31)});
 }
 const fragments=Array.from({length:26},(_,i)=>({x:hash(i,5,39)*g.w,y:hash(i,8,19)*g.h,s:hash(i,27,28)}));
 const galaxies=(g.w<700?[[.85,.15,.082,-.36]]:[[.21,.26,.044,-.34],[.87,.20,.066,.49],[.65,.81,.036,-.41]]).map(([u,v,r,angle],n)=>{
   // Distinct stable two/three-arm catalogs; density thins into isolated outer stars.
   const list=[],radius=Math.min(g.w,g.h)*r,arms=n===2?3:2,c=C(angle),s=S(angle);
   for(let i=0;i<210;i++){
     const p=hash(i,n,178),arm=i%arms,d=hash(i,n,170)**1.73,scatter=(hash(i,n,145)-.5)*(.19+d*.93);
     const a=arm*tau/arms+d*4.36+scatter,m=radius*(.075+d*.93);
     const x=C(a)*m,y=S(a)*m*(n===2?.77:.47);
     list.push({x:x*c-y*s,y:x*s+y*c,t:Math.floor(4+(1-d)**2*13+p*2),ch:d<.24&&p>.76?'+':d<.51&&p>.81?':':'.'});
   }
   return {x:u*g.w,y:v*g.h,list};
 });
 const state={w:g.w,h:g.h,stars,dust,fragments,galaxies};universe.set(g,state);return state;
}
const parallax=[.037,.11,.26,.49,.82];
function sky(g,t,cam,points,{gravity=true,boot=1,still=false,trace=null}={}){
 const c=catalog(g),cx=g.w*.51,cy=g.h*.51,hole=points.research,cz=cam.z||1;
 for(const s of c.dust){
   const z=1+(cz-1)*.08;
   if(boot<.99&&s.b>boot)continue;
   pixel(g,mod(cx+(s.x-cx)*z-cam.x*.048,g.w),mod(cy+(s.y-cy)*z-cam.y*.04,g.h),s.g,s.t);
 }
 if(boot>.82)for(const s of c.galaxies){
   const z=1+(cz-1)*.048,x=cx+(s.x-cx)*z-cam.x*.062,y=cy+(s.y-cy)*z-cam.y*.058;
   for(const a of s.list)pixel(g,x+a.x*z,y+a.y*z,a.ch,a.t);
   pixel(g,x,y,'*',20);
 }
 for(const s of c.stars){
   const par=parallax[s.layer],z=1+(cz-1)*par*.22;
   let x=mod(cx+(s.x-cx)*z-cam.x*par+t*par*.37,g.w),y=mod(cy+(s.y-cy)*z-cam.y*par+t*par*.18,g.h);
   if(boot<.99){
     if(s.phase/tau>boot*1.21)continue;
     x=mix(cx,x,smooth(boot));y=mix(cy,y,smooth(boot));
   }
   if(gravity&&hole){
     const dx=x-hole.x,dy=y-hole.y,d=H(dx,dy),r=hole.r;
     if(d<r*.36)continue;
     if(d<r*3.15&&d>1){
       // A controlled visual lens, not an astrophysical simulation. It shears
       // sky samples around the center while preserving the dark photon shadow.
       const k=(1-d/(r*3.15))**2*r*.58/d;
       x+=dx*k-dy*k*.21;y+=dy*k+dx*k*.21;
       if(s.binary&&d<r*1.46)pixel(g,x-dy*k*.41,y+dx*k*.41,'.',12);
     }
   }
   if(!still&&trace?.length){
     const [mx,my]=trace[0],dx=mx-x,dy=my-y,k=Math.max(0,1-H(dx,dy)/145);
     if(k>0){x+=dx*k*.64;y+=dy*k*.64;pixel(g,x,y,k>.62?'+':s.g,Math.min(31,s.l+6+Math.floor(22*k)));continue;}
   }
   const tw=still?0:S(t*(.52+s.layer*.32)+s.phase);
   pixel(g,x,y,s.g,clamp(s.l+3+(tw>0.80?3:0),2,25));
   if(s.binary)pixel(g,x+g.step*1.25,y-g.line*.43,'+',7+s.layer*2);
 }
 if(boot>.82)for(const s of c.fragments){
   const x=mod(s.x-cam.x*.67+t*(.9+s.s*2.2),g.w),y=mod(s.y-cam.y*.65+t*(.35+s.s*.80),g.h);
   pixel(g,x,y,'.*:+*'[s.s*5|0],6+(s.s*6|0));
 }
 if(!still&&boot>.96&&t>=0){
   const cycle=Math.floor(t/10),at=t%10-1.5-hash(cycle,3,60)*3;
   if(at>0&&at<2.2)for(let m=0;m<4;m++){
     const seed=hash(m,cycle,72),dt=at-m*.24;
     if(dt<0||dt>1.44)continue;
     const px=g.w*(.05+seed*.42)-cam.x*.14,py=g.h*(.10+hash(m,cycle,71)*.25)-cam.y*.16;
     const speed=g.w*(.32+seed*.24),velY=g.h*(.16+seed*.07);
     for(let k=14;k>=0;k--){
       const q=dt-k*.032;
       if(q<0)continue;
       const a=unit((1.44-dt)*3)*unit(dt*8)*(1-k/16);
       if(a>.12)pixel(g,px+q*speed,py+q*velY,k===0?'*':k<4?'\\':'.',4+Math.round(a*(k===0?26:21)));
     }
   }
 }
}
// Deep field drifts slowly compared with the ship and closer bodies. Cache
// its pixels independently; a pan/zoom recomputes the field immediately.
const deepFrames=new WeakMap();
function background(g,t,cam,points,opts){
 const boot=opts.boot??1;
 if(boot<.999){g.clear();sky(g,t,cam,points,opts);return;}
 const still=opts.still,comet=t%10-1.5-hash(Math.floor(t/10),3,60)*3;
 const rate=still?1:comet>0&&comet<2.2?40:g.w<650?8:10;
 const tick=Math.floor(t*rate),lens=opts.gravity!==false?points.research:null;
 const quant=(v,step)=>Math.round(v/step),slot=g.step*.25;
 const key=[g.nx,g.ny,g.w,g.h,quant(cam.x,slot),quant(cam.y,slot),cam.z,
    lens?quant(lens.x,slot):'',lens?quant(lens.y,g.line*.24):'',lens?lens.r:'',Boolean(still),opts.trace?.[0]?.join(),rate,tick].join(':');
 let prev=deepFrames.get(g);
 if(!prev||prev.key!==key){
   g.clear();sky(g,still?t:tick/rate,cam,points,opts);
   if(!prev||prev.ink.length!==g.ink.length)prev={ink:new Uint8Array(g.ink.length),tone:new Uint8Array(g.tone.length)};
   prev.key=key;prev.ink.set(g.ink);prev.tone.set(g.tone);deepFrames.set(g,prev);
 }else{g.ink.set(prev.ink);g.tone.set(prev.tone);}
}
function shipTrail(g,trail){
 if(trail?.length){
   const [x,y]=trail[0];
   for(let i=trail.length-1;i>0;i--)pixel(g,trail[i][0]+8,trail[i][1]+8,i<3?'+':'.',Math.max(3,15-i));
   if(trail.length>1){const [nx,ny]=trail.at(-1);pixel(g,x+8,y+8,A(x-nx)>A(y-ny)?x>nx?'>':'<':y>ny?'v':'^',21);}
 }
}
// Natural Earth 1:110m land polygons (public domain; NaturalEarthData.com).
// 2-bit coastline area coverage, run-length packed, north-up equirectangular.
const landMap=new Uint8Array(180*90);
{
 const packed=atob(
  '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' +
  '///hgP//////5w==');
 let q=0;
 for(let i=0;i<packed.length;i++){
  const b=packed.charCodeAt(i),n=1+(b&63);
  landMap.fill(b>>6,q,q+n);q+=n;
 }
}
function landAt(lon,lat){
 const X=mod((lon/tau+.5)*180-.5,180),x=X|0,xx=(x+1)%180,dx=X-x;
 const Y=clamp((.5-lat/pi)*90-.5,0,89),y=Y|0,dy=Y-y,i=y*180,j=Math.min(y+1,89)*180;
 return mix(mix(landMap[i+x],landMap[i+xx],dx),mix(landMap[j+x],landMap[j+xx],dx),dy)/3;
}
const craters=[
 [.26,.31,.26,.76],[-.65,.23,.20,.79],[.58,-.44,.16,.80],[-.33,-.55,.24,.90],
 [.95,.08,.11,.57],[-.22,.55,.15,.77],[-.04,-.18,.12,.65],[.51,-.08,.10,.57],
 [2.08,.13,.22,.91],[2.51,-.49,.17,.80],[2.64,.47,.13,.69],[-2.76,-.27,.27,.89],
 [-2.30,.53,.18,.75],[-1.59,-.40,.18,.79],[-1.21,.03,.13,.75],[1.47,.65,.18,.79],
 [-.82,.54,.10,.58],[.57,.55,.095,.65],[-.74,-.18,.079,.65],[1.15,-.68,.12,.67],
].map(([lon,lat,r,depth])=>[S(lon)*C(lat),S(lat),C(lon)*C(lat),C(r),r,depth]);
function globeNoise(x,y,z,scale,seed,detail){
 const f=detail>.90?fbm:noise, xy=A(z), yz=A(x),zx=A(y);
 return (f(x*scale+13,y*scale+24,seed)*xy+
         f(y*scale+25,z*scale+16,seed+17)*yz+
         f(z*scale+19,x*scale+21,seed+33)*zx)/(xy+yz+zx);
}
function earthSurface(lon,lat,x,y,z,t,detail){
 const land=smooth(unit((landAt(lon,lat)-.17)/.68));
 const n=globeNoise(x,y,z,5.1,67,detail),polar=smooth(unit((A(lat)-1.09+(n-.55)*.12)*6.4));
 // Keep shore contrast stronger than cloud contrast: coastlines survive thumb-sized displays.
 const shift=t*.018,c=C(shift),s=S(shift);
 const cx=x*c+z*s,cz=z*c-x*s;
 const curl=globeNoise(cx,y,cz,2.6,25,.7);
 const cloud=globeNoise(cx+curl*.23,y+curl*.13,cz,8.2,12,detail);
 const filaments=smooth(unit((cloud-.58)*3.86))*smooth(unit((curl-.24)*2.25));
 const ocean=.145+.145*n,ground=.51+.255*n+.09*C(lat*3.4);
 return mix(mix(mix(ocean,ground,land),.87,polar),.96,filaments*.43);
}
function moonRelief(x,y,z,ray,detail,n){
 let relief=.70+(.49-n)*.34,normal=0;
 const mare=globeNoise(x,y,z,2.6,150,.5);
 relief-=smooth(unit((mare-.48)*4.6))*.24;
 if(detail>.52)for(const [cx,cy,cz,threshold,R,d] of craters){
  const dot=x*cx+y*cy+z*cz;
  if(dot<threshold)continue;
  const s=Math.sqrt(Math.max(0,(1-dot)/(1-threshold))); // chord distance/radius
  const slope=clamp(((x-cx)*ray[0]+(y-cy)*ray[1]+(z-cz)*ray[2])/R,-1,1);
  // The inward wall on the far side catches light. The facing wall falls into shadow.
  const lip=smooth(unit((s-.63)*4.6))*smooth(unit((1-s)*8.5));
  const pit=smooth(unit((.77-s)*3.6));
  relief+=d*(lip*.23-pit*.19);
  normal+=d*(lip*.71+pit*.21)*(-slope);
 }
 return [relief,normal];
}
let planetaryInk;
function sphere(g,X,Y,R,kind,t,detail=1){
 const r=R/g.step,ry=R/g.line;
 const spin=kind==='earth'?t*.080+.29:kind==='moon'?t*.073-.08:t*.20+.67;
 const tilt=kind==='earth'?-.218:kind==='moon'?-.11:0;
 const cs=C(tilt),sn=S(tilt),cp=C(spin),sp=S(spin);
 const localX=light[0]*cs+light[1]*sn;
 const ray=[localX*cp+light[2]*sp,light[1]*cs-light[0]*sn,light[2]*cp-localX*sp];
 const ink=planetaryInk??=glyphSampler({black:.027,exposure:1.13,gamma:.93,dither:.019});
 ellipse(g,X/g.step,Y/g.line,r,ry,(x,y,u,v,q)=>{
   const z=Math.sqrt(1-q),inc=lit(u,v,z);
   const u0=u*cs+v*sn,b=v*cs-u*sn,a=u0*cp+z*sp,w=z*cp-u0*sp;
   const lon=Math.atan2(a,w),lat=Math.asin(clamp(b,-1,1));
   const grain=hash(Math.floor(u*179),Math.floor(v*173),51),low=.34;
   let albedo,day,fill;
   if(kind==='earth'){
    albedo=earthSurface(lon,-lat,a,-b,w,t,detail);
    day=smooth(unit((inc+.17)/1.02));
    fill=albedo*(.13+.88*day);
   }else if(kind==='moon'){
    const n=globeNoise(a,b,w,5.7,67,detail);
    const [luma,relief]=moonRelief(a,b,w,ray,detail,n);
    albedo=luma; day=smooth(unit((inc+.065+relief)/.88));
    fill=albedo*(.086+.91*day)+relief*.11;
   }else{
    // Turn layered turbulent ridges into granular convection cells; use an
    // orthographic limb darkening factor so surface detail curves into shadow.
    const n=globeNoise(a,b,w,5.2,14,detail);
    const k=globeNoise(a+(n-.5)*.28,b+(n-.5)*.22,w,13.8,101,.68);
    const h=noise(lon*17.3+2.8*n+17,lat*19.1+2.1*n+24,81);
    const lanes=1-A(2*k-1),cells=.465*n+.38*h+.155*grain;
    const coal=globeNoise(a,b,w,4.2,88,.7);
    const filament=.045*S(32*lat+7*n-.8*t)+.055*C(5*lon+13*lat+3*k);
    const spot=Math.exp(-(((b+.245)*8.6)**2+((a-.19)*7.8)**2))*(1-.74*lanes);
    const pore=smooth(unit((.34-coal)*9))*smooth(unit((.52-cells)*5))*.24+spot*.32;
    const surface=.43+.39*cells+.20*lanes+filament-pore;
    fill=surface*(.455+.59*Math.pow(z,.68));
   }
   const rim=kind==='sun'?0:Math.pow(q,11)*unit(.38+1.22*inc)*(kind==='earth'?.39:.15);
   const f=unit(fill+rim),edge=kind==='earth'&&q>.925&&rim>.18&&f<.46;
   const district=kind==='earth'&&inc<.06&&albedo>.53&&detail>.70
     &&hash(Math.floor(lon*187),Math.floor(lat*181),179)>.979&&A(lat)<1.03;
   const ch=district?'+':edge?(q>.981?'.':':'):f<.042?' ':ink(f,grain-.5);
   g.put(x,y,ch,tone(district?low:edge?Math.max(f,.51):f));
 });
 // Detached atmospheric scatter confined to the illuminated limb.
 if(kind==='earth'&&R>=28&&detail>.58){
   for(let j=0;j<92;j++){
     const a=j*tau/92,cos=C(a),sin=S(a),d=lit(cos,sin,0);
     if(d<.42||j%4===0)continue;
     const r=R+g.step*.72;
     pixel(g,X+cos*r,Y+sin*r,j%7===0?':':'.',Math.round(6+d*15));
   }
 }
}
// The live renderer's best geometry is its tightly inclined two-tier ring,
// explicit Cassini break, and higher-frequency radial bands. Keep those
// proportions, then apply physical foreground occlusion and cast shadows.
const rLean=-.328,rC=C(rLean),rS=S(rLean),rIncl=.234,rPerp=Math.sqrt(1-rIncl*rIncl);
const rLight=[-.62*rC-.494*rS,.62*rS-.494*rC,.608];
const rLy=rLight[1],rLz=rLight[2],nDotL=-rLy*rPerp+rLz*rIncl;
const ringInner=1.237,ringOuter=2.235;
const ringLookup=Float32Array.from({length:1025},(_,i)=>{
 const r=i/400;
 if(r<ringInner||r>ringOuter)return 0;
 if(r<1.420)return (.23+.054*S(r*177)+.024*C(r*88))*smooth(unit((r-ringInner)/.052));
 if(r<1.474)return .034; // C / B separation at close range.
 if(r<1.816)return .83+.069*S(r*103)+.047*C(r*228)+.029*S(r*55);
 if(r<1.920)return 0;    // Cassini Division: intentionally stays dark.
 if(r<2.090)return .63+.081*S(r*111)+.058*C(r*194)+.033*S(r*60);
 if(r<2.116)return .074; // Encke-like interruption in the outer annulus.
 return (.66+.068*C(r*162))*smooth(unit((ringOuter-r)/.050));
});
function ringSample(r){return ringLookup[Math.min(1024,Math.max(0,(r*400+.5)|0))]}
// The integral of the existing optical-depth curve allows a constant-cost
// radial slice through a glyph cell (instead of three under-resolved probes).
const ringIntegral=new Float32Array(ringLookup.length);
for(let i=1;i<ringLookup.length;i++)ringIntegral[i]=ringIntegral[i-1]+(ringLookup[i-1]+ringLookup[i])*.5;
function ringArea(r){
 const x=r*400,i=x|0;
 return mix(ringIntegral[i],ringIntegral[i+1],x-i);
}
const saturnShade=f=>clamp(3+Math.round(30*Math.pow(f,.76)),3,31);
const saturnSurfaceCache=new Map();
let saturnInk;
function saturnGeometry(g,CX,CY,R,ink){
 const l=Math.max(0,Math.floor((CX-R*2.25)/g.step)),h=Math.min(g.nx-1,Math.ceil((CX+R*2.25)/g.step));
 const top=Math.max(0,Math.floor((CY-R*1.12)/g.line)),bottom=Math.min(g.ny-1,Math.ceil((CY+R*1.12)/g.line));
 const dx=g.step/R,dy=g.line/R;
 const key=[l,h,top,bottom,R,CX,CY,g.step,g.line].join(':');
 if(saturnSurfaceCache.has(key))return saturnSurfaceCache.get(key);
 const points=[],squash=.918,zscale=rPerp/rIncl,cellSpan=Math.max(dx,dy)*2.55;
 for(let iy=top;iy<=bottom;iy++){
  const y=(iy*g.line-CY)/R;
  for(let ix=l;ix<=h;ix++){
   const x=(ix*g.step-CX)/R,u=x*rC+y*rS,v=-x*rS+y*rC,q=u*u+(v/squash)**2;
   const P=v/rIncl,s=H(u,P),zRing=v*zscale;
   const body=q<1,halo=q>=1&&q<1.033;
   // Integrate a narrow radial footprint, weighting the existing sampled
   // material toward its center. Fine bands survive a close view; coarse
   // or off-axis cells no longer punch holes in otherwise continuous arcs.
   let ring=0,edgeCoverage=1;
   if(s>ringInner-.100&&s<ringOuter+.100){
    const gradX=(u*rC-P*rS/rIncl)/s,gradY=(u*rS+P*rC/rIncl)/s;
    const footprint=clamp((A(gradX*dx)+A(gradY*dy))*.41,.006,.100);
    const radialMean=(ringArea(s+footprint)-ringArea(s-footprint))/(800*footprint);
    const primary=ringSample(s),weight=.43+.16*smooth(unit((footprint-.035)*16));
    ring=mix(primary,radialMean,weight);
    // The real optical gap stays dark. Smooth just the two raster edges of
    // the protected center instead of abruptly replacing entire glyphs.
    const gapEdge=Math.max(1.836-s,s-1.898);
    if(gapEdge<.018)ring*=smooth(unit(gapEdge/.018));
    edgeCoverage=smooth(unit((Math.min(s-ringInner,ringOuter-s)+footprint)/(2*footprint)));
   }
   if(!body&&!halo&&ring<.015)continue;
   const dotR=u*rLight[0]+v*rLy+zRing*rLz;
   const ellipseHit=s*s-dotR*dotR;
   const eclipse=dotR<0?smooth(unit((ellipseHit-.71)/.29)):1;
   const reflected=.87-.080*u-.08*v;
   // On the right, illuminate the forward edge without adding noise.
   const forward=zRing>0?1.105+.08*smooth(unit((s-1.92)*5.8)):1.025;
   const innerFront=zRing>0?smooth(unit((v-.075)*8.4)):0;
   const backsplash=smooth(unit((1.14-A(u+.01))*.83+.14));
   const annulusSpec=smooth(unit((ring-.35)*1.9))*innerFront*backsplash;
   const rLightness=ring*(.095+.905*eclipse)*(reflected*forward+annulusSpec*.41);
   const slope=-(u*rIncl*rIncl)/(v||.00001)-.33;
   const lineInk=A(slope)<.27?(s>2.06?'_':'-'):A(slope)<.72?(slope<0?'~':'='):slope<0?'/':'\\';
   const z=body?Math.sqrt(1-q):0;
   const inc=u*rLight[0]+v*rLy/(squash*squash)+z*rLz;
   const grain=hash(Math.floor(u*209),Math.floor(v*193),81);
   const line=A(s-2.167)<.024||A(s-1.944)<.023||s<1.39;
   if(!body){
    // Exterior light, silhouette and grain are static until the camera moves.
    const air=halo&&inc>.23?.23*inc*unit((1.033-q)*30):0,r=rLightness;
    const value=r>.011?air*(1-r*.83)+r*.99:air;
    if(value>=.039){
     const k=unit(value);
     const mark=r>.011?(line&&r<.51&&r>.18&&edgeCoverage>.52?lineInk:''):air?'.':'';
     const ch=mark||ink(k,(grain-.5)*edgeCoverage);
     points.push({ix,iy,grain,ch,shade:saturnShade(k)});
    }
    continue;
   }
   const lat=-v*rPerp+z*rIncl,lon=Math.atan2(u,z);
   const towardLight=(v*rPerp-z*rIncl)/nDotL;
   const shadow=towardLight>0
      ?ringSample(H(u+towardLight*rLight[0],v+towardLight*rLy,z+towardLight*rLz)):0;
   const limb=Math.pow(q,9);
   // Thin secondary scatter from the illuminated rings, strongest on the
   // lower-right night limb. Screen footprint remains 1–2 glyph cells.
   const ringBounce=smooth(unit((q-1+cellSpan)/cellSpan))
      *smooth(unit((u+.095)*2.05))*smooth(unit((v-.013)*3.4));
   const daylight=smooth(unit((inc+.20)/1.11));
   const scatter=limb*(.115+.33*unit(inc+.11));
   const exposure=(.069+daylight*.92)*(1-.62*shadow);
   const fill=scatter+ringBounce*(.38+.10*grain);
   points.push({ix,iy,lat,lon,grain,exposure,fill,rLightness,inFront:zRing>z});
  }
 }
 if(saturnSurfaceCache.size>=8)saturnSurfaceCache.delete(saturnSurfaceCache.keys().next().value);
 saturnSurfaceCache.set(key,points);
 return points;
}
function saturn(g,CX,CY,R,t,detail,phase=1){
 const ink=saturnInk??=glyphSampler({black:.014,exposure:1.10,gamma:.94,dither:.015});
 // A sun-facing limb of scattered ice. Stamp in local coordinates before opaque rings.
 if(phase>=.99 && R>42){
  const nx=Math.ceil(R*1.27/g.step),ny=Math.ceil(R*1.27/g.line);
  for(let j=-ny;j<=ny;j++){
   const v=j*g.line/R;
   const start=Math.ceil(Math.sqrt(Math.max(0,1-v*v))*R/g.step);
   for(let i=start;i<=nx;i++){
    const u=i*g.step/R,d=Math.sqrt(u*u+v*v)-1;
    if(d>.26)break;
    const light=Math.max(0,.76*u-.68*v),seed=hash(i,j,711);
    if(seed<light*(.95-d*3.65))pixel(g,CX-i*g.step,CY+j*g.line,d<.047?':':'.',Math.round(3+light*15*(1-d/.26)));
   }
  }
 }
 const time=t*.109;
 for(const p of saturnGeometry(g,CX,CY,R,ink)){
  if(phase<.98&&p.grain>phase*.92+.09)continue;
  if(p.ch){g.put(p.ix,p.iy,p.ch,p.shade);continue;}
  const {ix,iy,lat,lon,grain,rLightness:r,inFront,exposure,fill}=p;
  // Advect large eddies along latitude, not the projected raster.
  const belt=6.2*lon-time*(1.13+.36*S(lat*6.91));
  const curl=.42*S(belt+12.7*lat)+.21*C(2*belt-18*lat);
  const fine=detail>.68?.030*S(152*lat+4.2*curl):0;
  const bands=.755+.126*S(24*lat+.86*curl)+.054*S(61*lat-1.28*curl)+fine;
  const jet=.029*C(belt*2.4+151*lat)*smooth(unit(.95-A(lat+.22)*1.33));
  const planet=exposure*(bands+jet+.054*grain)+fill;
  let value=planet;
  if(r>.011&&inFront){
   // Dense bands replace the visible surface; the weak dusty ring transmits it.
   value=planet*(1-r*.83)+r*.99;
   if(r>.53)value=Math.max(value,r*1.07);
  }
  if(value<.039){g.put(ix,iy,' ',0);continue;}
  const f=unit(value);
  g.put(ix,iy,ink(f,grain-.5),saturnShade(f));
 }
}
function sun(g,x,y,r,t,detail){
 for(let j=0;j<4;j++)for(let i=0;i<95;i++){
   const a=i*tau/95,w=S(a*9+t*.76)+.62*C(a*19-t*.40),d=r*(1.03+j*.09+.23*Math.max(0,w)*Math.max(.1,j/4));
   if(w+j*.06>.15+j*.13)pixel(g,x+C(a)*d,y+S(a)*d,i%8===0?'*':i%3===0?'+':'.',16-j*3+(w*4|0));
 }
 sphere(g,x,y,r,'sun',t,detail);
 if(detail>.62)for(let f=0;f<3;f++){
   const a=.25+f*2.08+t*.018,span=.43+.12*S(t*.27+f),cs=C(a),sn=S(a);
   for(let j=0;j<30;j++){const p=j/29,u=r*(.83+.46*S(pi*p)),v=r*(p-.5)*span;pixel(g,x+u*cs-v*sn,y+u*sn+v*cs,j%4?'~':'+',15+Math.round(4*S(pi*p)));}
 }
}
function black(g,x,y,r,t){
 const cs=C(-.318),sn=S(-.318),sweep=t*.33;
 const x0=Math.max(0,Math.floor((x-r*2.48)/g.step)),x1=Math.min(g.nx-1,Math.ceil((x+r*2.48)/g.step));
 const y0=Math.max(0,Math.floor((y-r*1.64)/g.line)),y1=Math.min(g.ny-1,Math.ceil((y+r*1.64)/g.line));
 const ink=planetaryInk??=glyphSampler({black:.027,exposure:1.13,gamma:.93,dither:.019});
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const X=(i*g.step-x)/r,Y=(j*g.line-y)/r,U=X*cs+Y*sn,V=-X*sn+Y*cs,rho2=U*U+V*V;
   const a=hash(Math.floor(U*112),Math.floor(V*97),219);
   const lens=1/(1+U*U*1.36);
   const Z=V+.64*lens,back=H(U*.58,Z/.43);
   const ridge=V-.018-.025*S(U*1.81),front=H(U*.57,ridge/.349);
   const doppler=clamp(.87-.21*U,.56,1.15),void0=.434;
   let n=0,band=0;
   // Relativistic lens suggestion only: ray silhouette, raised far disc
   // and flipped near disc share radial endpoints at the two ansae.
   if((Z<.075||A(U)>1.02)&&back>.53&&back<1.414&&rho2>void0){
     const f=smooth(unit((1.414-back)/.47))*smooth(unit((back-.53)*8));
     const flow=C(back*92-U*11+sweep)+.52*S(back*162+U*9-sweep*.7);
     const face=.65+.16*flow+.095*C(3.74*U+back*18+sweep);
     n=face*f*doppler;
   }
   if(rho2>.397&&rho2<.93){
     const radius=Math.sqrt(rho2),gap=A(radius-(.690+.022*S(U*4.9)));
     const bright=clamp(.73-.40*U-.14*V,.40,1.0);
     band=smooth(unit((.174-gap)*5.75))*bright;
     n=Math.max(n,band*.65);
   }
   if(ridge>=-.066&&front>.405&&front<1.407&&(rho2>.40||V>.025)){
     const f=smooth(unit((1.407-front)/.48))*smooth(unit((front-.395)*10.4));
     const streak=.61+.14*S(front*91+U*19-sweep*1.41)+.077*S(front*181-U*16+sweep*.88);
     // A broad low floor keeps the disk visually continuous between filaments.
     n=Math.max(n,(streak*f+.095*smooth(unit(f*2.2)))*doppler);
   }
   if(rho2<void0&&V<=.035){g.put(i,j,' ',0);continue;}
   if(n>.045){
     const ch=n<.26&&a>.52?(A(V)>.37?'.':U*V<0?'/':'-'):ink(n*1.14,a-.5);
     g.put(i,j,ch,tone(Math.min(1,.115+n)));
   }else if(rho2<void0)g.put(i,j,' ',0);
 }
}
function vehicle(g,X,Y,R,angle,span,depth,draw){
 const cs=C(angle),sn=S(angle);
 const l=Math.max(0,Math.floor((X-R*span)/g.step)),h=Math.min(g.nx-1,Math.ceil((X+R*span)/g.step));
 const top=Math.max(0,Math.floor((Y-R*depth)/g.line)),bottom=Math.min(g.ny-1,Math.ceil((Y+R*depth)/g.line));
 for(let j=top;j<=bottom;j++){
   const y=(j*g.line-Y)/R;
   for(let i=l;i<=h;i++){
     const x=(i*g.step-X)/R,u=x*cs+y*sn,v=-x*sn+y*cs;
     draw(i,j,u,v);
   }
 }
}
function satellite(g,x,y,r,t){
 const spin=.26*t,tilt=-.18+.13*S(spin*.51),narrow=.79+.20*C(spin),aspect=g.step/r;
 const ink=planetaryInk??=glyphSampler({black:.027,exposure:1.13,gamma:.93,dither:.019});
 vehicle(g,x,y,r,tilt,1.99,1.30,(i,j,u0,v)=>{
   const u=u0/narrow,a=A(u),shade=hash(Math.floor(u*43),Math.floor(v*40),139);
   let strength=0,mark='';
   if(a>.42&&a<1.92){
     // Flat solar laminates, a truss, and a reflective frame, not an orbital ring.
     if(A(v+.026*u)<.285&&a>.71){
       const lattice=mod((a-.72)*5.9,1),cells=mod(v*9.4+.27,1);
       if(A(v+.026*u)>.241||a>1.85||a<.77){
        strength=v<0?.73:.49;mark=A(v)>.207?v<0?'-':'_':'|';
       }else{
        strength=.30+.10*C(u*9)+.095*shade+(u<0?.088:0);
        if(lattice<.13||lattice>.87){strength+=.20;mark='|';}
        else if(cells<.14){strength+=.19;mark='=';}
        else if(cells>.86){mark='.';}
       }
     }else if(A(v)<.076&&a<.82){strength=.48+.25*shade;mark='-';}
   }
   if(v>-.67&&v<.66&&a<.46-.36*Math.max(0,A(v)-.53)){
     const q=clamp(1-(u/.565)**2,0,1),angle=Math.sqrt(q);
     strength=.29+.40*unit(angle-u*.73-v*.2)+.08*shade;
     if(A(v+.48)<.054||A(v-.45)<.08){strength+=.15;mark='=';}
     else if(a>.386){strength+=u<0?.22:.04;mark='|';}
     else if(u<-.095&&A(v)<.18){strength*=.62;mark=v<-.06?':':'o';}
   }
   const dishX=u+.10,dishY=v+.84;
   if(A(dishX)<.48){
     const rim=.144-(dishX/.49)**2*.24;
     if(A(dishY-rim)<.07+aspect*.13){strength=.71+.24*unit(.6-dishX);mark=dishX<-.20?'/':dishX>.17?'\\':'_';}
     else if(dishY<rim&&dishY>rim-.19*(1-(dishX/.48)**2)&&v<-.72){
       strength=.40+.22*shade;mark=':';
     }
   }
   if(A(u+.10)<Math.max(.037,aspect*.35)&&v<-.83&&v>-1.17){strength=v< -1.07?.91:.59;mark=v< -1.07?'+':'|';}
   if(strength>.08)g.put(i,j,mark||ink(strength*.95,shade-.5),tone(strength));
 });
}
function station(g,x,y,r,t){
 const theta=.221+.028*S(t*.49),ink=planetaryInk??=glyphSampler({black:.027,exposure:1.13,gamma:.93,dither:.019});
 vehicle(g,x,y,r,theta,1.61,1.54,(i,j,u,v)=>{
   const shade=hash(Math.floor(u*86),Math.floor(v*91),204);
   const Y=v/.462,rho=H(u,Y),a=Math.atan2(Y,u);
   const deck=rho>1.02&&rho<1.345;
   let strength=0,mark='';
   if(deck&&v<0){
    const edge=smooth(unit((rho-1.015)*14)),seam=C(a*61)>.82;
    strength=.26+.17*edge+.065*shade+.10*unit(-u);
    if(rho>1.26){strength+=.10;mark=A(u)>.96?'/':'-';}
    else if(seam){strength+=.18;mark=C(a*9)>.0?':':'o';}
   }
   // Spokes don't slide on a two-dimensional loop: they physically connect
   // the central mast to three points on the rotating ring for this view.
   for(let k=0;k<3;k++){
     const a0=.53+k*tau/3+.056*S(t*.21);
     const along=u*C(a0)+Y*S(a0),across=A(-u*S(a0)+Y*C(a0));
     if(along>.115&&along<1.15&&across<=.083){
      strength=.43+.17*shade;mark=across>.053?'-':'=';
      if(along>.94){strength=.69;mark='+';}
     }
   }
   if(A(v)<1.36&&A(u)<.128+.083*(A(v)<.75&&mod(v+.9,.37)<.132)){
    const mod0=mod(v+.80,.35),bay=A(v)<.92;
    strength=.31+.22*unit(.67-u*4)+.10*shade;
    if(bay&&mod0<.095){strength+=.22;mark='=';}
    else if(A(u)>.090){strength+=.11;mark='|';}
    else if(A(v)>1.19){strength+=.21;mark='+';}
    if(A(v)<.26&&A(u)<.09){strength=.68;mark='#';}
   }
   if(v>0&&deck){
     const edge=smooth(unit((rho-1.025)*13)),rib=mod((a-.04)*19,1),upper=rho<1.145,lower=rho>1.28;
     strength=.44+.16*unit(-u)+.10*shade;
     if(upper){strength+=.20;mark=A(u)>.97?(u<0?'/':'\\'):'-';}
     else if(lower){strength+=.12;mark=A(u)>.97?(u<0?'\\':'/'):'_';}
     else if(rib>.20&&rib<.37){strength+=.25;mark='o';}
     else if(rib>.55&&rib<.76){strength+=.17;mark=':';}
     else strength-=.12*(1-edge);
   }
   const arm=A(u),bayY=v+.77+A(u)*.070;
   if(arm>.12&&arm<.72&&A(bayY)<.092){
     strength=.48+.20*shade;mark='=';
     if(arm>.64){strength=.70;mark='#';}
   }
   if(strength>.084)g.put(i,j,mark||ink(strength*.96,shade-.5),tone(strength));
 });
}
function asteroids(g,x,y,r,t){
 const ink=planetaryInk??=glyphSampler({black:.027,exposure:1.13,gamma:.93,dither:.019});
 for(let j=0;j<8;j++){
   const cx=x+(j-3.5)*r*.42,cy=y+S(j*2+t*.19)*r*.47+(j-3.5)*r*.090;
   const size=r*(.22+hash(j,3,47)*.36),spin=t*(.096+hash(j,7,19)*.13)+j;
   const cs=C(spin),sn=S(spin);
   ellipse(g,cx/g.step,cy/g.line,size/g.step,size/g.line,(a,b,u,v,d)=>{
     const U=u*cs-v*sn,V=v*cs+u*sn,p=Math.atan2(V,U);
     const edge=.76+.157*S(p*3+j)+.081*C(p*5-j)+.037*S(p*7+j*.6);
     const rad=Math.sqrt(d);
     if(rad>edge)return;
     const grain=hash(Math.floor(U*59),Math.floor(V*62),j+451);
     const scar=smooth(unit((noise(U*4+17,V*4-19,j+53)-.48)*4.1));
     const facet=C(2.75*p+.8*S(3*p))*(.090+.066*rad);
     const f=unit(.42-.34*u-.19*v+.083*grain-.12*scar+facet+(rad>edge*.89&&u+v<-.24?.16:0));
     g.put(a,b,f>.45&&rad>edge*.89?(u*v<0?'/':'\\'):ink(f,grain-.5),tone(f));
   });
 }
 for(let i=0;i<25;i++)pixel(g,x+(hash(i,19,18)-.5)*r*3.95+S(t*.22+i)*r*.087,y+(hash(i,13,7)-.5)*r*1.17,i%4?'.':'*',5+i%7);
}
export function bodyArt(g,node,x,y,r,t,detail=1){
 if(r<1)return;
 if(node.id==='about')saturn(g,x,y,r,t,detail);
 else if(node.id==='experience')sun(g,x,y,r,t,detail);
 else if(node.id==='research')black(g,x,y,r,t);
 else if(node.id==='github')satellite(g,x,y,r,t);
 else if(node.id==='contact')station(g,x,y,r,t);
 else if(node.id==='notes')asteroids(g,x,y,r,t);
 else sphere(g,x,y,r,node.kind,t,detail);
}
// Retain a small typed-material stamp per body. Surface clocks run at their
// own cadence (nearly imperceptible atmospheric drift, independent moon orbits),
// while camera/UI redraws retain the display refresh rate. 0 means untouched;
// an authored black cell is still opaque so the ring/body can hide stars.
const stamps=new WeakMap();
function bodyStamp(g,node,p,t,detail){
 let cache=stamps.get(g);
 if(!cache){cache=new Map();stamps.set(g,cache);}
 const sx=g.step,sy=g.line,sub=4;
 const X=Math.round(p.x/sx*sub)*sx/sub,Y=Math.round(p.y/sy*sub)*sy/sub;
 const R=Math.round(p.r/sx*8)*sx/8,type=node.id;
 const speed=type==='about'?16:type==='research'?14:type==='experience'?16:12;
 // Distribute atlas refreshes instead of rebuilding all planets on the same frame.
 const offset=({about:0,projects:.15,github:.36,notes:.57,contact:.78,experience:.52,research:.31,contributions:.95})[type]||0;
 const tick=Math.floor(t*speed+offset),phase=Math.max(0,(tick-offset)/speed);
 const width=R*(type==='about'?2.30:type==='research'?2.62:2.37)+sx*2,
       height=R*(type==='about'?1.14:type==='contact'?1.56:type==='research'?1.47:1.68)+sy*2;
 const stride=g.nx;
 const left=Math.max(0,Math.floor((X-width)/sx)),right=Math.min(stride-1,Math.ceil((X+width)/sx));
 const top=Math.max(0,Math.floor((Y-height)/sy)),bottom=Math.min(g.ny-1,Math.ceil((Y+height)/sy));
 if(left>right||top>bottom)return;
 const nx=right-left+1,ny=bottom-top+1,size=nx*ny,level=Math.round(detail*100);
 let tile=cache.get(type);
 if(!tile||tile.ink.length<size){
  tile={ink:new Uint8Array(size),tones:new Uint8Array(size),src:new Uint32Array(size),dst:new Uint32Array(size),count:0,
   rect(a,b,c,d,cb){
    for(let j=Math.max(0,Math.round(b));j<=Math.min(d,this.ny-1);j++)
     for(let i=Math.max(0,Math.round(a));i<=Math.min(c,this.nx-1);i++)cb(i,j);
   },
   put(i,j,c,k){
    i=Math.round(i);j=Math.round(j);
    if(i<0||j<0||i>=this.nx||j>=this.ny)return;
    const a=j*this.nx+i,code=c.charCodeAt(0);
    if(!this.ink[a]){
      this.src[this.count]=a;this.dst[this.count]=j*this.stride+i;this.count++;
    }
    this.ink[a]=code;this.tones[a]=k;
   }
  };
  cache.set(type,tile);
 }
 if(tile.step!==sx||tile.line!==sy||tile.stride!==stride||tile.nx!==nx||tile.ny!==ny||
    tile.left!==left||tile.top!==top||tile.X!==X||tile.Y!==Y||tile.R!==R||tile.tick!==tick||tile.level!==level){
  tile.ink.fill(0,0,size);tile.count=0;
  tile.step=sx;tile.line=sy;tile.stride=stride;tile.nx=nx;tile.ny=ny;tile.left=left;tile.top=top;
  tile.X=X;tile.Y=Y;tile.R=R;tile.tick=tick;tile.level=level;
  bodyArt(tile,node,X-left*sx,Y-top*sy,R,phase,detail);
 }
 const base=top*stride+left, dstInk=g.ink,dstTone=g.tone;
 for(let i=0;i<tile.count;i++){
  const source=tile.src[i],dest=base+tile.dst[i];
  dstInk[dest]=tile.ink[source];dstTone[dest]=tile.tones[source];
 }
}
const moonOrbits={
 about:[[2.44,.43,-.19,.12,.45],[2.88,.47,-.28,-.09,3.56]],
 projects:[[1.70,.54,.34,.18,1.42]]
};
function moons(g,node,p,t,front){
 const orbits=moonOrbits[node.id];
 if(!orbits)return;
 for(const [d,b,tilt,speed,phase] of orbits){
   const a=t*speed+phase,c=C(a),s=S(a);
   if((s>0)!==front)continue;
   const u=c*p.r*d,v=s*p.r*d*b,px=p.x+u*C(tilt)-v*S(tilt),py=p.y+u*S(tilt)+v*C(tilt);
   const radius=p.r*(d>2.6?.073:.102);
   if(!front&&H(px-p.x,py-p.y)<p.r+radius)continue;
   if(px<0||px>g.w||py<0||py>g.h)continue;
   if(radius<g.step*1.48){
     pixel(g,px,py,radius>g.step*.77?'o':'+',front?19:13);
     if(radius>g.step*.72)pixel(g,px-g.step,py-g.line*.58,'.',12);
   }else sphere(g,px,py,radius,'moon',t,.55);
 }
}
export function galaxy(g,t,cam,nodes,points,opts={}){
 const boot=opts.boot??1;background(g,t,cam,points,opts);
 const detail=clamp(.81+(cam.z-1)*.32,.54,1.25);
 for(const n of nodes){
   const p=points[n.id];if(!p)continue;
   if(p.x+p.r*3<0||p.x-p.r*3>g.w||p.y+p.r*3<0||p.y-p.r*3>g.h||boot<.72&&n.id!=='about')continue;
   if(boot>.92)moons(g,n,p,t,false);
   if(boot>=.999)bodyStamp(g,n,p,t,detail);
   else bodyArt(g,n,p.x,p.y,p.r*(.16+.84*smooth(clamp(boot,0,1))),t,detail);
   if(boot>.92)moons(g,n,p,t,true);
 }
 if(opts.focus&&points[opts.focus]&&boot>.9){
   const p=points[opts.focus];
   for(const [sx,sy] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
     const hx=Math.min(g.w*.26,Math.max(g.step*4,p.r*(opts.focus==='about'?2.31:1.57)));
     const hy=Math.min(g.h*.31,Math.max(g.line*2.3,p.r*1.18));
     const x=p.x+sx*hx,y=p.y+sy*hy;
     pixel(g,x,y,'+',17);pixel(g,x-sx*g.step,y,'-',15);pixel(g,x,y-sy*g.line,'|',15);
   }
 }
 shipTrail(g,opts.trail||opts.trace);g.paint('mono','#030303');
}
export function tunnel(g,t,cam,nodes,points,f,{heroX=.51,heroY=.51,aperture=0}={}){
 g.clear();f=clamp(f,0,1);
 const p=points.about;
 const ease=smooth(f),x=mix(g.w*heroX,p?.x??g.w*.51,ease),y=mix(g.h*heroY,p?.y??g.h*.51,ease);
 const spread=smooth(clamp((f+.18)/1.18,0,1)),depth=Math.max(g.w,g.h);
 const steps=Math.min(410,Math.max(190,g.nx*1.8));
 for(let i=0;i<steps;i++){
   const a=hash(i,1,305)*tau,h=hash(i,45,23),life=(h+f*.95)%1;
   const r=(.012+.63*life*life)*depth*spread;
   const x0=x+C(a)*r,y0=y+S(a)*r*.66;
   const q=(1-life*.40)*spread;
   if(q<.08)continue;
   pixel(g,x0,y0,i%21===0?'*':i%8===0?'+':i%6===0?':':'.',clamp(3+Math.floor(q*(8+12*life)),3,23));
   if(life>.40&&f>.34&&f<.72&&i%8===0){
     pixel(g,x+C(a)*(r-g.step*2),y+S(a)*(r-g.line)*.66,A(C(a))>.74?'-':C(a)*S(a)>0?'\\':'/',8);
   }
 }
 // A beam follows the CRT aperture before the assembled body fills it.
 if(aperture<.73&&f<.20){
   const pulse=(1-f/.20)*(1-.6*aperture);
   for(let i=-5;i<=5;i++)pixel(g,x+i*g.step,y,i%5?'_':'+',Math.floor(10+pulse*19));
 }
 if(f>.12&&p){
   const rise=smooth(clamp((f-.12)/.81,0,1));
   saturn(g,x,y,Math.max(1,p.r*(.15+.85*rise)),t,.82,clamp(.18+1.03*rise,0,1));
 }
 if(f>.70)for(const n of nodes){
   if(n.id==='about')continue;
   const p=points[n.id];if(!p)continue;
   const q=smooth(clamp((f-.7)/.30,0,1));
   bodyArt(g,n,mix(x,p.x,q),mix(y,p.y,q),p.r*Math.max(.05,q),t,.72);
 }
 g.paint('mono','#030303');
}

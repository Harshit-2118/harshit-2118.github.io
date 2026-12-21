import {phosphorTone,phosphorHues,phosphorSteps} from './phosphor.js';
// Deterministic Canvas 2D ASCII renderer. No asset or font requests.
const PALETTE = [
 '#292746','#434172','#525aa1','#777fe0','#a9a6f5', // indigo to periwinkle
 '#17334e','#206678','#348a9e','#79e7e4','#e0fff6', // cool glass
 '#543044','#925244','#cf8450','#ffc36f','#ffe6ac', // amber and copper
 '#602a61','#923d78','#d75991','#ff8aa3','#ffd2bb', // plum, rose and coral
 '#172631','#4e5167','#777887','#aab3b8','#e5e7d5', // cabinet
 '#0c1d32','#050a13','#7970a2','#d6bece','#fff3d8',
 '#544082','#714d9b','#aa5eab','#d670a5','#f08c99','#ffb282', // sunset bands
 '#9e486e','#c76878','#f0817e','#ffc68d','#5eaaa8','#bbf0d3',
 '#302c46','#5e5569','#9b7f77','#cdb694','#e8d5ae','#fff1c8',
 '#193c39','#3a6650','#74a377','#b8c287','#8d619f','#bd83c5',
 '#452b35','#77504d','#b27755','#dc9762','#b7c7f4','#fce9b5', // reflected light
 '#232b43','#353855','#4f4e67','#7f8aa2','#79a9c9','#c6def3', // cool falloff
 '#322234','#52303f','#774954','#a26959','#ffb67c','#ffd299' // bounced amber
];
export const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
export const mix = (x,y,t)=>x+(y-x)*t;
export function hash(x,y,s=0) {
 let n = Math.imul(x+79,374761393)^Math.imul(y+101,668265263)^Math.imul(s+1,1447);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
}
const sharedAtlases=new Map();
export class Grid {
 constructor(canvas,transparent=false,profile=null) {
   this.canvas=canvas;this.ctx=canvas.getContext("2d",{alpha:transparent});
   if(!this.ctx)throw Error('Canvas 2D unavailable');
   this.profile=profile;this.resize();
 }
 setProfile(profile=null){
   if(this.profile===profile)return false;
   this.profile=profile;
   return this.resize();
 }
 resize(){
   const r=this.canvas.getBoundingClientRect(),profile=this.profile||{};
   const w=Math.max(1,r.width),h=Math.max(1,r.height);
   const value=(x,fallback)=>{const n=typeof x==='function'?x(w,h):x;return Number.isFinite(n)?n:fallback}
   const minDpr=clamp(value(profile.minDpr,0),0,3),maxDpr=clamp(value(profile.maxDpr,w<700?1.35:1.75),.65,3);
   const d=Math.min(maxDpr,Math.max(minDpr,devicePixelRatio||1));
   const native=Math.max(w<700?4.15:6.25,Math.min(9.8,w/158)),step=clamp(value(profile.cellWidth,native),2.75,24);
   const line=step*clamp(value(profile.lineFactor,1.45),1.12,2.25);
   // CSS size, DPR and character geometry are the only reset conditions.
   // Returning to an identical profile keeps the raster and atlas resident.
   if(this.w===w&&this.h===h&&this.dpr===d&&this.step===step&&this.line===line)return false;
   this.w=w;this.h=h;this.step=step;this.line=line;this.dpr=d;
   this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);
   this.ctx.setTransform(d,0,0,d,0,0);
   this.nx=Math.ceil(w/step);this.ny=Math.ceil(h/line);
   const edge=(n,cell)=>Array.from({length:n+1},(_,i)=>Math.round(i*cell*d)/d);
   this.xEdge=edge(this.nx,this.step);this.yEdge=edge(this.ny,this.line);
   this.ink=new Uint8Array(this.nx*this.ny);
   this.tone=new Uint8Array(this.ink.length);
   this.atlases=new Map();this.lastInk=new Uint8Array(this.ink.length);this.lastTone=new Uint8Array(this.ink.length);this.painted='';this.backdrop=null;
   return true;
 }
 clear(){this.ink.fill(32);this.tone.fill(0)}
 put(x,y,ch,col){
   x=Math.round(x);y=Math.round(y);
   if(x>=0&&x<this.nx&&y>=0&&y<this.ny){const i=y*this.nx+x;this.ink[i]=ch.charCodeAt(0);this.tone[i]=col;}
 }
 str(x,y,s,col){for(let i=0;i<s.length;i++)this.put(x+i,y,s[i],col)}
 rect(x0,y0,x1,y1,cb){
   for(let y=Math.max(0,Math.round(y0));y<=Math.min(this.ny-1,y1);y++)
    for(let x=Math.max(0,Math.round(x0));x<=Math.min(this.nx-1,x1);x++)cb(x,y);
 }
 block(x,y,w,h,ch,col){this.rect(x,y,x+w-1,y+h-1,(i,j)=>this.put(i,j,ch,col))}
 lineTo(x,y,u,v,ch,col){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
   for(let k=0;k<=n;k++)this.put(mix(x,u,k/n),mix(y,v,k/n),ch,col);
 }
 outline(x,y,w,h,col){
   this.lineTo(x,y,x+w,y,'-',col);this.lineTo(x,y+h,x+w,y+h,'_',col);
   this.lineTo(x,y,x,y+h,'|',col);this.lineTo(x+w,y,x+w,y+h,'|',col);
   this.put(x,y,'+',col);this.put(x+w,y,'+',col);this.put(x,y+h,'+',col);this.put(x+w,y+h,'+',col);
 }
 atlas(kind){
   if(this.atlases.has(kind))return this.atlases.get(kind);
   const mult=Math.min(this.dpr,1.6);
   const w=Math.ceil(this.step*mult),h=Math.ceil(this.line*mult),total=kind==='mono'?32:kind==='phosphor'?phosphorHues.length*phosphorSteps:PALETTE.length;
   const key=kind+':'+w+':'+h,cached=sharedAtlases.get(key);
   if(cached){sharedAtlases.delete(key);sharedAtlases.set(key,cached);this.atlases.set(kind,cached);return cached}
   const layer=document.createElement('canvas');
   layer.width=95*w;layer.height=total*h;
   const ctx=layer.getContext('2d');ctx.font=(Math.min(w*1.64,h*.99))+'px "DejaVu Sans Mono",Consolas,monospace';ctx.textBaseline='top';
   for(let i=0;i<total;i++){
     let rgb=kind==='phosphor'?phosphorTone(i):(PALETTE[i]??'#eee');
     if(kind==='mono'){let n=Math.min(255,19+i*7.6)|0;rgb='rgb('+n+' '+n+' '+n+')';}
     else if(kind==='neutral'){const v=[1,3,5].map(j=>parseInt(rgb.slice(j,j+2),16));const n=(v[0]*.22+v[1]*.71+v[2]*.07)|0;rgb='rgb('+n+' '+n+' '+n+')';}
     ctx.fillStyle=rgb;
     for(let code=33;code<127;code++)ctx.fillText(String.fromCharCode(code),(code-32)*w,i*h);
   }
   const atlas={layer,w,h,total};
   if(sharedAtlases.size>=6)sharedAtlases.delete(sharedAtlases.keys().next().value);
   sharedAtlases.set(key,atlas);this.atlases.set(kind,atlas);return atlas;
 }
 paint(kind='mono',bg='#040506'){
   const c=this.ctx,{layer,w,h,total}=this.atlas(kind), key=kind+bg;
   const all=key!==this.painted;
   if(all){
     this.painted=key;
     if(bg==='desk-lit'||bg==='desk-dim'){
       const m=this.w<705&&this.h>this.w*.88;
       const dusk=c.createRadialGradient(this.w*(m?.65:.78),this.h*.28,0,this.w*(m?.65:.78),this.h*.28,this.w*(m?.76:.42));
       dusk.addColorStop(0,'#271d40');dusk.addColorStop(.38,'#151229');dusk.addColorStop(1,'#080709');
       this.backdrop=dusk;
       if(bg==='desk-lit'){
         // Cache the opposing warm and cool light pools for dirty-cell restores.
         const plate=document.createElement('canvas');plate.width=this.w;plate.height=this.h;
         const a=plate.getContext('2d');a.fillStyle=dusk;a.fillRect(0,0,this.w,this.h);
         const x=this.w*(m?.187:.361),y=this.h*(m?.458:.488);
         const glow=a.createRadialGradient(x,y,0,x,y,this.w*(m?.51:.26));
         glow.addColorStop(0,'#a4501d99');glow.addColorStop(.42,'#a443173b');glow.addColorStop(1,'#a4431700');
         a.fillStyle=glow;a.fillRect(0,0,this.w,this.h);
         this.backdrop=c.createPattern(plate,'repeat')||dusk;
       }
     }else if(bg.startsWith('rain:')){
       const z=Number(bg.slice(5));
       const haze=c.createLinearGradient(0,0,0,this.h);
       for(const [pos,value] of [[0,4],[z*.48,5],[z*.84,17],[z*.97,11],[z,6],[1,3]])
         haze.addColorStop(Math.min(1,pos),'rgb('+value+' '+value+' '+value+')');
       this.backdrop=haze;
     }else if(kind==='room'){
       const dusk=c.createLinearGradient(0,0,this.w*.78,this.h);
       dusk.addColorStop(0,'#11192f');dusk.addColorStop(.51,'#19162b');dusk.addColorStop(1,'#221721');
       this.backdrop=dusk;
     }else this.backdrop=bg;
     c.fillStyle=this.backdrop;c.fillRect(0,0,this.w,this.h);
   }
   c.fillStyle=this.backdrop;
   const ink=this.ink,col=this.tone,prev=this.lastInk,tones=this.lastTone,X=this.xEdge,Y=this.yEdge;
   for(let y=0,yN=this.ny;y<yN;y++){
     let offset=y*this.nx,x=0,n=this.nx;
     while(x<n){
       let i=offset+x;
       if(!all&&ink[i]===prev[i]&&(ink[i]<=32||col[i]===tones[i])){x++;continue;}
       const start=x++;
       while(x<n){
         i=offset+x;
         if(!all&&ink[i]===prev[i]&&(ink[i]<=32||col[i]===tones[i]))break;
         x++;
       }
       if(!all)c.fillRect(X[start],Y[y],X[x]-X[start],Y[y+1]-Y[y]);
       for(let a=start;a<x;a++){
         i=offset+a;const g=ink[i],k=col[i];
         if(g>32&&g<=126)c.drawImage(layer,(g-32)*w,Math.min(total-1,k)*h,w,h,X[a],Y[y],X[a+1]-X[a],Y[y+1]-Y[y]);
         prev[i]=g;tones[i]=k;
       }
     }
   }
 }

}
export function ellipse(g,x,y,rx,ry,cb){
 g.rect(x-rx,y-ry,x+rx,y+ry,(a,b)=>{
   let u=(a-x)/Math.max(1,rx),v=(b-y)/Math.max(1,ry);let d=u*u+v*v;
   if(d<=1)cb(a,b,u,v,d);
 });
}
export function effectArt(g,u,mode){
 g.painted='';g.clear();
 const w=g.w,h=g.h,M=Math.min(w,h);const X=w*.5,Y=h*.5;
 if(mode==='collapse'&&u<.995){
  const shrink=(1-u**4),gain=clamp(u*6,0,1), core=M*.075*gain*shrink;
  for(let i=0;i<520;i++){
   const q=hash(i,2,77),f=hash(i,9,72),theta=f*Math.PI*2-u*(4+5*q);
   const radius=(core+q*M*.31*shrink)*(i%4===0?1.18:1);
   const a=X+Math.cos(theta)*radius,b=Y+Math.sin(theta)*radius*(i%5?.30:.85);
   if(Math.abs(a-X)+Math.abs(b-Y)>.7)g.put(a/g.step,b/g.line,i%11===0?'*':i%5?'=':'.',Math.round(clamp(5+q*16+gain*4,2,27)));
  }
 }else if(mode==='reconnect'){
  for(let i=0;i<200;i++){
   const q=hash(i,2,14), f=hash(i,9,73),a=f*6.283,r=u*u*q*M*.44;
   g.put((X+Math.cos(a)*r)/g.step,(Y+Math.sin(a)*r*.68)/g.line,i%8?'.':'+',13+i%8);
  }
  g.put(X/g.step,Y/g.line,'*',27);
 }
 // Transparent effect canvas so the actual scrolling viewport remains visible through collapse.
 const c=g.ctx;c.clearRect(0,0,w,h);c.font=(g.step*1.4)+'px monospace';c.textBaseline='top';
 for(let y=0;y<g.ny;y++)for(let x=0;x<g.nx;x++){
  const i=y*g.nx+x;if(g.ink[i]===32)continue;
  const d=50+g.tone[i]*6;c.fillStyle='rgb('+d+' '+d+' '+d+')';
  c.fillText(String.fromCharCode(g.ink[i]),x*g.step,y*g.line);
 }
}

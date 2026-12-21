// ASCII postprocess for offscreen display-sRGB luminance/color fields.
// No WebGL assumption, network, DOM glyphs, or per-frame measurement.
const density=' .,:;~*+ivoxX%$O8#&WM@', edges='|_-/\\';
const sat=x=>Math.max(0,Math.min(x,1));
const quant=x=>Math.min(255,Math.max(0,x|0));
const FONT='DejaVu Sans Mono, Consolas, monospace';
const atlasMaps=new Map(),cache=new WeakMap(),curveCache=new Map();
export const phosphorHues=[
 [207,194,183],[244,186,113],[234,143,115],[205,142,171],
 [174,159,224],[163,184,224],[134,190,196],[215,215,215]
];
export const phosphorSteps=20;
export function phosphorTone(index){
 const hue=Math.floor(index/phosphorSteps),shade=index%phosphorSteps;
 const base=phosphorHues[hue]||phosphorHues[0],k=.14+.86*(shade/(phosphorSteps-1))**.80;
 return 'rgb('+base.map(v=>Math.round(v*k)).join(' ')+')';
}
function rgbGroup(r,g,b){
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b);
 if(hi-lo<hi*.12)return 7;
 if(r>b*1.2&&r>g*1.15)return g/r>.66?1:2;
 if(b>r*1.12&&b>g*1.07)return g/b>.77?5:4;
 if(g>r*1.14&&b>r*1.10)return 6;
 if(r>=b*.78&&b>g*1.17)return 3;
 return 0;
}
// Sort actual alpha coverage before allocating a density ramp. The font and
// aspect match Grid's atlas; a luminance-ordered string alone is not portable.
export function measureGlyphs(family=FONT){
 if(atlasMaps.has(family))return atlasMaps.get(family);
 const c=document.createElement('canvas');c.width=20;c.height=28;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 if(ctx){ctx.font='26px '+family;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#fff'}
 const ordered=[...density].map((ch,i)=>{
  if(!ctx)return {ch,coverage:i/density.length};
  ctx.clearRect(0,0,c.width,c.height);ctx.fillText(ch,10,0);
  const v=ctx.getImageData(0,0,c.width,c.height).data;
  let sum=0;for(let j=3;j<v.length;j+=4)sum+=v[j];
  return {ch,coverage:sum/(255*c.width*c.height)};
 }).sort((a,b)=>a.coverage-b.coverage);
 const peak=ordered.at(-1).coverage||1;
 const ramp=new Uint8Array(256);
 let k=0;
 for(let x=0;x<256;x++){
  const cover=peak*x/255;
  while(k+1<ordered.length&&Math.abs(ordered[k+1].coverage-cover)<=Math.abs(ordered[k].coverage-cover))k++;
  ramp[x]=ordered[k].ch.charCodeAt(0);
 }
 const meta={ordered,ramp,family};atlasMaps.set(family,meta);return meta;
}
function curves(exposure,black,gamma){
 exposure=Number.isFinite(exposure)?Math.min(4,Math.max(.2,exposure)):1.38;
 black=Number.isFinite(black)?Math.min(.9,Math.max(0,black)):.035;
 gamma=Number.isFinite(gamma)?Math.min(2.4,Math.max(.45,gamma)):.82;
 const key=exposure+':'+black+':'+gamma;
 if(curveCache.has(key))return curveCache.get(key);
 const ramp=new Uint8Array(256),mono=new Uint8Array(256),color=new Uint8Array(256);
 for(let i=0;i<256;i++){
  const t=sat((i/255-black)*exposure/(1-black));
  ramp[i]=Math.round(255*(t**gamma));
  // Low-luminance ink stays quiet, while bands on lit faces remain readable.
  mono[i]=t?3+Math.round(28*t**.74):0;
  color[i]=t?Math.round((phosphorSteps-1)*(.14+.86*t**.80)):0;
 }
 if(curveCache.size>=24)curveCache.delete(curveCache.keys().next().value);
 const out={ramp,mono,color,black};curveCache.set(key,out);return out;
}
// For analytical renderers that already have a normal, light and Grid cell.
// Luminance is 0..1; signed stable noise in [-.5,.5] is strictly optional.
export function glyphSampler({black=.035,exposure=1.38,gamma=.82,dither=.024,family=FONT}={}){
 const ramp=measureGlyphs(family).ramp,transfer=curves(exposure,black,gamma).ramp;
 const weight=sat(dither)*255,glyphs=new Array(256);
 for(let i=0;i<glyphs.length;i++)glyphs[i]=String.fromCharCode(ramp[i]);
 return (luma,noise=0)=>glyphs[quant(transfer[quant(luma*255+.5)]+noise*weight)];
}
// Optional: reusable Canvas 2D framebuffer for procedural scenes.
export function createLightField(columns,rows,samples=2){
 const canvas=document.createElement('canvas'),s=Math.min(4,Math.max(1,samples|0));
 canvas.width=Math.max(1,(columns|0)*s);canvas.height=Math.max(1,(rows|0)*s);
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return null;
 return {canvas,ctx,width:canvas.width,height:canvas.height,
  sample(){return {width:canvas.width,height:canvas.height,pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data}}};
}
function coordMap(length,src,scale){
 const dst=new Int32Array(length*2),q=src/length;
 for(let i=0;i<length;i++){
  dst[i*2]=Math.min(src-1,Math.floor((i+.25)*q))*scale;
  dst[i*2+1]=Math.min(src-1,Math.floor((i+.75)*q))*scale;
 }
 return dst;
}
/**
 * Map 1- or 4-channel 0..255 sRGB framebuffer pixels to Grid ink and tone.
 * Width and height can differ from Grid; 2×2 samples/cell resolves edges best.
 * For mode 'color' paint the result using Grid.paint('phosphor', background).
 * Transparent preserves previous art when the sample contains no glyph.
 * A stable revision permits caching; change it whenever framebuffer bytes do.
 * Does not clear Grid or draw to screen.
 */
export function paintLightField(g,{width,height,pixels,channels=4,x=0,y=0,columns=g.nx,rows=g.ny,
 mode='mono',exposure=1.38,black=.035,gamma=.82,detail=1,dither=.025,transparent=false,
 revision=null,edgeThreshold=42,family=FONT}={}){
 const W=width|0,H=height|0,C=columns|0,R=rows|0;
 if(W<=0||H<=0||C<=0||R<=0||![1,4].includes(channels)||!pixels?.length||pixels.length<W*H*channels)return {mapped:0,painted:0,cached:false};
 const color=mode==='color',widthGrid=g.nx,heightGrid=g.ny,i0=x|0,j0=y|0,ink=g.ink,tone=g.tone;
 const stable=revision!==null;
 const memo=cache.get(g),key=[W,H,C,R,channels,color,exposure,black,gamma,detail,dither,edgeThreshold,family].join(':');
 const prior=stable&&memo?.key===key&&memo.revision===revision?memo:null;
 const X=memo?.key===key?memo.X:coordMap(C,W,channels),Y=memo?.key===key?memo.Y:coordMap(R,H,W*channels);
 const iMin=Math.max(0,-i0),iMax=Math.min(C,widthGrid-i0),jMin=Math.max(0,-j0),jMax=Math.min(R,heightGrid-j0);
 if(iMin>=iMax||jMin>=jMax)return {mapped:0,painted:0,cached:Boolean(prior)};
 let painted=0;
 if(prior){
  for(let j=jMin;j<jMax;j++){
   const row=j*C,global=(j0+j)*widthGrid+i0;
   if(!transparent){
    ink.set(prior.glyphs.subarray(row+iMin,row+iMax),global+iMin);
    tone.set(prior.lighting.subarray(row+iMin,row+iMax),global+iMin);continue;
   }
   for(let i=iMin;i<iMax;i++){
    const code=prior.glyphs[row+i];
    if(code!==32){ink[global+i]=code;tone[global+i]=prior.lighting[row+i];painted++}
   }
  }
  return {mapped:(iMax-iMin)*(jMax-jMin),painted:transparent?painted:prior.painted,cached:true};
 }
 const glyphs=stable?new Uint8Array(C*R):null,lighting=stable?new Uint8Array(C*R):null;
 const LUT=measureGlyphs(family).ramp,CV=curves(exposure,black,gamma);
 const rgb=channels===4,usesEdge=detail>.60&&edgeThreshold<199,di=Math.max(0,Math.min(12,dither*255));
 const minEdge=Math.floor(255*CV.black)+13,maxEdge=166;
 const I0=stable?0:iMin,I1=stable?C:iMax,J0=stable?0:jMin,J1=stable?R:jMax;
 const lum=k=>rgb?(pixels[k]*54+pixels[k+1]*183+pixels[k+2]*19)*pixels[k+3]/65280:pixels[k];
 for(let j=J0;j<J1;j++){
  const rA=Y[j*2],rB=Y[j*2+1],offset=j*C,global=(j0+j)*widthGrid+i0;
  for(let i=I0;i<I1;i++){
   const cA=X[i*2],cB=X[i*2+1],A=rA+cA,B=rA+cB,C0=rB+cA,D=rB+cB;
   const a=lum(A),b=lum(B),c=lum(C0),d=lum(D),v=quant((a+b+c+d)*.25+.5);
   let code=32,light=0;
   if(v>=minEdge-8){
    // A tiny fixed dither scatters thresholds without temporal shimmer.
    // Avalanche both coordinates to avoid aligned diagonal strands.
    let n=Math.imul(i+39,0x45d9f3b)^Math.imul(j+61,0x27100001);
    n=Math.imul(n^(n>>>15),0x2c1b3c6d);n^=n>>>13;
    code=LUT[quant(CV.ramp[v]+((n&255)/255-.5)*di)];light=CV.mono[v];
    if(usesEdge&&code!==32&&v<maxEdge&&Math.min(a,b,c,d)<minEdge){
     const Gx=(b+d-a-c)*.5,Gy=(c+d-a-b)*.5,u=Math.abs(Gx),s=Math.abs(Gy);
     if(Math.max(u,s)>edgeThreshold&&u+s>v*.94){
      const kind=u>s*2.35?0:s>u*2.35?(Gy>0?1:2):Gx*Gy<0?4:3;
      code=edges.charCodeAt(kind);
     }
    }
    if(color){
     const group=rgb?rgbGroup(pixels[A]+pixels[B]+pixels[C0]+pixels[D],pixels[A+1]+pixels[B+1]+pixels[C0+1]+pixels[D+1],pixels[A+2]+pixels[B+2]+pixels[C0+2]+pixels[D+2]):7;
     light=group*phosphorSteps+CV.color[v];
    }
   }
   if(stable){glyphs[offset+i]=code;lighting[offset+i]=light}
   if(j>=jMin&&j<jMax&&i>=iMin&&i<iMax&&(!transparent||code!==32)){
    ink[global+i]=code;tone[global+i]=light;
   }
   if(code!==32)painted++;
  }
 }
 cache.set(g,{key,X,Y,revision,glyphs,lighting,painted});
 return {mapped:(iMax-iMin)*(jMax-jMin),painted,cached:false};
}

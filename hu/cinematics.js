// Crop each replica to its actual angular sector. The content inside each
// crop stays in full viewport coordinates, including the live reader offset.
function sectorBounds(points,w,h){
 let out=points;
 for(const [axis,edge,sign] of [[0,0,1],[0,w,-1],[1,0,1],[1,h,-1]]){
  const input=out;out=[];
  for(let i=0,j=input.length-1;i<input.length;j=i++){
   const a=input[j],b=input[i],da=sign*(a[axis]-edge),db=sign*(b[axis]-edge);
   if((da>=0)!==(db>=0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
   if(db>=0)out.push(b);
  }
 }
 const x=Math.max(0,Math.floor(Math.min(...out.map(p=>p[0])))-1);
 const y=Math.max(0,Math.floor(Math.min(...out.map(p=>p[1])))-1);
 const r=Math.min(w,Math.ceil(Math.max(...out.map(p=>p[0])))+1);
 const b=Math.min(h,Math.ceil(Math.max(...out.map(p=>p[1])))+1);
 return {x,y,width:r-x,height:b-y};
}
export function foldScene(app,viewport){
 const layer=document.createElement('div');layer.className='hu-exit-slices';
 layer.inert=true;layer.setAttribute('aria-hidden','true');
 const {width:w,height:h}=viewport.getBoundingClientRect(),cx=w*.50,cy=h*.50,R=Math.hypot(w,h)*1.3;
 const real=[...viewport.querySelectorAll('canvas')];
 const captured=real.map(source=>{
   const canvas=document.createElement('canvas'),d=Math.min(1,960/source.width,720/source.height);
   canvas.width=Math.max(1,Math.round(source.width*d));canvas.height=Math.max(1,Math.round(source.height*d));
   canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
   return canvas;
 });
 const scrolls=Array.from(viewport.querySelectorAll('.hu-reader'),r=>r.hidden?0:r.scrollTop);
 const values=Array.from(viewport.querySelectorAll('input'),f=>f.value);
 const pieces=[];
 for(let i=0;i<7;i++){
   const a=2*Math.PI*i/7,b=2*Math.PI*(i+1)/7,mid=(a+b)/2;
   const slice=document.createElement('div');slice.className='hu-exit-slice';
   const point=t=>[cx+Math.cos(t)*R,cy+Math.sin(t)*R];
   const polygon=[[cx,cy],point(a-.0012),point(mid),point(b+.0012)];
   const {x,y,width,height}=sectorBounds(polygon,w,h);
   Object.assign(slice.style,{left:x+'px',top:y+'px',right:'auto',bottom:'auto',width:width+'px',height:height+'px',
     transformOrigin:(cx-x)+'px '+(cy-y)+'px',
     clipPath:'polygon('+polygon.map(([u,v])=>(u-x)+'px '+(v-y)+'px').join(',')+')'});
   const copy=viewport.cloneNode(true);
   copy.inert=true;copy.removeAttribute('role');
   Object.assign(copy.style,{visibility:'visible',willChange:'auto',left:-x+'px',top:-y+'px',right:'auto',bottom:'auto',width:w+'px',height:h+'px'});
   for(const el of copy.querySelectorAll('[id]'))el.removeAttribute('id');
   Array.from(copy.querySelectorAll('input')).forEach((field,k)=>{field.value=values[k]||'';});
   Array.from(copy.querySelectorAll('canvas')).forEach((canvas,k)=>{
     const source=captured[k];if(!source)return;
     canvas.width=source.width;canvas.height=source.height;
     canvas.getContext('2d').drawImage(source,0,0);
   });
   slice.append(copy);layer.append(slice);
   pieces.push({slice,cos:Math.cos(mid),sin:Math.sin(mid),sp:i%2===0?1:-1});
 }
 app.append(layer);
 if(scrolls.some(Boolean))for(const p of pieces)Array.from(p.slice.querySelectorAll('.hu-reader')).forEach((r,j)=>{if(scrolls[j])r.scrollTop=scrolls[j];});
 return {
  layer,pieces,
  paint(u){
   layer.style.opacity=String(u>.91?Math.max(0,(1-u)/.09):1);
   const pull=u*u,wave=Math.sin(Math.PI*u);
   for(const p of pieces){
    const scale=Math.max(.002,1-u**(1.15+(p.sp>0?.23:0)));
    const dx=-p.cos*w*.19*pull+p.sin*w*.055*wave;
    const dy=-p.sin*h*.19*pull-p.cos*h*.072*wave;
    p.slice.style.transform='translate('+dx+'px,'+dy+'px) rotate('+(-152*pull-13*p.sp*u)+'deg) skewX('+p.sp*u*12+'deg) scale('+scale+','+Math.max(.002,scale*(1-.45*u))+')';
   }
  },
  dispose(){layer.remove();for(const c of layer.querySelectorAll('canvas')){c.width=1;c.height=1;}}
 };
}

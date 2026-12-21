// Lazy module loading preserves the A.5 room/galaxy as the startup surface.
const paths={about:'personal',experience:'personal',contributions:'publicwork',github:'publicwork',research:'archive',contact:'archive',notes:'archive'};
const modules={
  personal:()=>import('./worlds/personal.js'),
  publicwork:()=>import('./worlds/publicwork.js'),
  archive:()=>import('./worlds/archive.js'),
  projects:()=>import('./worlds/project-labs.js')
};
const requested=new Map(),styles=new Map();
const sheets={personal:'personal.css',publicwork:'publicwork.css',archive:'archive.css',projects:'project-labs.css'};
export function moduleFor(id){return paths[id]||null;}
function addCSS(id){
  if(styles.has(id))return;
  const link=document.createElement('link');
  link.rel='stylesheet';link.href=new URL('./worlds/'+sheets[id],import.meta.url).href;
  link.addEventListener('error',()=>{link.remove();},{once:true});
  styles.set(id,link);document.head.append(link);
}
export function loadModule(id){
  if(!modules[id])return Promise.reject(new Error('Unknown local world'));
  if(!requested.has(id)){
    addCSS(id);
    const p=modules[id]().catch(e=>{requested.delete(id);throw e});
    requested.set(id,p);
  }
  return requested.get(id);
}
export const tourSequence=[
  ['about','Look back at Earth and find Bengaluru.'],
  ['contributions','Inspect the public contribution record.'],
  ['projects','Explore the five projects and their benchmarks.'],
  ['experience','Trace a conceptual workflow through the factory.'],
  ['research','Visit the research observatory.'],
  ['contact','Find a direct way to get in touch.']
];
const labels={about:'About',contributions:'Open source',projects:'Projects',experience:'Experience',research:'Research',contact:'Contact',github:'GitHub',notes:'Notes'};
export function notebook(visited){
  const plot=Array.from({length:12},()=>Array(36).fill(' '));
  const at={about:[18,5],projects:[9,7],contributions:[4,4],experience:[26,2],research:[33,5],contact:[27,8],github:[10,2],notes:[12,10]};
  const names=Object.keys(at);
  const seg=(a,b)=>{
    const [x,y]=at[a],[u,v]=at[b],t=Math.max(Math.abs(x-u),Math.abs(y-v));
    for(let i=1;i<t;i++){
      const j=Math.round(x+(u-x)*i/t),k=Math.round(y+(v-y)*i/t);
      if(plot[k][j]===' ')plot[k][j]= i%3===0?'+':'.';
    }
  };
  for(const name of names){if(name!=='about'&&visited.has(name)&&visited.has('about'))seg('about',name);}
  for(const name of names){const [x,y]=at[name];plot[y][x]=visited.has(name)?name==='about'?'@':'*':name==='about'?'o':'.';}
  const list=names.filter(n=>visited.has(n)).map(n=>labels[n]);
  return {chart:plot.map(x=>x.join('').trimEnd()).join('\n'),status:list.length?'Marked in this tab: '+list.join(' · ')+'. Bright points are visited; faint dots are unvisited.':'Eight faint marks are waiting to be visited. The notebook draws in the routes as you explore.'};
}

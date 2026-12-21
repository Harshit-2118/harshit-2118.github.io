// Progressive enhancement only. Open in new tabs, refresh, and external links stay native.
(()=>{
const home=document.querySelector('[data-hu-home]');
if(!home)return;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let transition=null,layer=null;
addEventListener('pageshow',()=>{transition?.cancel();layer?.remove();transition=null;layer=null;});
home.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0||motion.matches||typeof document.body.animate!=='function')return;
 e.preventDefault();if(transition)return;
 const main=document.querySelector('main');
 if(!main)return location.assign(home.href);
 layer=document.createElement('div');
 Object.assign(layer.style,{background:'#fff',height:'2px',position:'fixed',top:'calc(50% - 1px)',left:'0',right:'0',pointerEvents:'none',zIndex:'3000',opacity:'0',boxShadow:'0 0 8px #fff'});
 document.body.append(layer);
 layer.animate([{opacity:0,transform:'scaleX(1)'},{opacity:0,offset:.28,transform:'scaleX(1)'},{opacity:1,offset:.40,transform:'scaleX(1)'},{opacity:1,offset:.82,transform:'scaleX(.012)'},{opacity:0,transform:'scaleX(0)'}],500);
 transition=main.animate([{transform:'scaleY(1)'},{transform:'scaleY(.005)',offset:.4,opacity:.75},{transform:'scale(.001)',opacity:0}],{duration:500,fill:'forwards'});
 const go=()=>{location.assign(home.href)};
 transition.finished.then(go,()=>{});
 addEventListener('keydown',function abort(ev){if(ev.key==='Escape'){removeEventListener('keydown',abort);transition?.finish()}});
});
})();

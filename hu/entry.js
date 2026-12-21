// Keep the classic default independent of the canvas engine and destination modules.
const query = new URLSearchParams(window.location.search);
const valid = /^(room|galaxy|about|projects|experience|contributions|research|github|notes|contact)$/;
const root = document.documentElement;
const explicit = query.has('hu');
const cinematic = query.get('view') !== 'plain' && (explicit
  ? valid.test(query.get('hu') || '')
  : !location.hash && root.dataset.huDefault !== 'classic');
function clearHold() {root.removeAttribute('data-hu-first-paint');}
function script(src, next) {
  const el = document.createElement('script');
  el.src = src;
  if (next) el.addEventListener('load',next,{once:true});
  document.head.append(el);
}
function classic(fallback = false) {
  clearHold();
  if (fallback) {
    const note = document.querySelector('#hu-load-note');
    note.hidden = false;
    note.textContent = 'Universe could not load. The portfolio and CV are available in Classic view.';
  }
  script('/space.js',()=>script('/hu/plain-terminal.js'));
  script('/activity.js');
}
if (cinematic) {
  import('./preview.js').catch(error => {
    console.warn('HU.EXE visual mode did not load. Showing the classic portfolio.',error);
    classic(true);
  });
} else {
  classic();
}

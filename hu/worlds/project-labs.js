// Browser-local exhibits. Published measurements are transcribed from the
// canonical portfolio articles; illustrative inputs never run a model.
const labs={
 'llm-budget-lab':{
  code:'ROUTING TOWER',title:'The fallback control room',
  view:`<p>Explore a recorded run, then use the training switch to see which branch a fictional query would take.</p>
  <div class="hu-lab-console"><label>Recorded comparison
  <select data-view><option value="lexical">Lexical subset: model comparison</option><option value="all">Across three sampling strategies</option><option value="cpu">Separate CPU comparison</option></select></label>
  <div data-result aria-live="polite" aria-atomic="true"></div></div>
  <div class="hu-lab-console"><label>Illustrative fallback threshold <input type="range" min="0" max="100" value="50" step="1" data-threshold></label>
  <output data-route aria-live="polite" aria-atomic="true"></output><p class="hu-lab-note">The demo holds a fictional query at 62% MiniLM confidence. The slider does not use the research threshold or recalculate accuracy.</p></div>`,
  mount(el,listen){
   const view=el.querySelector('[data-view]'),result=el.querySelector('[data-result]'),threshold=el.querySelector('[data-threshold]'),route=el.querySelector('[data-route]');
   const report={
    lexical:bars([['MiniLM',84.04,'84.04%'],['Qwen LoRA',70.88,'70.88%'],['Routed',84.24,'84.24%']],100)+'<p>Macro accuracy. Qwen received 7.21% of queries. This subset used 1,232 training examples. Across the study, all 2,246 exploratory queries came from training data; the official test set was held back.</p>',
    all:'<p><strong>+0.17 percentage points</strong> in macro accuracy, on average across three sampling strategies. MiniLM beat standalone Qwen LoRA in each comparison. This is distinct from the +0.20-point difference in the lexical subset.</p>',
    cpu:bars([['TF-IDF',.71,'0.71 ms'],['MiniLM',11.31,'11.31 ms']],12)+'<p>Median time per query for the classifiers alone. MiniLM gained 3.03 percentage points over TF-IDF. These timings do not measure Qwen or the full router.</p>'
   };
   const choose=()=>{result.innerHTML=report[view.value]};
   const branch=()=>{const n=Number(threshold.value);threshold.setAttribute('aria-valuetext',n+' percent');route.textContent=n+'% threshold · 62% confidence → '+(n>62?'send to Qwen fallback':'keep MiniLM prediction');};
   listen(view,'change',choose);listen(threshold,'input',branch);choose();branch();
  }
 },
 'reviewsense-imdb':{
  code:'SIGNAL ANALYZER',title:'What changes the signal?',
  view:`<p>Switch between two fictional reviews to see how word-level highlights can support or push against a label.</p>
  <div class="hu-lab-console"><label>Illustrative review
  <select data-view><option value="warm">The warm direction</option><option value="flat">The uneven direction</option></select></label>
  <div data-result aria-live="polite" aria-atomic="true"></div>
  <p class="hu-lab-note">These sample words and contributions are illustrative, not measured LIME output. No classifier runs here.</p></div>
  <p>Recorded IMDb accuracy: <strong>90.55%</strong> over 25,000 reviews, or <strong>90.51%</strong> over 24,877 after removing exact overlaps. Paraphrases were not removed by this filter.</p>`,
  mount(el,listen){
   const view=el.querySelector('[data-view]'),result=el.querySelector('[data-result]');
   const captures={
    warm:['Positive','The <mark>inventive</mark> story felt slow, but the ending was <mark>moving</mark>.',[['+ inventive',60],['+ moving',85],['− slow',36]]],
    flat:['Negative','An <mark>uneven</mark> pace made the film <mark>tedious</mark>, despite a charming lead.',[['− uneven',62],['− tedious',88],['+ charming',34]]]
   };
   const draw=()=>{
    const [label,review,signal]=captures[view.value];
    result.innerHTML='<p class="hu-lab-readout">Illustrative direction: <strong>'+label+'</strong></p><blockquote>'+review+'</blockquote>'
     +'<ul class="hu-lab-measures hu-lab-signal" aria-label="Illustrative word contributions">'+signal.map(([word,amp])=>
      '<li><span>'+word+'</span><i aria-hidden="true" style="--reading:'+amp+'%"></i></li>').join('')+'</ul>';
   };
   listen(view,'change',draw);draw();
  }
 },
 'ipo-analysis':{
  code:'MARKET OBSERVATORY',title:'Read the historical chart',
  view:`<p>Inspect the backtest from two angles: typical error and how often the model beat the baseline.</p>
  <div class="hu-lab-console"><label>Chart
  <select data-view><option value="accuracy">Mean absolute error</option><option value="wins">Listings with lower error</option></select></label>
  <div data-result aria-live="polite" aria-atomic="true"></div>
  <label>Backtest timeline <select data-year><option>2024</option><option>2025</option><option selected>2026</option></select></label>
  <p data-split aria-live="polite"></p></div>
  <p class="hu-lab-note">Retrospective listing-gain estimates, not a forecast of future performance or investment advice.</p>`,
  mount(el,listen){
   const view=el.querySelector('[data-view]'),result=el.querySelector('[data-result]'),year=el.querySelector('[data-year]'),split=el.querySelector('[data-split]');
   const splits={
    2024:'2024 · Train the model on 23 listings.',
    2025:'2025 · Calibrate intervals on 39 listings.',
    2026:'2026 · Hold back 98 listings for the final retrospective comparison.'
   };
   const draw=()=>{result.innerHTML=view.value==='accuracy'
     ?bars([['Median baseline',21.88,'21.88 pp'],['Ridge',15.62,'15.62 pp']],25)+'<p>Mean absolute error in percentage points (lower is better). Ridge lowered error by 6.26 points, a 28.6% relative reduction.</p>'
     :bars([['Ridge beat baseline',62,'62 / 98']],98)+'<p>Ridge made the closer estimate for 62 of the 98 held-out listings.</p>';};
   const time=()=>{split.textContent=splits[year.value]};
   listen(view,'change',draw);listen(year,'change',time);draw();time();
  }
 },
 'quasi-hex-project':{
  code:'GRID TRANSIT HUB',title:'Follow three fixes through the grid',
  view:`<p>A stationary phone can appear on both sides of a cell boundary. Compare the same three illustrative fixes under two grid choices.</p>
  <div class="hu-lab-console"><div class="hu-lab-grid-controls"><label>Illustrative grid
  <select data-view><option value="fine">Finer cells</option><option value="coarse">Coarser cells</option></select></label>
  <label>Walk through the fixes
  <select data-fix><option value="0">Fix 1</option><option value="1">Fix 2</option><option value="2">Fix 3</option></select></label></div>
  <pre data-grid aria-hidden="true"></pre><p data-result aria-live="polite" aria-atomic="true"></p>
  <p class="hu-lab-note">A and B are placeholder cells. In the actual project, a reversible three-word address identifies a cell, not the exact GPS point within it. This is not a real address encoder.</p></div>
  <p>Recorded walking dwell error on one route with two phones: <strong>39.05%</strong> for Quasi-Hex, <strong>55.03%</strong> for H3 r13, and <strong>20.71%</strong> for H3 r12. Lower is better, but cell sizes and boundaries differ.</p>`,
  mount(el,listen){
   const view=el.querySelector('[data-view]'),fix=el.querySelector('[data-fix]'),grid=el.querySelector('[data-grid]'),result=el.querySelector('[data-result]');
   const fine=[
    '      ____      ____\n  ___/    \\____/    \\___\n /       x     \\        \\\n \\    CELL A   / CELL B /\n  \\___    ____/    ____/\n      \\__/    \\____/',
    '      ____      ____\n  ___/    \\____/    \\___\n /             \\ x      \\\n \\    CELL A   / CELL B /\n  \\___    ____/    ____/\n      \\__/    \\____/',
    '      ____      ____\n  ___/    \\____/    \\___\n /             \\        \\\n \\    CELL A  x/ CELL B /\n  \\___    ____/    ____/\n      \\__/    \\____/'
   ];
   const coarse=[
    '       ______________\n   ___/              \\___\n  /         x            \\\n  \\       CELL A         /\n   \\___              ___/\n       \\____________/',
    '       ______________\n   ___/              \\___\n  /              x       \\\n  \\       CELL A         /\n   \\___              ___/\n       \\____________/',
    '       ______________\n   ___/              \\___\n  /                      \\\n  \\       CELL A  x      /\n   \\___              ___/\n       \\____________/'
   ];
   const draw=()=>{
    const i=Number(fix.value),isFine=view.value==='fine';
    const annotation=isFine?['Start in cell A.','The apparent crossing into cell B interrupts the stay in A.','The fix returns to cell A, creating a second visit.'][i]
     :['Start in cell A.','The point moves, but stays in cell A.','All three fixes are in cell A, so they form one visit.'][i];
    grid.textContent=(isFine?fine:coarse)[i];result.textContent='Fix '+(i+1)+' of 3. '+annotation;
   };
   listen(view,'change',draw);listen(fix,'change',draw);draw();
  }
 },
 'quantum-safe':{
  code:'INVENTORY ARCHIVE',title:'Read-only inspection exhibit',
  view:`<p>A fixed snapshot of the project’s published development check. No inputs, live analysis, or executable scanner.</p>
  <div class="hu-lab-console"><ol class="hu-lab-pipeline" aria-label="Documented workflow"><li>Source files</li><li>Parse syntax</li><li>Trace calls</li><li>Inventory report</li></ol>
  ${bars([['Earlier scanner',12,'12 / 14'],['Updated scanner',14,'14 / 14']],14)}
  <p>The figures count labeled operations across five pinned development examples. Following arguments through JavaScript helpers accounted for the two additional detections.</p></div>
  <p class="hu-lab-note">Python, JavaScript and TypeScript inventory without executing the source. This check does not establish coverage on unfamiliar codebases. A missing entry does not establish absence.</p>`
 }
};
function bars(rows,limit){
 return '<ul class="hu-lab-measures">'+rows.map(([name,value,display])=>
  '<li><span>'+name+'</span><i aria-hidden="true" style="--reading:'+(100*value/limit)+'%"></i><b>'+display+'</b></li>').join('')+'</ul>';
}
export function enhanceProject({id,stage,signal,motion}){
 const lab=labs[id];if(!lab||!stage||signal?.aborted)return;
 const section=stage.ownerDocument.createElement('section');
 section.className='hu-project-lab';
 section.setAttribute('aria-labelledby','hu-project-lab-title');
 if(motion?.()===false)section.setAttribute('data-lab-still','');
 section.innerHTML='<p class="hu-lab-kicker">'+lab.code+'</p><h3 id="hu-project-lab-title">'+lab.title+'</h3>'+lab.view;
 stage.replaceChildren(section);
 lab.mount?.(section,(target,event,handler)=>target.addEventListener(event,handler,{signal}));
}

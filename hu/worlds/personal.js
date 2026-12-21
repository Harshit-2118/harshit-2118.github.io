import {clamp, ellipse, hash} from '../art.js';
import {plate,folio} from './interior.js';

const D = Math.PI / 180;
const named = (tag, text = '', className = '') => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
};
const textButton = (label, todo, signal) => {
  const button = named('button', label);
  button.type = 'button';
  button.addEventListener('click', event => { event.stopPropagation(); todo(); }, {signal});
  return button;
};
function shell(ctx, category, title, intro, alt) {
  const panel = named('div', '', 'hu-world-copy hu-personal-copy hu-interior hu-ip-'+ctx.id);
  const navCode = named('p', category, 'hu-world-kicker hu-personal-kicker');
  const h = named('h2', title);
  const description = named('p', intro);
  const equivalent = named('p', alt, 'hu-personal-sr');
  plate(panel,'title').append(navCode,h,description,equivalent);
  ctx.stage.append(panel);
  return panel;
}
function line(x, y, u, v, ch, tone, g) { g.lineTo(x, y, u, v, ch, tone); }
function wrap(n) { return ((n + 180) % 360 + 360) % 360 - 180; }
function near(n, interval, limit) {
  return Math.abs(n - Math.round(n / interval) * interval) < limit;
}
function viewShape(g,kind='earth') {
  const mobile = g.w <= 760 || g.h <= 540, nx=g.nx, ny=g.ny;
  const factory=kind==='factory';
  if(g.w>g.h&&g.h<=500){
    return {mobile:true,horizon:true,x:Math.round(nx*.234),y:Math.round(ny*(factory?.625:.58)),
      top:Math.round(ny*.266),bottom:Math.round(ny*.946),edge:Math.floor(nx*.468)};
  }
  const top=Math.round(ny*(mobile?.145:factory?.318:.13));
  const bottom=Math.round(ny*(mobile?(factory?.438:.50):factory?.791:.91));
  const x=Math.round(nx*(mobile?.52:factory?.51:.733));
  const y=Math.round(ny*(mobile?(factory?.33:.326):factory?.538:.527));
  return {mobile,x,y,top,bottom,edge:Math.floor(nx*(factory?.97:.995))};
}


const landforms = [
  // Deliberately simplified, closed coastline silhouettes in longitude/latitude.
  [[-168,65],[-151,59],[-137,57],[-126,50],[-123,42],[-117,32],[-105,24],[-97,22],[-90,19],[-84,22],[-78,32],[-73,41],[-61,47],[-55,53],[-63,61],[-74,62],[-71,70],[-98,73],[-126,71],[-145,70],[-163,72]],
  [[-90,21],[-86,15],[-82,9],[-77,8],[-76,10],[-84,14]],
  [[-81,11],[-72,12],[-62,9],[-56,5],[-48,0],[-36,-7],[-40,-19],[-50,-29],[-58,-38],[-67,-55],[-74,-49],[-73,-35],[-70,-26],[-75,-14],[-80,-5]],
  [[-54,58],[-45,60],[-32,67],[-22,75],[-25,82],[-42,84],[-63,80],[-71,75],[-66,66]],
  [[-10,36],[-16,29],[-17,15],[-12,8],[0,4],[8,4],[12,-5],[12,-15],[17,-23],[18,-32],[27,-35],[34,-27],[39,-17],[40,-7],[50,10],[42,12],[33,23],[32,30],[22,33],[15,32],[11,37],[2,37]],
  [[-9,36],[3,43],[-5,44],[-7,48],[4,52],[10,54],[12,58],[5,59],[6,65],[15,69],[26,71],[33,68],[42,69],[60,70],[74,73],[93,77],[105,74],[123,73],[143,72],[157,69],[178,66],[169,60],[155,62],[153,55],[144,48],[137,44],[127,42],[121,31],[117,23],[109,17],[105,8],[101,2],[99,13],[94,17],[88,22],[84,21],[80,9],[76,8],[73,17],[68,22],[62,25],[57,25],[53,17],[45,12],[42,16],[37,28],[33,32],[33,36],[27,40],[22,36],[19,39],[13,41],[15,44],[7,44],[3,39],[-8,36]],
  [[-10,50],[-5,50],[1,53],[-3,59],[-7,57]], [[-23,64],[-13,64],[-14,67],[-24,66]],
  [[129,33],[133,35],[140,40],[142,45],[145,44],[140,36],[132,32]],
  [[112,-23],[115,-16],[127,-14],[133,-12],[137,-17],[142,-10],[148,-18],[153,-26],[150,-36],[144,-39],[135,-35],[130,-32],[124,-33],[116,-34]],
  [[129,-1],[138,-2],[150,-5],[152,-10],[145,-8],[136,-5]], [[96,5],[104,0],[106,-8],[114,-8],[118,-9],[111,-5],[103,-6],[97,0]],
  [[109,0],[115,-4],[119,-2],[118,3],[116,7],[111,3]], [[46,-12],[50,-14],[47,-24],[43,-26],[43,-20]],
  [[165,-47],[168,-43],[174,-40],[174,-36],[178,-38],[175,-42],[170,-46]]
].map(points => ({points, left:Math.min(...points.map(it=>it[0])), right:Math.max(...points.map(it=>it[0])), bottom:Math.min(...points.map(it=>it[1])), top:Math.max(...points.map(it=>it[1]))}));
function isLand(lon, lat) {
  if (lat < -72 + 4 * Math.sin(lon * .11) + 2 * Math.cos(lon * .32)) return true;
  for (const {points,left,right,bottom,top} of landforms) {
    if (lon < left || lon > right || lat < bottom || lat > top) continue;
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j];
      if ((ay > lat) !== (by > lat) && lon < (bx - ax) * (lat - ay) / (by - ay) + ax) inside = !inside;
    }
    if (inside) return true;
  }
  return false;
}
// The halo texture alone tolerates one-degree coastline samples. Memoize
// those neighbour queries; keep the original continuous coastline for the globe.
const shorelineMemo=new Uint8Array(360*181);
function coastSample(lon,lat){
  const a=Math.round(wrap(lon)+180)%360,b=Math.round(clamp(lat,-90,90))+90,i=b*360+a;
  return (shorelineMemo[i]||(shorelineMemo[i]=isLand(a-180,b-90)?2:1))===2;
}
const stationCity = {lat: 12.97, lon: 77.59};
function drawObservatory(g, t, lon, lat, still, guides) {
  const {mobile, horizon, x, y, edge, top, bottom} = viewShape(g);
  const ratio=g.step/g.line;
  const rx=Math.max(9,Math.min((horizon?.211:mobile?.465:.356)*g.nx,(horizon?.297:mobile?.174:.396)*g.ny/ratio));
  const ry=rx*ratio;
  const left=mobile?1:Math.round(g.nx*.36);
  g.clear();
  for(let row=top;row<bottom;row++)for(let col=mobile?1:Math.round(g.nx*.06);col<=edge;col++){
    const n=hash(col,row,917);
    if(n>(col<left?.993:.984))g.put(col,row,n>.999?'+':'.',Math.round(6+n*4+(still?2:3+Math.sin(t*.73+n*21)*2)));
  }
  if(guides){
    for(const ro of [1.055,1.22]) ellipse(g,x,y,rx*ro,ry*ro,(a,b,u,v,d)=>{
      if(d>.965&&b>top+1&&b<bottom&&a>left&&a<edge&&hash(a,b,37)>.50)g.put(a,b,ro===1.055?'.':':',ro===1.055?11:7);
    });
  }
  // A narrow trace of forward-scattered light; no flat outline on the night side.
  ellipse(g,x,y,rx*1.035,ry*1.035,(a,b,u,v,d)=>{
    if(d<.939||a<=left||a>=edge||b<=top||b>=bottom)return;
    const light=-u*.76-v*.43;
    if(light>.16&&hash(a,b,201)>.20)g.put(a,b,light>.64?"'":'.',Math.round(4+light*14));
  });
  const sinLat = Math.sin(lat * D), cosLat = Math.cos(lat * D);
  ellipse(g, x, y, rx, ry, (a,b,u,v,d) => {
    if (b <= top || b >= bottom || a <= left || a >= edge) return;
    const z = Math.sqrt(1 - d);
    const worldLat = Math.asin(clamp(-v * cosLat + z * sinLat, -1, 1)) / D;
    const worldLon = wrap(lon + Math.atan2(u, z * cosLat + v * sinLat) / D);
    const land = isLand(worldLon, worldLat);
    const direction=clamp(z*.49-u*.76-v*.43,-1,1),sun=Math.max(0,direction),night=Math.max(0,-direction);
    const noise=hash(a,b,78);
    const grid=guides&&(near(worldLon,30,1.14+(1-z)*1.5)||near(worldLat,15,1.15));
    const f=worldLon*D+(still?.18:t*.055),p=worldLat*D;
    const cloud=Math.sin(f*8+Math.sin(p*10)+p*4)*.45+Math.cos(f*13-p*17)*.27+Math.sin(p*22+Math.cos(f*4)*4)*.28;
    const ridges=.5+.5*Math.sin(19*f+Math.sin(19*p)*2.2+Math.sin(33*p+11*f)*1.1);
    const coast=land && (!coastSample(worldLon+3.4,worldLat)||!coastSample(worldLon,worldLat+2.6));
    const shelf=!land && (noise>.24&&coastSample(worldLon+3.4,worldLat));
    const detail=land?.25+ridges*.20+(coast?.09:0):.091+(shelf?.085:0)+(noise-.5)*.055;
    let luminance=.025+(detail+Math.max(0,cloud-.35)*.84)*sun**.66+sun*.25-night*.053;
    if(land&&sun<.12&&night<.9&&noise>.986)luminance=.43+noise*.25;
    if(!land&&cloud<.35&&sun>.6)luminance+=sun**4*.15;
    if(grid)luminance+=sun*.12+.047;
    if(d>.92&&!grid)luminance+=sun*.21*(1-z);
    const symbols=' .,:;-+~=ivxno*%#@';
    let glyph=symbols[clamp(Math.floor(luminance*symbols.length+noise*.38),0,symbols.length-1)],tone=clamp(Math.round(3+luminance*35),2,31);
    if(cloud>.53&&luminance>.35&&noise>.4)glyph=cloud>.68?'=':'~';
    if(d>.965&&sun>.24){glyph=Math.abs(u)>.77?'/':v<0?'-':'_';tone=clamp(Math.round(15+sun*14),15,31);}

    g.put(a,b,glyph, Math.round(tone));
  });
  const mlat = stationCity.lat * D, delta = (stationCity.lon - lon) * D;
  const along = Math.cos(mlat) * Math.cos(delta);
  const east = Math.cos(mlat) * Math.sin(delta), north = Math.sin(mlat) * cosLat - along * sinLat;
  if (Math.sin(mlat) * sinLat + along * cosLat > 0) {
    const mx = Math.round(x + east * rx), my = Math.round(y - north * ry);
    const label = 'BENGALURU';
    g.put(mx, my, '@', 31);
    g.put(mx - 1, my, '[', 30);
    g.put(mx + 1, my, ']', 30);
    const end=mx<x?Math.max(left+3,x-rx*.82):Math.min(edge-label.length-2,x+rx*.68);
    const fy=clamp(my-3,top+2,bottom-2);
    line(mx,my-1,end+(mx<x?label.length:0),fy,'.',22,g);g.str(end,fy,label,31);
  }
  if(!mobile){
    // The foreground tube has two faces, a lens collar, and a grounded tripod.
    const ix=Math.round(g.nx*.51),iy=Math.round(g.ny*.84),lens=ix+13;
    g.lineTo(ix-7,iy+6,ix+2,iy-1,'/',18);
    g.lineTo(ix+8,iy+5,ix+2,iy-1,'\\',18);
    g.lineTo(ix+2,iy-1,ix+2,iy+7,'|',13);
    g.lineTo(ix-6,iy+7,ix+9,iy+7,'.',8);
    g.lineTo(ix-2,iy-4,lens,iy-10,'=',24);
    g.lineTo(ix-1,iy-2,lens+1,iy-8,'_',19);
    g.lineTo(ix-1,iy-3,lens,iy-9,':',14);
    g.put(ix+1,iy-2,'O',26);
    g.str(lens-1,iy-9,'[O]',29);
   }

  g.paint('mono', '#040404');
}
function mountAbout(ctx) {
  const panel = shell(ctx, 'SATURN / OBSERVATORY', 'Looking home', 'An orbital view of Bengaluru, where I study and build tools for language model evaluation.', 'An ASCII globe shows continents and cloud bands. The telescope initially sights Bengaluru, India, at approximately 12.97 degrees north and 77.59 degrees east. Use the labelled controls to change the view.');
  const coordinates = named('div', '', 'hu-personal-status');
  const location = named('span', 'BENGALURU, INDIA');
  const loc = named('span', '12.97° N · 77.59° E');
  const clock = named('time');
  const aim = named('span');
  coordinates.append(location, loc, clock, aim);
  function clockTick() {
    const now = new Date();
    const current = clockFormat.format(now) + ' IST';
    if (clock.textContent !== current) {
      clock.textContent = current;
      clock.dateTime = now.toISOString();
    }
  }
  const clockFormat = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false});
  clockTick();
  const ticker = window.setInterval(clockTick, 15000);
  ctx.signal.addEventListener('abort', () => window.clearInterval(ticker), {once:true});
  let lon = stationCity.lon, lat = stationCity.lat, offset = 0, rotating = ctx.motion(), guides = true, lastAim = '';
  const controls = named('div', '', 'hu-personal-controls');
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Telescope controls');
  const dir = (n, positive, negative) => Math.abs(n).toFixed(0) + '° ' + (n >= 0 ? positive : negative);
  function updateAim() {
    const value = 'VIEW ' + dir(lat,'N','S') + ' / ' + dir(wrap(lon + offset),'E','W');
    if (value !== lastAim) { aim.textContent = value; lastAim = value; }
  }
  function setAzimuth(add, tilt = 0) {
    lon = wrap(lon + offset + add);
    offset = 0;
    lat = clamp(lat + tilt, -80, 80);
    updateAim();
    ctx.refresh();
  }
  const rotate = textButton('Auto-rotate', () => {
    if (!ctx.motion()) {
      rotating = false;
      rotate.setAttribute('aria-pressed','false');
      ctx.announce('Automatic rotation is off while motion is reduced or paused. The four direction controls still work.');
      return;
    }
    rotating = !rotating;
    rotate.setAttribute('aria-pressed', String(rotating));
    ctx.announce(rotating ? 'Automatic longitude rotation enabled.' : 'Automatic longitude rotation paused.');
    ctx.refresh();
  }, ctx.signal);
  rotate.setAttribute('aria-pressed', String(rotating));
  const gridControl = textButton('Coordinate grid', () => {
    guides = !guides;
    gridControl.setAttribute('aria-pressed',String(guides));
    ctx.refresh();
  },ctx.signal);
  gridControl.setAttribute('aria-pressed','true');
  controls.append(
    textButton('West', () => setAzimuth(-20), ctx.signal),
    textButton('East', () => setAzimuth(20), ctx.signal),
    textButton('North', () => setAzimuth(0,15), ctx.signal),
    textButton('South', () => setAzimuth(0,-15), ctx.signal),
    textButton('Center Bengaluru', () => { lon= stationCity.lon; lat= stationCity.lat; offset = 0; rotating = false; rotate.setAttribute('aria-pressed','false'); updateAim(); ctx.announce('Telescope centered on Bengaluru. Automatic rotation paused.'); ctx.refresh(); }, ctx.signal),
    rotate, gridControl
  );
  updateAim();
  const facts = named('div', '', 'hu-personal-read');
  facts.append(
    named('h3','Harshit Upadhyay'),
    named('p','AI and machine learning developer studying computer science and engineering at CHRIST (Deemed to be University), Bengaluru, graduating in 2028.'),
    named('h3','How I work'),
    named('p','When data is messy or compute is limited, I compare language models with simpler baselines, build tools that explain predictions, and turn bugs in Python libraries into regression tests.'),
    named('h3','Current interests'),
    named('p','Model evaluation under compute limits, interpretable machine learning, and intrusion detection in encrypted cloud traffic.'),
  );
  const actions = named('div','','hu-personal-controls hu-world-actions');
  actions.append(
    textButton('Research Archive', () => ctx.navigate({view:'world',world:'research'}), ctx.signal),
    textButton('Open Source', () => ctx.navigate({view:'world',world:'contributions'}), ctx.signal)
  );
  const caption=plate(panel,'caption');
  caption.append(coordinates);
  const telescope=folio(caption,'Adjust the observatory');
  telescope.paper.append(controls);
  const biography=folio(caption,'About Harshit');
  biography.paper.append(facts,actions);
  telescope.details.addEventListener('toggle',()=>{if(telescope.details.open)biography.details.open=false;},{signal:ctx.signal});
  biography.details.addEventListener('toggle',()=>{if(biography.details.open)telescope.details.open=false;},{signal:ctx.signal});
  return {
    draw(g,{time,still,dt}) {
      if (!still && rotating) {
        offset = wrap(offset + clamp(dt || 0,0,.1) * 6);
        if (Math.floor(time * 2) % 2 === 0) updateAim();
      }
      drawObservatory(g, time, wrap(lon + offset), lat, still, guides);
    },
    dispose() { window.clearInterval(ticker); }
  };
}

const stations = [
  {
    key:'api', short:'API', label:'API processing',
    detail:'I connected three systems through REST APIs. Client onboarding went from four weeks to under two.',
    why:'In this illustration, a packet represents an input crossing a system boundary.'
  },{
    key:'detect', short:'SCAN', label:'Error detection',
    detail:'I built an n8n workflow that used GPT-4o, Claude and Gemini to flag problems in workflow logs.',
    why:'A flag is a candidate finding, not proof of a problem.'
  },{
    key:'validate', short:'CHECK', label:'Validation',
    detail:'I checked alerts against execution records and removed duplicates before filing Jira issues.',
    why:'Check the evidence and collapse duplicate reports before creating work for someone.'
  },{
    key:'execute', short:'RUN', label:'Automated execution',
    detail:'I automated stale ticket closure and kept an audit trail, saving managers about three hours a week.',
    why:'The action and its recorded outcome are separate steps in this illustration.'
  },{
    key:'output', short:'OUT', label:'Output',
    detail:'The workflow log review went from 2–3 hours a week to 15 minutes.',
    why:'After validation, the result is ready for a person to act on.'
  }
];
function machine(g, size, x, y, i, lit, pulse, depthTone=0) {
  const tone = (lit ? 31 : 19)-depthTone;
  const body = tone - 5, dark = lit ? 17 : 6, z = Math.max(3, Math.min(size, 9));
  const h = [6,8,8,9,6][i], a = x - z;
  const y0 = y - h, b = x + z, z2 = Math.max(3, z - 2);
  const depth=Math.floor(z*.6)+2,shade=lit?17:10;
  g.rect(a,y0,b,y-2,(u,v)=>{
    if(u===a||u===b||v===y0||v===y-2)return;
    const n=hash(u-x,v-y0,i+44);
    const surface=lit?Math.max(10,27-(u-a)*.35-(v-y0)*.46):13-depthTone*.70-(u-a)*.16;
    const bevelLight=(v===y0+1?3:0)+(u===a+1?2:0);
    const faceShadow=i===2&&v>=y0+2&&v<=y-4&&u<x-2?3:i===1&&u>=x-2&&u<=x+2?4:0;
    const material='.,:;~+=*#';
    g.put(u,v,material[clamp(Math.floor(n*3.5+(surface+bevelLight-faceShadow)*.16),0,8)],clamp(Math.round(surface+i%2+bevelLight-faceShadow),3,31));
  });
  for(let d=1;d<=depth;d++){
    line(a+d,y0-d*.52,b+d,y0-d*.52,d%2?'_':'=',shade,g);
    line(b+d,y0-d*.52,b+d,y-2-d*.52,d%2?'|':':',Math.max(4,shade-d),g);
  }
  // Fasteners and the shadow seam read as mass, even with the machine idle.
  if(z>=5){
    for(let q=1;q<=depth-1;q++){
      g.put(b+q,y-4-q*.52,q%2?':':'|',Math.max(7,shade-q));
      if(q===2||q===depth-1)g.put(b+q,y-2-q*.52,'o',lit?23:14);
    }
    g.lineTo(a+1,y-1,b-1,y-1,':',lit?19:10);
    g.put(a+1,y0+1,'o',lit?23:14);g.put(b-1,y0+1,'o',lit?21:11);
  }
  const edge = lit ? '=' : '-';
  line(a,y0,b,y0,edge,body,g);
  line(a,y0,a,y-2,'|',body,g);
  line(b,y0,b,y-2,'|',body,g);
  line(a,y-2,b,y-2,'_',tone,g);
  line(a,y0,a+3,y0-2,'/',dark,g);
  line(b,y0,b+3,y0-2,'/',body,g);
  line(a+3,y0-2,b+3,y0-2,'_',body,g);
  line(b+3,y0-2,b+3,y-4,'|',dark,g);
  line(b,y-2,b+3,y-4,'/',body,g);
  g.put(a,y0,'+',tone);
  g.put(b,y0,'+',tone);
  if (i === 0) {
    for (let d = 1; d <= Math.min(3,z-1); d++) g.str(x - z2,y0+d,'[::]',d === pulse ? tone : body);
    if (z >= 5) g.str(x + 2,y0+2,'o-o',tone);
  } else if (i === 1) {
    line(a+1,y-3,b-1,y-3,'_',dark,g);
    line(x-2,y-4,x-2,y0+2,'|',body,g);
    line(x+2,y-4,x+2,y0+2,'|',body,g);
    g.str(x-2,y0+1,'[===]',tone);
    g.str(x-1,y-3,pulse % 2 ? '/!\\' : '.!.',tone);
  } else if (i === 2) {
    for (let d = 0; d <= 2; d++) g.str(x-2,y0+1+d,d === pulse % 3 ? '[+]' : '[.]',d === pulse % 3 ? tone : body);
    g.str(a+1,y-3,'-v-',tone);
  } else if (i === 3) {
    g.str(x-2,y0+1,'(o)',tone);
    line(x-1,y0+3,x+2,y0+4,'\\',body,g);
    line(x+2,y0+4,x,y-4,'/',tone,g);
    g.put(x,y-3,'V',tone);
  } else {
    for (let d = 1; d <= 3; d++) {
      g.str(x-2,y0+d,d <= pulse ? '|=|' : '|-|',d <= pulse ? tone : body);
    }
  }
}
function drawFactory(g, phase, position, selected, running) {
  const {mobile, x, y, edge, top, bottom} = viewShape(g,'factory');
  const left = mobile ? 2 : Math.round(g.nx * .026);
  const belt = clamp(Math.round(y + g.ny * (mobile ? .022 : .032)),top + 13,bottom - 4);
  const start = left + 3, end = edge - 4;
  const space = (end - start) / 5;
  const offsets=mobile?[.12,.306,.50,.696,.889]:[.157,.347,.532,.703,.864];
  const centers=offsets.map(f=>start+(end-start)*f);
  const size = Math.max(2, Math.floor(space * .39));
  g.clear();
  for (let row = top+2; row < bottom; row++) for (let col = left+1; col < edge; col++) {
    if (row > belt + 3) {
      const slant = (col - x) / (row - belt + 3);
      if (near(slant, 1.8, .071) || near(row, 3, .1)) g.put(col,row,'.',row % 3 === 0 ? 8 : 6);
    } else if (hash(col,row,36) > .955) g.put(col,row,'.',6);
  }
  // Upper pipes and perspective beams recede into the workshop, not a screen frame.
  if(!mobile){
    // A heavy gantry bridges the lit first machine and gives the line a foreground scale.
    const gx=left+(edge-left)*.057,gy=top+(belt-top)*.11,gw=(edge-left)*.26;
    const girder=gyro=>gy+(gyro-gx)*.055;
    for(let s=0;s<7;s++){
      line(gx+s,gy+s*.41,gx+gw+s,girder(gx+gw)+s*.41,s%2?'=':'_',s<4?15+s*2:11,g);
      line(gx+s,gy+s*.41,gx+s*.62,belt+2,'|',12+s,g);
    }
    for(let i=1;i<8;i++){
      const xx=gx+gw*(i/9);line(xx,girder(xx)+5,xx-4,girder(xx)+9,'/',14,g);
      if(i%2===0){g.str(xx-2,girder(xx)+5,'[=]',24);g.put(xx,girder(xx)+6,'*',28);}
    }
  }
  for(let i=0;i<4;i++){
    const by=top+i*2;
    line(left+i*3,by+2,edge-i*4,by,i%2?'=':'-',7+i*2,g);
    for(let k=left+3+i;k<edge-3;k+=Math.max(6,Math.round(space*.7))){
      line(k,by,k-3,Math.min(by+4,belt-10),'/',8+i,g);
      if(i===3&&k%2===0){g.put(k,by+2,'+',19);g.put(k,by+3,'.',12);}
    }
  }
  for(let q=0;q<4;q++){
    const shelf=belt+2+q;
    line(left+1+q,shelf,edge-3-q,shelf,q===0?'=':q===3?'_':':',q===0?24:9+q,g);
  }
  line(left + 2,belt-2,edge-2,belt-2,'_',23,g);
  line(left + 2,belt+1,edge-2,belt+1,'=',17,g);
  for (let k = left+3; k < edge-2; k++) {
    const tooth = Math.floor(k - phase * space);
    g.put(k,belt,tooth % 3 === 0 ? 'o' : '-',tooth % 3 === 0 ? 16 : 11);
  }
  stations.forEach((station,i) => {
    const mx=Math.round(centers[i]), fall=mobile?i*.27:i*.81, floor=belt-(mobile?0:Math.floor(i*.77));
    machine(g,Math.floor(size*(mobile?1.0:1.19-i*.095)),mx,floor-2,i,i===selected,Math.floor(phase*4)%4,Math.round(fall));
    const footer=(i+1)+'/'+station.short;
    g.str(mx-(footer.length-1)/2,floor+3,footer,i===selected?31:15);
    if(floor+4<bottom)g.put(mx,floor+4,i===selected?'^':'.',i===selected?26:8);
    if(!mobile){
      // Anchored service feet and small reflections directly under the conveyor.
      for(const s of [-1,1]){
        const sx=mx+s*size*.62;
        g.lineTo(sx,belt+5,sx+s*2,belt+7,s<0?'/':'\\',i===selected?18:10);
        g.put(sx+s*2,belt+7,'=',i===selected?23:13);
      }
    }
  });
  const from=centers[position]-space*.40,to=position+1<centers.length?centers[position+1]-space*.40:end;
  const packet=Math.round(Math.min(end-2,from+(to-from)*phase));
  g.str(packet-1,belt-1,'[>]',31);
  if(packet-7>=start)g.put(packet-7,belt-1,'.',20);
  // Near edge has a real faceted beam and bounded roller highlights.
  if(!mobile){
    const bottomRail=belt+7;
    for(let off=0;off<3;off++)line(left,bottomRail+off,edge,bottomRail+off*.42,off===0?'_':off===1?'=':':',off===1?20:12,g);
    for(let n=0;n<14;n++){
      const xx=left+(edge-left)*(n/15);
      line(xx,bottomRail+1,xx-2,bottomRail+4,'/',n%3===0?18:9,g);
    }
  }

  g.paint('mono','#040404');
}
function mountExperience(ctx) {
  const panel = shell(ctx, 'SUN / FACTORY', 'Automation Factory', 'Digital Automation Intern · Increff · Bengaluru, April–June 2025.', 'A conceptual assembly line moves a data packet through API processing, error detection, validation, automated execution, and output. All five stations can be selected by labelled buttons.');
  const caution=named('p','Conceptual illustration, not a diagram of Increff’s systems.', 'hu-personal-caution');
  const movie = named('div', '', 'hu-personal-controls');
  movie.setAttribute('role','group');
  movie.setAttribute('aria-label','Factory demonstration playback');
  const status = named('p', '', 'hu-personal-status hu-personal-cue');
  const choices = named('div', '', 'hu-personal-controls hu-personal-stations');
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','Select a station on the assembly line');
  const card = named('div', '', 'hu-personal-read hu-personal-station');
  const title = named('h3'), detail = named('p'), rationale = named('p','', 'hu-personal-caution');
  card.append(title,detail,rationale);
  const rail=plate(panel,'rail');
  rail.append(choices,movie,status,card,caution);
  let position = 0, phase = 0, selected = 0, running = false, track = true;
  const pickers = stations.map(({label},i) => textButton((i+1) + ' / ' + label,() => { track = false; select(i,true); },ctx.signal));
  choices.append(...pickers);
  const start = textButton('Start', () => {
    running = true;
    updateStatus();
    ctx.announce('Factory demonstration running.');
    ctx.refresh();
  }, ctx.signal);
  const pause = textButton('Pause', () => {
    running = false;
    updateStatus();
    ctx.announce('Factory demonstration paused.');
    ctx.refresh();
  }, ctx.signal);
  const step = textButton('Step', () => {
    running = false; track = true; phase = 0;
    advance(true);
    ctx.refresh();
  }, ctx.signal);
  const follow = textButton('Follow packet', () => {
    track = true;
    select(position,true);
    ctx.refresh();
  },ctx.signal);
  movie.append(start, pause, step, follow);
  function select(i, say) {
    selected = i;
    title.textContent = stations[i].label;
    detail.textContent = stations[i].detail;
    rationale.textContent = stations[i].why;
    pickers.forEach((button, index) => button.setAttribute('aria-pressed',String(index === i)));
    follow.setAttribute('aria-pressed',String(track));
    if (say) ctx.announce('Station ' + (i+1) + ': ' + stations[i].label + '.');
    if (say) ctx.refresh();
  }
  function updateStatus() {
    const value = (running ? 'RUNNING' : 'PAUSED') + ' · PACKET AT ' + (position+1) + '/5 · ' + stations[position].label.toUpperCase();
    if (status.textContent !== value) status.textContent = value;
    // Keep controls focusable across a state change.
    start.setAttribute('aria-pressed',String(running));
    pause.setAttribute('aria-pressed',String(!running));
  }
  function advance(say) {
    position = (position + 1) % stations.length;
    updateStatus();
    if (track) select(position,say);
  }
  let reducedTimer = null;
  function tickReduced() {
    if (ctx.signal.aborted) return;
    if (running && !ctx.motion()) {
      advance(false);
      ctx.refresh();
    }
  }
  const cleanup = () => {
    window.clearInterval(reducedTimer);
  };
  // Discrete station progression when reduced motion is requested.
  reducedTimer = window.setInterval(tickReduced, 1500);
  ctx.signal.addEventListener('abort',cleanup,{once:true});
  select(0,false);
  updateStatus();
  return {
    draw(g,{still,dt}) {
      if (running && !still) {
        phase += clamp(dt || 0,0,.1) * .66;
        if (phase >= 1) { phase -= 1; advance(false); }
      }
      drawFactory(g,still ? 0 : phase,position,selected,running);
    },
    dispose: cleanup
  };
}

export function mount(ctx) {
  return ctx.id === 'experience' ? mountExperience(ctx) : mountAbout(ctx);
}

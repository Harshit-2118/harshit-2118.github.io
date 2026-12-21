// Original 2.5D sampled workstation; one RAF remains owned by the portfolio shell.
const TAU=Math.PI*2, clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,u)=>a+(b-a)*u;
const hash=(x,y,s=0)=>((Math.imul((x|0)^12491,1103515245)^Math.imul((y|0)^27823,134775813)^Math.imul((s|0)^977,1664525))>>>0)%104729/104729;
function quad(q,u,v){
 const a=q[0],b=q[1],c=q[2],d=q[3];
 return [mix(mix(a[0],b[0],u),mix(d[0],c[0],u),v),mix(mix(a[1],b[1],u),mix(d[1],c[1],u),v)];
}
function inset(q,x,y,w,h){return [quad(q,x,y),quad(q,x+w,y),quad(q,x+w,y+h),quad(q,x,y+h)];}
export function projection(w,h){
 const mobile=w<705&&h>w*.88, m=mobile;
 const win=m?[[.405,.248],[.963,.19],[.984,.604],[.406,.629]]:[[.523,.115],[.946,.073],[.966,.598],[.525,.603]];
 const desk=m?[[.10,.608],[.93,.525],[1.19,.872],[-.21,.985]]:[[.19,.602],[.878,.485],[1.11,.843],[.14,.986]];
 const front=m?[[.206,.449],[.694,.420],[.725,.683],[.179,.727]]:[[.42,.400],[.702,.345],[.725,.669],[.394,.746]];
 const top=m?[[.313,.355],[.851,.343],[.694,.420],[.206,.449]]:[[.532,.294],[.802,.265],[.702,.345],[.42,.400]];
 const side=m?[[.694,.420],[.851,.343],[.875,.565],[.725,.683]]:[[.702,.345],[.802,.265],[.849,.566],[.725,.669]];
 const lampX=m?.12:.294,lampY=m?.56:.59;
 const note=m?[[.12,.866],[.456,.827],[.496,.888],[.075,.941]]:[[.294,.812],[.424,.784],[.442,.829],[.255,.871]];
 const keyboard=m?[[.196,.785],[.673,.733],[.761,.794],[.121,.855]]:[[.431,.781],[.720,.717],[.829,.775],[.406,.864]];
 const screen=inset(front,.078,.091,.831,.674),crtCenter=quad(screen,.5,.5);
 const power=quad(front,.817,.914),led=quad(front,.884,.914),lamp=[lampX+.067,lampY-.102];
 const clock=m?[.085,.734]:[.303,.726],mug=m?[.846,.779]:[.925,.748];
 return {mobile,win,desk,front,top,side,lampX,lampY,note,keyboard,screen,crtCenter,power,led,lamp,clock,mug};
}
// Offscreen raster at character resolution, cached static material + animated regions.
export function roomGeometry(g) {
 const field=document.createElement('canvas'), f=field.getContext('2d',{willReadFrequently:true});
 const L=projection(g.w,g.h), mob=L.mobile;
 const nx=mob?Math.max(65,Math.round(g.w/5.15)):Math.min(232,Math.max(125,Math.round(g.w/7.05)));
 const ny=Math.max(40,Math.round(g.h/((g.w/nx)*1.55)));
 field.width=nx;field.height=ny;
 let backdrop=null, lastLamp;
function path(p,c){f.beginPath();p.forEach(([x,y],i)=>i?f.lineTo(x*nx,y*ny):f.moveTo(x*nx,y*ny));if(c)f.closePath();}
function fill(p,ink){path(p,true);f.fillStyle=ink;f.fill();}
function stroke(p,ink,width=.7){path(p,false);f.strokeStyle=ink;f.lineWidth=width;f.stroke();}
function oval(x,y,rx,ry,ink){f.beginPath();f.ellipse(x*nx,y*ny,rx*nx,ry*ny,0,0,TAU);f.fillStyle=ink;f.fill();}
function linear(a,b,stops){const g=f.createLinearGradient(a[0]*nx,a[1]*ny,b[0]*nx,b[1]*ny);stops.forEach(([p,c])=>g.addColorStop(p,c));return g;}
function glow(x,y,rx,ry,stops){f.save();f.translate(x*nx,y*ny);f.scale(rx*nx,ry*ny);const g=f.createRadialGradient(0,0,0,0,0,1);stops.forEach(([p,c])=>g.addColorStop(p,c));f.fillStyle=g;f.fillRect(-1,-1,2,2);f.restore();}
const pMix=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
function bilinear(q,u,v){return pMix(pMix(q[0],q[1],u),pMix(q[3],q[2],u),v);}
function subQuad(q,x,y,w,h){return [bilinear(q,x,y),bilinear(q,x+w,y),bilinear(q,x+w,y+h),bilinear(q,x,y+h)];}
function rounded(q,rx=.08,ry=.12){
 const b=(u,v)=>bilinear(q,u,v);const p=[b(rx,0),b(1-rx,0)]; 
 for(const [x,y,t] of [[1-rx,ry,-Math.PI/2],[1-rx,1-ry,0],[rx,1-ry,Math.PI/2],[rx,ry,Math.PI]])for(let i=0;i<=4;i++){const a=t+Math.PI*.5*i/4;p.push(b(x+Math.cos(a)*rx,y+Math.sin(a)*ry));}return p;
}
function dish(q,x,y,w,h,ink){fill(rounded(subQuad(q,x,y,w,h),.15,.21),ink);}
function staticScene(lamp,{day,rain,twilight,cloud}){
 const win=L.win;

 const desk=L.desk;
 const front=L.front;
 const top=L.top;
 const side=L.side;
 const {lampX,lampY}=L;
 const amber=lamp?'#d9ad75':'#766b81', chamfer=lamp?'#e9c8a2':'#9b92a9';
 f.fillStyle='#050507';f.fillRect(0,0,nx,ny);
 glow(.81,.34,.50,.56,[[0,'#241f37'],[.68,'#0f0e1a'],[1,'#05050800']]);
 if(lamp) glow(lampX+.14,lampY+.115,.33,.39,[[0,'#302017'],[1,'#1b110000']]);
 // A faint lamp splash remains behind the composition, with a crisp lower edge
 // near the actual lamp. Leave the copy wall and ceiling black.
 if(lamp)glow(lampX+.073,lampY-.095,mob?.104:.101,.108,[[0,'#8c4e3158'],[.49,'#59332239'],[1,'#59332200']]);
 // Window: inset frame, indigo horizon and nested silhouetted skyline.
 fill(subQuad(win,-.042,-.026,1.091,1.061),'#232032');
 fill(subQuad(win,-.019,-.013,1.041,1.036),'#786584');
 fill(win,'#171727');
 const interior=subQuad(win,.018,.025,.956,.935);
 fill(interior,linear(bilinear(win,.5,0),bilinear(win,.5,1),rain?[[0,day?'#385599':'#181749'],[.55,day?'#83bfcc':'#4f5fa7'],[1,'#6a4887']]:
 twilight?[[0,'#482894'],[.33,'#ed5899'],[.59,'#ffb342'],[1,'#562469']]:
 day?[[0,cloud?'#4c789b':'#1262ef'],[.35,'#42dafa'],[.61,'#ffe4a8'],[1,'#665387']]:
 [[0,'#111055'],[.32,'#4532b8'],[.59,'#ed5ca2'],[1,'#381368']]));
 f.save();path(interior,true);f.clip();
 const moon=bilinear(win,.705,.227);
 glow(moon[0],moon[1],.098,.16,[[0,'#d3c5e8a8'],[.26,'#a99ce065'],[.73,'#928be424'],[1,'#928be400']]);
 const radius=Math.min(g.w*.053,g.h*.044);
   oval(...moon,radius/g.w,radius/g.h,day?'#fff3a0':'#fcfaff');
   if(!day)oval(moon[0]+radius/g.w*.44,moon[1]-radius/g.h*.31,radius/g.w*.88,radius/g.h*.88,twilight?'#b94898':'#36259b');
   if(!day)
 for(let i=0;i<37;i++){
  const x=.07+hash(i,3,7)*.869,y=.06+hash(i,4,10)*.58,pt=bilinear(win,x,y);
  if(Math.hypot(x-.78,y-.27)>.14){f.fillStyle=i%7?'#a494be':'#e2d5eb';f.fillRect(pt[0]*nx,pt[1]*ny,i%7?.55:1.2,i%7?.60:1.1);}
 }
 // Behind the glass, a low horizon glow and three scales of buildings.
 for(let i=0;i<23;i++){
  const x=i/23, h=.038+hash(i,41,11)*.089,v=.69-h;
  fill(subQuad(win,x,v,.052,.26+h),'#3d3657');
  if(i%3===0){const a=bilinear(win,x+.014,v-.046),b=bilinear(win,x+.014,v+.053);stroke([a,b],'#514d77',.64);}
 }
 for(let i=0;i<36;i++){
  const x=i/36,hi=.053+hash(i,16,11)*.227,v=.905-hi,d=hash(i,16,13),a=.017+d*.016;
  const q=subQuad(win,x,v,a,.15+hi);
  fill(q,i%4?'#19182a':'#292543');
  stroke([q[0],q[1]],i%3?'#47405d':'#5f506d',.45);
  if(i%7===3){
   const roof=[bilinear(win,x+a*.18,v),bilinear(win,x+a*.46,v-.031),bilinear(win,x+a*.61,v)];
   stroke(roof,'#514b68',.58);
  }
  for(let j=0;j<5;j++)if(hash(i,j,87)>.54){
   const yy=v+.022+j*.032;
   if(yy>.934)continue;
   stroke([bilinear(win,x+a*.27,yy),bilinear(win,x+a*.68,yy)],j%3===0?'#bc9c7e':'#63566c',j%3===0?.86:.65);
  }
 }
 fill(subQuad(win,.00,.936,1,.064),'#37304a'); f.restore();
 stroke([bilinear(win,.54,.02),bilinear(win,.53,.97)],'#282437',2.2);
 stroke([bilinear(win,.55,.02),bilinear(win,.55,.97)],'#9481a4',.76);
 stroke([bilinear(win,.03,.044),bilinear(win,.51,.044)],'#b39fc685',.52);
 stroke([bilinear(win,.032,.05),bilinear(win,.029,.918)],'#a38fb05f',.56);
 stroke([bilinear(win,.002,.969),bilinear(win,1.01,.969)],'#aa96b8',1.17);
 // Shallow ground at sill, where the last window light catches the edge.
 fill(subQuad(win,-.06,1.003,1.107,.036),'#282131');
 stroke([bilinear(win,-.049,1.004),bilinear(win,1.047,1.004)],'#63506b',.83);
 const rail=[bilinear(win,-.06,-.09),bilinear(win,1.13,-.09)];
 stroke(rail,'#2e2537',1.58);stroke(rail,'#54475b',.53);
 // Two quiet bedding planes suggest a room, not a showroom; desk face comes in front.
 const bed=mob?[[0,.59],[.20,.61],[.30,.84],[-.12,.91]]:[[0,.69],[.23,.65],[.37,.826],[0,.915]];
 fill(bed,linear(bed[0],bed[2],[[0,'#211828'],[1,'#312538']]));
 for(let i=0;i<17;i++)stroke([bilinear(bed,.015,i/17),bilinear(bed,.96,i/17)],i%4?'#231e2f':'#413146',.48);
 fill(desk,linear(desk[1],desk[3],[[0,'#24232c'],[.42,lamp?'#674027':'#25232f'],[1,'#1f1219']]));
 f.save();path(desk,true);f.clip();
 if(lamp)glow(lampX+.22,lampY+.17,mob?.58:.48,.28,[[0,'#b77f4c'],[.34,'#93633dcf'],[1,'#3a202000']]);
 for(let i=0;i<57;i++){
  const v=i/57; const a=bilinear(desk,0,v),b=bilinear(desk,1,v);
  stroke([a,pMix(a,b,.36),pMix(a,b,.75),b],i%11===0?'#21141d':i%2===0?'#db995d29':'#1d17203a',i%11===0?1.1:.38);
 }
 // Lengthwise interruptions read as wood rather than as a uniformly bright slab.
 for(let i=0;i<34;i++){
  const u=.12+hash(i,9,71)*.82,v=.19+hash(i,91,71)*.705, span=.043+hash(i,72,23)*.22;
  const a=bilinear(desk,u,v), b=bilinear(desk,Math.min(.995,u+span),v+.008*hash(i,7,7));
  stroke([a,b],i%3===0?'#23141e4c':'#d49c6c30',i%4===0?.84:.45);
 }
 // Furniture finish only catches the camera at grazing angles. Keep the
 // softened reflection stretched along the desk plane and below the keyboard.
 const wash=bilinear(desk,.55,.78), cool=bilinear(desk,.93,.42);
 if(lamp)glow(...wash,mob?.26:.208,.063,[[0,'#db884b4c'],[.31,'#b9704535'],[1,'#8a4a2500']]);
 glow(...cool,.154,.058,[[0,'#696fb84a'],[1,'#555a9900']]);
 const stand=bilinear(front,.56,.99);
 glow(stand[0]+.04,stand[1]+.034,.27,.124,[[0,'#0a070ae9'],[.51,'#0c080be0'],[1,'#0a070a00']]);
 f.restore();
 const apron=[desk[3],desk[2],[desk[2][0],desk[2][1]+.037],[desk[3][0],desk[3][1]+.041]];
 fill(apron,linear(apron[0],apron[2],[[0,'#23171c'],[.53,lamp?'#6c3d2c':'#312931'],[1,'#1e1720']]));
 stroke([desk[3],desk[2]],lamp?'#d4895c':'#534858',1.19);
 // Articulated lamp behind the work area.
 const base=[lampX,lampY+.172],knee=[lampX-.043,lampY-.025],joint=[lampX+.032,lampY-.106];
 const pool=bilinear(desk,mob?.26:.35,.55);
 glow(...pool,mob?.30:.25,.065,lamp?[[0,'#ffaf6653'],[.51,'#e0a16631'],[1,'#d68c4900']]:[[0,'#6052761a'],[1,'#60527600']]);
 oval(base[0],base[1]+.005,.062,.015,'#110c12');
 oval(...base,.052,.012,lamp?'#7e5c4a':'#3f3543');
 oval(base[0]-.007,base[1]-.003,.038,.008,lamp?'#a98065':'#574957');
 stroke([[base[0]-.040,base[1]+.004],[base[0]+.039,base[1]+.003]],lamp?'#d49f71':'#605567',.61);
 stroke([base,knee,joint],'#241d25',3.1);stroke([base,knee,joint],lamp?'#9d7654':'#50455e',1.2);
 stroke([[base[0]+.012,base[1]],[knee[0]+.014,knee[1]+.009],[joint[0]+.003,joint[1]+.016]],'#27212a',1.13);
 stroke([[base[0]+.014,base[1]-.009],[knee[0]+.017,knee[1]-.009],[joint[0]+.012,joint[1]+.012]],lamp?'#c29469':'#6b5c77',.67);
 oval(...knee,.014,.017,'#3a3233');oval(...knee,.007,.008,'#a4805f');
 const shade=[[joint[0]-.017,joint[1]-.025],[joint[0]+.045,joint[1]-.036],[joint[0]+.097,joint[1]+.045],[joint[0]+.050,joint[1]+.059]];
 fill(shade,linear(shade[0],shade[2],[[0,'#363038'],[.5,lamp?'#b08258':'#4d4150'],[1,'#2d2226']]));
 // Two parabolic shade edges and recessed underside are large enough to
 // read through the character grid, even below the off-glass specular peaks.
 const lip=[[shade[3][0]-.010,shade[3][1]-.002],shade[3],
  [shade[3][0]+.019,shade[3][1]+.006],[shade[2][0]-.009,shade[2][1]+.011],shade[2],[shade[2][0]+.006,shade[2][1]-.004]];
 fill(lip,lamp?'#ad7b5d':'#403546');
 const opening=[shade[3],[shade[3][0]+.021,shade[3][1]+.003],[shade[2][0]-.004,shade[2][1]+.007],shade[2]];
 fill(opening,linear(shade[3],shade[2],[[0,lamp?'#ffc391':'#332735'],[.58,lamp?'#ffe9b0':'#514452'],[1,lamp?'#aa7661':'#382b38']]));
 stroke([shade[2],shade[3]],lamp?'#d79b71':'#554452',.94);
 stroke([bilinear(shade,.42,.02),bilinear(shade,.57,.24),bilinear(shade,.66,.51)],lamp?'#d0a27a':'#746078',.55);
 stroke([shade[0],shade[1]],lamp?'#bb8e6b':'#5f536a',.74);
 const knob=[joint[0]+.016,joint[1]-.006];
 oval(...knob,mob?.009:.0058,.0072,lamp?'#e5ac77':'#715678');
 if(lamp){glow(joint[0]+.071,joint[1]+.053,.056,.064,[[0,'#e5a76c88'],[1,'#e5a76c00']]);}
 // Stacked books with different spine depths, behind the foreground input devices.
 const b0=mob?[.83,.754]:[.865,.695];
 for(let i=0;i<3;i++){
  const [x,y]=[b0[0]-.01*i,b0[1]-.023*i];
  const bk=[[x-.055,y],[x+.078,y-.02],[x+.105,y+.003],[x-.035,y+.03]];
  fill(bk,['#665165','#3e6261','#7d5744'][i]);
  const spine=[bk[3],bk[2],[bk[2][0],bk[2][1]+.013],[bk[3][0],bk[3][1]+.013]];
  fill(spine,['#36283a','#273f46','#4c342e'][i]);
  for(let j=0;j<5;j++)stroke([bilinear(spine,.10+j*.035,.27),bilinear(spine,.10+j*.035,.68)],'#c1ac87',.52);
 }
 // Feet and low pedestal under the deep CRT.
 const shellBack=bilinear(top,.79,.11);
 const leads=[
  [shellBack,[.850,mob?.49:.33],[.846,mob?.58:.47],[.90,mob?.65:.54],[.936,mob?.70:.62],[1,.62]],
  [[shellBack[0]+.011,shellBack[1]], [.868,mob?.49:.338],[.862,mob?.57:.469],[.907,mob?.636:.533],[.976,mob?.66:.573],[1,.568]]
 ];
 for(const lead of leads){
  f.beginPath();f.moveTo(lead[0][0]*nx,lead[0][1]*ny);
  f.bezierCurveTo(lead[1][0]*nx,lead[1][1]*ny,lead[2][0]*nx,lead[2][1]*ny,lead[3][0]*nx,lead[3][1]*ny);
  f.quadraticCurveTo(lead[4][0]*nx,lead[4][1]*ny,lead[5][0]*nx,lead[5][1]*ny);
  f.strokeStyle='#0d0a15';f.lineWidth=2.15;f.stroke();f.strokeStyle='#66526c99';f.lineWidth=.61;f.stroke();
 }
 const foot=subQuad(front,.26,.985,.52,.14);
 fill(foot,linear(foot[0],foot[2],[[0,'#56525c'],[1,'#3d2523']]));
 fill(subQuad(front,.169,1.096,.76,.077),linear(bilinear(front,.25,1.1),bilinear(front,.82,1.16),[[0,'#ba946c'],[.58,'#695047'],[1,'#40383d']]));
 // Industrial injection-molded case. Distinct front, top and right planes.
 fill(top,linear(top[0],top[2],[[0,lamp?'#c5aa8e':'#9b8c9e'],[.17,'#ae9591'],[.62,'#7e778b'],[1,'#53455a']]));
 fill(side,linear(side[0],side[2],[[0,'#8b7c91'],[.23,'#595164'],[.73,'#3d3547'],[1,'#272432']]));
 // Rounded case edges catch separate lamp and window directions.
 fill(subQuad(top,0,.88,1,.11),linear(top[3],top[2],[[0,lamp?'#e1b78f':'#a18ca9'],[.78,'#a092aa'],[1,'#695c71']]));
 const crown=subQuad(top,.04,.19,.86,.61);
 fill(crown,linear(crown[0],crown[2],[[0,lamp?'#b2928152':'#82718a79'],[.45,'#aca3b65d'],[1,'#40364616']]));
 stroke([bilinear(top,.057,.22),bilinear(top,.036,.63),bilinear(top,.13,.79)],lamp?'#d1ada176':'#91839b81',.64);
 // A darker mould join along the far side gives the top shell a rounded lip.
 stroke([bilinear(side,.84,.12),bilinear(side,.84,.56),bilinear(side,.89,.91)],'#33293c',.95);
 fill(subQuad(side,.90,0,.10,1),linear(side[1],side[2],[[0,'#776987'],[.8,'#51445a'],[1,'#352a39']]));
 stroke([bilinear(top,.055,.17),bilinear(top,.903,.17)],'#d3bed25c',.67);
 const caseRim=[bilinear(side,.987,.09),bilinear(side,.993,.32),bilinear(side,.983,.57)];
 stroke(caseRim,'#938aa394',1.05);
 stroke([top[0],top[1],side[2]],'#a293ad',.8);
 stroke([top[0],front[0],front[3]],lamp?'#f2c08c':'#b5a0ac',1.03);
 for(let i=0;i<14;i++){
  const y=.123+i*.043;
  const rp=subQuad(side,.18,y,.59,.026);
  fill(rp,'#151621');
  stroke([rp[3],rp[2]],i%3?'#72617f':'#a38ba1',.62);
 }
 for(let i=0;i<11;i++){
  const x=.18+i*.055;
  stroke([bilinear(top,x,.53),bilinear(top,x,.28)],'#362e3d',i%3===0?1.1:.72);
 }
 fill(rounded(front,.043,.045),linear(front[0],front[2],[[0,lamp?'#e6c198':'#ac9bad'],[.19,lamp?'#d3ad85':'#9a8da0'],[.61,lamp?'#a18068':'#736777'],[1,'#6b4944']]));
 const border=subQuad(front,.033,.038,.929,.917);
 stroke([border[3],border[0],border[1]],chamfer,.60);
 stroke([border[1],border[2],border[3]],'#725051',.90);
 const badge=subQuad(front,.16,.865,.18,.084);
 fill(rounded(badge,.12,.18),'#554341');
 stroke([bilinear(badge,.14,.34),bilinear(badge,.80,.34)],'#c5987e',.44);
 stroke([bilinear(badge,.14,.64),bilinear(badge,.62,.64)],'#b7997a',.48);
 // Glass is smaller, dark and rounded; four different brightness bevel segments.
 const dark=rounded(subQuad(front,.057,.07,.882,.742),.084,.10);
 fill(dark,linear(front[1],front[3],[[0,'#2f2331'],[.55,'#5c3f3b'],[1,'#c08767']]));
 // Narrow highlights on the two inner bevels, not on the black field.
 const bezel=subQuad(front,.057,.07,.882,.742);
 stroke([bilinear(bezel,.058,.44),bilinear(bezel,.065,.19),bilinear(bezel,.116,.109),bilinear(bezel,.53,.064)],lamp?'#d49f7f83':'#a29cad6b',.66);
 stroke([bilinear(bezel,.52,.953),bilinear(bezel,.84,.909),bilinear(bezel,.917,.76)],lamp?'#bd89847b':'#a18fa481',.73);
 const screen=L.screen;
 fill(rounded(screen),linear(screen[1],screen[3],[[0,'#0f1620'],[.56,'#0a141b'],[1,'#251c26']]));
 f.save();path(rounded(screen),true);f.clip();
 const white=bilinear(screen,.35,.12);
 const bounced=bilinear(screen,.68,.83);
 glow(...bounced,mob?.20:.118,.083,[[0,'#b98b775c'],[.41,'#8d635435'],[1,'#81695900']]);
 const r=(u,v)=>bilinear(screen,u,v);
 // Curved reflection of the window mullion, interrupted so that it can't be
 // confused with content on the unpowered CRT.
 const pane=[r(.09,.07),r(.13,.08),r(.185,.21),r(.254,.354),r(.244,.381),r(.177,.26)];
 fill(pane,linear(pane[0],pane[3],[[0,'#b9d7db5e'],[.54,'#8fa9b34f'],[1,'#69899506']]));
 const paneLow=[r(.46,.85),r(.67,.855),r(.86,.823),r(.90,.753),r(.864,.841),r(.68,.899),r(.49,.911)];
 fill(paneLow,linear(paneLow[0],paneLow[3],[[0,'#c3988552'],[.70,'#986d5d3f'],[1,'#62506d14']]));
 stroke([r(.056,.72),r(.045,.46),r(.063,.20),r(.104,.117),r(.238,.076),r(.44,.068),r(.62,.075)],'#83999d6e',.66);
 stroke([r(.49,.941),r(.70,.93),r(.851,.895),r(.917,.840),r(.950,.72),r(.957,.59)],'#bd9c9b65',.76);
 glow(...white,mob?.39:.21,.19,[[0,'#627f8580'],[.37,'#52616e50'],[1,'#15151f00']]);
 const reflected=[[.06,.09],[.15,.13],[.48,.42],[.47,.5],[.25,.38],[.13,.25]].map(p=>bilinear(screen,...p));
 fill(reflected,linear(reflected[0],reflected[3],[[0,'#a8d0cb67'],[1,'#8fb3ae00']]));
 stroke([bilinear(screen,.12,.22),bilinear(screen,.40,.43)],'#82a9a94e',.53);
 for(let i=0;i<13;i++)stroke([bilinear(screen,.04,(i+2)/16),bilinear(screen,.99,(i+2)/16)],'#0a0b121a',.35);
 f.restore();
 stroke([bilinear(front,.11,.833),bilinear(front,.89,.833)],'#533e42',.64);
 stroke([bilinear(front,.119,.853),bilinear(front,.884,.853)],'#e0b18d',.46);
 for(let i=0;i<17;i++){const x=.150+i*.022;stroke([bilinear(front,x,.892),bilinear(front,x,.946)],'#604e4c',.66);}
 dish(front,.773,.887,.086,.067,'#4c3636');
 dish(front,.78,.888,.062,.041,'#97837c');
 const led=bilinear(front,.884,.914);
 oval(...led,mob?.009:.005,.005,'#f1b978');
 glow(...led,.03,.027,[[0,'#d78b4070'],[1,'#d78b4000']]);
 // Keyboard: tapered deck, individual key plates, contact shadow, and a lead.
 const keyboard=L.keyboard;
 const lead0=bilinear(keyboard,.86,.02);const coil=[];
 for(let i=0;i<105;i++){
  const p=i/104;coil.push([lead0[0]+p*.075+Math.sin(p*16*TAU)*.0065,lead0[1]-.046*p+Math.cos(p*16*TAU)*.006]);
 }
 stroke(coil,'#130e13',1.65);stroke(coil,lamp?'#846648':'#645869',.65);
 const keysShadow=bilinear(keyboard,.56,.96);
 glow(...keysShadow,mob?.36:.25,.084,[[0,'#130a12b8'],[.48,'#1a0f189d'],[1,'#1b0e1900']]);
 fill(subQuad(keyboard,-.033,.17,1.088,.988),'#211520');
 const keyboardRim=subQuad(keyboard,.0,.855,1,.136);
 fill(keyboardRim,linear(keyboardRim[0],keyboardRim[2],[[0,lamp?'#c09a7a':'#847686'],[1,'#544155']]));
 fill(subQuad(keyboard,0,0,1,.91),linear(keyboard[0],keyboard[2],[[0,lamp?'#bc9a84':'#8d8190'],[.40,lamp?'#745054':'#66576b'],[1,'#574750']]));
 const keyWell=subQuad(keyboard,.026,.080,.917,.728);
 fill(keyWell,linear(keyWell[0],keyWell[2],[[0,'#4d3841'],[.33,'#2a202d'],[1,'#422a36']]));
 const split=bilinear(keyboard,.742,.123);
 oval(...split,.0031,.0036,lamp?'#d6af7d':'#857690');
 stroke([keyboard[0],keyboard[1]],amber,1.12);
 stroke([keyboard[0],keyboard[3]],lamp?'#d3a588':'#9b8798',1.22);
 stroke([keyboard[3],keyboard[2]],'#603e44',1.09);
 stroke([bilinear(keyboard,0,.89),bilinear(keyboard,1,.89)],chamfer,.92);
 for(let y=0;y<4;y++)for(let x=0;x<17;x++){
  if(y===3&&x>=3&&x<=10)continue;
  // Keycaps are individual brushed surfaces over a dark trough, with a narrower numpad gap.
  const offset=.041+x*.053+(x>=13?.019:0)+(y%2===1&&x>1&&x<12?.0035:0);
  const end=x===0||x===12||x===16;
  const q=subQuad(keyboard,offset,.098+y*.176,.042+(end?.005:0),.134);
  stroke([q[3],q[2]],'#221721',.62);
  fill(q,'#2c1b27');
  const p=subQuad(q,.04,.03,.88,.72);
  const warm=x<13&&x!==0&&x!==12&&(y!==0||x<7);
  fill(p,linear(p[0],p[2],[[0,lamp?(warm?'#ebc3a7':'#bd9478'):'#a69bb1'],[.38,lamp?(warm?'#c69e8f':'#937570'):'#897889'],[1,'#7a5759']]));
  if((y===0&&x%3===1)||(y>0&&x===12))stroke([bilinear(p,.29,.32),bilinear(p,.62,.32)],'#785655',.51);
 }
 fill(subQuad(keyboard,.214,.637,.414,.129),'#36232c');
 const space=subQuad(keyboard,.215,.637,.410,.093);
 fill(space,linear(space[0],space[2],[[0,lamp?'#dcbaa0':'#9e90a5'],[1,'#846265']]));
 stroke([bilinear(keyboard,.113,.838),bilinear(keyboard,.878,.838)],'#3d2a35',.68);
 // Open notebook and side mug. Handwriting and steam are a quieter scale cue.
 const note=L.note;
 const shadow=bilinear(note,.61,.64);
 glow(...shadow,mob?.26:.14,.055,[[0,'#100914db'],[1,'#10091400']]);
 fill(subQuad(note,-.028,.018,1.062,1.09),'#49323f');
 fill(subQuad(note,-.01,.029,1.026,1.037),lamp?'#b29278':'#68566d');
 fill(subQuad(note,0,0,.503,1),linear(note[0],bilinear(note,.51,.5),[[0,lamp?'#e2c3a6':'#8e819a'],[.68,lamp?'#c69f85':'#80758b'],[1,'#8f675d']]));
 fill(subQuad(note,.50,0,.5,1),linear(bilinear(note,.5,.43),note[2],[[0,'#82635e'],[.29,lamp?'#c9a488':'#93839b'],[1,lamp?'#b78a6d':'#756281']]));
 stroke([bilinear(note,.49,0),bilinear(note,.49,1)],'#4a3335',.80);
 for(let i=0;i<5;i++)for(const off of [.02,.51]){
  const y=.18+i*.144,a=bilinear(note,off+.055,y),b=bilinear(note,off+.40,y);
  stroke([a,pMix(a,b,.34),pMix(a,b,.80),b],i%3?'#634340':'#936254',.48);
 }
 const pen=[bilinear(note,.81,.20),bilinear(note,.90,.85)];
 stroke(pen,'#513548',1.40);stroke(pen,'#a08497',.64);
 const mug=L.mug,mw=mob?.047:.024;
 oval(mug[0]+.013,mug[1]+.088,mw*1.45,.026,'#130d13');
 oval(mug[0]+.007,mug[1]+.075,mw*1.24,.022,lamp?'#805447':'#4e3d53');
 oval(mug[0]+.007,mug[1]+.076,mw*1.13,.018,lamp?'#6e493f':'#45394a');
 oval(mug[0]+mw*.86,mug[1]+.039,mw*.66,.025,'#735654');
 oval(mug[0]+mw*.98,mug[1]+.040,mw*.31,.015,'#29212b');
 const mugFace=[[mug[0]-mw,mug[1]],[mug[0]+mw,mug[1]],[mug[0]+mw*.8,mug[1]+.073],[mug[0]-mw*.79,mug[1]+.076]];
 fill(rounded(mugFace,.25,.22),linear(mugFace[0],mugFace[1],[[0,'#5b4856'],[.43,lamp?'#b49682':'#7f728b'],[1,'#4a3a47']]));
 stroke([[mug[0]-mw*.59,mug[1]+.017],[mug[0]-mw*.60,mug[1]+.052],[mug[0]-mw*.43,mug[1]+.067]],lamp?'#d4a993':'#a591a3',.73);
 oval(...mug,mw,.014,lamp?'#e1bc9d':'#b4a6b9');
 oval(...mug,mw*.77,.008,'#41303a');
 oval(mug[0]+mw*.10,mug[1]+.0005,mw*.62,.005,'#603b39');
 // A near-black left wall preserves editorial type, dark vignette catches foreground corners.
 fill([[0,0],[mob?.17:.427,0],[mob?.12:.46,1],[0,1]],linear([0,.3],[mob?.12:.40,.3],[[0,'#080609c5'],[.70,'#07060b30'],[1,'#06080e00']]));
}
 // One seeded gust field for fabric, droplets and paper, with independent steam convection.
 function wind(t,delay=0) {
  const x=(t-delay)/4.6, i=Math.floor(x), u=x-i, e=u*u*(3-2*u);
  return mix(hash(i,16,84), hash(i+1,16,84),e)-.38 + Math.sin((t-delay)*.71)*.19;
 }
 const windowClip=subQuad(L.win,.028,.048,.933,.881);
 const fabricEnd=mob?.72:.807;
 function ambient(t,opts) {
  const {still,lamp,rain,analog,boot,pointer}=opts, {win,screen,clock,note,mug,led}=L;
  const breeze=.55+Math.min(1.45,opts.wind/15),air=wind(t)*breeze;
  // Distant cloud formations occupy narrow glass regions above the CRT silhouette.
  f.save();path(windowClip,true);f.clip();
  const yLine=mob?.337:.258;
  f.beginPath();f.rect(0,0,nx,ny*yLine);f.clip();
  for(let i=0;i<4;i++){
   const u=((.14+i*.205+t*.019*breeze)%1.19)-.115, v=.32+i*.077;
   const p=bilinear(win,u,v);
   glow(...p,mob?.16:.087,.016,[[0,i%2?'#b2a3b253':'#a8a5bc39'],[1,'#a2aed100']]);
  }
  f.restore();
  if(rain) {
   f.save();path(windowClip,true);f.clip();
   // Clip the rain behind the CRT silhouette, rather than drawing it across the glass face.
   f.beginPath();f.rect(0,0,nx,ny);
   const mask=[L.front[0],L.top[0],L.top[1],L.side[2],L.front[2],L.front[3]];
   mask.forEach(([x,y],i)=>i?f.lineTo(x*nx,y*ny):f.moveTo(x*nx,y*ny));f.closePath();
   f.clip('evenodd');
   const n=mob?88:155;
   for(let i=0;i<n;i++){
    const phase=(hash(i,3,26)+(still?0:t*(.31+hash(i,9,28)*.31)))%1;
    const u=.04+hash(i,6,32)*.9+air*.025*phase, z=(phase+.27*hash(i,2,32))%1;
    if(!(i%4) || z<.64){
     const p=bilinear(win,u,z), q=bilinear(win,u+.011+air*.01,z+.031+hash(i,9,55)*.063);
     stroke([p,q],i%7?'#acdfffaf':'#ffffffdd',.91);
    }
    // Slow surface beads and trailing paths are separate from the falling streaks.
    if(i%8===0){
     const p=bilinear(win,u,.30+phase*.13),q=bilinear(win,u+.006,.33+phase*.19);
     stroke([p,q],'#9eb8d35e',.62);
     oval(...q,.0039,.0032,'#b3bad069');
    }
   }
   f.restore();
  }
  // Warm distant apartment lights drift in visibility on their own clocks.
  for(let i=0;i<15;i++){
   const v=.60+(i%5)*.066, u=.789+Math.floor(i/5)*.038;
   const p=bilinear(win,u,v);
   if(p[0]<fabricEnd+.018)continue; // geometry behind the case is never drawn across it
   const fade=.50+.5*Math.sin((t+hash(i,56,82)*100)/(4.7+(i%4)));
   if(fade>.45)oval(...p,.0029,.0024,'#d4ac80'+Math.round(43+fade*126).toString(16).padStart(2,'0'));
  }
  if(!mob){
   const pos=bilinear(win,.84+(Math.sin(t*.137+1)*.04),.88);
   stroke([[pos[0]-.010,pos[1]],[pos[0]+.012,pos[1]-.002]],'#dc936483',.63);
  }
  f.save();f.beginPath();f.rect(fabricEnd*nx,0,(1-fabricEnd)*nx,ny);f.clip();
  for(let i=0;i<19;i++){
   const x=i*.0115, fold=Math.sin(i*.95);
   const points=[[],[]];
   for(let j=0;j<=7;j++){
    const v=j/7;
    const gust=wind(t-v*.78,i*.23);
    const delta=-v*(.06+.065*breeze)+v*breeze*(gust*.13+.085*Math.sin(t*1.62-v*4+i*.04)+.035*Math.sin(t*2.6-v*5))+fold*.008;
    points[0].push(bilinear(win,.832+x+delta+v*.062,-.061+v*.974));
    points[1].push(bilinear(win,.846+x+delta+v*.066,-.061+v*.974));
   }
   const q=[...points[0],...points[1].reverse()];
   const rim=(i%6===1||i%6===2), valley=i%6===4;
   fill(q,linear(q[0],points[0][7],[[0,rim?'#fa8972':valley?'#311453':'#a2336a'],[.51,rim?'#ffca88':valley?'#581751':'#d44a79'],[1,rim?'#f26b67':valley?'#3e1758':'#ad316c']]));
   if(rim&&i%2===1)stroke(points[0],lamp?'#ba93a785':'#8d779d65',.62);
   if(i%4===0)stroke([points[0][7],q[8]],'#95788f',.48);
  }
  f.restore();
  // Glass reflections follow the observer. Screen remains visibly off until boot.
  f.save();path(rounded(screen),true);f.clip();
  const px=still?.5:clamp(pointer?.[0]??.5), py=still?.5:clamp(pointer?.[1]??.5);
  const reflection=[[.09,.13],[.22,.17],[.54,.40],[.50,.49],[.36,.40],[.17,.26]]
   .map(([u,v])=>bilinear(screen,u+(px-.5)*.24,v+(py-.5)*.17));
  fill(reflection,linear(reflection[0],reflection[3],[[0,'#a1c6c353'],[1,'#68929600']]));
  if(boot>0){
   const burst=clamp((boot-.051)/.114), decay=1-clamp((boot-.30)/.195);
   const w=.038+.91*burst, focus=mix(.15,.49,burst), spread=.006+Math.pow(burst,3)*.067;
   const border=bilinear(screen,.50,.5), light=clamp(burst*2.7)*decay;
   if(light>.007){
    glow(...border,mob?.25:.13,.16*burst+.015,[[0,'rgba(197,197,197,'+light*.42+')'],[.70,'rgba(110,110,110,'+light*.15+')'],[1,'#0c0c0c00']]);
    const a=bilinear(screen,.5-w*.5,.51),b=bilinear(screen,.5+w*.5,.51);
    const seam=subQuad(screen,.5-w*.5,.51-spread*.5,w,spread);
    fill(seam,linear(a,b,[[0,'#86868600'],[.22,'rgba(235,235,235,'+light*.90+')'],[.50,'rgba(255,255,255,'+light+')'],[.79,'rgba(210,210,210,'+light*.77+')'],[1,'#86868600']]));
    stroke([bilinear(screen,.5-focus,.51),bilinear(screen,.5+focus,.51)],'rgba(255,255,255,'+light*.85+')',.84);
   }
  }
  f.restore();
  if(boot>0){
   const touch=clamp(boot/.056);
   const powered=boot>.019;
   oval(...led,mob?.009:.005,.005,powered?'#f3f3f3':'#adadad');
   glow(...led,.028,.027,[[0,'rgba(222,222,222,'+(.18+touch*.53)+')'],[1,'#eeeeee00']]);
   if(boot>.057){
    const k=quad(L.keyboard,.45,.24), shine=clamp((boot-.057)/.14)*.37;
    f.save();path(L.keyboard,true);f.clip();glow(...k,.149,.051,[[0,'rgba(232,232,232,'+shine+')'],[1,'#eeeeee00']]);f.restore();
   }
  }
  // A paper corner moves around two fixed anchors rather than translating the notebook.
  const fold=.017+clamp(wind(t,.45)+.17)*.032;
  const paper=[subQuad(note,.83,.01,.17,.18)[0],bilinear(note,1,.005-fold/.35),bilinear(note,.999,.212)];
  fill(paper,lamp?'#ead5b59e':'#9d94a3a5');
  stroke([paper[0],paper[2]],'#503c48',.47);
  for(let i=0;i<2;i++){
   const steam=[];
   for(let j=0;j<=19;j++){
    const q=j/19;steam.push([mug[0]+i*.008+Math.sin(q*(8.4+i*1.7)-t*(.82+i*.18))*q*.019+air*q*q*.021,mug[1]-.007-q*(.066-i*.017)]);
   }
   stroke(steam,i?'#d0aaa060':'#d1b3af8f',i?.48:.7);
  }
  const parts=clockReading(opts.now);
  const [x,y]=clock, r=mob?.035:.023, ry=r*g.w/g.h;
  if(analog){
   oval(x+.002,y+.002,r*1.29,ry*1.19,'#21191f');oval(x,y,r,ry,'#c2a693');oval(x,y,r*.83,ry*.83,'#422f35');
   for(let i=0;i<12;i++){const a=i*TAU/12;stroke([[x+Math.sin(a)*r*.69,y-Math.cos(a)*ry*.69],[x+Math.sin(a)*r*.84,y-Math.cos(a)*ry*.84]],'#b59d8c',.54);}
   for(const [n,len,col] of [[(parts[0]%12+parts[1]/60)/12,.46,'#ead4c5'],[(parts[1]+parts[2]/60)/60,.69,'#ead4c5'],[parts[2]/60,.75,'#d58e72']]){
    const a=n*TAU;stroke([[x,y],[x+Math.sin(a)*r*len,y-Math.cos(a)*ry*len]],col,.68);
   }
  }else{
   const q=[[x-.043,y-.019],[x+.044,y-.027],[x+.046,y+.023],[x-.043,y+.028]];
   fill(q,lamp?'#674f46':'#494353');fill(subQuad(q,.10,.17,.80,.62),'#151319');
   f.font=(Math.max(4,Math.floor(ny*.039)))+'px monospace';f.textAlign='center';f.textBaseline='middle';
   f.fillStyle='#ead7a1';f.fillText(parts[0].toString().padStart(2,'0')+':'+parts[1].toString().padStart(2,'0'),x*nx,y*ny);
  }
 }
 let clockSlot=-1,clockValue=[0,0,0];
 const ist=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
 function clockReading(epoch){
  const ms=epoch??Date.now(), tick=Math.floor(ms/1000);
  if(clockSlot!==tick){ clockSlot=tick; clockValue=ist.format(new Date(ms)).split(':').map(Number); }
  return clockValue;
 }
 return {
  field,frame(t,opts) {
   const light=[opts.lamp,opts.day,opts.rain,opts.twilight,opts.cloud].join();
   if(!backdrop || light!==lastLamp){
    staticScene(opts.lamp,opts);
    backdrop=f.getImageData(0,0,nx,ny);
    lastLamp=light;
   }else f.putImageData(backdrop,0,0);
   ambient(opts.still?0:t,opts);
   return {width:nx,height:ny,pixels:f.getImageData(0,0,nx,ny).data};
  }
 };
}

// The church from outside: roof, four gables, south front, forecourt, tower and cross.
// Measured on eight frames of the drone film, see church-parts.js. Heights in the tables
// are above the church floor.
import {F,shell,gable,pyramid,inset} from './church-parts.js'
// Wall k: 0 south, 1 west, 2 north, 3 east. p to the right seen from outside, q outward.
export const turn=k=>{const c=[1,0,-1,0][k],s=[0,1,0,-1][k];return (p,y,q)=>[p*c-q*s,y,p*s+q*c]}
const rect=(a,b,y,Y)=>[[a,y],[b,y],[b,Y],[a,Y]],mirror=o=>o.map(([p,y])=>[-p,y]).reverse()
const TH=.2,OUT=shell.wall,IN=shell.lining
// Two panes with a bar, two triangles above. The same on three sides.
const sidePanes=[rect(-1.9,-.11,2.6,5.33),rect(.11,1.9,2.6,5.33)]
const triangle=[[.13,5.8],[1.6,5.8],[.13,7.13]]
const bay=[[1.13,2.68],[2.89,2.68],[2.89,4.6],[2.21,5.45],[1.13,5.45]],small=[[1.13,5.9],[1.89,5.9],[1.13,6.86]]
export const glazing={
 side:[...sidePanes,triangle,mirror(triangle)],
 south:[mirror(bay),rect(-.87,.87,2.68,5.45),bay,mirror(small),[[-.87,5.9],[.87,5.9],[.87,7.19],[0,8.28],[-.87,7.19]],small]
}
const bars={side:[[0,4.08],[1,4.08]],south:[[0,4.15],[1,4.15],[2,4.15]]}
const doors=[[],[rect(-1.82,-1.02,.05,2.2)],[],[rect(1.07,1.97,.08,2.2),rect(4.42,5.3,.08,2.2)]]
export const entrance=rect(-2.97,2.97,0,2.4)
// Raised wall panels with an open joint around them.
const slope=[[2.12,2.56],[4.04,2.56],[4.04,3.36],[2.12,5.24]]
const fields=[[],
 [rect(-3.98,-2.1,.45,2.16),rect(-.95,-.05,.45,2.16),rect(.13,2.03,.42,2.16),rect(2.14,4.06,.45,2.16)],
 [rect(-4.04,-2.14,.79,2.25),rect(-1.98,-.1,.79,2.25),rect(.06,1.93,.79,2.25),rect(2.1,4.0,.79,2.25)],
 [rect(-4.0,-2.12,.5,2.2),rect(-1.98,-.1,.5,2.2),rect(.06,.98,.5,2.2),rect(2.1,3.94,.5,2.2)]]
// Forecourt. Tops above the floor, all measured but the east end.
export const steps={from:13.86,tread:.36,count:9,half:5.1,foot:.19}
steps.rise=(F-steps.foot)/steps.count;steps.to=steps.from+(steps.count-1)*steps.tread
export const low=-.45
const plates=[[-5.35,5.55,OUT,13.86,0],[-5.98,-5.35,OUT,13.6,-.15],[-6.52,-5.98,OUT,13.6,-.3],[5.55,7.47,OUT,14.7,-.15]]
const decks=[[-11.5,11.3,-11.5,OUT],[-14.2,-5.1,OUT,16.75],[5.1,8.95,OUT,16.75],[8.95,12.9,OUT,13.6]]
// Height of the walkable stone above the middle of the terrain, null outside.
export function deck(u,v){
 if(v>steps.from-1e-6&&Math.abs(u)<=steps.half+.1&&v<steps.to+.001)return F-steps.rise*(1+Math.floor((v-steps.from)/steps.tread))
 for(const [a,b,c,d,y] of plates)if(u>=a&&u<=b&&v>=c-.2&&v<=d)return F+y
 for(const [a,b,c,d] of decks)if(u>=a&&u<=b&&v>=c&&v<=d)return F+low
 return null
}
// Lawn rises to the paving behind and beside the church and falls to the street.
export function mound(u,v){
 // Steeper on the east side, where the parish house stands on the natural ground.
 const dx=Math.max(-11.5-u,(u-11.3)*1.85,0),dz=Math.max(-11.5-v,v-8.6,0),d=Math.hypot(dx,dz)
 if(d>8.4)return 0
 const t=1-d/8.4
 return (F+low-.07)*t*t*(3-2*t)
}
export const terraceWalls=[[-14.2,8.7,-14.2,16.75],[-14.2,16.75,-5.1,16.75],[5.1,16.75,8.95,16.75],[8.95,16.75,8.95,13.6],[8.95,13.6,12.9,13.6],[12.9,13.6,12.9,9.4]]
// Fluted white boxes on the walls: u, v, turned.
export const pots=[[-13.98,9.6,1],[-13.98,12.1,1],[-13.98,15.3,1],[-12.4,16.55,0],[-10.7,16.55,0],[-9,16.55,0],[-6.2,16.55,0],[6.3,16.55,0],[8,16.55,0],[10.1,13.4,0],[12,13.4,0]]
export const bell={u:-12.95,v:12.83,top:24.39}
export const cross={u:-6.65,v:17.42}
export const trough=[-8.75,-5.4,18.75,20]

// Roof planes as polygons for the copper, their underside and the seams.
export function roofPlanes(){
 const {apex,hip,eave,foot,nose,ridge,inner,fold}=shell,out=[]
 for(let k=0;k<4;k++)for(const i of [-1,1]){
  const at=turn(k),cap=at(0,apex,0),corner=at(i*hip,eave,hip),rake=at(i*foot,eave,hip),f=at(0,inner,fold),n=at(0,ridge,nose)
  const order=l=>i>0?l:l.reverse()
  out.push({k,i,kind:'main',points:order([cap,f,rake,corner]),cap,corner,rake,fold:f,nose:n},
   {k,i,kind:'gable',points:order([f,n,rake]),cap,corner,rake,fold:f,nose:n})
 }
 return out
}
// Underside at q, cut at the lining so nothing reaches into the wall.
export const ceilingAt=(u,v)=>{
 const a=Math.abs(u),b=Math.abs(v)
 return Math.max(pyramid(Math.max(a,b)),gable(a,b),gable(b,a))-TH
}

export function shellParts({T,b,terrain}){
 const flat=(k,key,outline,q,holes=[],inside=false)=>{
  const at=turn(k),V=l=>l.map(([p,y])=>new T.Vector2(p,y)),all=[outline,...holes.map(h=>[...h].reverse())]
  const points=all.flat(),tris=holes.length?T.ShapeUtils.triangulateShape(V(all[0]),all.slice(1).map(V)):outline.slice(2).map((_,i)=>[0,i+1,i+2])
  for(const t of tris){
   let [x,y,z]=t.map(i=>points[i])
   if((y[0]-x[0])*(z[1]-x[1])-(z[0]-x[0])*(y[1]-x[1])<0)[y,z]=[z,y]
   const c=[x,y,z].map(([p,h])=>at(p,F+h,q))
   b.poly(key,...(inside?c.reverse():c))
  }
 }
 // Side faces of a hole, seen from within it.
 const reveal=(k,key,o,q,Q)=>{const at=turn(k);o.forEach((a,i)=>{const c=o[(i+1)%o.length];b.poly(key,at(a[0],F+a[1],Q),at(c[0],F+c[1],Q),at(c[0],F+c[1],q),at(a[0],F+a[1],q))})}
 function ring(k,key,o,w,q,back,inside=false){
  const at=turn(k),n=inset(o,w)
  o.forEach((a,i)=>{
   const j=(i+1)%o.length,c=[at(a[0],F+a[1],q),at(o[j][0],F+o[j][1],q),at(n[j][0],F+n[j][1],q),at(n[i][0],F+n[i][1],q)]
   b.poly(key,...(inside?c.reverse():c))
   const r=[at(n[i][0],F+n[i][1],back),at(n[j][0],F+n[j][1],back),at(n[j][0],F+n[j][1],q),at(n[i][0],F+n[i][1],q)]
   b.poly(key,...(inside?r.reverse():r))
  })
  return n
 }
 const boxK=(k,key,p,P,y,Y,q,Q,skip)=>b.box(key,[p,F+y,q],[P,F+Y,Q],{at:([p,y,q])=>turn(k)(p,y,q),skip})
 // Gable wall at q: a triangle under the soffit.
 const peak=gable(0,OUT)-TH-F,fall=(gable(0,OUT)-gable(1,OUT))
 const outline=foot=>[[-(peak-foot)/fall,foot],[(peak-foot)/fall,foot],[0,peak]]
 const innerPeak=gable(0,IN)-TH-F
 const lining=[[-innerPeak/fall,0],[innerPeak/fall,0],[0,innerPeak]]
 for(let k=0;k<4;k++){
  const south=!k,panes=south?glazing.south:glazing.side,open=[...panes,...doors[k],...(south?[entrance]:[])]
  // The entrance touches the floor, the wall below it is the edge of the landing.
  const wall=outline(south?0:low)
  const cut=open.map(h=>h===entrance?h.map(([p,y])=>[p,Math.max(.002,y)]):h)
  flat(k,south?'cream':'render',wall,OUT,cut)
  flat(k,'lining',lining,IN,(south?[...panes,cut.at(-1)]:panes),true)
  for(const h of [...panes,...(south?[cut.at(-1)]:doors[k])])reveal(k,'frame',h,OUT,IN)
  if(!south)boxK(k,'plinth',-7.35,7.35,low-.05,-.1,OUT-.02,OUT+.035,'nb')
  for(const [j,o] of panes.entries()){
   const n=ring(k,'frame',o,.075,OUT-.045,OUT-.1)
   ring(k,'lining',o,.075,IN-.03,IN+.02,true)
   flat(k,south?'portal':'outside',n,OUT-.092)
   const bar=bars[south?'south':'side'].find(([i])=>i===j)
   if(bar){const x=o.map(p=>p[0]);boxK(k,'frame',Math.min(...x)+.05,Math.max(...x)-.05,bar[1]-.045,bar[1]+.045,south?IN+.0:OUT-.09,OUT-.05,south?'':'n');if(!south)boxK(k,'lining',Math.min(...x)+.05,Math.max(...x)-.05,bar[1]-.04,bar[1]+.04,IN-.02,IN+.02,'s')}
   if(j<3&&(south||j<2)){const x=o.map(p=>p[0]);boxK(k,'sill',Math.min(...x)-.05,Math.max(...x)+.05,o[0][1]-.045,o[0][1],OUT-.05,OUT+.06,'n')}
  }
  for(const o of doors[k]){
   const [[p,y],[P],[,Y]]=o,n=ring(k,'frame',o,.06,OUT-.02,OUT-.07)
   flat(k,'leaf',n,OUT-.065)
   for(const [c,d] of [[.16,.9],[1.04,1.98]])boxK(k,'leaf',p+.17,P-.17,y+c,y+d,OUT-.066,OUT-.05,'n')
   boxK(k,'tube',P-.14,P-.11,1.02,1.16,OUT-.066,OUT-.0,'n')
   boxK(k,'slab',p-.08,P+.08,low-.02,y,OUT,OUT+.34,'nb')
  }
  for(const o of [...fields[k],...(south?[]:[slope,mirror(slope)])]){
   flat(k,'joint',o,OUT+.003);const n=inset(o,.035);flat(k,'panel',n,OUT+.016)
   const at=turn(k);n.forEach((a,i)=>{const c=n[(i+1)%n.length];b.poly('panel',at(a[0],F+a[1],OUT+.003),at(c[0],F+c[1],OUT+.003),at(c[0],F+c[1],OUT+.016),at(a[0],F+a[1],OUT+.016))})
  }
  // Boarded soffit between wall and verge, then the board along the edge.
  const at=turn(k)
  for(const i of [-1,1]){
   const order=l=>i>0?l:l.reverse(),g=(p,q)=>at(i*p,gable(p,q)-TH,q),e=(peak-low)/fall
   b.poly('soffit',...order([g(0,OUT),g(e,OUT),at(i*shell.foot,shell.eave-TH,shell.hip),at(0,shell.ridge-TH,shell.nose)]))
   b.poly('verge',...order([at(0,shell.ridge-TH,shell.nose),at(i*shell.foot,shell.eave-TH,shell.hip),at(i*shell.foot,shell.eave-.03,shell.hip),at(0,shell.ridge-.03,shell.nose)]))
   // The low corner: eave board and the concrete gutter that takes the water of the valley.
   b.poly('verge',...order([at(i*shell.foot,shell.eave-TH,shell.hip),at(i*shell.hip,shell.eave-TH,shell.hip),at(i*shell.hip,shell.eave-.03,shell.hip),at(i*shell.foot,shell.eave-.03,shell.hip)]))
   if(south)continue
   const s=(p,P,y,Y,q,Q,key,skip)=>boxK(k,key,Math.min(i*p,i*P),Math.max(i*p,i*P),y,Y,q,Q,skip)
   s(7.5,8.72,low,low+.05,9.98,10.1,'slab','b');s(7.5,7.62,low,low+.05,9.3,9.98,'slab','b')
   s(7.62,8.72,low-.02,low+.004,9.3,9.98,'joint','nsewb')
   for(let j=0;j<7;j++)s(7.7+j*.15,7.75+j*.15,low,low+.018,9.3,9.98,'iron','b')
   s(8.74,9.16,low,low+.3,9.24,10.12,'slab','b')
  }
 }
 // Canopy over the entrance, with a drip edge and a white underside.
 boxK(0,'slab',-3.03,3.03,2.46,2.64,OUT,10.34,'nb');boxK(0,'coping',-3.05,3.05,2.6,2.67,10.28,10.37)
 flat(0,'soffit',rect(-3.03,3.03,0,0),OUT)
 b.poly('soffit',[-3.03,F+2.46,OUT],[3.03,F+2.46,OUT],[3.03,F+2.46,10.34],[-3.03,F+2.46,10.34])
 // Fixed white leaves with a narrow pane beside the two that open.
 for(const i of [-1,1]){
  const l=(key,p,P,y,Y,q,Q,skip='n')=>boxK(0,key,Math.min(i*p,i*P),Math.max(i*p,i*P),y,Y,q,Q,skip)
  l('frame',1.4,1.49,0,2.4,OUT-.12,OUT-.02,'b');l('frame',2.88,2.97,0,2.4,OUT-.12,OUT-.02,'b')
  for(const p of [1.49,2.185]){
   l('leaf',p+.002,p+.692,.004,2.37,OUT-.09,OUT-.045,'')
   l('glass',p+.28,p+.42,.75,2.12,OUT-.046,OUT-.04);l('joint',p+.26,p+.44,.73,2.14,OUT-.047,OUT-.0435)
   for(const [y,Y] of [[.14,.62]])l('leaf',p+.12,p+.57,y,Y,OUT-.046,OUT-.034)
  }
  l('mat',.45,1.35,.0,.018,9.32,9.86,'b')
 }
 boxK(0,'frame',-2.97,2.97,2.355,2.42,OUT-.12,OUT-.02,'')
 // Neutral board right of the door. Its lettering is not readable in the film.
 boxK(0,'panel',3.7,5.12,1.47,1.88,OUT,OUT+.035,'n')
 // Slate landing, steps, two side ledges.
 const top=(key,a,b0,c,d,y,side=key)=>{b.poly(key,[a,y,d],[b0,y,d],[b0,y,c],[a,y,c]);if(side)b.box(side,[a,F+low-.6,c],[b0,y,d],{skip:'tbn'})}
 for(const [a,B,c,d,y] of plates)top('slate',a,B,c,d,F+y,'slateDark')
 for(let j=0;j<steps.count-1;j++){
  const y=F-(j+1)*steps.rise,z=steps.from+j*steps.tread
  top('slate',-steps.half,steps.half,z,z+steps.tread,y,null)
  b.poly('slateDark',[-steps.half,y-steps.rise-.02,z+steps.tread],[steps.half,y-steps.rise-.02,z+steps.tread],[steps.half,y-.035,z+steps.tread],[-steps.half,y-.035,z+steps.tread])
  // Worn lip of the slab, a little proud of the riser.
  b.box('slate',[-steps.half,y-.035,z+steps.tread-.02],[steps.half,y+.002,z+steps.tread+.018],{skip:'nb'})
 }
 b.box('slate',[-steps.half,F-.035,steps.from-.02],[steps.half,F+.002,steps.from+.018],{skip:'nb'})
 // Worn slabs laid with open joints. Each lies a few millimetres off its neighbour.
 let seed=77
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),joints=[]
 function lay(a,B,c,d,nu,nv,drop=()=>false){
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const x=a+(B-a)*i/nu,X=a+(B-a)*(i+1)/nu,z=c+(d-c)*j/nv,Z=c+(d-c)*(j+1)/nv
   if(drop((x+X)/2,(z+Z)/2))continue
   const y=F+low-.012*rnd(),t=()=>(rnd()-.5)*.008,g=.014
   b.poly('deck',[x+g,y+t(),Z-g],[X-g,y+t(),Z-g],[X-g,y+t(),z+g],[x+g,y+t(),z+g])
   for(let n=0;n<3;n++)joints.push(rnd()<.5?[x+(X-x)*rnd(),z]:[x,z+(Z-z)*rnd()])
  }
  b.poly('soil',[a,F+low-.03,d],[B,F+low-.03,d],[B,F+low-.03,c],[a,F+low-.03,c])
 }
 lay(-11.5,-9.1,-11.5,9,1,9);lay(9.1,11.3,-11.5,9,1,9);lay(-9.1,9.1,-11.5,-9.1,8,1)
 lay(-14.2,-6.52,9,16.75,3,3);lay(-6.52,-5.1,13.6,16.75,1,1)
 lay(7.47,8.95,9,16.75,1,3);lay(5.1,7.47,14.7,16.75,1,1);lay(8.95,12.9,9,13.6,2,2)
 const edge=(a,B,c,d)=>{b.poly('slab',[a,F+low-.4,c],[B,F+low-.4,d],[B,F+low,d],[a,F+low,c])}
 edge(-11.5,-11.5,-11.5,8.7);edge(11.3,-11.5,-11.5,-11.5);edge(11.3,11.3,9.4,-11.5)
 // Retaining wall of rough slabs with a coping.
 for(const [a,c,B,d] of terraceWalls){
  const len=Math.hypot(B-a,d-c),n=Math.max(1,Math.round(len/1.55)),dx=(B-a)/len,dz=(d-c)/len
  const at=([s,y,t])=>[a+dx*s-dz*t,y,c+dz*s+dx*t]
  for(let i=0;i<n;i++){
   const s=len*i/n,S=len*(i+1)/n,m=[(s+S)/2*dx+a,(s+S)/2*dz+c],y=terrain(...m)+(m[1]<14?mound(...m):0)-.25
   b.box('wall',[s+.008,y,-.1],[S-.008,F-.37,.1+.012*rnd()],{at,skip:'tb'})
  }
  b.box('joint',[.1,-.1,-.07],[len-.1,F-.37,.07],{at,skip:'tb'})
  for(const [u,v] of [[a,c],[B,d]])b.box('wall',[u-.125,Math.min(0,terrain(u,v))-.2,v-.125],[u+.125,F-.37,v+.125],{skip:'tb'})
  b.box('coping',[-.13,F-.37,-.15],[len+.13,F-.3,.15],{at})
 }
 // Cheeks of the stairs, up to the terraces on both sides.
 for(const i of [-1,1]){
  b.box('wall',[i>0?5.1:-5.3,-.2,13.6],[i>0?5.3:-5.1,F-.45,16.7],{skip:'b'})
  b.box('coping',[i>0?5.08:-5.34,F-.45,13.86],[i>0?5.34:-5.08,F-.38,16.9])
 }
 // Hand rail on the east terrace.
 for(const u of [9.4,10.55,11.7])b.bar('tube',[u,F+low,12.95],[u,F+low+.95,12.95],.045)
 for(const h of [.5,.95])b.bar('tube',[9.4,F+low+h,12.95],[11.7,F+low+h,12.95],.04)
 // Empty concrete basin left of the steps.
 {const [a,B,c,d]=trough,g=Math.min(terrain(a,c),terrain(B,d))-.1,h=g+.95
  b.box('slab',[a,g,c],[B,h,c+.16],{skip:'b'});b.box('slab',[a,g,d-.16],[B,h,d],{skip:'b'})
  b.box('slab',[a,g,c+.16],[a+.16,h,d-.16],{skip:'bns'});b.box('slab',[B-.16,g,c+.16],[B,h,d-.16],{skip:'bns'})
  b.poly('soil',[a,h-.22,d],[B,h-.22,d],[B,h-.22,c],[a,h-.22,c])}
 // White memorial cross in front of the terrace wall.
 {const {u,v}=cross,g=terrain(u,v)-.05,w=.105
  b.box('coping',[u-.34,g,v-.34],[u+.34,g+.32,v+.34],{skip:'b'})
  b.box('paint',[u-w,g+.32,v-w],[u+w,F+7.25,v+w],{skip:'b'})
  b.box('paint',[u-1.34,F+5.84,v-w+.001],[u-w,F+6.05,v+w-.001],{skip:'e'});b.box('paint',[u+w,F+5.84,v-w+.001],[u+1.34,F+6.05,v+w-.001],{skip:'w'})}
 // Slatted bench beside the tower.
 for(const u of [-11.7,-9.95]){b.box('iron',[u-.03,F+low,14.1],[u+.03,F+low+.42,14.6],{skip:'b'});b.bar('iron',[u,F+low+.4,14.12],[u,F+low+.85,14.0],.05)}
 for(let j=0;j<5;j++)b.box('bench',[-11.85,F+low+.42,14.12+j*.1],[-9.8,F+low+.455,14.2+j*.1])
 for(let j=0;j<3;j++)b.box('bench',[-11.85,F+low+.52+j*.12,14.05-j*.02],[-9.8,F+low+.61+j*.12,14.08-j*.02])
 return {joints}
}

// Free standing tower: a shaft of four fins that opens into a platform, a white portal
// frame with the cross, two sheet wings and the bells.
export function towerParts({T,b}){
 const {u,v}=bell,A=.31,L=.86,y0=F+low-.02,at=([x,y,z])=>[u+x,y,v+z]
 const star=(l,m)=>[[l,-A],[l,A],[A,A],[A,m],[-A,m],[-A,A],[-l,A],[-l,-A],[-A,-A],[-A,-m],[A,-m],[A,-A]].reverse()
 const ring=(o,y,O,Y,key)=>o.forEach((p,i)=>{const j=(i+1)%o.length;b.poly(key,at([p[0],y,p[1]]),at([o[j][0],y,o[j][1]]),at([O[j][0],Y,O[j][1]]),at([O[i][0],Y,O[i][1]]))})
 const slim=star(L,L),wide=star(1.27,1.13)
 ring(slim,y0,slim,F+17.65,'paint');ring(slim,F+17.65,wide,F+18.4,'paint')
 // Paving at the foot, box with the cable in the north-west recess.
 b.box('coping',[u-1.15,F+low,v-1.15],[u+1.15,F+low+.03,v+1.15],{skip:'b'})
 b.box('panel',[u-A-.34,F+1.2,v-A-.22],[u-A-.02,F+1.7,v-A],{skip:'s'});b.bar('joint',[u-A-.05,F+low,v-A-.04],[u-A-.05,F+17.4,v-A-.04],.03)
 b.box('slab',[u-1.3,F+18.22,v-1.06],[u+1.3,F+18.4,v+1.06])
 // Posts and the inverted V. One outline for the frame, half a metre deep.
 const o=[[-1.27,18.4],[-.83,18.4],[-.83,20.68],[0,21.34],[.83,20.68],[.83,18.4],[1.27,18.4],[1.27,20.82],[.13,21.88],[-.13,21.88],[-1.27,20.82]],D=.24
 const faces=T.ShapeUtils.triangulateShape(o.map(p=>new T.Vector2(...p)),[])
 for(const t of faces){const c=t.map(i=>o[i]);b.poly('paint',...c.map(([x,y])=>at([x,F+y,D])));b.poly('paint',...c.map(([x,y])=>at([x,F+y,-D])).reverse())}
 o.forEach((p,i)=>{const n=o[(i+1)%o.length];b.poly('paint',at([p[0],F+p[1],-D]),at([n[0],F+n[1],-D]),at([n[0],F+n[1],D]),at([p[0],F+p[1],D]))})
 for(const s of [-1,1]){
  // Stub in front of the platform, the end of the third and fourth fin.
  b.box('paint',[u-A,F+18.39,v+Math.min(s*.84,s*1.13)],[u+A,F+19.4,v+Math.max(s*.84,s*1.13)],{skip:'b'})
  // Corrugated wing falling outward, with its frame and a closed underside.
  const y=z=>F+20.9-.42*(z-.24)/1.2,n=17,w=1.22,W=[]
  for(let i=0;i<=2*n;i++)W.push([-w+w*i/n,i%2?.035:0])
  const wing=(x,z,h)=>at([x,y(z)+h,s*z])
  for(let i=0;i<2*n;i++){const [x,h]=W[i],[X,H]=W[i+1],q=[wing(x,1.44,h),wing(X,1.44,H),wing(X,.24,H),wing(x,.24,h)];b.poly('sheet',...(s>0?q:q.reverse()))}
  const under=[wing(-w,.24,-.1),wing(w,.24,-.1),wing(w,1.42,-.1),wing(-w,1.42,-.1)];b.poly('joint',...(s>0?under:under.reverse()))
  b.bar('panel',wing(-w,1.43,-.05),wing(w,1.43,-.05),.05,.11)
  for(const x of [-w,w])b.bar('panel',wing(x,.24,-.05),wing(x,1.43,-.05),.04,.11)
  // Rail of tubes around the platform.
  for(let j=0;j<4;j++){
   const h=F+18.62+j*.24
   b.bar('tube',at([-1.24,h,s*1]),at([-A,h,s*1]),.035);b.bar('tube',at([A,h,s*1]),at([1.24,h,s*1]),.035)
   for(const x of [-1.24,1.24])b.bar('tube',at([x,h,s*D]),at([x,h,s*1]),.035)
  }
  for(const x of [-1.24,-.78,.78,1.24])b.bar('tube',at([x,F+18.4,s*1]),at([x,F+19.36,s*1]),.04)
 }
 // Cross on the apex.
 const c=.115
 b.box('paint',[u-c,F+21.8,v-c],[u+c,F+24.39,v+c],{skip:'b'})
 b.box('paint',[u-.78,F+23.43,v-c+.001],[u-c,F+23.66,v+c-.001],{skip:'e'});b.box('paint',[u+c,F+23.43,v-c+.001],[u+.78,F+23.66,v+c-.001],{skip:'w'})
 // Beam that carries the bells.
 b.box('iron',[u-.83,F+20.12,v-.07],[u+.83,F+20.28,v+.07])
 // Ladder with hoops on the north fin.
 const z=v-L-.16
 for(const x of [-.2,.2])b.bar('tube',[u+x,F+2.6,z],[u+x,F+18.9,z],.035)
 for(let h=2.75;h<18.2;h+=.3)b.bar('tube',[u-.2,F+h,z],[u+.2,F+h,z],.022)
 for(let h=4.8;h<18.4;h+=1.13){
  let last
  for(let j=0;j<=6;j++){const a=Math.PI*j/6,p=[u-.34*Math.cos(a),F+h,z-.62*Math.sin(a)];if(last)b.bar('tube',last,p,.02,.035);last=p}
 }
 for(let h=3.2;h<18;h+=2.4)for(const x of [-.2,.2])b.bar('tube',[u+x,F+h,z],[u+x,F+h,v-L],.03)
}

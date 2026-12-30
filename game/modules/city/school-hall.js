// Grounds of Gimnazija and Mješovita srednja škola: the balloon hall on the axis of the court it
// covers, the two car parks beside it, the car park by the entrance, the plaza, the two
// polytunnels and the painted panels of the workshop hall. Plan from the drone photograph of
// March 2024, rectified on five map outlines (about 1 m, 2 m at the far edge), and the drone
// film. The hall itself from the press photographs of February 2025. See schools.md.
import {kit,finishOf,turned,place,plan,inside,runs} from './school-kit.js'
import {approachHeight,approachCars,schoolApproach} from './school-approach.js'
import {sprayed} from './school-graffiti.js'
const {hypot,min,max,abs,PI,cos,sin,round,ceil}=Math
const flat={x:0,z:0,c:1,s:0}
// The fence between court and car park runs 13 degrees off north, like all buildings of the campus
// that face Meše Selimovića. The earlier model stood exactly north to south.
export const hall={frame:turned(241.8,-112,13*PI/180),half:11.2,long:22.2,bays:12,spring:2.9,rise:6.3}
const H=hall.frame
export const hallOutline=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>place(H,a*(hall.half+.15),b*(hall.long+.15)))
export const west=[[199.6,-130.4],[205,-130.6],[224.4,-134.9],[230.2,-135.8],[240.6,-90.6],[236.6,-86],[231.6,-75.2],[214.6,-69.6],[207.2,-81.6],[206.4,-90],[199.6,-101],[203.6,-113],[199.4,-126]]
export const east=[[249.4,-138.5],[288.6,-139.6],[288.2,-87.4],[259.6,-87.8]]
export const front=[[108.6,-88],[117,-97.6],[135.4,-104],[141.2,-91.6],[127.4,-79.2],[129.6,-62.6],[118.4,-58.8],[106.8,-82]]
const drives=[[251.4,4.6],[268,4.6],[284.4,4.6]]
const plaza=[[128.4,-62.4],[139.4,-66],[144.6,-57.6],[131.4,-53]],path=[[137.6,-103.2],[140.2,-104.2],[148,-73.4],[145.6,-72.6]]
const island=(k=1)=>Array.from({length:20},(_,i)=>{const a=i*PI/10,u=4.6*k*cos(a),v=1.7*k*sin(a),c=cos(-.33),s=sin(-.33);return [123.6+u*c-v*s,-81.2+u*s+v*c]})
const old=(x,z)=>x>=200&&x<296&&z>=-143&&z<=-80&&x>201+(z+138)*.33
const car=(x,z,h)=>[x,z,PI-h*PI/180]
const rows=[]
{
 // Left aisle along the fence, right aisle along the east edge, as painted in the film.
 const R=turned(286,-114,-1*PI/180)
 for(let i=0;i<17;i++){rows.push([H,16.6,-23+i*2.5,1],[H,27.2,-21.6+i*2.5,-1]);rows.push([R,-.4,-22.8+i*2.5,-1],[R,-11.4,-22.8+i*2.5,1])}
}
const inEast=rows.filter(([f,s,t])=>{const a=place(f,s,t);return inside(east,...a)&&(f===H||a[0]>plan1(a[1])+5.6)})
function plan1(z){return place(H,29.6,(z+112)/cos(13*PI/180))[0]-2.6}
let seed=4711
const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647
const stalls=inEast.map(([f,s,t,k])=>({p:place(f,s,t),a:Math.atan2(f.c,-f.s)+(k<0?PI:0),f,s,t}))
export const hallCars=[
 ...stalls.filter(()=>rnd()<.4).map(({p,a})=>[...p,a+(rnd()-.5)*.05]),
 // row against the hall, and the cars that the photograph of 2024 shows by the entrance
 ...[-18.6,-15.9,-13.2,-10.4,-7.8,-2.2,.6,3.4,6,11.5,14.2].map(t=>[...place(H,-14.6,t),Math.atan2(H.c,-H.s)+(t%2>1?PI:0)]),
 ...approachCars,
 ...[[110.8,-82,70],[119,-83.4,0],[122.6,-86,25],[125.3,-86,25],[121.3,-77.6,75],[124.6,-75.8,80],[131.6,-85.8,72],[113,-76.4,65],[114,-73.8,65],[115.6,-70.2,65],[116.8,-67.4,62],[118,-64.8,60],[122.8,-66.4,0]].map(q=>car(...q))
]
export const hallPaved=(x,z)=>!!approachHeight(x,z)||x>100&&x<292&&z>-143&&z<-50&&(inside(west,x,z)||inside(east,x,z)||drives.some(([a,w])=>abs(x-a)<w/2&&z<-138&&z>-141)||inside(front,x,z)&&!inside(island(),x,z)||inside(plaza,x,z)||inside(path,x,z))&&!inside(hallOutline,x,z)
export function prepareHall(D){
 const box=(x,z)=>x>98&&x<296&&z>-146&&z<-20
 D.trees=D.trees.filter(([x,z])=>!box(x,z)||!(inside(west,x,z)||inside(east,x,z)||inside(front,x,z)||inside(plaza,x,z)||inside(path,x,z)||inside(hallOutline,x,z)))
 D.trees.push([204.6,-125.6,6.2],[207.4,-123.2,5.6],[206.8,-112.4,7.4],[131.4,-83.2,8.6,'spruce'],[134.2,-80.4,9.4,'spruce'],[135.8,-77.4,8.2,'spruce'],[150.8,-101,7.2])
}
// The former turquoise hall, its fence, parking and cars come from sites.js. It is taken over here.
function takeOver({D,scene},works){
 const was=scene.getObjectByName?.('Balon sala · Meše Selimovića')
 if(was)was.parent.remove(was)
 const hit=D.blocks.filter(([p,id])=>id===0&&p.length===4&&old(...p.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4],[0,0])))
 const c=place(H,0,0)
 hit.forEach((b,i)=>{b[0]=i?[[c[0],c[1]],[c[0]+.1,c[1]],[c[0],c[1]+.1]]:hallOutline.map(p=>p.slice())})
 if(!hit.length)D.blocks.push([hallOutline.map(p=>p.slice()),0])
 if(works){
  for(const key of ['cars','stalls'])if(works[key]){const rest=works[key].filter(q=>!old(q[0],q[1]));works[key].length=0;works[key].push(...rest)}
  for(const key of ['paved','height','excludes'])if(works[key]){const f=works[key];works[key]=(x,z)=>old(x,z)?(hallPaved(x,z)?(key==='height'?.16:true):key==='height'?0:false):f(x,z)}
  for(const q of works.places||[])if(/^Balon sala/.test(q[0])){const p=place(H,-24,-9),t=place(H,-2,3);q.splice(1,4,...p,Math.atan2(t[0]-p[0],p[1]-t[1]),.1)}
 }
 return !!was
}
export function schoolHall(city,body,detail,works){
 schoolApproach(city)
 const {T,D}=city,took=takeOver(city,works),W=kit(city,flat),K=kit(city,H),Q=.15
 const stripe=(k,f,s,t,l=2.35)=>k.pave('line',[[-l,-.05],[l,-.05],[l,.05],[-l,.05]].map(([a,b])=>place(f,s+a,t+b)),Q+.012,{step:9})
 const blob=(s,t,r,k=1,a=0,n=16)=>W.ring(0,0,1,n).map(([x,z],i)=>{const e=r*(1+.16*sin(i*1.35+s)+.09*sin(i*2.24+t)),u=x*e,v=z*e*k;return [s+u*cos(a)-v*sin(a),t+u*sin(a)+v*cos(a)]})
 // ---- ground
 W.pave('lot',west,Q,{skirt:'slabOld'});W.pave('asphalt',east,Q,{skirt:'slabOld'});W.pave('asphalt',front,Q,{skirt:'kerb'})
 for(const [x,w] of drives)W.pave('asphalt',[[x-w/2,-141.4],[x+w/2,-141.4],[x+w/2,-138.4],[x-w/2,-138.4]],Q,{step:2,skirt:'slabOld'})
 W.pave('lot',[[196.2,-134.2],[204.4,-136],[205.4,-130],[199.4,-130]],Q+.005,{step:2,skirt:'slabOld'})
 for(const [x,z,r,k,a] of [[214,-122,4.2,.5,.4],[211.6,-104,3.6,.55,1],[222,-96,3.8,.45,.7],[219,-83,3,.5,.2]])W.pave('gravel',blob(x,z,r,k,a,22),Q+.011,{step:3})
 for(const [x,z,r,k,a] of [[218,-112,3,.45,.6],[208.6,-119,2.6,.5,.3],[264,-121,3.4,.4,.5],[279,-104,2.8,.4,.9],[271,-94,3,.45,.2],[117,-87.6,2.4,.5,.4],[128,-92.6,2.8,.4,.3],[121,-70.6,2.2,.5,1]])W.pave('asphaltMark',blob(x,z,r,k,a,20),Q+.008,{step:3})
 for(const q of stalls)stripe(W,q.f,q.s,q.t-1.25)
 W.pave('lawn',island(),Q+.1,{skirt:'kerb',step:3});W.kerb('kerb',[...island(1.03),island(1.03)[0]],.1,Q+.12)
 W.kerb('kerb',[...front.slice(3),front[0]],.12,Q+.1)
 W.pave('paving',path,.12,{skirt:'kerb',step:3});W.pave('paving',plaza,.13,{skirt:'kerb',step:3})
 // Small blue pool and the planter with a shrub on the plaza.
 {
  const at=(x,z,r,h,key)=>{const f=turned(x,z,.33),k=kit(city,f),y=k.g(0,0)+.1;for(const [a,b,c,d] of [[-r,-r,r,-r+.18],[-r,r-.18,r,r],[-r,-r+.18,-r+.18,r-.18],[r-.18,-r+.18,r,r-.18]])k.box('white',a,y,b,c,y+h,d,'b');k.poly(key,[[-r+.18,y+h-.12,-r+.18],[r-.18,y+h-.12,-r+.18],[r-.18,y+h-.12,r-.18],[-r+.18,y+h-.12,r-.18]],[0,1,0]);k.finish(body,detail,finishOf(city),'SŠ trg')}
  at(137.4,-59.8,1.7,.42,'hoopBlue');at(131.9,-57.4,1.25,.6,'earth')
  D.campusBeds??=[];for(const [a,b] of [[-.3,.2],[.4,-.3]])D.campusBeds.push([0,131.9+a,W.g(131.9,-57.4)+.55,-57.4+b,.8,a])
 }

 // ---- the hall
 const {half:r,long:L,bays,spring,rise}=hall
 const base=max(...[[-r,-L],[r,-L],[r,L],[-r,L]].map(p=>K.g(...p)))+.12
 const low=min(...[[-r,-L],[r,-L],[r,L],[-r,L]].map(p=>K.g(...p)))-.4,S=base+spring
 const arch=a=>[-r*cos(a),rise*Math.sin(a)**.92]
 // Membrane bay by bay: drawn tight over the trusses, blown out a little between them.
 {
  const p=[],index=[],uv=[],m=30,n=6,pitch=2*L/bays
  for(let b=0;b<bays;b++){
   const from=p.length/3
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const a=PI*j/m,[s,h]=arch(a),t=-L+pitch*(b+i/n)
    // a purlin holds the cloth at a third of the arc on both sides
    const k=(.2+.1*abs(sin(a*3)))*sin(PI*i/n)*sin(a)**.35,[x,z]=place(H,s*(1+k/r),t)
    p.push(x,S+h+k*sin(a),z);uv.push(a*r,t)
   }
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=from+i*(m+1)+j;index.push(q,q+m+1,q+1,q+1,q+m+1,q+m+2)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
  // Outside must look out: turn the faces when the first normal points down.
  const N=g.attributes.normal;if(N.getY?.(16)<0){for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];g.setIndex(index);g.computeVertexNormals()}
  const o=new T.Mesh(g,finishOf(city)('membrane'));o.name='Balon sala SŠ · platno';o.castShadow=o.receiveShadow=true;body.add(o)
  for(let b=0;b<=bays;b++){
   const t=-L+pitch*b
   for(let j=0;j<12;j++){const [s,h]=arch(PI*j/12),[u,v]=arch(PI*(j+1)/12);K.bar('membraneSeam',[s*1.002,S+h+.01,t],[u*1.002,S+v+.01,t],.07,.03,false)}
  }
 }
 const sideDoor=[1.2,4]
 for(const k of [-1,1]){
  const x=k*r
  K.box('slabOld',min(x-.18,x+.18),low,-L-.1,max(x-.18,x+.18),base+.16,L+.1,'b')
  // Green side sheet, welted at the trusses. The way in is on the west side.
  const parts=k<0?[[-L,sideDoor[0]],[sideDoor[1],L]]:[[-L,L]]
  for(const [a,b] of parts)K.poly('membraneGreen',[[x,base+.16,a],[x,base+.16,b],[x,S-.32,b],[x,S-.32,a]],[k,0,0])
  // White hem with its rope line.
  K.poly('membraneSeam',[[x*1.004,S-.36,-L],[x*1.004,S-.36,L],[x*1.002,S+.02,L],[x*1.002,S+.02,-L]],[k,0,0])
  K.bar('steel',[x*1.006,S-.36,-L],[x*1.006,S-.36,L],.03,.03)
  for(let b=0;b<=bays;b++)K.fine(()=>K.bar('greenDark',[x*1.003,base+.16,-L+2*L*b/bays],[x*1.003,S-.36,-L+2*L*b/bays],.05,.02,false))
 }
 {
  const [a,b]=sideDoor,x=-r
  K.poly('room',[[x+1.4,base,a],[x+1.4,base,b],[x+1.4,S-.32,b],[x+1.4,S-.32,a]],[-1,0,0]);for(const t of [a,b])K.poly('greenDark',[[x,base,t],[x+1.4,base,t],[x+1.4,S-.32,t],[x,S-.32,t]],[0,0,t===a?1:-1])
  for(let i=0;i<5;i++)K.tube('membraneGreen',[[x-.05,base+.2,b+.08+i*.1],[x-.04,S-.4,b+.04+i*.05]],.07,6)
  K.box('steel',x-.03,base,a-.04,x+.05,S-.3,a+.04);K.box('step',x-1.5,low,a-.3,x-.18,base+.05,b+.3,'b')
 }
 // Gable cloths, green over the full arch, with vertical welts.
 for(const k of [-1,1]){
  const t=k*L,q=[[-r,base,t]];for(let j=0;j<=24;j++){const [s,h]=arch(PI*j/24);q.push([s,S+h-.03,t])}q.push([r,base,t])
  K.poly('membraneGreen',q,[0,0,k]);K.box('slabOld',-r,low,t-.18,r,base+.16,t+.18,'b')
  for(let s=-9;s<=9;s+=1.8){const h=rise*Math.sin(Math.acos(-s/r))**.92;K.bar('greenDark',[s,base+.16,t+k*.012],[s,S+h-.06,t+k*.012],.05,.02,false)}
  K.bar('steel',[-r,S,t+k*.02],[r,S,t+k*.02],.05,.04)
  if(k>0){
   K.box('anthracite',-1.1,base+.1,t,1.1,base+2.45,t+.06);K.bar('steel',[0,base+.1,t+.07],[0,base+2.45,t+.07],.03)
   // Blower and its duct, needed by no truss hall: a plain heater box as beside such halls (estimated).
   K.box('machine',6.2,low+.2,t+.6,8.2,base+1.7,t+1.9,'b');K.tube('steel',[[7.2,base+1.2,t+.65],[7.2,base+1.2,t]],.28,12)
  }
 }
 // Rubble left along the west side from the works.
 K.fine(()=>{for(let i=0;i<70;i++){const t=-L+rnd()*2*L,s=-r-.35-rnd()*.8;if(t>sideDoor[0]-1&&t<sideDoor[1]+1)continue;K.ball('rock',s,K.g(s,t)+Q+.03,t,.06+.12*rnd(),{n:6,m:4,sy:.7})}})

 // ---- fences
 const mesh=(k,pts,key='greenDark',high=1.9)=>{
  for(let i=0;i<pts.length-1;i++){
   const [a,b]=pts[i],[c,d]=pts[i+1],l=hypot(c-a,d-b),n=max(1,round(l/2.5))
   for(let j=0;j<n;j++){
    const p=[a+(c-a)*j/n,b+(d-b)*j/n],q=[a+(c-a)*(j+1)/n,b+(d-b)*(j+1)/n],y=(v,h)=>[v[0],k.g(...v)+h,v[1]]
    k.tube(key,[y(p,-.1),y(p,high+.05)],.03,6);if(j===n-1&&i===pts.length-2)k.tube(key,[y(q,-.1),y(q,high+.05)],.03,6)
    for(const h of [.14,high])k.bar(key,y(p,h),y(q,h),.035,.035,false)
    k.fine(()=>{const m=round(l/n/.16);for(let e=1;e<m;e++){const v=[p[0]+(q[0]-p[0])*e/m,p[1]+(q[1]-p[1])*e/m];k.bar(key,y(v,.14),y(v,high),.012,.012,false)}for(const h of [.6,1.1,1.55])k.bar(key,y(p,h),y(q,h),.012,.012,false)})
   }
  }
 }
 // The map's lane runs exactly where the rectified photograph put this fence (s 13.5, about 1 m
 // sure): the posts stood in the middle of the lane. The fence keeps to the hall side of it.
 const divide=[[11.62,-24],[11.4,16.4]]
 mesh(K,divide)
 const street=[[205.6,-131.4],[215,-133.72],[223,-135.45],[230.6,-137],[247,-138.95]],park=[[104.8,-86.4],[116.4,-99],[126.5,-102.88],[135.8,-105.2]]
 mesh(W,street);mesh(W,park,'greenRail',1.35)
 for(const [f,l] of [[H,divide],[flat,street],[flat,park]])for(const q of runs(f,l))D.blocks.push([q,'school-hall-fence-'+D.blocks.length])
 // Clipped shrubs behind the street fence, seen in the photograph of 2024.
 for(let i=0;i<13;i++){const x=209+i*2.9,z=-131.1-(x-205.6)*.175+1;D.campusBeds.push([i%4?0:2,x,W.g(x,z)+Q-.04,z,.75+.35*rnd(),i])}

 // ---- two polytunnels on the lawn south of the school
 for(const [a,b,c,d,w,h,key] of [[181.2,-24.4,198.6,-30,2.9,2.9,'membraneOld'],[201,-29.4,219.8,-34,2.4,2.5,'membraneTeal']]){
  const l=hypot(c-a,d-b),f=turned(a,b,-Math.atan2(d-b,c-a)),k=kit(city,f),y=min(k.g(0,0),k.g(l,0))-.05,n=10
  const at=(j)=>[y+.35+h*Math.sin(PI*j/n)**.85,-w*cos(PI*j/n)]
  for(let j=0;j<n;j++){const [p,u]=at(j),[q,v]=at(j+1),e=PI*(j+.5)/n;k.poly(key,[[0,p,u],[l,p,u],[l,q,v],[0,q,v]],[0,sin(e),-cos(e)])}
  for(const [s,o] of [[0,-1],[l,1]]){k.poly(key,[[s,y-.3,-w],...Array.from({length:n+1},(_,j)=>[s,...at(j)]),[s,y-.3,w]],[o,0,0]);k.box('steel',s+(o<0?-.03:0),y,-.55,s+(o<0?0:.03),y+2.05,.55);k.box('room',s+(o<0?-.035:.03),y+.08,-.47,s+(o<0?-.03:.035),y+1.98,.47)}
  for(const t of [-w,w])k.box('slabOld',0,y-.4,t-.05,l,y+.36,t+.05)
  for(let s=0;s<=l+.01;s+=l/round(l/1.9))for(let j=0;j<n;j++){const [p,u]=at(j),[q,v]=at(j+1);k.bar('steel',[s,p+.015,u*1.004],[s,q+.015,v*1.004],.03,.03,false)}
  k.finish(body,detail,finishOf(city),'Plastenik SŠ');D.blocks.push([[[0,-w],[l,-w],[l,w],[0,w]].map(p=>place(f,...p)),'school-tunnel-'+D.blocks.length])
 }
 // ---- painted panels on the lawn side of the workshop hall
 {const a=[218.5,-54.55],b=[224.75,-35.75],y=min(W.g(...a),W.g(...b))+.3,l=hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/-l,(b[0]-a[0])/l];sprayed(city,body,'hall',[a[0],y,a[1]],[b[0],y,b[1]],2.45,n,{off:.09})}
 W.finish(body,detail,finishOf(city),'SŠ parking')
 K.finish(body,detail,finishOf(city),'Balon sala SŠ')
 return took
}

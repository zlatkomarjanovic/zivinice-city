// A minute with the whole crowd on the real street network: nobody in a wall,
// in a parked car or on the carriageway outside of a zebra, no sudden jumps,
// companions stay together, people wait for cars, and a frame stays cheap.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
globalThis.createImageBitmap=async()=>({close(){}})
const {rigs,load,settle}=await import('./people/files.mjs')
const {walkers}=await import('./crowd.js'),{holds}=await import('./people-bags.js'),{streetPeople}=await import('./street-people.js')
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),{hypot,sin,cos,abs,max,min,floor}=Math
const path=(pts,w)=>{
 let total=0;const seg=[]
 for(let i=1;i<pts.length;i++){const [x,z]=pts[i-1],[a,b]=pts[i],len=hypot(a-x,b-z);if(len<.05)continue;seg.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len,start:total});total+=len}
 return {total,w,seg,sample(u,s=0,out=[0,0,0]){u=max(0,min(total,u));const e=seg.find(e=>e.start+e.len>=u)||seg.at(-1);out[0]=e.x+(u-e.start)*e.dx-s*e.dz;out[1]=e.z+(u-e.start)*e.dz+s*e.dx;out[2]=Math.atan2(e.dx,-e.dz);return out}}
}
// Distance to the edge of the nearest carriageway from a grid of segments.
const cells=new Map(),key=(x,z)=>floor(x/24)*8192+floor(z/24)
for(const [kind,w,p,,bridge] of D.roads)if(kind==='road'&&!bridge)for(let i=1;i<p.length;i++){
 const [x,z]=p[i-1],[a,b]=p[i],l=hypot(a-x,b-z)
 for(let d=0;d<=l+12;d+=12){const u=min(d,l),I=floor((x+(a-x)*u/(l||1))/24),J=floor((z+(b-z)*u/(l||1))/24)
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const c=(I+j)*8192+J+k;if(!cells.has(c))cells.set(c,new Set());cells.get(c).add([x,z,(a-x)/(l||1),(b-z)/(l||1),l,w].join())}}
}
for(const [k,s] of cells)cells.set(k,[...s].map(v=>v.split(',').map(Number)))
const edge=(x,z)=>{let best=99;for(const [a,b,dx,dz,l,w] of cells.get(key(x,z))||[]){const u=max(0,min(l,(x-a)*dx+(z-b)*dz));best=min(best,hypot(a+u*dx-x,b+u*dz-z)-w/2)}return best}
const wall=(x,z)=>x>30&&x<44&&z>-260&&z<-228||hypot(x+30,z+330)<1.4
const parked=[];for(let k=0;k<40;k++)parked.push([-4+k*3.1+4.6*sin(k),-315+k*7.7])
const nearCar=(x,z)=>parked.some(([a,b])=>hypot(a-x,b-z)<1.5)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1.7,.1,2000)
const neighbours=streetPeople(scene,null,rigs(),null,7,{load})
// Café tables right on the line people would take along the pavement.
const tables=[]
for(const [k,w,p,,b] of D.roads)if(k==='road'&&!b&&w>=4.8)for(let i=1;i<p.length;i++){
 const [x,z]=p[i-1],[a,c]=p[i],l=hypot(a-x,c-z),X=(x+a)/2-(c-z)/l*(w/2+.79),Z=(z+c)/2+(a-x)/l*(w/2+.79)
 if(l>9&&hypot(X+6,Z+300)<110&&edge(X,Z)>.6)tables.push([X,0,Z,0,1])
}
const terrace=new T.Group();terrace.name='field:cafe_table_square';terrace.userData.placements=tables;scene.add(terrace)
let bumped=0
const car={x:9e3,z:9e3,yaw:0,speed:0,u:0,v:0,airLift:0},traffic=[],crossers=[]
const crowd=walkers({inSight:null,scene,D:{roads:D.roads},neighbours,cam,ground:()=>0,footHeight:()=>.15,walkable:(x,z)=>{const e=edge(x,z);return e>.05&&e<3.4},schools:[[170,-60]],blocked:wall,pole:()=>false,
 lane:(x,z)=>edge(x,z)<=0,span:null,nearCar,path,offence(){},car,liftGetter:()=>0,road:()=>.125,traffic,crossers})
let carried=0,worst=0,inside=0,onroad=0,count=0,apart=0,waits=0,crossed=new Set(),most=0,time=0,late=[],kinds={},hidden=0
// Now and then a frame in which no time passes, as in a pause or a photo.
const old=new Map(),dt=1/60
for(let f=0;f<60*70;f++){
 const x=-6+20*sin(f/900),z=-318+f*.022
 cam.position.set(x,1.7,z)
 // A car runs up and down the main street past its zebras.
 traffic.length=0
 const s=(f*.17)%500,yaw=.33;for(const o of [0,60,130])traffic.push({x:-58+sin(yaw)*0+.33*(s+o),z:-470+.944*(s+o),vx:3.4,vz:9.6})
 if(f<900||f%30===0)await settle()
 const t=performance.now();crowd.tick(f%97===50?0:dt,x,z,0,false,false,0);const ms=performance.now()-t
 if(f>120){time+=ms;late.push(ms)}
 most=max(most,crowd.shown.length)
 // What people near the camera carry is drawn, not only what distant ones do.
 const wanted={};for(const a of crowd.shown)if(neighbours.has(a)&&holds(a))wanted[holds(a)]=(wanted[holds(a)]||0)+1
 for(const k in wanted){carried+=wanted[k];assert(neighbours.far.bags.kinds[k].count>=wanted[k],'nothing in the hands: '+k)}
 for(const a of crowd.shown){
  count++
  assert(Number.isFinite(a.x+a.z+a.y+a.turn+(a.gait??0)),'finite '+a.known)
  if(f===600)kinds[a.escort?'company':a.known||'pavement']=(kinds[a.escort?'company':a.known||'pavement']||0)+1
  if(wall(a.x,a.z)||nearCar(a.x,a.z))inside++
  if(hypot(a.x-x,a.z-z)<46&&tables.some(t=>hypot(t[0]-a.x,t[2]-a.z)<(a.known==='group'?1:.44)))bumped++
  if(edge(a.x,a.z)<-.12){if(a.known==='zebra')crossed.add(a.id);else onroad++}
  if(a.waited>0)waits++
  const p=old.get(a.id)
  // Farther walkers move every third or fifth frame. Nobody sees those steps.
  if(p&&p.f===f-1&&hypot(a.x-x,a.z-z)<46){const d=hypot(p.x-a.x,p.z-a.z)/dt;worst=max(worst,d);if(d>3.4)hidden++}
  old.set(a.id,{x:a.x,z:a.z,f})
  if(a.escort)apart=max(apart,hypot(a.x-a.escort.x,a.z-a.escort.z))
 }
}
late.sort((a,b)=>a-b)
const p95=late[floor(late.length*.95)]
console.log('people at once',most,kinds,'crossed the zebras',crossed.size,'waiting frames',waits)
console.log('fastest '+worst.toFixed(2)+' m/s, jumps '+hidden+', farthest companion '+apart.toFixed(2)+' m, in solids '+inside+', in one of '+tables.length+' tables '+bumped+', on the carriageway '+onroad+' of '+count)
assert(carried>100,'nobody near carries anything');assert(tables.length>8);assert(bumped<count*1e-5,'walks through a table '+bumped+' of '+tables.length+' tables')
assert(inside<count*1e-4);assert(onroad<count*.0005);assert(apart<3.1);assert(crossed.size>1);assert(waits>0);assert(hidden<count*1e-5)
console.log('PASS crowd: mean '+(time/late.length).toFixed(2)+' ms, 95 percent '+p95.toFixed(2)+' ms per frame')

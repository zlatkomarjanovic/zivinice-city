import {railDetail} from './rail.js'
import{readFileSync as read}from'node:fs'
import {strict as assert}from'node:assert'
import * as T from 'three'
import {roadEdges} from './roadedges.js'
import {cutSurface,streetCut,highwayLevel} from './highway.js'
import {wings} from './underpass.js'
import {bridges} from './bridges.js'
import {oskova} from './mobility.js'
const D=JSON.parse(read('../Assets/Street/world.json'))
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j,G=D.grid
 return oskova(x,z)+streetCut(x,z)+(G[j][i]*(1-a)+G[j][i+1]*a)*(1-b)+(G[j+1][i]*(1-a)+G[j+1][i+1]*a)*b
}
const scene=new T.Scene(),chunks=[],mats={road:{},stripe:{},path:{},metal:{},rail:{}}
const bin=read('../Assets/Street/mesh.bin')
const overlay=JSON.parse(read('../Assets/Street/roadedges.json'))
let off=0
for(const [k,count,type] of D.parts){
 if(!type&&mats[k]){
  const pos=new Float32Array(count*3)
  for(let i=0;i<count;i++)for(let j=0;j<3;j++)pos[3*i+j]=bin.readInt32LE((i+off)*16+4*j)*.001
  // Apply the same post-clip terrain fit as the browser.
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));roadEdges(T,g,overlay[off])
  cutSurface(g,T,['path','road','stripe'].includes(k))
  chunks.push([{material:mats[k],geometry:g}])
 }
 off+=count
}
console.time('build')
const b=bridges({T,D,scene,ground,chunks,mats})
console.timeEnd('build')
// Pin 49. The side street goes under M-18, but Limex shares the upper approach.
const upper=b.surface(-144.9,-829.72),driveway=D.roads[995][2]
{const up=b.land(-163,-878)-upper;assert(up>.2&&up<.6,'Limex forecourt stands a little above the M-18, not on a hill: '+up)}
// Limit sign 2,2 m: the deck lies 3.1 m over the lower street, two metres over the junction.
assert(Math.abs(upper-ground(-144.9,-829.72)-3.1)<.06)
{const j=upper-b.land(-143,-855);assert(j>1.9&&j<2.3,'M-18 over the junction '+j)}
{const q=D.roads[63][2].slice(-4).concat(D.roads[2][2].slice(1,5));let last=null,steep=0
 for(let i=1;i<q.length;i++){const [x,z]=q[i-1],[X,Z]=q[i],n=Math.ceil(Math.hypot(X-x,Z-z)/.5),l=Math.hypot(X-x,Z-z)/n
  for(let k=0;k<=n;k++){const h=b.land(x+(X-x)*k/n,z+(Z-z)*k/n);if(last!==null&&k)steep=Math.max(steep,Math.abs(h-last)/l);last=h}}
 console.log('Bosanska, steepest metre',steep.toFixed(3));assert(steep<.075,'Bosanska dips gently')}
for(let i=1;i<driveway.length;i++){
 const [x,z]=driveway[i-1],[X,Z]=driveway[i],n=Math.ceil(Math.hypot(X-x,Z-z))
 let previous=b.land(x,z)
 for(let k=1;k<=n;k++){
  const h=b.land(x+(X-x)*k/n,z+(Z-z)*k/n)
  assert(Math.abs(h-previous)*n/Math.hypot(X-x,Z-z)<.105,'Limex driveway gradient')
  previous=h
 }
}
const rails=railDetail({T,D,scene,chunks,mats,ground,tex:{}},b)
rails.tick(-543,-343,0)
assert.ok(rails.count>12000&&rails.count<24600)
let profiles=0
for(const m of scene.children.filter(o=>o.name==='Rail profiles')){
 const transform=new T.Matrix4(),p=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion()
 for(let j=0;j<m.count;j+=2){
  m.getMatrixAt(j,transform);transform.decompose(p,q,scale)
  assert.ok(Math.abs(q.length()-1)<1e-5)
  assert.ok(Math.abs(scale.x-1)<1e-4&&Math.abs(scale.y-1)<1e-4)
  const axis=new T.Vector3(0,0,-1).applyQuaternion(q)
  const cross=new T.Vector3(1,0,0).applyQuaternion(q)
  const other=new T.Vector3()
  m.getMatrixAt(j+1,transform);other.setFromMatrixPosition(transform).sub(p)
  assert.ok(Math.abs(axis.dot(other))<.001&&Math.abs(cross.dot(other)-1.44)<.001)
  profiles++
 }
}
assert(profiles>1000)
console.log('Sleepers',rails.count,'aligned rail pairs',profiles)
let triangles=0,vertices=0,visible=0
scene.traverse(c=>{if(c.geometry){const p=c.geometry.attributes.position.array
 if(p.some(i=>!Number.isFinite(i)))throw Error('bad pos')
 if(c.parent.visible)visible+=p.length/9
 triangles+=p.length/9;vertices+=p.length/3}})
console.log('count',b.count,triangles,'tris',visible,'visible',chunks.reduce((n,[m])=>n+(m.geometry.index?(m.geometry.attributes.position.count-m.geometry.index.count)/3:0),0),'removed')
const groundMeshes0=()=>scene.children.filter(o=>o.name.startsWith('M-18 embankment'))
// Bosanska has a wall on each side, a street underneath both upper
// barriers and a continuous footway on the east side of the opening.
{
 const root=scene.getObjectByName('Podvožnjak Bosanska')
 assert(root,'missing northern underpass')
 root.updateMatrixWorld(true)
 const x=-144.9033,z=-829.7197,y=ground(x,z)
 const from=new T.Vector3(x,y+1.2,z)
 for(const [k,d] of [[-1,2.98],[1,4.45]]){
  const ray=new T.Raycaster(from,new T.Vector3(.8284*k,0,.5602*k).normalize())
  const wall=ray.intersectObject(root,true)[0]
  assert.ok(wall&&Math.abs(wall.distance-d)<.03,'Bosanska abutment '+k)
  assert(b.blocked(x+.8284*k*d,z+.5602*k*d,0))
  // The weathered concrete beam runs all the way across the gap.
  for(const s of [-2,0,2]){
   const p=new T.Vector3(x+.5244*k*6-.8515*s,highwayLevel(4117.51)-.2,z-.8515*k*6-.5244*s)
   const hit=new T.Raycaster(p,new T.Vector3(-.5244*k,0,.8515*k).normalize()).intersectObject(root,true)[0]
   assert.ok(hit&&hit.distance<1.06,'short deck beam at '+k+' / '+s)
  }
 }
 const walk=chunks.find(([o])=>o.name==='Podvožnjak Bosanska, hodna ploha')?.[0]
 assert(walk)
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 walk.material=new T.MeshBasicMaterial({side:T.DoubleSide})
 for(let t=-5;t<=5;t+=.25)for(const e of [-1.8,0,1.8,3.55]){
  const a=x+.5602*t+.8284*e,c=z-.8284*t+.5602*e
  ray.ray.origin.set(a,10,c)
  const hit=ray.intersectObject(walk)[0]
  assert(hit,'north paving '+[t,e])
  assert(!b.blocked(a,c,0),'upper barrier obstructs lower street')
  assert(Math.abs(hit.point.y-ground(a,c)-(e>3?.26:.152))<.025,'height '+[t,e])
 }
 walk.material.dispose();walk.material=mats.path
}
function trace(route,initial=0,offset=0){
 let lift=initial,jump=0,high=0,blocked=0
 const samples=[]
 for(let j=1;j<route.length;j++){
 const [x,z]=route[j-1],[u,v]=route[j],len=Math.hypot(u-x,v-z),yaw=Math.atan2(u-x,z-v)
 for(let i=0;i<=Math.ceil(len/.25);i++){
  const t=i/Math.ceil(len/.25)
  let X=x+(u-x)*t-offset*(v-z)/len,Z=z+(v-z)*t+offset*(u-x)/len
  if(b.blocked(X,Z,lift))blocked++
  const h=b.height(X,Z,lift)
  if(Math.abs(h-lift)>.06&&jump<.06)console.log('Step',X,Z,h,lift);jump=Math.max(jump,Math.abs(h-lift))
  lift=h;high=Math.max(h,high)
  samples.push([X,Z,lift,b.auto(X,Z,yaw)])
 }}
 const npc=Math.max(...samples.map(q=>q[3]))
 return {max:high,jump,blocked,npc,last:lift}
}
const Q=i=>D.roads[i][2]
const west=[...Q(66).slice(-5),...Q(65).slice(1),...Q(64).slice(1,4)]
const east=[...Q(320).slice(-5),...Q(67).slice(1),...Q(66).slice(1,8)]
const arm=[...Q(87),...Q(89).slice(1),...Q(88).slice(1),...Q(90).slice(1),...Q(91).slice(1,9)]
const lower=Q(320).filter(([x,z])=>z>1000&&z<1200)
const m18=[0,320,67,66,65,64,229,230].flatMap((i,j)=>Q(i).slice(j?1:0))
for(const [name,points] of Object.entries({m18,west,east,arm,lower,lowEast:Q(57),lowWest:Q(63),lowArm:Q(12)})){
 const top=['east','west','arm','m18'].includes(name)
 for(const off of [-1.8,0,1.8])for(const course of [points,[...points].reverse()]){
  const t=trace(course,b.grade(...course[0]),off)
  assert.equal(t.blocked,0,name)
  assert.ok(t.jump<.06,name)
  if(name==='lower')assert(t.max>=.95&&t.max<1.75)
  else if(name==='west')assert(t.max>3.05&&t.max<3.15,name+' '+t.max)
  else if(top&&name!=='arm')assert(t.max>5.5&&t.max<6.45,name)
  else assert.equal(t.max,name==='arm'?7.35:0,name)
  const [ax,az]=course.at(-2),[bx,bz]=course.at(-1),len=Math.hypot(bx-ax,bz-az)
  const end=b.grade(bx-off*(bz-az)/len,bz+off*(bx-ax)/len)
  assert.ok(Math.abs(t.last-end)<.001,name+' grade at exit')
  if(name==='arm')assert(t.npc>=.95&&t.npc<1.75)
  else assert(Math.abs(t.npc-t.max)<.01,name+' NPC layer')
 }
}
let raised=0,total=0,prior=.96,station=0,maxSlope=0,prevLevel,prevS,minLift=Infinity
for(let j=1;j<m18.length;j++){
 const [x,z]=m18[j-1],[u,v]=m18[j],L=Math.hypot(u-x,v-z)
 for(let k=0;k<L;k++){
  prior=b.height(x+(u-x)*k/L,z+(v-z)*k/L,prior)
  const s=station+k,y=ground(x+(u-x)*k/L,z+(v-z)*k/L)+prior
  assert(Math.abs(y-highwayLevel(s))<.002,'off design line at '+s+' m')
  if(prevS!==undefined)maxSlope=Math.max(maxSlope,Math.abs((y-prevLevel)/(s-prevS)))
  prevLevel=y;prevS=s;minLift=Math.min(prior,minLift)
  if(prior>.94)raised++
  total++
 }
 station+=L
}
console.log('M-18 length',station,'maximum grade',maxSlope,'minimum lift',minLift)
assert(station>7290&&maxSlope<.013)
console.log('M-18 at least 94 cm above datum',Math.round(100*raised/total)+'%')
assert.equal(raised,total)
assert.ok(b.routes.some(([k,,pts])=>k==='road'&&[65,67].every(i=>Q(i).every(q=>pts.includes(q)))))
assert.equal(b.count,25)
// Drone.mp4 8:25: upright walls beside the opening at Oslobođenja, paving between them.
{
 scene.updateMatrixWorld(true)
 const root=scene.children.find(o=>o.name==='Podvožnjak Oslobođenja');assert(root)
 let tris=0;root.traverse(m=>{if(m.isMesh){tris+=m.geometry.index.count/3;assert(m.geometry.attributes.position.array.every(Number.isFinite))}})
 assert(tris>4000&&tris<16000,'underpass '+tris)
 const hit=(x,z,dx,dz,y=1.2)=>new T.Raycaster(new T.Vector3(x,ground(x,z)+y,z),new T.Vector3(dx,0,dz).normalize()).intersectObject(root,true)[0]
 // From the street towards the banks: concrete within 14 m, on the south-east side only grass.
 for(const [x,z,dx,dz] of [[312,-345.9,-.311,-.95],[331,-352.2,-.311,-.95],[322,-349.3,.311,.95]]){const h=hit(x,z,dx,dz);assert(h&&h.distance<14,'wing wall at '+x);assert(Math.abs(h.face.normal.y)<.05)}
 // The crossing is skewed, so the faces are measured from the lines of the walls: none of
 // the embankment stands on the street side of a wall. The last 30 cm are left out: there the
 // coping has come down to .45 m and one triangle runs round the end of the north-east wall.
 const W=wings(D,ground,()=>8);assert.equal(W.list.length,3)
 let seen=0
 for(const m of groundMeshes0())for(let i=0,p=m.geometry.attributes.position,I=m.geometry.index;i<I.count;i+=3){
  const q=[0,1,2].map(j=>I.getX(i+j)),mid=f=>q.reduce((s,k)=>s+f.call(p,k)/3,0),x=mid(p.getX),z=mid(p.getZ),y=mid(p.getY)
  if(Math.hypot(x-326.7,z+350.9)>40)continue
  seen++
  for(const w of W.list){
   const [al,back]=W.local(w,x,z)
   if(al>.3&&al<w.end-.3&&back<-.3&&back>-7)assert(y-ground(x,z)<.35,w.name+' bank in front of the wall '+[al,back,y-ground(x,z)].map(n=>n.toFixed(2)))
  }
 }
 assert(seen>50,'embankment triangles near the opening '+seen)
 // Kerb and footway are read by the walker and by the grass.
 const walk=chunks.find(([o])=>o.name==='Podvožnjak, hodna ploha')?.[0];assert(walk)
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));walk.material=new T.MeshBasicMaterial({side:T.DoubleSide});walk.visible=true
 for(const q of [-4.6,-3.6,-2.9,2.9,3.6,4.6]){const x=323.5-.311*q,z=-349.8-.95*q;ray.ray.origin.set(x,20,z);const h=ray.intersectObject(walk)[0];assert(h,'paving '+q);const y=h.point.y-ground(x,z);assert(y>.13&&y<.29,'height '+y)}
 walk.material=mats.path;walk.visible=false
 assert(b.blocked(311.2,-355.7,0)&&!b.blocked(323.5,-349.8,0))
}
// Cable-stayed footbridge beside the station: way, width and rise as before. The pier stands
// about three metres clear of the meadow, the deck is where it was and the river too.
{
 const under=(x,z)=>b.surface(x,z)-ground(x,z)
 assert(under(-95.8,281.1)>2.8&&under(-95.8,281.1)<3.5,'pier '+under(-95.8,281.1))
 assert(under(-83.8,271.2)<.1);for(const [x,z] of [[-116.4,280],[-114.6,290],[-112.8,300]])assert(Math.abs(oskova(x,z))<.12,'river moved')
 const root=scene.getObjectByName('Pješački most preko Oskove');assert(root)
 const box=new T.Box3().setFromObject(root),deck=b.surface(-106.5,290)
 assert(box.max.y-deck>7.9&&box.max.y-deck<8.8,'pylon '+(box.max.y-deck))
 const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 for(let t=.05;t<1;t+=.05){
  const x=-94.6-44.3*t,z=280.1+36.6*t,y=b.surface(x,z)
  down.ray.origin.set(x,y+2,z);const h=down.intersectObject(root,true)[0]
  assert(h&&Math.abs(h.point.y-y-.165)<.03,'deck under the shoes at '+t+': '+(h&&h.point.y-y))
  assert(!b.blocked(x,z,b.height(x,z)))
 }
}
scene.updateMatrixWorld(true)
for(const [x,z] of [[326.71,-350.86],[-144.9,-829.72],[604.76,1111.1],[493.44,1005.96]]){
 const expected=b.height(x,z)
 assert.ok(x===-144.9?expected>3.05&&expected<3.4:expected>=5.58,'upper')
 const base=b.height(x,z,0)
 if(x===604.76)assert(base>=.95&&base<1.75)
 else assert.equal(base,0,'lower')
 const y=ground(x,z)
 const cast=new T.Raycaster(new T.Vector3(x,y+base+.2,z),new T.Vector3(0,1,0))
 const deck=cast.intersectObject(scene,true)
 assert.ok(deck.length>0)
 const lowerRoad=()=>y+.31
 assert.ok(Math.abs(b.road(x,z,expected,lowerRoad)-(y+expected+.152))<.001)
 if(z<0)assert.ok(Math.abs(b.road(x,z,0,lowerRoad)-(y+.147))<.001)
 console.log(x,z,'clearance',deck[0].distance.toFixed(2),'m')
 assert.ok(x===-144.9?deck[0].distance>2.2&&deck[0].distance<2.8:deck[0].distance>4.2,'clearance')
}
// Sample the road that used to disappear under the embankment at the
// drive start. Compare the actual draw triangles, not the ideal profile.
const asphalt=new T.MeshBasicMaterial({side:T.DoubleSide})
const groundMeshes=scene.children.filter(o=>o.name.startsWith('M-18 embankment'))
const carriageways=chunks.filter(([o])=>o.material===mats.road).map(([o])=>new T.Mesh(o.geometry,asphalt))
const cast=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
const [A,,B]=D.roads[414][2]
const len=Math.hypot(A[0]-B[0],A[1]-B[1])
let clearance=100,samples=0
for(let d=5;d<len-1;d+=.65)for(let o=-1.72;o<=1.73;o+=.57){
 const x=B[0]+((A[0]-B[0])*d-(A[1]-B[1])*o)/len
 const z=B[1]+((A[1]-B[1])*d+(A[0]-B[0])*o)/len
 cast.ray.origin.set(x,60,z)
 const soil=cast.intersectObjects(groundMeshes,false)[0]
 if(!soil)continue
 const road=cast.intersectObjects(carriageways,false)[0]
 assert(road)
 clearance=Math.min(clearance,soil.distance-road.distance)
 samples++
}
console.log('M-18 side road',samples,'rays, minimum clearance',clearance)
assert(samples>100&&clearance>.012)

let issues=[],peak=0
for(const [id,A,B] of [[57,326.71,-350.86],[63,-144.9,-829.72]]){
 const route=Q(id)
 for(let i=1;i<route.length;i++){
 const [x,z]=route[i-1],[u,v]=route[i],L=Math.hypot(u-x,v-z)
 for(let s=.02;s<L;s+=.5)for(const d of [-1.6,.3,1.6]){
 const a=x+((u-x)*s-(v-z)*d)/L,c=z+((v-z)*s+(u-x)*d)/L
 if(Math.hypot(a-A,c-B)>20)continue
 cast.ray.origin.set(a,ground(a,c)+1,c)
 const hit=cast.intersectObjects(carriageways,false)[0]
 if(!hit){issues.push([a,c,'gap']);continue}
 const y=hit.point.y-ground(a,c)
 peak=Math.max(peak,y)
 if(y>.19)issues.push([a,c,y])
 }
 }}
assert.deepEqual(issues,[],'underpass asphalt')
console.log('Upper bound on lower road height above local terrain',peak)
// Sample the rendered asphalt independently of the wheel solver. Include
// both lanes at every transition, including the northern water span.
const decks=[]
for(const o of scene.children)if(o.name.startsWith('Bridge road '))for(const m of o.children)if(m.material.userData.cityFinish==='road')decks.push(m)
let maxError=0
for(const [id,before,after] of [[65,66,64],[67,320,66],[229,64,230]]){
 const path=[...Q(before).slice(-5),...Q(id).slice(1),...Q(after).slice(1,6)]
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],L=Math.hypot(u-x,v-z)
  for(let s=.21;s<L;s+=1.93)for(const d of [-1.8,1.8]){
   const a=x+((u-x)*s-(v-z)*d)/L,c=z+((v-z)*s+(u-x)*d)/L
   cast.ray.origin.set(a,60,c)
   const hit=cast.intersectObjects([...carriageways,...decks],false)[0]
   const delta=hit?Math.abs(hit.point.y-b.surface(a,c)-.14):Infinity
   maxError=Math.max(delta,maxError)
   assert(delta<.08,'asphalt gap on '+id+' at '+a+', '+c)
  }
 }
}
console.log('Max. asphalt / wheel profile error',maxError.toFixed(4),'m')
console.log('PASS M-18 traffic routes, overpass clearances, driving and walking lift continuity on upper and lower paths')

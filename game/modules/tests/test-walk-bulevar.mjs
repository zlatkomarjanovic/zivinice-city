import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {boulevard} from './boulevard.js'
import {walkBulevar} from './walk-bulevar.js'
import {retireHouse,canopies} from './sebilj-site.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const scene=new T.Scene(),chunks=[],mats={}
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{})})})}
mats.bulevarStone={roughness:.77}
retireHouse(D,{links:[],doors:[]},{facades:[],bg:[]})
for(const id of canopies)assert(D.openSites.includes(id)&&D.retired.has(id),'False house '+id+' still stands in the middle of the walk')
const city={T,D,scene,ground,mats,tex:{},chunks}
const older=boulevard(city),before=D.circles.length
const start=performance.now()
const walk=walkBulevar(city),ms=Math.round(performance.now()-start)
const root=scene.children.find(o=>o.name==='Trg · plava fontana')
for(const name of ['Bulevar · Merak i trgovine','Bulevar · sjeverna strana dvorišta'])assert(scene.getObjectByName(name),name)
const numbers={drawCalls:0,instances:0,tri:0}
const stage=root.children.find(m=>m.name.includes('tulipan'))
assert(stage&&stage.geometry.attributes.position.count>18000)
const local=(s,v)=>{
 const a=Math.atan2(6.78,2.61)
 return [94.635+Math.cos(a)*s+Math.sin(a)*v,-437.2+Math.sin(a)*s-Math.cos(a)*v]
}
const relevant=D.blocks.filter(([points,id])=>!D.openSites.includes(id)&&points.some(([x,z])=>x>20&&x<220&&z> -550&&z< -250))
const clear=(x,z)=>{
 let dist=Infinity
 for(const [a,b,r] of D.circles)dist=Math.min(dist,Math.hypot(a-x,b-z)-r)
 for(const [points] of relevant){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [a,b]=points[i],[u,v]=points[j],dx=u-a,dz=v-b
   const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   dist=Math.min(dist,Math.hypot(x-a-t*dx,z-b-t*dz))
   if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
  }
  if(inside)return -1
 }
 return dist
}
for(const [name,x,z,yaw] of [...older.places,...walk.places]){
 assert([x,z,yaw].every(Number.isFinite))
 assert(older.paved(x,z)||walk.paved(x,z))
 const clearance=clear(x,z)
 assert(clearance>.406,name+' intersects furniture')
}
for(const m of root.children){
 if(!m.isMesh)continue
 for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite))
 numbers.drawCalls++
 const n=m.isInstancedMesh?m.count:1
 numbers.instances+=n
 numbers.tri+=n*(m.geometry.index?.count||m.geometry.attributes.position.count)/3
 if(m.instanceMatrix){
  assert(m.instanceMatrix.array.every(Number.isFinite))
  const mat=new T.Matrix4()
  for(let i=0;i<n;i++){
   m.getMatrixAt(i,mat)
   assert(mat.determinant()>0)
  }
 }
}
assert(walk.height(...local(93.15,-3.12))>1.24)
assert.equal(walk.height(...local(70,1.5)),.284)
assert.equal(walk.height(...local(30,-1)),.494)
assert.equal(walk.height(...local(30,6.2)),.284)
assert.equal(walk.height(-100,400),0)
walk.tick(...local(94,.1),1.7)
assert(root.visible&&stage.visible)
walk.tick(-3300,1770,50)
assert(!root.visible)
console.log({ms,...numbers,collisionShapes:D.circles.length-before})

// Control points for this segment in timeline seconds and promenade
// metres. Only a candidate line, camera animation lives in the tour.
const keys=[[510,143,1],[520,139,1],[530,133,1],[540,130,1],[545,128,3.4],[553,122,4.7],[560,117,4.9],[566,112.4,6.8],[570,109.5,7],[574,106,6.4],[580,104,3],[584,103,0.6],[590,100,-3.12],[592,98.094,-3.821],[595,97.347,-6.082],[598,96.951,-8.83],[600,94,-9.3],[605,88,-9.5],[610,82,-6],[620,81,1.6],[626,72,4],[634,62.4,3.4],[640,55.6,6.2],[650,44,6.6],[660,32,6.5],[670,21.4,6.5],[673,17.6,6.4],[680,9.8,6.4],[686,3,6.6],[690,-1.4,6.9],[694,-5,7],[700,-10.4,6.2],[706,-15.2,6.6],[710,-17,1.4],[715,-17.4,-8.2],[720,-19.2,-10.6],[730,-27.6,-11.2],[740,-37,-11.6]]
let clearance=Infinity
for(let j=1;j<keys.length;j++){
 const [start,x,z]=keys[j-1],[stop,a,b]=keys[j]
 for(let t=start;t<=stop;t+=.25){
  const f=(t-start)/(stop-start)
  const dist=clear(...local(x+(a-x)*f,z+(b-z)*f))
  clearance=Math.min(clearance,dist)
  assert(dist>.417,'Route clearance at '+t+' seconds')
 }
}
console.log({clearance})

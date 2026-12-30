import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {urban} from './urban.js'
import {sidewalks} from './sidewalks.js'
const data=file=>JSON.parse(readFileSync('../Assets/Street/'+file+'.json','utf8'))
const D=data('world'),network=data('network'),scene=new T.Scene()
const g=D.grid
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>g[r][i]*(1-a)+g[r][i+1]*a
 return at(j)*(1-b)+at(j+1)*b
}
const city={D,T,scene,ground,mats:{},tex:{},chunks:[]}
const walks=sidewalks(city,{},data('walk'),data('sidewalks'))
const grid=new Map(),cell=(x,z)=>Math.floor(x/24)*4096+Math.floor(z/24)
for(const [p] of D.blocks){
 const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
 for(let i=Math.floor((Math.min(...xs)-1)/24);i<=Math.floor((Math.max(...xs)+1)/24);i++)
 for(let j=Math.floor((Math.min(...zs)-1)/24);j<=Math.floor((Math.max(...zs)+1)/24);j++){
  const key=i*4096+j;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(p)
 }
}
function blocked(x,z){
 for(const p of grid.get(cell(x,z))||[]){
  let inside=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[i],[c,d]=p[j]
   if((b>z)!=(d>z)&&x<a+(z-b)*(c-a)/(d-b))inside=!inside
   const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)))
   if((x-a-t*(c-a))**2+(z-b-t*(d-b))**2<.23)return true
  }
  if(inside)return true
 }
 return false
}
const houses=data('homes-graded')
const kit=urban(city,network,walks,blocked,houses)
console.log(kit.counters,kit.placements.length)
const towers=scene.children.filter(q=>q.name==='Dalekovod')
assert.equal(towers.length,network.towers.length)
assert.equal(scene.children.filter(q=>q.name==='Vodiči').length,network.wires.length)
for(const [i,t] of towers.entries()){
 const [x,z,yaw,scale]=network.towers[i]
 assert(t.position.x===x&&t.position.z===z&&t.rotation.y===-yaw&&t.scale.x===scale)
}
kit.tick(-3403,-2942,1.826)
assert(towers[0].visible)
kit.tick(0,0,1.68)
assert(!towers[0].visible)
const reserve=[]
for(const [k,w,p] of D.roads)if(k==='road')for(let j=1;j<p.length;j++)reserve.push([...p[j-1],...p[j],w*.5])
for(const [,x,z,angle,step,rx,rz,w] of houses.links){
 const a=x+Math.cos(angle)*step,b=z+Math.sin(angle)*step
 reserve.push([x,z,a,b,w/2],[a,b,rx,rz,w/2])
}
for(const [,x,z,a] of houses.doors)reserve.push([x,z,x+Math.cos(a)*5,z+Math.sin(a)*5,0])
for(const [kind,x,z] of kit.placements){
 const radius=[1.034,.35,.931,.742][kind]
 for(const [a,b,u,v,r] of reserve){
  if(x<Math.min(a,u)-8||x>Math.max(a,u)+8||z<Math.min(b,v)-8||z>Math.max(b,v)+8)continue
  const dx=u-a,dz=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  assert(Math.hypot(a+t*dx-x,b+t*dz-z)>r+radius,'placement overlaps an entrance or road')
 }
 assert(!blocked(x,z))
 assert(walks.paved(x,z))
}
for(const m of scene.children){
 if(!m.geometry)continue
 for(const attr of Object.values(m.geometry.attributes))assert(attr.array.every(Number.isFinite))
 if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite))
}
assert(kit.counters.every(n=>n>0))

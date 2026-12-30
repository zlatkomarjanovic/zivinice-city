import {readFileSync} from 'node:fs'
import * as T from 'three'
import {lotFrame as L,yardCars} from './landmark-yard.js'
import {place,plan} from './school-kit.js'
import {healthCars} from './health-centre.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const court=(s,t)=>place(L,s,t),to=p=>plan(L,p[0],p[1]).map(n=>+n.toFixed(1))

import {unpack} from './engine/tile-worker.js'
import {districtEdits} from './engine/district-edits.js'
import {healthLinks,healthOffset,bayHeading} from './health-links.js'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const scene=new T.Scene(),root=healthLinks({D,T,ground},scene)
scene.updateMatrixWorld()
assert(root.userData.live)
let probes=0
const at=(s,t)=>{
 const [x,z]=court(s,t),g=ground(x,z)
 const ray=new T.Raycaster(new T.Vector3(x,g+.53,z),new T.Vector3(0,-1,0),0,.68)
 const hit=ray.intersectObject(root,true)[0]
 assert(hit,'broken visitor path at '+[s,t])
 assert(Math.abs(hit.point.y-g-healthOffset(x,z))<.018,'ground mismatch at '+[s,t])
 probes++
 return ray
}
for(const t of [-15.3,-14.2,-13.1])for(let s=47.11;s<51.64;s+=.09)at(s,t)
for(let t=4.67;t<31.38;t+=.14){
 const start=44+1.45*(t-4.6)/26.8
 for(let s=start+.08;s<46.4+.073*t;s+=.13)at(s,t)
}
for(let s=.3;s<43.8;s+=.22)if([4,17,30,43].every(k=>Math.abs(s-k)>1.04))at(s,3.4)
for(let t=.25;t<28.8;t+=.15)at(-.06,t)
for(let s=2.1;s<35.8;s+=.13)at(s,36.11)
for(const s of [4,17,30,43])assert(!healthOffset(...court(s,3.4)),'tree pit paved')
let aligned=0
for(const car of [...healthCars,...yardCars]){
 const [s,t]=to(car)
 if(s<1||s>47||t< -39||t>35)continue
 const [x,z,yaw]=bayHeading(car)
 const [u,v]=plan(L,x+Math.sin(yaw),z-Math.cos(yaw)),[a,b]=plan(L,x,z)
 if(t>0)assert(Math.abs(a-u)<.028&&Math.abs(b-v)>.99,'angled car across double row')
 else assert(Math.abs(a-u)>.99&&Math.abs(b-v)<.01,'angled car at main door')
 aligned++
}
assert(aligned>=24)
console.log(probes,'pavement rays,',aligned,'vehicles parked along bay axis')
const file='../Assets/Cooked/city/'
if(existsSync(file+'city.json')&&JSON.parse(readFileSync(file+'city.json')).source.hash===districtEdits.cook){
 const tile=await unpack(readFileSync(file+'0/0_-1.zt'))
 const p=new Uint16Array(tile.vertex),ix=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index)
 const geo=new T.BufferGeometry(),pts=new Float32Array(p.length/4)
 for(let j=0;j<p.length;j+=12)for(let k=0;k<3;k++)pts[j/4+k]=tile.base[k]+p[j+k]*(k===1?tile.stepY:tile.step)
 geo.setAttribute('position',new T.BufferAttribute(pts,3));geo.setIndex(new T.BufferAttribute(ix,1))
 const obj=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}))
 for(const [s,t] of [[49,-13],[50,-15],[45.9,12],[46.1,16],[46.9,25],[23,3.4],[1.15,16],[20,36.11]]){
  const ray=at(s,t),old=ray.intersectObject(obj)[0]
  assert(old&&p[old.face.a*12+3]===259,'expected exposed terrain '+[s,t])
  assert(ray.intersectObject(root,true)[0].point.y>old.point.y+.1)
 }
 console.log('8 original terrain gaps confirmed and covered on production tile')
}
process.exit(0)

// The houses, the plinth and the bed around the Sebilj court without the
// game: faces, ground contact, collision and the measured corner points.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {merak,merakFront,peach} from './merak.js'
import {courtNorth} from './court-north.js'
import {courtGround,plinth,bed} from './court-ground.js'
import {court} from './centre-build.js'
import {fittedFront} from './sebilj-site.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'));D.courtBeds=[]
const text={width:9,addColorStop(){}}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>text)})})}
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const blocks=D.blocks.length
// name, builder, triangle limit, height of the highest point above the pavement
for(const [name,make,limit,top] of [['Merak',merak,17000,[11.8,12.6]],['sjever',courtNorth,31000,[11,14]],['tlo',courtGround,21000,[3.5,4.4]]]){
 const scene=new T.Scene();make({T,D,ground,scene,mats:{},tex:{},chunks:[]});scene.updateMatrixWorld(true)
 let tri=0,flipped=0,high=-9
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Vector3()
 scene.traverse(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position,q=o.geometry.attributes.normal,ix=o.geometry.index.array
  assert(p.array.every(Number.isFinite)&&q.array.every(Number.isFinite),name)
  assert(!o.material.metalness,name+': painted metal and glass are dielectric')
  tri+=ix.length/3
  if(o.material.side!==T.DoubleSide)for(let i=0;i<ix.length;i+=3){
   a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]).sub(a);c.fromBufferAttribute(p,ix[i+2]).sub(a)
   if(b.cross(c).dot(m.fromBufferAttribute(q,ix[i]))<-1e-6)flipped++
  }
  for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);o.localToWorld(a);high=Math.max(high,a.y-ground(a.x,a.z)-.284)}
 })
 assert(tri<limit,name+' '+tri);assert.equal(flipped,0,name+': faces against their normal')
 assert(high>top[0]&&high<top[1],name+' height '+high)
 console.log(name,{triangles:tri,height:+high.toFixed(2)})
}
const inside=(x,z)=>D.blocks.slice(blocks).some(([p])=>{
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[u,v]=p[j];if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))hit=!hit}
 return hit
})
// Corners of way 198669896 on the map against the fitted front.
const [x,z]=court(merakFront.s0,merakFront.foot);assert(Math.hypot(x-107.18,z+362.65)<1.1,'Merak north corner')
assert(inside(...court(81,-20))&&inside(...court(100,-20)),'houses are solid')
const near=(s,v)=>Math.min(...D.circles.map(([a,b,r])=>Math.hypot(a-court(s,v)[0],b-court(s,v)[1])-r))
for(const [s,v] of [[62.5,-20],[60,-25.5],[65,-16]])assert(near(s,v)<0,'bed is solid '+s)
for(const [s,v] of [[53.2,-20.8],[71.5,-23.4],[68,-20],[58.2,-20]])assert(near(s,v)>.4,'walk around the bed '+s)
for(const [s,v] of [[70,-20],[74,-14],[53.2,-20.8],[58,-20]])assert(!inside(...court(s,v)),'open court '+s)
assert(peach.s0>merakFront.s1&&bed.s1<71.5&&plinth.w===6.42&&plinth.d===9.19)
assert(fittedFront(...court(80,-14.9))&&fittedFront(...court(40,-14)),'no generated windows on the fitted fronts')
console.log('PASS court buildings')

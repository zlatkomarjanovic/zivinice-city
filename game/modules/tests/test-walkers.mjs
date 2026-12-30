// The walkers next to the camera: bodies arrive on demand, soles stay on the
// ground in every pose, the pool is bounded, altitude culls, and nothing of the
// library is loaded before somebody comes close. Files are read from the disk.
import {streetPeople} from './street-people.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import {rigs,load,settle} from './people/files.mjs'
const data=rigs(),asked=[]
assert(data[0].kind==='people'&&data[0].people.length>=50,'cast of at least fifty')
const world=new T.Scene(),active=streetPeople(world,null,data,{night:{value:1},pool:{value:null}},6,{load:u=>{asked.push(u);return load(u)}})
const cam=new T.Vector3(0,1.7,0),row=(id,o={})=>({id,x:0,y:0,z:0,pace:1,turn:0,anim:0,...o})
let t=0
async function frame(rows,x=0,z=0,air=false,altitude){
 t+=1/60;active.update(rows,x,z,t,1/60,air,altitude);active.far.begin(cam);for(const a of rows)active.far.add(a,t,(a.x-x)**2+(a.z-z)**2);active.far.end();active.tend();await settle()
}
await frame([])
const before=asked.length
assert(before<=12,'files at the start '+before)
const meshOf=()=>active.group.children.find(n=>n.visible&&n.geometry.attributes.position.count>3)
const seen=new Set(),seenPeople=[row(3),row(8),row(21),row(40),row(5)]
const p=new T.Vector3(),q=new T.Vector3(),matrix=new T.Matrix4(),r=new T.Vector3()
function lowest(mesh){
 const g=mesh.geometry,w=g.attributes.skinWeight,ix=g.attributes.skinIndex
 let low=9
 for(let v=0;v<g.attributes.position.count;v+=7){
  p.fromBufferAttribute(g.attributes.position,v);if(p.y>.12)continue
  r.set(0,0,0)
  for(let j=0;j<4;j++){const wt=w.getComponent(v,j);if(wt)r.addScaledVector(q.copy(p).applyMatrix4(matrix.fromArray(mesh.skeleton.boneMatrices,ix.getComponent(v,j)*16)),wt)}
  low=Math.min(low,r.y)
 }
 return low
}
for(const a of seenPeople){
 for(const [pace,extra] of [[0,{}],[1,{}],[0,{activity:'phone'}],[0,{activity:'look'}],[0,{social:true,speaking:true}]]){
  Object.assign(a,{activity:undefined,social:undefined,speaking:undefined,pace,...extra})
  let m
  for(let k=0;k<400&&!(m=meshOf());k++)await frame([a])
  assert(m,'body of '+a.id+' arrives')
  for(let k=0;k<70;k++){a.z-=pace?1.35/60:0;await frame([a],0,a.z)}
  m=meshOf();seen.add(m.geometry)
  assert(m.skeleton.boneMatrices.every(Number.isFinite),'finite palette')
  const low=lowest(m)
  assert(low>-.06&&low<.08,'sole height '+low+' id '+a.id+' '+JSON.stringify(extra))
 }
 await frame([])
}
assert(seen.size>=4,'different bodies '+seen.size)
const rows=Array.from({length:50},(_,id)=>({id,x:id/4,y:0,z:0,pace:1,turn:.7,anim:5}))
for(let k=0;k<700;k++)await frame(rows)
assert.equal(active.count(),6)
for(let k=0;k<120;k++)await frame(rows,Math.sin(k*.5)*13)
assert(active.group.children.length<=8)
await frame(rows,0,0,true,7);assert.equal(active.count(),6)
await frame(rows,0,0,true,23);assert.equal(active.count(),0)
await frame(rows,0,0,true);assert.equal(active.count(),0)
assert(active.group.children.every(c=>!c.visible))
const s=active.stock.stats,all=data[0].people.flatMap(p=>p.files).length
assert(new Set(asked).size<all,'only what is needed')
assert(s.near<=12,'detailed bodies in memory '+s.near)
console.log('PASS street cast: '+data[0].people.length+' people, '+before+' files at the start, '+new Set(asked).size+' of '+all+' after a crowd of fifty, grounded soles, bounded pool, altitude culling',JSON.stringify(s))

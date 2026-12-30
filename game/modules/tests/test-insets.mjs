import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {json} from './geo-state.mjs'
import {insets} from './lot-insets.js'
import {refitLots,refitMap} from './refit-lots.js'
import {unpack} from './engine/tile-worker.js'
import {approachArrows,drift} from './alije-ground.js'
import {locate} from './alije-data.js'
import {limexDelta} from './highway.js'
const D=json('world')
refitMap(D)
const blocks=new Map(D.blocks.map(([p,id])=>[id,p]))
assert(insets.length>100)
for(const [id,x,z,u,v,lo,hi,r,delta] of insets){
 const depths=blocks.get(id).map(([a,b])=>(a-x)*u+(b-z)*v)
 assert(Math.abs(Math.max(...depths)-hi)<.01,String(id))
 assert(Math.abs(Math.min(...depths)-lo-delta)<.01,String(id))
}
const arrow=approachArrows({T,scene:new T.Scene(),ground:()=>4},drift(D.roads))
const p=arrow.geometry.attributes.position,n=arrow.geometry.attributes.normal
for(let i=0;i<p.count;i++){
 const q=locate(p.getX(i),p.getZ(i))
 assert(q.distance<3.35&&q.distance>.5)
 assert(n.getY(i)>.99)
 if(i%9===8)assert(q.metres<locate(p.getX(i-2),p.getZ(i-2)).metres)
}
let moved=0
for(const j of [0,1]){
 const t=await unpack(readFileSync('../Deliverables/Files/t/7631866ba58bb9ff/'+j+'/-2_-7.zt'))
 const before=t.sets.map(s=>s.matrix.slice())
 refitLots(t)
 for(const [k,s] of t.sets.entries())if([8,9,10,49,66,69,170,174,175].includes(s.proto)){
  const a=s.matrix
  for(let i=0;i<a.length;i+=12){
   const x=a[i+9],z=a[i+11],dy=limexDelta(x,z)
   if(Math.abs(dy)<.2||z> -850)continue
   assert(Math.abs(a[i+10]-before[k][i+10]-dy)<.12)
   moved++
  }
 }
}
assert(moved>30)
console.log(insets.length,'insets,',p.count/9,'lane arrows,',moved,'street objects regraded')

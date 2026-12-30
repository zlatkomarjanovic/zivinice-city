import assert from 'node:assert/strict'
import * as T from 'three'
import {loadKit,orderKitTransfers} from './kit.js'
import {clear,claimedAt} from './street-building.js'

// One transfer per batch in the prefix, even when dozens of its files
// precede a small independent batch. Inline models keep their order.
const a={url:'a',bytes:98},b={url:'b',bytes:75}
const files=[['first','text'],...Array.from({length:55},(_,i)=>['model'+i,{batch:a}]),['second','more'],['b0',{batch:b}],['c',{url:'c',bytes:143}]]
const original=files.slice()
orderKitTransfers(files)
assert.deepEqual(files.slice(0,3).map(x=>x[0]),['c','model0','b0'])
assert.deepEqual(files.slice(3),original.filter(x=>!files.slice(0,3).includes(x)))

async function run(tileFields,indexed){
 const kit=await loadKit(T,{},null,null,{tileFields})
 const dummy=new T.Mesh(new T.BoxGeometry(1,2,1),new T.MeshStandardMaterial())
 kit.models.set('bench',{levels:[dummy],scene:dummy})
 let tests=0
 const rows=[[-64,0,-64],[-32.2,1,-5],[-32,3,-32],[-0.01,2,8],[0,0,0],[31.999,0,32],[32,0,32],[200,0,200]]
 for(let i=0;i<4000;i++)rows.push([(i*13)%1041-520,0,(i*29)%769-384])
 const place=(cell,placed=false)=>kit.field('bench',rows,{cell,placed,far:48})
 const claim=(x0,z0,x1,z1)=>kit.claim((x,z)=>{
  tests++;return x>=x0&&x<=x1&&z>=z0&&z<=z1
 },indexed?{x0,z0,x1,z1}:undefined)
 const early=place(64)
 early.update(0,0)
 claim(-32.2,-32,0,8)
 place(48)
 claim(-64,-64,-32,-32)
 place(28,true)
 claim(31.9,32,32,32)
 kit.claim((x,z)=>{tests++;return x===200&&z===200})
 place(44)
 claim(0,0,0,0)
 for(let n=0;n<64;n++)claim(n*8-300,n*5-180,n*8-290,n*5-170)
 place(72)
 const state=kit.fields.map(f=>[f.group.userData.placements,[...f.cells.values()].map(c=>[
  c.matrices.map(m=>m.elements),c.built.map(g=>g.children.map(m=>m.instanceMatrix.array))
 ])])
 return {tests,state}
}
for(const mode of [true,false]){
 const slow=await run(mode,false),fast=await run(mode,true)
 assert.deepEqual(fast.state,slow.state)
 assert(fast.tests<slow.tests*.1)
 console.log('kit placement checks',slow.tests,fast.tests)
}
const kit=await loadKit(T,{},null,null,{tileFields:true})
const rows=[[-32.2,0,8],[-32.21,0,8],[0,0,0],[32,0,32],[33,0,33]]
clear({kit,batchStreets:true},[[-32,-32],[32,-32],[32,32],[-32,32]],{margin:.5})
assert.deepEqual(rows.map(([x,,z])=>claimedAt(x,z)),[false,false,true,true,false])
assert.deepEqual(kit.field('bench',rows).group.userData.placements,[rows[1],rows[4]])
console.log('PASS kit transfers, earlier and later footprint edits, grid boundaries')

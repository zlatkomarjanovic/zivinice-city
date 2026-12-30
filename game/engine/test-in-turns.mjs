import assert from 'node:assert/strict'
import {inTurns} from './in-turns.js'
import {parishPaving} from '../parish-paving.js'
import {chooseHouses,chooseHouseSteps} from '../homes-choose.js'
import {townHouses} from '../homes-town.js'
import * as T from 'three'

function* steps(out){
 for(let i=0;i<4;i++){out.push(i);yield}
 return 'finished'
}
const sync=[]
assert.equal(inTurns(null,steps(sync)),'finished')
const budgeted=[]
const now=inTurns({turns:()=>undefined},steps(budgeted))
assert.deepEqual(budgeted,sync)
assert.equal(await now,'finished')
let resume,checks=0
const paused=[]
const later=inTurns({turns:()=>{if(++checks===2)return new Promise(resolve=>{resume=resolve})}},steps(paused))
assert.deepEqual(paused,[0,1])
resume()
assert.equal(await later,'finished')
assert.deepEqual(paused,sync)
assert.equal(checks,4)
await assert.rejects(inTurns({turns:()=>Promise.reject(new Error('cancelled'))},steps([])),/cancelled/)

// Paved edges, elevation and vertex ordering must match across frame breaks.
const plan=parishPaving([[0,0,3,2],[2,1,1,2]],[])
const ground=(x,z)=>x*.02-z*.03
const baked=[],streamed=[]
plan.build(ground,(...v)=>baked.push(v))
let n=0
await inTurns({turns:()=>{n++;return Promise.resolve()}},plan.buildSteps(ground,(...v)=>streamed.push(v)))
assert.ok(n>0&&baked.length>0)
assert.deepEqual(streamed,baked)

// A budget check may suspend the choice without changing neighbouring roofs.
const list=Array.from({length:128},(_,i)=>({i,id:100+i,x:i%16*13,z:(i/16|0)*16,floors:i%3+1,
 area:90+i%100,W:8+i%6,short:6+i%3,road:1,roadW:6,entry:i%6!==0,garage:i%5===0,narrow:1,centre:300}))
const choices=chooseHouses(list)
assert.equal(choices.of.size,list.length)
let breaks=0
assert.deepEqual(await inTurns({turns:()=>{breaks++;return Promise.resolve()}},chooseHouseSteps(list)),choices)
assert.ok(breaks>1)

// Remove only the middle triangle. The prefix and tail keep their original indices.
const homes=townHouses({T,D:{blocks:[]},dress:[],near:()=>[0],bb:[[2,0,3,1]],inside:()=>true,polys:[[]]})
homes.plans.set(0,{})
const flat=new T.MeshBasicMaterial()
for(const indexed of [true,false]){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,2,4].flatMap(x=>[x,0,0,x,0,1,x+1,0,0]),3))
 if(indexed)g.setIndex([1,2,0,3,4,5,7,8,6])
 const mesh=new T.Mesh(g,flat)
 const removed=await inTurns({turns:()=>Promise.resolve()},homes.clearSteps([[mesh]],{flat}))
 assert.equal(removed,1)
 assert.deepEqual([...g.index.array],indexed?[1,2,0,7,8,6]:[0,1,2,6,7,8])
 const remaining=g.index
 assert.equal(homes.clear([[mesh]],{flat}),0)
 assert.equal(remaining,g.index)
}
console.log('inTurns: synchronous export, frame budget, promise, error, paving and house parity OK')

// One real city tile and the normal worker decoder. No browser or GPU required.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCity} from './city.js'
import {paperRenderer,reader} from './lab/paper.mjs'
import where from './cook/where.cjs'

const read=reader(where.city),map=JSON.parse(new TextDecoder().decode(await read('city.json')))
map.tiles=map.tiles.filter(t=>t.level===0&&t.i===0&&t.j===-2)
assert.equal(map.tiles.length,1)
delete map.solid
const card=paperRenderer(T),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.1,4000)
camera.position.set(64,20,-192)
const surface={}
for(const k of ['opaque','cutout','glass','decal'])surface[k]=new T.MeshStandardMaterial({name:k,transparent:k==='glass'})
const city=createCity({T,scene,surface,renderer:card.renderer,base:'/',target:null,profile:{fillMs:500},
 fetchBytes:async path=>path==='city.json'?JSON.stringify(map):read(path)})
const step=async()=>{
 city.update(camera,null,1/60)
 card.renderer.render(scene,camera)
 await new Promise(r=>setImmediate(r))
 return city.stats.uploaded
}
await city.booted
for(let i=0;i<400&&!city.stats.shown;i++)await step()
assert(city.stats.shown===1&&city.stats.instances>0)
const instances=city.stats.instances
const draws=()=>card.record(()=>card.renderer.render(scene,camera)).filter(d=>d.many)
const before=draws()
assert(before.length>0)
const matrices=()=>draws().map(d=>d.matrices.buffer.bytes.slice(d.matrices.offset,d.matrices.offset+d.many*64))
const snapshot=matrices()
city.tip()
assert.equal(await step(),0,'an unchanged refill should not touch either buffer')
assert.equal(city.stats.instances,instances)
assert.deepEqual(matrices(),snapshot)
const first=new Float32Array(before[0].matrices.buffer.bytes.buffer,before[0].matrices.offset,16)
const x=first[12],z=first[14]
// Tip an actual placement. Its source position precedes the LOD basis correction.
const closest=city.tiles[0].sets.flatMap(s=>Array.from({length:s.matrix.length/12},(_,j)=>s.matrix.subarray(j*12,j*12+12)))
 .filter(m=>m[0]||m[1]||m[2]).sort((a,b)=>Math.hypot(x-a[9],z-a[11])-Math.hypot(x-b[9],z-b[11]))[0]
const turn=[1,0,0,0,1,0,0,0,1,0,1,0]
city.tip(closest[9],closest[11],turn)
const changed=await step()
assert(changed>0&&changed<instances*68)
turn[10]=2
city.tip(closest[9],closest[11],turn)
assert.equal(await step(),changed)
city.tip()
assert.equal(await step(),changed)
assert.deepEqual(matrices(),snapshot)
city.tip()
assert.equal(await step(),0)
camera.position.x+=8
await step()
camera.position.x-=8
await step()
assert.deepEqual(matrices(),snapshot)
city.dispose()
assert.equal(card.bytes,0)
assert.equal(card.faults.size,0)
console.log({instances,stableBytes:0,fullBytes:instances*68,changedBytes:changed})

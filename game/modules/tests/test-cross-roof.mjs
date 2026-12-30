import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {decodeTile} from './engine/format.js'
import {placements,unpack} from './engine/tile-worker.js'
import {seatCrossRoof,seatWingTrim} from './engine/cross-roof.js'
import {buildHouse,makeSink,ringOf} from './homes-form.js'
import {DESIGNS} from './homes-designs.js'

const read=name=>readFileSync(new URL('../Assets/'+name,import.meta.url))
const {blocks}=JSON.parse(read('Street/world.json'))
const ring=ringOf(blocks.find(b=>b[1]===238959771)[0])
const design=DESIGNS.find(d=>d.roof==='half'&&d.bars)
for(const level of [0,1]){
 const sink=makeSink()
 sink.far=!!level
 for(const id of [238959771,1004678023]){
  const home=buildHouse({id,ring,front:4,floors:2,ground:()=>8,blind:()=>false},design,sink)
  const wing=home.bodies[1]
  const crest=wing.roofAt((wing.u1+wing.u0)/2,(wing.v1+wing.v0)/2)
  assert.ok(crest<home.ridge-.25)
  if(id===238959771)assert.ok(crest<wing.y1+.64)
 }
 const b=gunzipSync(read('Cooked/city-10/'+level+'/1_-2.zt'))
 const raw=b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
 const tile=decodeTile(raw),{head:h,vertex}=tile,old=new Uint16Array(vertex).slice()
 const sets=placements(h,tile.rows)
 assert.equal(seatCrossRoof(tile),level?43:77)
 assert.equal(seatCrossRoof(tile),undefined)
 assert.equal(seatWingTrim(sets),level?0:19)
 assert.equal(seatWingTrim(sets),0)
 const result=await unpack(raw)
 const p=new Uint16Array(result.vertex)
 let n=0
 for(let k=0;k<p.length;k+=12){
  if(p[k+3]!==1813||old[k+1]===p[k+1])continue
  const x=h.base[0]+p[k]*h.step,y=h.base[1]+p[k+1]*(h.stepY||h.step)
  const z=h.base[2]+p[k+2]*h.step
  const u=(x-157.56)*.935022475-(z+132.27)*.354588453+4.26
  assert.ok(u>=-7.37&&u<=-2.93)
  assert.ok(y>14.94&&y<15.43)
  assert.equal(new Uint16Array(vertex)[k+1],p[k+1])
  n++
 }
 assert.ok(n>=8)
}

for(const [i,limit] of [[1,16.71],[3,16.80]])for(const level of [0,1]){
 const b=gunzipSync(read('Cooked/city-10/'+level+'/'+i+'_0.zt'))
 const raw=b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
 const tile=decodeTile(raw),{head:h}=tile
 const before=new Uint16Array(tile.vertex).slice(),p=new Uint16Array((await unpack(raw)).vertex)
 let changes=0
 for(let k=0;k<p.length;k+=12){
  if(p[k+3]!==1813||p[k+1]===before[k+1])continue
  const y=h.base[1]+p[k+1]*(h.stepY||h.step)
  assert.ok(y<limit)
  changes++
 }
 assert.ok(changes>3)
}
console.log('Cross roofs, gables and trim pass both tile levels and source builds')

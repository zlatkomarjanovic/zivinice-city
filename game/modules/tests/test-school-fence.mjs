import {readFileSync} from 'node:fs'
import {unpack} from './engine/tile-worker.js'
import {base} from './geo-state.mjs'
import {roadSurface} from './road-surface.js'
import {point} from './alije-data.js'
const root='../Deliverables/Files/t/7631866ba58bb9ff/'
const {tiles,source}=JSON.parse(readFileSync(root+'city.json'))
const {D}=await base()
const road=roadSurface(D,{points:[],drop:{},faces:{},paint:{},fills:[],mouths:[]})

import assert from 'node:assert/strict'
import {districtEdits} from './engine/district-edits.js'
import {forTile,editTile} from './engine/edit-tile.js'
assert.equal(source.hash,districtEdits.cook)
const a=point(409,-11.2)
assert(!D.blocks.some(([v])=>v.some(([x,z])=>Math.hypot(x-a.x,z-a.z)<3)))
let checked=0
for(const row of tiles.filter(q=>q.i===0&&q.j===-1&&q.level<2)){
 const t=await unpack(readFileSync(root+row.file)),p=new Uint16Array(t.vertex)
 const ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 function gap(){
  let min=Infinity
  for(let i=0;i<ix.length;i+=3){
   if(ix[i]===ix[i+1])continue
   for(let j=0;j<3;j++){
    const v=ix[i+j]*12
    if(![1056,1057].includes(p[v+3]))continue
    const x=t.base[0]+p[v]*t.step,z=t.base[2]+p[v+2]*t.step
    if(Math.hypot(x-a.x,z-a.z)<10)min=Math.min(min,road.gap(x,z))
   }
  }
  return min
 }
 checked++
 const before=gap()
 editTile(t,forTile(districtEdits,t))
 const after=gap()
 console.log({level:row.level,before,after})
 assert(before<0&&after>2&&after<5)
}
assert.equal(checked,2)

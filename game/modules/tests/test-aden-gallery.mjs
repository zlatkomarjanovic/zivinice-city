import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {unpack} from './engine/tile-worker.js'
import {editTile} from './engine/edit-tile.js'
import {court,frontageHeight} from './frontage-detail.js'
for(let v=.12;v<20.9;v+=.12)for(const u of [5.12,7.52,9.93])assert.equal(frontageHeight(...court(u,v)),.207)
for(const [u,v] of [[-16,10.66],[12,16.91],[23.56,15.25],[-7,9.2]])assert.equal(frontageHeight(...court(u,v)),0)
const root='../Deliverables/Files/t/7631866ba58bb9ff/'
const {tiles,source}=JSON.parse(readFileSync(root+'city.json'))
assert.equal(source.hash,'8fcbeeeff867bd9e')
for(const level of [0,1]){
 const row=tiles.find(t=>t.level===level&&t.i===-2&&t.j===-6)
 const tile=await unpack(readFileSync(root+row.file))
 const p=new Uint16Array(tile.vertex),before=p.slice()
 const ix=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index),prior=ix.slice()
 const {gallery}=editTile(tile,{streetLots:true})
 assert.ok(gallery>150)
 let removed=0
 for(let i=0;i<ix.length;i+=3){
  if(prior[i+1]===ix[i+1]&&prior[i+2]===ix[i+2])continue
  const j=prior[i]*12
  if(p[j+3]<596||p[j+3]>603)continue
  assert.equal(ix[i+1],ix[i])
  assert.equal(ix[i+2],ix[i])
  for(const k of [i,i+1,i+2]){
   const h=tile.base[1]+p[prior[k]*12+1]*(tile.stepY||tile.step)
   assert(h<9.4,'protected the main roof and upper windows')
  }
  removed++
 }
 assert.ok(removed>(level?220:4200))
 let roof=0
 for(let i=0;i<p.length;i+=12){
  const x=tile.base[0]+p[i]*tile.step+167.55,z=tile.base[2]+p[i+2]*tile.step+683.49
  const u=x*Math.cos(.585)+z*Math.sin(.585),v=z*Math.cos(.585)-x*Math.sin(.585)
  const h=tile.base[1]+p[i+1]*(tile.stepY||tile.step)-5.7412862125
  if(v< -13.68&&p[i+3]===598)assert.equal(p[i+1],before[i+1])
  if(u> -19&&u< -6&&v> -13.5&&v< -9.48&&p[i+3]===598&&h>6){
   assert.ok(h<7.2)
   roof++
  }
 }
 assert.ok(roof>0)
 console.log({level,gallery,roof,removed})
}

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {ASSETS,json} from './geo-state.mjs'
import {insets} from './lot-insets.js'
import {refitMap,fitBaseShells} from './refit-lots.js'
import {inside,edgeDistance} from './street-building-geo.js'
import {houseIndex} from './house-openings.js'
import {detailedRoofOwners} from './homes-dress.js'

// Konjuh corner at (-93,-315). Test the shipped source, including the
// plaster returns, chimney cap, overhanging balcony and adjacent party wall.
const city=json('world'),raw=readFileSync(join(ASSETS,'Street','mesh.bin'))
refitMap(city)
const fit=fitBaseShells(city),[id,x,z,u,v,lo,hi,,delta]=insets.find(q=>q[0]===944704811)
const lot=city.blocks.find(b=>b[1]===id),ring=lot.beforeRefit
const reach=(a,b)=>(a-x)*u+(b-z)*v
const required={stucco6:10,charcoal:40,joinery:28,stone:24,trim:40,silver:4,firedBrick:12,slateTile:4,bark:58}
const seen={},eaves=new Set(),roof=[],next=[],tiles=[]
let start=0
for(const [name,n,part] of city.parts){
 const end=start+n,from=start
 start=end
 if(part||!(name in required||name==='ivory'))continue
 for(let j=from;j<end;j+=3){
  if(Math.abs(raw.readInt32LE(j*16)*.001-x)>9||Math.abs(raw.readInt32LE(j*16+8)*.001-z)>10)continue
  const a=Array.from({length:9},(_,k)=>raw.readInt32LE((j+Math.floor(k/3))*16+k%3*4)*.001)
  const out=[0,3,6].some(k=>!inside(ring,a[k],a[k+2])&&edgeDistance(ring,a[k],a[k+2])>1.65)
  if(out)continue
  const b=a.slice()
  fit(b,name)
  if(name==='ivory'){
   if([0,3,6].every(k=>reach(a[k],a[k+2])>hi+.5)){
    assert.deepEqual(b,a,'adjacent building moved')
    next.push(b)
   }
   continue
  }
  if(name==='slateTile')tiles.push(...b)
  seen[name]=(seen[name]||0)+1
  for(let k=0;k<9;k+=3){
   const d=reach(a[k],a[k+2]),actual=reach(b[k],b[k+2])
   assert(Math.abs(actual-d-delta*(hi-d)/(hi-lo))<.0001,name+' detached from house')
   assert(actual>lo+delta-.31,name+' beyond eaves over the street')
   assert.equal(b[k+1],a[k+1])
   const point=b.slice(k,k+3).join(',')
   if(name==='charcoal')eaves.add(point)
   if(name==='slateTile')roof.push(point)
  }
 }
}
assert.deepEqual(seen,required)
assert.equal(next.length,2)
for(const point of roof)assert(eaves.has(point),'open seam between tiles and fascia')
const at=houseIndex(city)
const owners=array=>detailedRoofOwners([[{material:'slate',geometry:{attributes:{position:{array}}}}]],{slateTile:'slate'},at)
assert.deepEqual([...owners(tiles)],[city.blocks.indexOf(lot)],'do not add another house on this gable')
assert.equal(owners(tiles.slice(0,18)).size,0,'incomplete roof cannot claim house')
console.log('Konjuh corner, all 220 detail faces follow setback, matching eaves and unchanged neighbour')

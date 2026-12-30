import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {ASSETS,json} from './geo-state.mjs'
import {dropInnerRoofs} from './parish-roofs.js'
import {houseIndex} from './house-openings.js'
import {detailedRoofOwners} from './homes-dress.js'

// Replay just the roofing batches, using the same 16-byte source vertices.
const world=json('world'),mesh=readFileSync(join(ASSETS,'Street','mesh.bin'))
const chunks=[],mats={},before=new Map()
let start=0
for(const [key,n,part] of world.parts){
 if(!part&&['tile','rust','orangeTile','olderTile','slateTile','rowRed','rowBrown','rowWarm'].includes(key)){
  const array=new Float32Array(n*3)
  for(let j=0;j<n;j++)for(let k=0;k<3;k++)array[j*3+k]=mesh.readInt32LE((start+j)*16+k*4)*.001
  const m={material:key,geometry:{attributes:{position:{array}}}}
  chunks.push([m])
  before.set(m,array.slice())
  mats[key]=key
 }
 start+=n
}
const city={chunks,mats}
assert.equal(dropInnerRoofs(city),2236)
assert.equal(dropInnerRoofs(city),0,'idempotent')
const lots=world.blocks.filter(([p])=>p.length===4).map(([p,id])=>({
 p,id,x:p.reduce((s,q)=>s+q[0],0)/4,z:p.reduce((s,q)=>s+q[1],0)/4,hip:0,gable:0,row:0,chimney:0
}))
function inside(p,x,z){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[u,v]=p[j]
  if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))hit=!hit
 }
 return hit
}
for(const [m] of chunks){
 const a=before.get(m),b=m.geometry.attributes.position.array
 const row=m.material.startsWith('row'),gable=m.material.endsWith('Tile')
 if(row)assert.deepEqual(b,a,'factory roofs must remain intact')
 for(let j=0;j<a.length;j+=9){
  const x=(a[j]+a[j+3]+a[j+6])/3,z=(a[j+2]+a[j+5]+a[j+8])/3
  const gone=[0,1,2].every(k=>b[j+k]===b[j+3+k]&&b[j+k]===b[j+6+k])
  const site=lots.find(s=>Math.abs(s.x-x)<10&&Math.abs(s.z-z)<10&&inside(s.p,x,z))
  if(gone)assert.ok(site,'no removal outside mapped houses')
  if(!site)continue
  if(row)site.row++
  else if(gable&&!gone)site.gable++
  else if(!gable&&gone)site.hip++
  else if(!gone&&m.material==='rust')site.chimney++
 }
}
const repaired=lots.filter(s=>s.hip)
assert.equal(repaired.length,370)
const owners=detailedRoofOwners(chunks,mats,houseIndex(world))
assert.equal(owners.size,370)
const claimed=new Set([...owners].map(i=>world.blocks[i][1]))
for(const s of repaired)assert(claimed.has(s.id),'second house at '+s.id)
for(const s of repaired)assert.deepEqual([s.hip,s.gable],[6,4],String(s.id))
const row=lots.filter(s=>s.id>=944706658&&s.id<=944706664)
assert.equal(row.length,7)
for(const s of row)assert.deepEqual([s.row,s.gable,s.chimney],[4,0,12],String(s.id))
console.log('370 gabled houses, seven distinct Konjuh roofs and chimneys. No double roofs.')

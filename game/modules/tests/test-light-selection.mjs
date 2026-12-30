import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {boulevard} from './boulevard.js'
import {walkBulevar} from './walk-bulevar.js'
// Exhaustive comparison of a real promenade geometry sample against
// each lamp. Candidate counts measure work selection, not GPU timings.
import {fixtureGrid,floorBand} from './fixture-lights.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const scene=new T.Scene(),chunks=[],mats={bulevarStone:{roughness:.77}}
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{})})})}
const city={T,D,scene,ground,mats,tex:{},chunks}
boulevard(city)
const walk=walkBulevar(city)
const grid=fixtureGrid(),u=grid.uniforms
const [label,x,z]=walk.places[0]
const count=grid.update(scene,{x,z})
const origin=u.fixtureOrigin.value,index=u.fixtureIndex.value.image.data,f=u.fixtures.value.image.data
let missed=0,visible=0,total=0,worst=0,naive=0,max=0,lit=0
const dx=[],dz=[]
for(let id=1;id<=count;id++){
 dx[id]=(f[id*8]-origin.x)/1.5
 dz[id]=(f[id*8+2]-origin.y)/1.5
}
const dropped=new Set()
let prior=0,bounded=0
for(let j=0;j<96;j++)for(let i=0;i<96;i++){
 const X=origin.x+1.5*(i+.5),Z=origin.y+1.5*(j+.5),floor=ground(X,Z)
 let flat=0
 let overlapping=0
 for(let h=1;h<=count;h++){
  if((dx[h]-i-.5)**2+(dz[h]-j-.5)**2<=(f[h*8+3]/1.5+1)**2)flat++
  const closest=Math.max(0,Math.abs(dx[h]-i-.5)-.5)**2+Math.max(0,Math.abs(dz[h]-j-.5)-.5)**2
  if(closest*2.25<f[h*8+3]**2)overlapping++
 }
 max=Math.max(max,overlapping)
 for(const above of [.29,1.53,3.25,5.7]){
  const where=((j+96*floorBand(floor+above,u.fixtureFloor.value))*96+i)*8
  const ids=index.subarray(where,where+8)
  prior+=Math.min(8,flat)
  for(const id of ids)if(id)bounded++
  let flux=0,missing=0
  for(let id=1;id<=count;id++){
   const k=id*8,dy=f[k+1]-floor-above
   const d=(X-f[k])**2+(Z-f[k+2])**2+dy*dy
   if(d>=f[k+3]**2||dy<-.37)continue
   const energy=(f[k+4]+f[k+5]+f[k+6])*(1-d/f[k+3]**2)**2/(1+.118*d)
   flux+=energy;visible++
   if(!ids.includes(id)){missed++;missing+=energy;dropped.add(id)}
  }
  total+=flux;naive+=missing
  if(flux>.02){worst=Math.max(worst,missing/flux);lit++}
 }
}
console.log({label,count,lit,visible,missed,omittedPct:naive*100/total,worst,max,dropped:dropped.size})
assert(count>=60&&lit>1000&&total>0)
assert.equal(missed,0)
assert.equal(worst,0)
assert(bounded<prior*.85)
console.log('PASS 36,864 street samples, candidate visits',prior,'to',bounded)

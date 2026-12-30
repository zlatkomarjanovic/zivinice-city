import assert from 'node:assert/strict'
import * as T from 'three'
import {neighborhoodLife} from './neighborhood-life.js'
import {kerbs} from './road-surface.js'
import {yardSpots} from './yard-spots-data.js'
import {toWorld} from './bingo-levels.js'
function create({spots=[],blocked=()=>false,gap=()=>3,reduced=false,ground=()=>0}={}){
 const roads=[]
 kerbs.set(roads,{gap})
 return neighborhoodLife({T,D:{roads},scene:new T.Scene(),ground,reduced},spots,blocked)
}
const grid=Array.from({length:225},(_,i)=>({act:'chop',x:(i%15-7)*3,z:(Math.floor(i/15)-7)*3,yaw:0}))
for(const flags of [{blocked:()=>true},{gap:()=>.14},{ground:x=>x*.5}]){
 const sim=create({spots:grid,...flags});sim.tick(.05,0,0,0)
 assert(!sim.root.visible,'do not appear on asphalt, walls or steep slopes')
}
for(const reduced of [false,true]){
 const sim=create({spots:grid,reduced})
 sim.tick(.01,0,0,0)
 assert.equal(sim.root.children.length,2)
 const [actors,bits]=sim.root.children
 assert.equal(actors.count,reduced?21+16:63+48)
 assert.equal(bits.count,reduced?32:80)
 const version=bits.instanceMatrix.version,before=actors.instanceMatrix.array.slice()
 for(let i=0;i<80;i++){
  sim.tick(.016,0,0,0)
  for(const batch of [actors,bits]){
   assert(batch.count<=batch.instanceMatrix.count)
   assert(batch.instanceMatrix.array.every(Number.isFinite))
  }
 }
 assert.equal(bits.instanceMatrix.version,version,'stationary player reuses the leaf batch')
 assert.notDeepEqual(actors.instanceMatrix.array,before)
 sim.tick(.016,0,0,45)
 assert(!sim.root.visible)
 sim.tick(.016,500,500,0)
 assert(!sim.root.visible,'no copies at arbitrary places')
}
const [x,z]=toWorld(38,3.1),sim=create()
sim.tick(.03,x,z,0)
const [flock,debris]=sim.root.children
assert(flock.count>=8&&debris.count>=6)
assert(Math.abs(flock.instanceMatrix.array[13]-.4)<1e-4,'feet at raised Bingo pavement')
for(let i=0;i<32;i++)sim.tick(.05,x,z,0)
assert(flock.instanceMatrix.array[13]>2,'bird responds to the player')
for(let i=0;i<120;i++)sim.tick(.05,x+1,z+7,0)
assert(flock.instanceMatrix.array[13]<.42,'bird lands after player moves away')
const real=yardSpots(),world=create({spots:real})
let occupied=0
for(let i=0;i<real.length;i+=304){
 const {x,z}=real[i]
 world.tick(.05,x,z,0)
 occupied+=+world.root.visible
}
assert(occupied>10)
console.log('Neighborhood life: altitude, obstacles, batch bounds, details, animation, Bingo landing and',occupied,'inhabited garden samples')

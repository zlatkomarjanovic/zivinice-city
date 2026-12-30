import assert from 'node:assert/strict'
import {walkGrid,vehicleGrid,pathGrid} from './pedestrian-grid.js'

const mixed=walkGrid((x,z,k)=>k==='zebra'||x>.1)
assert.equal(mixed.open(.095,0),false)
assert.equal(mixed.open(.105,0),true)
assert.equal(mixed.open(.095,0,'zebra'),true)

let checks=0,pass=true
const walkers=walkGrid(()=>{checks++;return pass})
function sample(time){
 walkers.age(time)
 checks=0
 for(let i=0;i<64;i++)for(let j=0;j<64;j++)walkers.open(i*.2+.05,j*.2+.05)
 return checks
}
const cold=sample(8.999),next=sample(9)
assert.ok(next>0&&next<cold/10)
pass=false
walkers.age(18)
assert.equal(walkers.open(.15,.15),false)
pass=true
walkers.age(18+127*9)
assert.equal(walkers.open(.15,.15),true)
const single=walkGrid(()=>pass,1)
assert.equal(single.open(-10,-10),true)
pass=false
assert.equal(single.open(90,90),false)
assert.equal(single.open(-10,-10),false)

const vehicles=vehicleGrid()
const cars=Array.from({length:100},(_,i)=>({x:i*7%130-65,z:i*13%150-75}))
for(const delta of [0,50]){
 for(const car of cars)car.x+=delta
 vehicles.build(cars)
 for(let x=-80;x<80;x+=3)for(let z=-80;z<80;z+=2){
  const close=c=>Math.abs(c.x-x)<7&&Math.abs(c.z-z)<7
  assert.deepEqual(vehicles.at(x,z).filter(close),cars.filter(close))
 }
}
vehicles.build([])
assert.equal(vehicles.at(0,0).length,0)

const path=pathGrid([['road',10,[[0,0],[100,0]]],['path',3.2,[[-96,-32],[64,-32],[64,-32]]]])
for(let x=-120;x<120;x+=.5)for(let z=-40;z<1;z+=.5){
 assert.equal(path(x,z),Math.hypot(x-Math.min(64,Math.max(-96,x)),z+32)<2)
}
console.log({cold,next})

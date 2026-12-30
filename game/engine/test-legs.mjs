// engine/legs-near.js may leave out no piece of road that is near enough to matter.
import assert from 'node:assert/strict'
import {legsNear} from './legs-near.js'
let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,more=.6
const list=Array.from({length:3000},()=>{const x=(rnd()-.5)*2400,z=(rnd()-.5)*2400;return [x,z,x+(rnd()-.5)*120,z+(rnd()-.5)*120,1+rnd()*6]})
const at=legsNear(list,more)
const near=([a,b,c,d,h],x,z)=>{const dx=c-a,dz=d-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a-dx*t,z-b-dz*t)<=h+more}
let found=0,asked=0
for(let k=0;k<4000;k++){
 const x=(rnd()-.5)*2500,z=(rnd()-.5)*2500,few=at(x,z)
 const want=list.filter(s=>near(s,x,z));assert.deepEqual(few.filter(s=>near(s,x,z)),want);found+=want.length;asked+=few.length
}
assert.ok(found>300&&asked<4000*list.length/50)
assert.equal(at(9e4,9e4).length,0)
console.log('legs ok:',found,'near,',(asked/4000).toFixed(1),'of',list.length,'asked per point')

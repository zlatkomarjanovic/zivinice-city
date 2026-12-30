import {pose,trimWalkTrees,keys,distance,cutTime,lastTime} from './walk-route.js'
import {readFileSync} from 'node:fs'
import {prepareWalkCentre,stops,lily} from './walk-centre.js'
import {preparePijaca} from './pijaca.js'
import {prepareWalkSchool} from './walk-school.js'
import {prepareMarkanova} from './markanova.js'
import {prepareWalkEnd} from './walk-end.js'
import {prepareWalkStart} from './walk-start.js'
import {prepareKonjuh} from './konjuh.js'
import {retireHouse} from './sebilj-site.js'
import assert from 'node:assert/strict'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
prepareKonjuh(D)
retireHouse(D,{links:[],doors:[]},{facades:[],bg:[]})
prepareWalkStart(D,{links:[],doors:[]},{facades:[]})
prepareWalkEnd(D,{links:[],doors:[]},{facades:[]})
prepareWalkCentre(D)
for(const prepare of [preparePijaca,prepareWalkSchool,prepareMarkanova])prepare(D,{links:[],doors:[]},{facades:[]})
const blocks=D.blocks.filter(([p,id])=>!D.openSites.includes(id)&&p.some(([x,z])=>x>-600&&x<250&&z<200&&z>-970))
for(const [x,z,r] of D.circles)if(x>-600&&x<250&&z<200&&z>-970)blocks.push([Array.from({length:16},(_,k)=>[x+r*Math.cos(k*Math.PI/8),z+r*Math.sin(k*Math.PI/8)]),'circle'])
const hits=[]
function check(t,x,z){
 for(const [p,id] of blocks){
  if(Math.abs(p[0][0]-x)>210||Math.abs(p[0][1]-z)>210)continue
  let within=false
  for(let j=0,i=p.length-1;j<p.length;i=j++){
   const [a,b]=p[i],[c,d]=p[j],dx=c-a,dz=d-b,h=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   if(Math.hypot(x-a-h*dx,z-b-h*dz)<.49){within=true;break}
   if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)within=!within
  }
  if(within){const q=hits.at(-1);if(q&&q[0]===id&&q[2]+.3>=t)q[2]=t;else hits.push([id,t,t,p.slice(0,7).map(v=>v.map(Math.round).join(',')).join(' ')]);break}
 }
}
for(let i=1;i<keys.length;i++){
 const [t,x,z]=keys[i],p=keys[i-1]
 assert(t>p[0]&&pose(t).every(Number.isFinite))
 assert(t===cutTime||Math.hypot(x-p[1],z-p[2])/(t-p[0])<3.75,'speed '+t)
}
for(let t=0;t<=lastTime;t+=.25)check(t,...pose(t))
assert.deepEqual(hits,[])
// The hotel shot goes through the cameras solved from the film, on the mapped park path.
for(const [t,x,z] of [[768,42.7,-512.76],[777,40.05,-519.58],[780,38.04,-521.62],[783,35.67,-523.71]]){
 const p=pose(t);assert(Math.hypot(p[0]-x,p[1]-z)<.05,'hotel camera '+t)
}
assert.equal(stops.length,2)
for(const {x,z,yaw,side} of stops){
 const dx=x+527.31,dz=z+865
 if(side<0)assert(Math.abs(Math.hypot(dx,dz)-6.52)<.001)
 else {assert.equal(yaw,-Math.PI/2);assert(Math.abs(x+512.5)<.1);assert(Math.abs(z+862.5)<.1);assert(z+2.45<=-857.5-2.35)}
 assert(Math.sin(yaw)*dx+Math.cos(yaw)*dz< -6.51)
 assert.equal(Math.sign(dx),side)
}
assert(Math.hypot(lily[0]-1,lily[1]+417)<1.2)
assert(D.circles.some(([x,z,r])=>x===lily[0]&&z===lily[1]&&r>2))
assert(!D.circles.some(([x,z])=>x===34&&z===-398))
for(const t of [464,477,485,488,491]){
 const [x,z,a]=pose(t)
 assert(Math.abs(Math.atan2(lily[0]-x,z-lily[1])-a)<.09)
}
// Pass to the south of the kiosk on the branch lined by the Markanova shops.
assert(pose(1364)[1]>-850 && pose(1364)[1]<-843)
assert(pose(1379)[1]>-846 && pose(1379)[2]<-2.85)
assert(Math.abs(pose(1452)[2]-Math.PI*.5)<.26)
const trees=trimWalkTrees(D.trees)
assert(trees.length<D.trees.length&&trees.length>D.trees.length*.99)
assert(!trees.some(([x,z])=>Math.hypot(x+513.38,z+826.33)<.12))
assert.deepEqual(trimWalkTrees([[89,-347,7],[1,-990,6]]),[[89,-347,7],[1,-990,6]])
assert(Math.abs(distance()-2902)<5)
assert(Math.hypot(...pose(cutTime).slice(0,2).map((v,i)=>v-pose(cutTime-.01)[i]))>100)
console.log('PASS',keys.length,'video locations,',Math.round(distance()),'m, hard cut and clear building footprints')

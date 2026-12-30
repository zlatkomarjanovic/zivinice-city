// Guards the streets: round corners, posts beside the lane, kerbs, paint and cables.
//   node test-road-surface.mjs     about 40 seconds. Numbers before: sidewalks.md
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {full} from './geo-state.mjs'
import {roadCheck} from './road-check.mjs'
globalThis.breathe??=async()=>{}
const walks=JSON.parse(readFileSync('../Assets/Street/sidewalks.json','utf8')),data=walks.road
assert(walks.final&&data.fills.length>2400,'the round corners are gone, run road-surface.py')
assert(data.square.length<=8,'square corners: '+data.square)
const state=await full(),laid=state.scope.roadFit.laid,of=k=>rows.filter(r=>r.kind===k),rows=roadCheck(state)
assert(laid,'the game does not use the new asphalt')
// The asphalt index precedes the drainage survey appended by app.js.
const ditches=JSON.parse(readFileSync('../Assets/Street/relief.json','utf8')).ditches||[]
assert.equal(data.count+ditches.length,state.D.roads.length)
assert.deepEqual(state.D.roads.slice(data.count),ditches)
assert(ditches.every(d=>d[0]==='river'))
// Old faces and new ones together: nothing twice, nothing missing on a street that is not M-18.
const cell=new Map(),C=4
for(const [o] of state.chunks)if(o.material.name==='road'){
 const p=o.geometry.attributes.position.array;assert(p.every(Number.isFinite))
 for(let i=0;i<p.length;i+=9){const t=[p[i],p[i+2],p[i+3],p[i+5],p[i+6],p[i+8]];
  for(let u=Math.floor(Math.min(t[0],t[2],t[4])/C);u<=Math.floor(Math.max(t[0],t[2],t[4])/C);u++)for(let v=Math.floor(Math.min(t[1],t[3],t[5])/C);v<=Math.floor(Math.max(t[1],t[3],t[5])/C);v++){const k=u*8192+v;if(!cell.has(k))cell.set(k,[]);cell.get(k).push(t)}}
}
const layers=(x,z)=>(cell.get(Math.floor(x/C)*8192+Math.floor(z/C))||[]).filter(([a,b,c,d,e,f])=>{const q=(d-f)*(a-e)+(e-c)*(b-f),s=((d-f)*(x-e)+(e-c)*(z-f))/q,t=((f-b)*(x-e)+(a-e)*(z-f))/q;return s>1e-6&&t>1e-6&&s+t<1-1e-6}).length
let looked=0,none=0,twice=0;const holes=[],m18=new Set((await import('./sidewalks.js')).m18Ways(state.D))
for(const r of state.D.roads){
 if(r[0]!=='road'||r[4]||m18.has(r)||r[1]<3)continue
 for(let k=1;k<r[2].length;k++){const [a,b]=r[2][k-1],[c,d]=r[2][k],L=Math.hypot(c-a,d-b)
  for(let u=.37;u<L;u+=3.1){const x=a+(c-a)*u/L,z=b+(d-b)*u/L,n=layers(x,z);looked++;if(!n){none++;holes.push([Math.round(x),Math.round(z)])}else if(n>1)twice++}}
}
const count=Object.fromEntries([...new Set(rows.map(r=>r.kind))].map(k=>[k,of(k).length]))
console.log(count,`asphalt under ${looked} points of the centre lines, ${none} without, ${twice} with two layers`,holes.slice(0,6).join(' | '))
assert(none<looked*.004,'holes in the asphalt');assert(twice<looked*.012,'asphalt lies twice')
for(const [k,most] of Object.entries({'post-in-lane':1,'post-at-kerb':3,'walk-blocked':3,'house-in-lane':6,'street-hidden':4,'square-corner':8,bend:45,'kerb-end':8,'cable-end':0,'cable-through-house':0}))
 assert((count[k]||0)<=most,`${k}: ${count[k]} places, at most ${most}. node road-check.mjs --only=${k}`)
assert(of('grass-sliver').reduce((s,r)=>s+r.value,0)<90,'grass slivers')
// Against the faces themselves: no post of signals.js and no street lamp has asphalt under its foot.
const wet=[...state.trafficLights.posts.filter(p=>p[2]!=='island plate'),...state.lamps.poles.map(p=>[p[0]??p.x,p[1]??p.z,'lamp'])].filter(p=>layers(p[0],p[1]));console.log('posts with asphalt under the foot',wet.length,wet.slice(0,12).map(p=>p.map(q=>typeof q==='number'?+q.toFixed(1):q).join()).join(' | '))
assert.deepEqual(wet,[],'traffic signals or street lamps on asphalt')
for(const r of state.trafficLights.posts)if(r[2]==='signal')assert(laid.gap(r[0],r[1])>.35,'a traffic light on the asphalt')
console.log('PASS streets, corners, posts and cables')

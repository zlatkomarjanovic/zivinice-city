import assert from 'node:assert/strict'
import {town} from './traffic.mjs'
import {attachCrossings} from './traffic-sim.js'
import {westCrossing} from './alije-roads.js'

const {graph}=town(),p=westCrossing()
attachCrossings(graph,[{x:p.x,z:p.z,dx:-p.dz,dz:p.dx,half:5.2}])
const lanes=graph.lanes.filter(a=>a.one&&a.name==='Oslobođenja')
assert.equal(lanes.length,6)
assert.ok(lanes.every(l=>!l.dead&&l.out.length))
const approaches=lanes.filter(l=>l.zebras?.length)
assert.deepEqual(approaches.map(l=>l.side).sort(),[-1,1])
for(const l of approaches){
 const [q]=l.zebras
 assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>1.3)
 assert.ok(Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz)<.08)
}
console.log('PASS both through lanes meet the west zebra, offset from centre')

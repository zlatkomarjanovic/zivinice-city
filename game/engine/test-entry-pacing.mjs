import assert from 'node:assert/strict'
import {entryPacing} from './entry-pacing.js'
import {sunReceiver} from './sun-receiver.js'
import {sunWindow,airScale,patchChunks} from '../cascade.js'
import * as T from 'three'
let issued=0,retired=0,finished=0,lost=false,result=1
const gl={
 TIMEOUT_EXPIRED:1,WAIT_FAILED:3,SIGNALED:4,SYNC_STATUS:5,
 fenceSync:()=>++issued,flush(){},finish(){finished++},
 clientWaitSync(sync,flags,timeout){assert.equal(timeout,0);return result},
 isContextLost:()=>lost,deleteSync(){retired++}
}
const p=entryPacing(gl,0)
for(let i=0;i<100;i++)assert.equal(p.tick(i,0),false)
assert.equal(issued,0)
assert.equal(p.tick(120,1),false)
assert.equal(p.tick(800,2),false)
assert.equal(p.tick(920,3),false)
assert.equal(issued,1)
assert.equal(p.tick(1110,3),false)
result=2
assert.equal(p.tick(1290,3),true)
assert.equal(finished,0)
p.reset()
function submit(){
 const q=entryPacing(gl,0)
 for(const n of [1,2,3])assert.equal(q.tick(500*n,n),false)
 assert(q.submitted)
 return q
}
result=1
const slow=submit()
assert.equal(slow.tick(3210,3),false)
assert.equal(slow.tick(3300,3),true)
assert.equal(finished,1)
slow.reset()
result=3
const failed=submit()
assert(failed.tick(1510,3))
assert.equal(finished,2)
failed.reset()
const hidden=submit()
hidden.reset()
assert.equal(hidden.tick(3500,4),false)
assert.equal(issued,retired)
lost=true
assert.equal(hidden.tick(4100,5),false)
assert.equal(finished,2)
lost=false
const dir=new T.Vector3(.3,1,.4).normalize()
for(const height of [22,45,85,150,500]){
 const scale=airScale(height)
 const widths=[0,1,2,3].map(i=>sunWindow(i,dir,0,0,0,{scale}).W)
 assert.ok(widths.every((n,i)=>i===0||n>widths[i-1]))
 assert.ok(widths[1]<80*scale)
 assert.equal(widths[3],Math.min(6000,1840*scale))
}
assert.ok(patchChunks(T.ShaderChunk))
const f=T.ShaderChunk.shadowmap_pars_fragment
assert.ok(f.includes('return sum*.0625;'))
assert.equal(sunReceiver(f),f)
console.log('Entry cadence, delayed GPU, caps and aerial filters ok')

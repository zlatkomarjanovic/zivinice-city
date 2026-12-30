import assert from 'node:assert/strict'
import {arrivalCut} from './arrival-cut.js'

let loaded,request
const gate={enabled:true,flight:3,load:400000,stats:{later:0,skipped:0}}
const town={city:{profile:{enter:[70,320]}},ready(x,z,r,options){
 request={x,z,r,...options}
 return new Promise(resolve=>{loaded=resolve})
}}
const cut=arrivalCut(town,gate,108,-500,0)
assert.equal(request.r,70)
assert.equal(request.detail,70)
assert.equal(cut.frame(20),false)
assert.equal(cut.frame(200),false)
loaded(true)
await Promise.resolve()
gate.stats.later=4
assert.equal(cut.frame(250),false)
gate.stats.later=0
assert.equal(cut.frame(260),false)
gate.stats.skipped=1
assert.equal(cut.frame(270),false)
gate.stats.skipped=0
assert.equal(cut.frame(280),false)
assert.equal(cut.frame(290),true)
await cut.done
assert(request.signal.aborted)
assert.equal(gate.load,400000)
assert.equal(gate.flight,3)
const offline=arrivalCut(town,null,1,1,170)
assert(!offline.frame(6169))
assert(offline.frame(6170))
assert(request.signal.aborted)
const repeat=arrivalCut(town,gate,1,3,500)
repeat.close()
await repeat.done
assert.equal(gate.load,400000)
assert(request.signal.aborted)
console.log('Travel coverage, partial walls, repeated trips and timeout OK')

import assert from 'node:assert/strict'
import {startupPulse} from './startup-pulse.js'
let raf,timer,t=0
const host={requestAnimationFrame(f){raf=f;return 2},setTimeout(f){timer=f;return 3},
 cancelAnimationFrame(id){assert.equal(id,2)},clearTimeout(id){assert.equal(id,3)},performance:{now:()=>t}}
const pulse=startupPulse(host),seen=[]
pulse.next(now=>{seen.push(now);pulse.next(n=>seen.push(n+2))})
pulse.next(now=>seen.push(now+1))
const delayed=raf
t=36;timer();delayed(39)
assert.deepEqual(seen,[36,37])
const stale=timer
raf(54);stale()
assert.deepEqual(seen,[36,37,56])
pulse.stop()
pulse.next(n=>seen.push(n))
timer()
assert.equal(seen.length,3)
raf(72)
assert.deepEqual(seen,[36,37,56,72])
console.log('PASS warm frames, stale callbacks and return to the native display clock')

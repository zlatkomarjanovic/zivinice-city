import assert from 'node:assert/strict'
import {profile} from '../src/player/sprint-cycle.js'

// The stride is sampled about the same support foot every 16 keys.
// Scrubbing backwards or mirroring a half stride must also cross the seam.
const h=1e-5
for(let k=0;k<6;k++){
 for(let i=-16;i<=16;i++){
  assert.equal(profile(i,k),profile(i+16,k))
  const left=(profile(i,k)-profile(i-h,k))/h
  const right=(profile(i+h,k)-profile(i,k))/h
  assert(Math.abs(left-right)<.0001,'velocity discontinuity')
 }
}
for(let n=0;n<1600;n++){
 const t=n/100
 assert(profile(t,1)>.095 && profile(t,1)<.625)
 assert(profile(t,5)>.04 && profile(t,5)<.12)
}
assert(profile(4,0)<-.48 && profile(4,3)>.65 && profile(4,4)>.9)
assert(profile(12,0)>.15 && profile(12,3)<-1.2)
assert(profile(15,0)>profile(0,0))
console.log('PASS sprint contact, drive, recovery and seamless wrap')

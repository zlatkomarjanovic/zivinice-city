import assert from 'node:assert/strict'
import { historySites } from './history-sites.js'

const sites = new Map(historySites.map(site => [site.id,site]))
const ids = 'gradska dzamija crkva kapelica prva druga gimnazija mjesovita bulevar kugla konjuh grad'.split(' ')
assert.equal(historySites.length,ids.length)
assert.deepEqual([...sites.keys()].sort(),ids.sort())
let count=0
for(const {id,title,x,z,eye,target,from,built,photo,events} of historySites){
  assert.ok(title && events.length>=2,id)
  assert.equal(events[0].year,from,id)
  assert.ok([x,z,...eye,...target].every(Number.isFinite),id)
  assert.equal(eye.length,3,id)
  assert.equal(target.length,3,id)
  assert.ok(eye[1]>0 && target[1]>=0,id)
  assert.ok(Math.hypot(x-target[0],z-target[2])<10,id)
  assert.ok(Math.hypot(eye[0]-target[0],eye[2]-target[2])>1,id)
  assert.equal(photo,undefined,'photographs are not timeline stages')
  if(built)assert.ok(events.some(e=>e.year===built && !e.plan),id)
  let previous=from-1
  for(const {year,text,url,plan} of events){
    assert.ok(Number.isInteger(year) && previous<year && year<=2030,id)
    assert.equal(new URL(url).protocol,'https:',id)
    assert.ok(text.trim().length>15,id)
    if(year>2026){
      assert.equal(plan,true,id)
      assert.match(text,/nacrt|plan|predložen/i,id)
    }
    previous=year
    ++count
  }
}
for(const site of sites.values())assert.equal(site.until,site.id==='grad'?2030:2026)
assert.equal(sites.get('grad').events.at(-1).year,2030)
assert.ok(sites.get('grad').eye[1]>sites.get('konjuh').eye[1])
assert.equal(sites.get('kugla').built,undefined)
console.log('History sites OK',sites.size,'locations,',count,'entries')

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {base} from './geo-state.mjs'
import {kerbOf} from './road-surface.js'
import {unpack,streetLots} from './engine/tile-worker.js'
import {lampRow} from './lighting.js'
import {edgeGap} from './m18-clearance.js'
const root='../Deliverables/Files/t/7631866ba58bb9ff/'
const {tiles,source}=JSON.parse(readFileSync(root+'city.json'))
assert.equal(source.hash,'8fcbeeeff867bd9e')
const names=(await unpack(readFileSync(root+'protos.zt'))).protos.map(p=>p.name)
assert.equal(names[141],'House part yard_greenhouse')
assert.match(names[47],/Enamel/)
assert.match(names[48],/Diffusers/)
const {D,ground,log}=await base(),road=kerbOf(D.roads)
assert(!log.some(q=>q.error))
const old=[-344.06725,-780.26954]
assert(road.gap(...old)<-2&&road.postGap(...old)<-2)
const {row}=lampRow(D,road)
const live=row.find(([x,z])=>Math.hypot(x-old[0],z-old[1])<8)
assert(live&&road.postGap(...live)>.4)
for(const [x,z] of row)assert(road.postGap(x,z)>.39)
const poles=new Set([47,48,49,154,170,171,172])
let retired=0,moved=0,checked=0,min=Infinity
for(const t of tiles){
 if(t.level>1)continue
 const bytes=readFileSync(root+(t.file||t.level+'/'+t.i+'_'+t.j+'.zt'))
 const {sets}=await unpack(bytes)
 for(const s of sets)if(s.proto===141)retired+=s.count
 const fixed=streetLots(sets)
 for(const {proto,matrix:m,first,bound} of fixed){
  assert.notEqual(proto,141)
  if(!poles.has(proto))continue
  for(let g=0;g<first.length-1;g++)for(let k=first[g];k<first[g+1];k++){
   const i=k*12,x=m[i+9],y=m[i+10],z=m[i+11]
   const gap=Math.min(road.postGap(x,z),road.gap(x,z),edgeGap(x,z))
   min=Math.min(min,gap)
   assert(gap>=.28,names[proto]+' at '+[x,z,gap])
   if(proto<=48&&Math.hypot(x-live[0],z-live[1])<.01){
    assert(Math.abs(ground(x,z)+.172-y)<.015)
    assert(Math.abs(m[i]-Math.cos(live[2]))<.001)
    for(let j=0;j<3;j++)assert(m[i+9+j]>=bound[7*g+j]&&m[i+9+j]<=bound[7*g+j+3])
    moved++
   }
   checked++
  }
 }
}
assert(moved>=2&&retired>500&&checked>7000)
console.log({moved,retired,checked,min})

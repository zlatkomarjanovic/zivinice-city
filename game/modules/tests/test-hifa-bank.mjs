// Read-only regression against the shipped City 7 tiles. Rasterize each
// upward face in the local Bingo frame. Empty pixels see through the bank.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {decodeTile} from './engine/format.js'
import {bankSeam} from './engine/lot-seam.js'
import {toLocal} from './bingo-levels.js'

function tile(path){
 const bytes=gunzipSync(readFileSync(new URL('../Assets/Cooked/city-7/'+path+'.zt',import.meta.url)))
 return decodeTile(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
}
function holes({head:h,vertex,index,wide},su,sv,scale){
 const stride=96*scale,rows=48*scale,cover=new Uint8Array(stride*rows)
 const q=new Uint16Array(vertex),ix=wide?new Uint32Array(index):new Uint16Array(index)
 const points=Array.from({length:h.verts},(_,i)=>{
  const k=i*12,x=h.base[0]+q[k]*h.step,z=h.base[2]+q[k+2]*h.step
  const y=h.base[1]+q[k+1]*(h.stepY||h.step)
  const [u,v]=toLocal(x,z)
  return [(u+106+su*(y-2))*scale-.5,(v-9+sv*(y-2))*scale-.5]
 })
 for(let k=0;k<ix.length;k+=3){
  const [u,v]=points[ix[k]],[a,b]=points[ix[k+1]],[c,d]=points[ix[k+2]]
  const cross=(a-u)*(d-v)-(b-v)*(c-u)
  if(cross>=0)continue
  const x0=Math.max(0,Math.ceil(Math.min(u,a,c))),x1=Math.min(stride-1,Math.floor(Math.max(u,a,c)))
  const z0=Math.max(0,Math.ceil(Math.min(v,b,d))),z1=Math.min(rows-1,Math.floor(Math.max(v,b,d)))
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const s=(x-u)*(d-v)-(z-v)*(c-u),t=(z-v)*(a-u)-(x-u)*(b-v)
   if(s<=1e-8&&t<=1e-8&&s+t>=cross-1e-8)cover[z*stride+x]=1
  }
 }
 return cover.reduce((count,hit)=>count+1-hit,0)
}
for(const level of [0,1]){
 const before=tile(level+'/-5_-7'),after=bankSeam(before)
 // Only the original pair of south lot sheets is needed on these levels.
 assert.equal(after.head.parts.length,before.head.parts.length+2)
 assert.equal(after.head.tris-before.head.tris,2*(12*11+7*23))
 assert.deepEqual(after.head.parts.slice(0,-2),before.head.parts)
}
const original=tile('2/-2_-2'),fixed=bankSeam(original)
const other={...original,head:{...original.head,verts:original.head.verts+1}}
assert.equal(bankSeam(other),other)
assert.equal(bankSeam(fixed),fixed)
assert.equal(fixed.head.tris-original.head.tris,2*(12*11+7*23)+32)
for(const key of ['vertex','index']){
 assert.deepEqual(new Uint8Array(fixed[key],0,original[key].byteLength),new Uint8Array(original[key]))
}
// Retain the two older sheets and hide just the new bank for comparison.
const before={...fixed,index:fixed.index.slice(0)}
const bank=fixed.head.parts[original.head.parts.length]
new Uint16Array(before.index).fill(0,bank.i0,bank.i0+bank.ni)
const baseline=holes(before,0,0,50)
assert(baseline>0,'The fixture no longer reproduces the defect')
assert.equal(holes(fixed,0,0,50),0,'overhead at 2 cm')
for(const slope of [-3,-2,-1,1,2,3]){
 assert.equal(holes(fixed,slope,0,50),0,'along u at '+slope)
 assert.equal(holes(fixed,0,slope,50),0,'along v at '+slope)
}
console.log('Hifa distant bank:',baseline,'uncovered samples before, 0 after. Twelve oblique views and both closer levels passed.')

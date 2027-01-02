import assert from 'node:assert/strict'
import {decodeBC5} from './surface-arrays.js'

// Read each pixel's three bits independently, including the last
// partial block of a mip and both orders of the palette endpoints.
function reference(src,w,h){
 const out=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,block=(y>>2)*Math.ceil(w/4)+(x>>2)
  for(let c=0;c<2;c++){
   const j=16*block+c*8,a=src[j],b=src[j+1]
   const start=8*j+16+((y&3)*4+(x&3))*3
   let v=0
   for(let k=0;k<3;k++)v|=(src[(start+k)>>3]>>((start+k)&7)&1)<<k
   const n=a>b?7:5
   out[i+c]=v===0?a:v===1?b:v>n?(v===7?255:0):((n+1-v)*a+(v-1)*b)/n
  }
  out[i+3]=255
 }
 return out
}
let seed=731
function check(w,h){
 const data=Uint8Array.from({length:16*Math.ceil(w/4)*Math.ceil(h/4)},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24))
 const storage=new Uint8Array(w*h*4+4).fill(123),dst=storage.subarray(3,-1)
 assert.equal(decodeBC5(data,w,h,dst),dst)
 assert.deepEqual(dst,reference(data,w,h))
 assert.deepEqual([...storage.slice(0,3),storage.at(-1)],[123,123,123,123])
}
for(let w=1;w<=12;w++)for(let h=1;h<=12;h++)check(w,h)
check(256,256)
console.log('PASS BC5 scan and partial mip pixels')

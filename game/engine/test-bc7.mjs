// node engine/test-bc7.mjs [path to a square BC7 atlas mip]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decodeBC7} from './surface-arrays.js'

// Original bit reader as a reference independent of the packed arithmetic.
function reference(src,w,h){
 const weights=[0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64]
 const result=new Uint8Array(w*h*4)
 let offset=0
 for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
  let pos=offset+7
  const bits=n=>{let v=0;for(let i=0;i<n;i++,pos++)v|=(src[pos>>3]>>(pos&7)&1)<<i;return v}
  const e=[]
  for(let i=0;i<8;i++)e.push(bits(7)<<1)
  const p=bits(1),q=bits(1)
  for(let i=0;i<8;i++)e[i]|=i&1?q:p
  for(let k=0;k<16;k++){
   const v=weights[bits(k?4:3)],a=x+(k&3),b=y+(k>>2)
   if(a<w&&b<h)for(let c=0;c<4;c++)result[(b*w+a)*4+c]=((64-v)*e[c*2]+v*e[c*2+1]+32)>>6
  }
  offset+=128
 }
 return result
}

function check(bytes,w,h){
 const storage=new Uint8Array(w*h*4+4).fill(123),dest=storage.subarray(3,-1)
 const expected=reference(bytes,w,h)
 assert.equal(decodeBC7(bytes,w,h,dest),dest)
 assert.deepEqual(dest,expected)
 assert.deepEqual([...storage.slice(0,3),storage.at(-1)],[123,123,123,123])
}

// Samples from town-a00.m1, including alpha and nonuniform anchor indices.
const data=Buffer.from('407b7d2e5fafff7f0100080008000800401d6e44ea74feffae4da74da74da74d'+
 'c0dd4d54e278feff2aa77dfc09542d54405fdd57f7d5cdff118d018d66aebbef','hex')
for(let w=1;w<=8;w++)for(let h=1;h<=8;h++)check(data,w,h)
let seed=76543
const random=Uint8Array.from({length:256*256},(_,k)=>{
 seed=Math.imul(seed,1664525)+1013904223|0
 return k%16?seed>>>24:64|(seed>>>24&128)
})
check(random,256,256)
assert.throws(()=>decodeBC7(new Uint8Array(16),4,4),/mode 6/)
for(const file of process.argv.slice(2)){
 const bytes=readFileSync(file),size=Math.sqrt(bytes.length)
 assert.equal(size%4,0)
 check(bytes,size,size)
 console.log('Matched',file,size,'x',size)
}
console.log('BC7 fallback matches the bit reader')

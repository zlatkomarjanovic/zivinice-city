import assert from 'node:assert/strict'
import * as T from 'three'
import {decode64} from './engine/base64.js'
import {loadKit} from './kit.js'
import {loadParishAssets} from './congregation.js'

const encode=data=>Buffer.from(data.buffer).toString('base64')
const bytes=Uint8Array.from({length:1025},(_,i)=>i%256)
const original=Object.getOwnPropertyDescriptor(Uint8Array,'fromBase64')
try{
 for(const mode of [true,false]){
  if(!mode)Object.defineProperty(Uint8Array,'fromBase64',{value:undefined,configurable:true})
  assert.deepEqual(decode64(encode(bytes)),bytes)
 }
}finally{
 if(original)Object.defineProperty(Uint8Array,'fromBase64',original)
 else delete Uint8Array.fromBase64
}

const p=new Int16Array([-10000,0,0,0,13000,0,12500,0,0])
const s=new Int16Array([-11000,0,900,0,0,12032,14000,0,0])
const u=new Uint16Array([0,0,32768,65535,65535,0])
const c=new Uint8Array([255,99,101,0,0,0,255,255,255])
const i=new Uint16Array([0,1,2])
const raw={p:encode(p),s:encode(s),u:encode(u),c:encode(c),i:encode(i)}
const {figures}=await loadParishAssets(T,{people:[raw]},()=>({}))
const g=figures[0].geometry
assert.deepEqual(g.index.array,i)
assert.deepEqual(g.attributes.position.array,Float32Array.from(p,n=>n/18000))
assert.deepEqual(g.attributes.uv.array,Float32Array.from(u,n=>n/65535))
assert.deepEqual(g.attributes.color.array,c)
assert.deepEqual(g.standing.position.array,Float32Array.from(s,n=>n/16000))
assert.deepEqual(g.standing.normal.array,new Int8Array([0,127,0,0,127,0,0,127,0]))
assert(g.standing.normal.normalized)

// A stalled batch should not stall inline models that are already available.
const hardware=Object.getOwnPropertyDescriptor(navigator,'hardwareConcurrency')
try{
 Object.defineProperty(navigator,'hardwareConcurrency',{value:8,configurable:true})
 const model=JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{}]})
 const sources=Object.fromEntries(Array.from({length:64},(_,i)=>['model'+i,i]))
 let release
 const slow=new Promise(resolve=>release=resolve)
 const timer=setTimeout(()=>release(),1000)
 const opened=new Set()
 let firstComplete=0
 try{
  const kit=await loadKit(T,sources,null,i=>{
   assert(!opened.has(i));opened.add(i)
   return i<8?slow.then(()=>model):model
  },{},n=>{if(n===8){firstComplete=opened.size;release()}})
  assert.equal(kit.models.size,64)
  assert.equal(opened.size,64)
  assert(kit.models.has('model63'))
  assert(firstComplete>8)
  assert(Number([...kit.models.keys()][0].slice(5))>=8)
 }finally{clearTimeout(timer);release()}
}finally{
 if(hardware)Object.defineProperty(navigator,'hardwareConcurrency',hardware)
 else delete navigator.hardwareConcurrency
}
console.log('PASS geometry parity, base64 fallback and bounded model loading')

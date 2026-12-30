// Check the worker protocol with a generated mixed batch, including the
// individual fallback when grouped transfers are not supported.
import {strict as assert} from 'node:assert'
import {gzipSync} from 'node:zlib'
import {Worker as Thread} from 'node:worker_threads'
import {meshPack} from './mesh-pack.js'

const original=globalThis.Worker
const cores=Object.getOwnPropertyDescriptor(navigator,'hardwareConcurrency')
let jobs=0
try{
 Object.defineProperty(navigator,'hardwareConcurrency',{value:8,configurable:true})
 globalThis.Worker=class{
  constructor(url){
   this.ready=fetch(url).then(r=>r.text()).then(code=>{
    const prelude="const {parentPort}=require('node:worker_threads');global.postMessage=(d,t)=>parentPort.postMessage(d,t);"
    this.thread=new Thread(prelude+code+";parentPort.on('message',data=>onmessage({data}))",{eval:true})
    this.thread.on('message',data=>this.onmessage({data}))
    this.thread.on('error',e=>this.onerror(e))
   })
  }
  postMessage(data){jobs++;this.ready.then(()=>this.thread.postMessage(data))}
  terminate(){this.thread.terminate()}
 }
 for(const mode of [true,false]){
  if(!mode)globalThis.Worker=undefined
  const rows=[],kit={},packed={kit:{}},files=[],values=[]
  let pos=0
  for(let i=0;i<25;i++){
   const key='asset'+i,v=Buffer.alloc(128+i*17,i)
   const data=gzipSync(v),entry={url:key,bytes:data.length}
   kit[key]=entry
   if(i%2)packed.kit[key]=entry
   rows.push([key,pos,data.length]);pos+=data.length
   files.push(data);values.push(v)
  }
  let requests=0
  const pack=meshPack({bring:async()=>{requests++;return Uint8Array.from(Buffer.concat(files)).buffer}})
  pack.use({kit,packed,kitBundles:[{rows,url:'kit',bytes:pos}]})
  const result=await Promise.all(Object.values(kit).map(s=>pack.open(s)))
  for(let i=0;i<values.length;i++)assert.deepEqual(Buffer.from(result[i]),values[i])
  assert.equal(requests,1)
  assert.equal(jobs,1)
  assert.deepEqual(pack.state.failed,[])
 }
 console.log('PASS batch dispatch and single-file fallback')
}finally{
 globalThis.Worker=original
 if(cores)Object.defineProperty(navigator,'hardwareConcurrency',cores)
 else delete navigator.hardwareConcurrency
}

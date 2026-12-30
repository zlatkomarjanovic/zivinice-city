import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {gunzip} from './mesh-pack.js'
import {setTimeout as sleep} from 'node:timers/promises'

const original=globalThis.Worker
let opened=0,live=0,peak=0,denied=false
try{
 globalThis.Worker=class Worker{
  constructor(){opened++;live++;peak=Math.max(peak,live)}
  postMessage(data){
   setImmediate(()=>denied?this.onerror({message:'worker blocked'}):this.onmessage({data}))
  }
  terminate(){live--}
 }
 const files=Array.from({length:24},(_,i)=>Uint8Array.of(i).buffer)
 for(const file of files)assert.deepEqual(await gunzip(file),file)
 assert.equal(opened,1)
 assert.deepEqual(await Promise.all(files.map(gunzip)),files)
 assert.equal(peak,3)
 assert.equal(opened,3)
 await sleep(1300)
 assert.equal(live,0)

 // Refused workers must drain their queue through the local decoder, even for
 // jobs that have already been posted. Use actual gzip streams here.
 denied=true
 const zipped=files.map(file=>Uint8Array.from(gzipSync(new Uint8Array(file))).buffer)
 assert.deepEqual(await Promise.all(zipped.map(gunzip)),files)
 assert.equal(live,0)
 assert.equal(opened,6)
 assert.deepEqual(await gunzip(zipped[7]),files[7])
 assert.equal(opened,6)
 console.log('24 sequential files, one worker. 24 concurrent files, three workers. Idle cleanup and fallback OK.')
}finally{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original}

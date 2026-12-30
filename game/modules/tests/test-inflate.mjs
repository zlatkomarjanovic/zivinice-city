import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import {runInNewContext} from 'node:vm'
import {gzipSync} from 'node:zlib'
import {buildSync} from 'esbuild'
import {inflate} from './engine/tile-worker.js'
import {openSolid} from './engine/horizon.js'
import {zones} from './engine/atlas-zone-data.js'
import {zoneSource} from './engine/atlas-zones.js'

const raw=new TextEncoder().encode('Živinice 3D'.repeat(500)).buffer
const compressed=Uint8Array.from(gzipSync(new Uint8Array(raw))).buffer
const native=globalThis.DecompressionStream
const originalHost=globalThis.ZV_HOST
try{
 for(const decoder of [native,undefined,class {constructor(){throw Error('Unsupported format')}}]){
  globalThis.DecompressionStream=decoder
  assert.equal(await inflate(raw),raw)
  assert.deepEqual(await inflate(compressed),raw)
  assert.deepEqual(await openSolid(compressed),raw)
  globalThis.ZV_HOST='https://example.invalid'
  let bytes=0
  const zone=zoneSource({v:zones.city},{bring:async()=>compressed},null,n=>bytes+=n)
  const result=await zone.read(['test',compressed.byteLength],raw.byteLength)
  assert.deepEqual(result.buffer,raw)
  assert.equal(bytes,compressed.byteLength)
  await assert.rejects(inflate(compressed.slice(0,9)))
 }
}finally{
 globalThis.DecompressionStream=native
 if(originalHost===undefined)delete globalThis.ZV_HOST
 else globalThis.ZV_HOST=originalHost
}

// Exercise the minified mesh worker source, including the bundled decoder fallback.
const src=buildSync({entryPoints:['mesh-pack.js'],bundle:true,format:'iife',globalName:'mesh',minify:true,write:false}).outputFiles[0].text
for(const [page,worker] of [[native,native],[native,undefined],[undefined,undefined]]){
 let requests=0
 class Worker{
  constructor(url){this.source=resolveObjectURL(url).text()}
  async postMessage(data){
   requests++
   const context={Blob,Response,Uint8Array,DecompressionStream:worker,postMessage:result=>this.onmessage({data:result})}
   runInNewContext(await this.source,context)
   await context.onmessage({data})
  }
  terminate(){}
 }
 const env={Worker,URL,URLSearchParams,Blob,Response,Uint8Array,ArrayBuffer,TextDecoder,TextEncoder,atob,setTimeout,clearTimeout,DecompressionStream:page,navigator:{hardwareConcurrency:8}}
 runInNewContext(src,env)
 const jobs=Array.from({length:8},()=>env.mesh.gunzip(compressed))
 for(const result of await Promise.all(jobs))assert.deepEqual(new Uint8Array(result),new Uint8Array(raw))
 assert.equal(requests,worker?8:3)
 const n=compressed.byteLength,rows=[['a',0,n],['b',n,n]]
 const batch=Uint8Array.from([...new Uint8Array(compressed),...new Uint8Array(compressed)]).buffer
 const bundle={packed:{},kit:{a:{url:'/a',bytes:n},b:{url:'/b',bytes:n}},kitBundles:[{rows,url:'/kit',bytes:2*n}]}
 const packs=env.mesh.meshPack({bring:async()=>batch})
 packs.use(bundle)
 const results=await Promise.all([packs.open(bundle.kit.a),packs.open(bundle.kit.b)])
 for(const result of results)assert.deepEqual(new Uint8Array(result),new Uint8Array(raw))
 assert.equal(requests,worker?9:4)
}
console.log('Native gzip, unsupported and missing gzip, raw files, tile, horizon, atlas and minified mesh worker queues OK.')

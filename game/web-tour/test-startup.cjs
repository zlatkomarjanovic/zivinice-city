// Run with the same built tour folder as test-heritage.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {gzipSync}=require('node:zlib')
const read=f=>fs.readFileSync(path.join(process.argv[2]||__dirname+'/public',f),'utf8')
const city=read('city.html'),flight=read(city.match(/src="\/(flight-\w+\.js)"/)[1])
const files=JSON.parse(city.match(/window\.WORLD=(.*?)<\/script>/)[1]).files
for(const key of ['core','geo','textures','normals','pbr','models3','models4','models5','parish']){
 assert.equal(city.split('/tour/'+files[key].url+'"').length,2,key+' preload')
}
const wave=read('tour.js').match(/window\.syncWave=[^\n]+/)[0]
const state={ready:1,exploring:false,reduced:false,goal:0,window:{sceneTime:()=>101}}
vm.runInNewContext(wave,state)
assert.equal(state.window.syncWave(),1)
state.goal=1
assert.equal(state.window.syncWave(),1)
state.goal=0
assert.equal(state.window.syncWave(),1)
const name=flight.match(/tourMeshDecoder\("(tour-mesh-\w+\.js)"/)[1]
const worker=new vm.Script(read(name))
const factory=flight.slice(flight.indexOf('function tourMeshDecoder('),flight.indexOf('const decoder=tourMeshDecoder('))
let broken=false,live=0
class Worker{
 constructor(url){
  assert.equal(url,name)
  live++
  this.self={postMessage:data=>this.onmessage({data})}
  worker.runInNewContext({self:this.self,Blob,Response,DecompressionStream})
 }
 postMessage(data,transfer){
  const input=structuredClone(data,{transfer})
  if(broken)queueMicrotask(()=>this.onerror())
  else this.self.onmessage({data:input})
 }
 terminate(){live--}
}
const create=vm.runInNewContext(factory+';tourMeshDecoder',{Worker,navigator:{hardwareConcurrency:8}})
async function test(){
 // Two interleaved byte planes, with a wrap at 255. The original pack
 // includes neighbouring bytes that must stay attached and unchanged.
 const table=new Uint8Array(new Uint32Array([0x31565a47,1,0,3,2]).buffer)
 const raw=Uint8Array.from([...table,254,1,2,1,3,4])
 const pack=Uint8Array.from([9,...gzipSync(raw),10]),bytes=pack.subarray(1,-1)
 let fallbacks=0
 const pool=create(name,source=>{assert.equal(source,bytes);fallbacks++;return null})
 const results=await Promise.all([pool.decode(bytes),pool.decode(bytes)])
 for(const result of results)assert.deepEqual([...new Uint8Array(result)],[254,1,255,4,1,8])
 assert.equal(fallbacks,0)
 assert.equal(pack[0],9)
 assert.equal(pack.at(-1),10)
 assert.equal(live,2)
 broken=true
 await Promise.all([pool.decode(bytes),pool.decode(bytes)])
 await pool.decode(bytes)
 pool.close()
 assert.equal(live,0)
 assert.equal(fallbacks,3)
 console.log('Tour preload, mesh transfer, worker cleanup and local fallback OK')
}
test().catch(error=>{console.error(error);process.exitCode=1})

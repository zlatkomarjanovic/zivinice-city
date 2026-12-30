const {runInNewContext}=require('node:vm'),assert=require('node:assert/strict')
const script=require('./street-weather.cjs')
const url='https://example.org/a/town-noise-7a3e740ce132fa33.bin'
assert.equal(script(url+'x'),'')
const html=script(url)
assert.ok(html.length<16000)
async function test(mode){
 let blob,disposed=0,closed=0
 class Worker{
  constructor(){
   if(mode==='blocked')throw Error()
   queueMicrotask(async()=>{
    if(mode==='timeout')return
    runInNewContext(await blob.text(),{Uint8Array,postMessage:data=>{
     if(mode==='corrupt')data[0]^=1
     this.onmessage({data})
    }})
   })
  }
  terminate(){closed++}
 }
 const env={Blob,Worker,Uint8Array,URLSearchParams,location:{search:mode==='classic'?'?engine=classic':''},
  URL:{createObjectURL:b=>{blob=b;return 'blob:test'},revokeObjectURL:()=>disposed++},
  crypto:globalThis.crypto,setTimeout:f=>setTimeout(f,mode==='timeout'?2:3000),clearTimeout}
 runInNewContext(html.slice(8,-9),env)
 if(mode==='classic')return assert.equal(env.zvWeatherBytes,undefined)
 assert.equal(env.zvWeatherBytes.url,url)
 const value=await env.zvWeatherBytes.data
 if(mode==='valid')assert.equal(value.length,3145728)
 else assert.equal(value,null)
 assert.equal(closed,mode==='blocked'?0:1)
 assert.equal(disposed,1)
}
;(async()=>{
 for(const mode of ['valid','corrupt','blocked','timeout','classic'])await test(mode)
 console.log('Street material worker verified 3 MiB, digest, cleanup and fallbacks',html.length)
})()

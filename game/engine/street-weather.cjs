// The build includes this small recipe with the HTML so it runs during script transfer.
const digest='7a3e740ce132fa33912798c6b2e345566f1a2db6a7e902094e014f130ef5da0a'
function start(url,expected,code){
 const params=new URLSearchParams(location.search)
 if(params.get('engine')==='classic'||params.get('gpu')==='compact'||params.get('ahead')==='0'||!globalThis.Worker||!globalThis.crypto?.subtle)return
 const data=new Promise(resolve=>{
  let worker,src,timer
  function finish(value=null){
   resolve(value)
   clearTimeout(timer)
   worker?.terminate()
   if(src)URL.revokeObjectURL(src)
   worker=src=null
  }
  try{
   src=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   worker=new Worker(src)
   timer=setTimeout(()=>finish(),3000)
   worker.onerror=worker.onmessageerror=()=>finish()
   worker.onmessage=async({data})=>{
    if(!(data instanceof Uint8Array)||data.length!==3145728)return finish()
    try{
     const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
     const hash=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
     finish(hash===expected?data:null)
    }catch{finish()}
   }
  }catch{finish()}
 })
 globalThis.zvWeatherBytes={url,data}
}
module.exports=function weather(url){
 if(!url?.endsWith('/town-noise-'+digest.slice(0,16)+'.bin'))return ''
 const code=require('esbuild').buildSync({bundle:true,write:false,minify:true,target:'es2022',legalComments:'none',
  stdin:{resolveDir:__dirname,contents:"import {noisePixels} from './surface-noise.js';const {data}=noisePixels(512);postMessage(data,[data.buffer])"}
 }).outputFiles[0].text
 return '<script>('+start.toString()+')('+JSON.stringify(url)+','+JSON.stringify(digest)+','+JSON.stringify(code).replaceAll('<','\\u003c')+')</script>'
}

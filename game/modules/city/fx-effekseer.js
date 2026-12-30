// The Effekseer runtime (MIT, see CREDITS.md) on the WebGL2 context of three.
//   const run=await openEffekseer(renderer)      fetches the pack once, makes a context, loads all
//   run.play(name,x,y,z)   run.update(seconds)   run.draw(camera)   run.close()
// The pack holds program, wasm, effects and pictures in one gzip file (fx-make.mjs). It comes
// from the same store as every other file of the game, also in the public build.
// app.js lets go of window.WORLD while it builds the town, so the entry is read here at once.
export const PACK=globalThis.WORLD?.effekseer||null
const bytes=t=>{const s=atob(t),b=new Uint8Array(s.length);for(let k=0;k<s.length;k++)b[k]=s.charCodeAt(k);return b}
const limit=(job,ms,what)=>Promise.race([job,new Promise((_,no)=>setTimeout(()=>no(Error(what+' took too long')),ms))])
let ready=null
// Program and wasm, once for the page.
function runtime(){
 return ready||=(async()=>{
  if(!PACK?.file)throw Error('this build has no Effekseer pack')
  const url=PACK.file.startsWith('/')?(globalThis.ZV_HOST||'')+PACK.file:PACK.file
  const r=await fetch(url,{priority:'low'});if(!r.ok)throw Error('Effekseer pack HTTP '+r.status)
  const pack=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  const script=URL.createObjectURL(new Blob([pack.js],{type:'text/javascript'})),wasm=URL.createObjectURL(new Blob([bytes(pack.wasm)],{type:'application/wasm'}))
  try{
   await limit(new Promise((ok,no)=>{const s=document.createElement('script');s.src=script;s.onload=ok;s.onerror=()=>no(Error('Effekseer program'));document.head.append(s)}),20e3,'Effekseer program')
   const api=globalThis.effekseer;if(!api)throw Error('Effekseer program has no entry')
   await limit(new Promise((ok,no)=>api.initRuntime(wasm,ok,()=>no(Error('Effekseer wasm')))),30e3,'Effekseer wasm')
   const pictures={}
   // Colour under transparent pixels must stay, so nothing is multiplied on the way.
   await Promise.all(Object.entries(pack.pictures).map(async([k,t])=>{pictures[k]=await createImageBitmap(new Blob([bytes(t)],{type:'image/png'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'})}))
   return {api,pictures,effects:Object.entries(pack.effects).map(([k,t])=>[k,bytes(t).buffer])}
  }finally{URL.revokeObjectURL(script);URL.revokeObjectURL(wasm)}
 })().catch(e=>{ready=null;throw e})
}
export async function openEffekseer(renderer){
 const {api,pictures,effects}=await runtime(),gl=renderer.getContext()
 if(gl.isContextLost())throw Error('the graphics context is lost')
 const ctx=api.createContext(),loaded={}
 let open=true
 // The runtime opens a sound device of its own with a timer. The game has its own sound, so
 // for the length of this one call it finds none.
 const names=['AudioContext','webkitAudioContext'],kept=names.map(k=>Object.getOwnPropertyDescriptor(globalThis,k))
 try{
  names.forEach((k,i)=>{if(kept[i]?.configurable)Object.defineProperty(globalThis,k,{value:undefined,configurable:true,writable:true})})
  ctx.init(gl,{instanceMaxCount:3000,squareMaxCount:3000,enableExtensionsByDefault:true,enablePremultipliedAlpha:true})
 }finally{names.forEach((k,i)=>{if(kept[i]?.configurable)Object.defineProperty(globalThis,k,kept[i])});renderer.resetState()}
 const close=()=>{if(!open)return;open=false;try{api.releaseContext(ctx)}catch{}if(!gl.isContextLost())renderer.resetState()}
 try{
  if(!ctx.nativeptr)throw Error('Effekseer could not start')
  // three keeps its own list of what is bound, so the runtime must not spend time on asking.
  ctx.setRestorationOfStatesFlag(false)
  ctx.setResourceLoader((path,done,failed)=>{const p=pictures[path.split('/').pop()];if(p)queueMicrotask(()=>{if(open&&!gl.isContextLost())done(p)});else failed?.('not found',path)})
  // One after the other: a picture that is there already is not sent to the card again.
  for(const [name,data] of effects){
   loaded[name]=await limit(new Promise((ok,no)=>{const e=ctx.loadEffect(data,1,()=>queueMicrotask(()=>ok(e)),m=>no(Error(name+': '+m)));if(!e.nativeptr)no(Error(name+' was refused by the runtime'))}),15e3,'Effekseer '+name)
   renderer.resetState()
   await new Promise(ok=>setTimeout(ok,0))
   if(gl.isContextLost())throw Error('the graphics context is lost')
  }
 }catch(e){close();throw e}
 return {
  names:Object.keys(loaded),close,
  play:(name,x,y,z)=>open&&loaded[name]?ctx.play(loaded[name],x,y,z):null,
  // Sixtieths of a second. Zero would count as one for the runtime.
  update(seconds){if(open&&seconds>0)ctx.update(Math.min(seconds,.1)*60)},
  stop(){if(open)ctx.stopAll()},
  // Into the picture that is being drawn, with its depth, before exposure and tone mapping.
  // The projection of the camera carries the shift of the temporal filter at this moment.
  draw(camera){
   if(!open||gl.isContextLost())return
   const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel(),back=()=>{renderer.resetState();renderer.setRenderTarget(target,face,level)}
   back()
   try{ctx.setProjectionMatrix(camera.projectionMatrix.elements);ctx.setCameraMatrix(camera.matrixWorldInverse.elements);ctx.draw()}
   finally{back()}
  }
 }
}

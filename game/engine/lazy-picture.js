// A texture whose picture is fetched when the renderer needs it for the first time.
//
// The modules of the town still build their objects, but most of them are hidden
// because the tiles show the same thing. three uploads a texture only when something
// that uses it is drawn, and calls onUpdate then. The stand-in of one pixel is what
// it uploads, and that is the sign to fetch the real picture. Hidden objects never
// ask, so their scans are never downloaded, decoded or kept in memory.
//
//   lazyPicture(texture,load)   texture holds the stand-in, load() gives a promise of
//                               {image,flipY}; clones made at any time follow along
//   await settled()             all pictures that were asked for so far have arrived
//   inPlay(ms)                  from now on pictures reach the card one after the other with
//                               a pause between them. A walk into a new street brings a dozen
//                               at once, and all of them in one frame were a visible stop.
//   paintLater(texture,paint)   for a picture that a module calculates itself: paint() gives
//                               what belongs into texture.image and is called at the first
//                               look at it, which is the upload. Only while restful(true), so
//                               in the streamed town. Otherwise it is painted at once.
//   paintAll()                  paints what is still open, for the way back to the classic town
const waiting=new WeakMap()
export function requestPicture(texture){waiting.get(texture)?.()}
const open=new Set()
let pause=0,turn=Promise.resolve()
export const inPlay=(ms=30)=>{pause=ms}
const inTurn=()=>{if(!pause)return Promise.resolve();const mine=turn;turn=turn.then(()=>new Promise(ok=>setTimeout(ok,pause)));return mine}
export const stats={held:0,asked:0,loaded:0,failed:0}
export async function settled(limit=8000){
 if(!open.size)return true
 let timer
 const end=new Promise(ok=>{timer=setTimeout(ok,limit,false)})
 try{
  while(open.size)if(await Promise.race([Promise.all([...open]).then(()=>true),end])===false)return false
  return true
 }finally{clearTimeout(timer)}
}
let restful_=false
const unpainted=new Set()
export const restful=on=>{restful_=on}
export const unread=source=>unpainted.has(source)
export function paintLater(texture,paint){
 const source=texture.source
 if(!restful_){source.data=paint();return texture}
 unpainted.add(source)
 const put=value=>{unpainted.delete(source);Object.defineProperty(source,'data',{value,writable:true,configurable:true,enumerable:true})}
 Object.defineProperty(source,'data',{configurable:true,enumerable:true,set:put,get(){const value=paint();put(value);return value}})
 return texture
}
export function paintAll(){for(const source of [...unpainted])void source.data}
export function lazyPicture(texture,load){
 const family=new Set();let state=0
 stats.held++
 const join=t=>{
  family.add(t);t.onUpdate=wake;waiting.set(t,wake)
  // Modules clone a texture to give it another repeat. A clone shares the picture
  // but has its own version, so it has to be told when the picture arrives.
  t.clone=function(){const c=Object.getPrototypeOf(this).clone.call(this);return state<2?join(c):c}
  return t
 }
 function wake(){
  if(state)return
  state=1;stats.asked++
  for(const t of family)t.onUpdate=null
  const finish=()=>{
   state=2
   for(const t of family){waiting.delete(t);t.onUpdate=null;delete t.clone}
   family.clear()
  }
  const show=(image,flipY)=>{
   // The stand-in has another size, its storage cannot be reused.
   for(const t of family)t.dispose()
   texture.image=image
   for(const t of family){if(flipY!==undefined)t.flipY=flipY;t.needsUpdate=true}
   stats.loaded++;finish()
  }
  const job=(async()=>{
   const picture=await load()
   await inTurn()
   // A grey fallback can settle now. Keep tracking clones until the retry arrives.
   if(picture.userData?.pendingPicture){
    picture.userData.arrived=image=>show(image,picture.flipY)
   }else show(picture.image,picture.flipY)
  })().catch(error=>{finish();stats.failed++;console.warn('[picture]',error?.message||error)}).finally(()=>open.delete(job))
  open.add(job)
 }
 return join(texture)
}

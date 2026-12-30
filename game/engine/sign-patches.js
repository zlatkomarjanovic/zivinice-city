// Sign updates are optional. The full base atlas becomes usable on the
// original schedule. Upload only complete BC7 blocks, after each target mip
// is resident. Both BPTC and the decoded RGBA fallback use the same regions.
import {inflate} from './gzip.js'

export function signPatches(doc,half,put,manifest=typeof __SIGN_PATCHES__==='undefined'?null:__SIGN_PATCHES__){
 if(!manifest||doc.hash!==manifest.library)return null
 const pending=[],ready=[],started=new Set(),abort=new AbortController()
 let active=0,closed=false
 function fill(){
  while(!closed&&pending.length&&active+ready.length<2){
   const {file,rects}=pending.shift()
   active++
   fetch('/'+file,{priority:'low',signal:abort.signal}).then(async response=>{
    if(!response.ok)throw Error('Sign overlay HTTP '+response.status)
    const data=new Uint8Array(await inflate(await response.arrayBuffer()))
    const total=rects.reduce((n,[,,,,w,h])=>n+16*w*h,0)
    if(total!==data.length)throw Error('Incomplete sign overlay')
    if(!closed)ready.push({rects,data,index:0,offset:0,row:0})
   }).catch(error=>{
    if(!closed)console.warn('[signs] keeping original textures',error)
   }).finally(()=>{active--;fill()})
  }
 }
 function resident(mip,page){
  // The pair arrives in order 2 then 1. The mip tail was uploaded first.
  const key=mip>=doc.atlas.big?'tail':page+'-'+mip
  if(closed||started.has(key)||!manifest.files[key])return
  started.add(key)
  pending.push(manifest.files[key])
  fill()
 }
 function step(limit){
  if(!ready.length||closed)return false
  const item=ready[0],start=item.offset,end=performance.now()+1.25
  do{
   const [page,m,x,y,w,h]=item.rects[item.index]
   const stride=w*16,n=Math.min(h-item.row,Math.max(1,Math.floor((limit-item.offset+start)/stride)))
   const next=item.offset+n*stride
   put(m-half,page,1,item.data.subarray(item.offset,next),4*x,4*(y+item.row),4*w,4*n)
   item.row+=n;item.offset=next
   if(item.row===h){item.index++;item.row=0}
  }while(item.index<item.rects.length&&item.offset-start<limit&&performance.now()<end)
  if(item.index===item.rects.length){ready.shift();fill()}
  return true
 }
 function close(){
  closed=true
  abort.abort()
  pending.length=0;ready.length=0
 }
 return {resident,step,close,busy:()=>!closed&&ready.length>0}
}

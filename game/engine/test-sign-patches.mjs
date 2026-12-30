// Run from the generated .build/game directory after npm run build.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {setTimeout as wait} from 'node:timers/promises'
import {signPatches} from './sign-patches.js'
import {atlasStream} from './material-files.js'
import {zoneStream} from './atlas-zones.js'
import {zones} from './atlas-zone-data.js'

const folder=process.argv[2]||'art/atlas'
const manifest=JSON.parse(readFileSync(folder+'/index.json'))
const doc={hash:zones.library,atlas:{pages:zones.packs.length,big:3,size:2048}}
assert.equal(manifest.library,doc.hash)
assert.equal(signPatches({...doc,hash:'stale'},0,()=>{},manifest),null)
const original=globalThis.fetch
try{
 for(const half of [0,1])for(const zoned of [true,false]){
  const expected=new Map(),size=m=>(doc.atlas.size>>m)**2,arrived=new Set(),calls=new Set()
  let total=0,checked=0
  for(const [key,{file,rects}] of Object.entries(manifest.files)){
   if(half&&key.endsWith('-0'))continue
   const src=gunzipSync(readFileSync(folder+'/'+file))
   let off=0
   for(const [p,m,x,y,w,h] of rects){
    assert(x>=0&&y>=0&&x+w<=512>>m&&y+h<=512>>m)
    for(let r=0;r<h;r++){
     const id=[p,m,x,y+r].join('/')
     assert(!expected.has(id))
     expected.set(id,src.subarray(off,off+16*w))
     off+=16*w
    }
   }
   total+=src.length
   assert.equal(off,src.length)
  }
  // Even if every sign is blocked on the network, all base levels must finish.
  let unblock
  const gate=new Promise(resolve=>{unblock=resolve})
  globalThis.fetch=async url=>{
   assert(!calls.has(url))
   calls.add(url)
   await gate
   return new Response(readFileSync(folder+url))
  }
  const put=(level,p,depth,bytes,x,y,w,h)=>{
   const m=level+half
   assert(m>=3||arrived.has(p+'/'+m))
   assert.equal(depth,1)
   assert.equal(bytes.length,w*h)
   assert(bytes.length<=65536)
   for(let r=0;r<h/4;r++){
    const id=[p,m,x/4,y/4+r].join('/')
    assert(expected.get(id)?.equals(bytes.subarray(4*r*w,4*(r+1)*w)))
    expected.delete(id)
   }
   checked+=bytes.length
  }
  const patch=signPatches(doc,half,put,manifest)
  patch.resident(3)
  const base=(m,p)=>{arrived.add(p+'/'+(m+half));patch.resident(m+half,p)}
  const load=async f=>new Uint8Array(size(Number(f.split('.m')[1][0])))
  const zone={position:[0,0],read:async(f,length)=>new Uint8Array(length)}
  const stream=zoned?zoneStream(zone,half,load,base,()=>{}):atlasStream(doc.atlas,half,load,base,()=>{},4)
  for(let k=0;k<500&&stream.busy();k++){stream.step(8e6,true);await wait(1)}
  assert.equal(stream.busy(),0)
  assert.equal(arrived.size,doc.atlas.pages*(3-half))
  assert.equal(checked,0)
  unblock()
  for(let k=0;k<5000&&expected.size;k++)if(!patch.step(65536))await wait(1)
  assert.equal(expected.size,0)
  assert.equal(checked,total)
  patch.close()
  assert.equal(patch.step(65536),false)
  console.log({half,zoned,checked,packs:calls.size})
 }
}finally{globalThis.fetch=original}

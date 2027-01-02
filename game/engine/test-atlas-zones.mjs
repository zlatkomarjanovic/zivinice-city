// Run against a staged public town from Source. Verify every uploaded byte.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {setTimeout as wait} from 'node:timers/promises'
import {zones} from './atlas-zone-data.js'
import {openMaterials} from './material-files.js'
import * as T from 'three'
import {matchingZones,pageOrder,scanLoader,zoneSource,zoneStream} from './atlas-zones.js'

const read=path=>readFileSync((process.env.ZV_STAGE||'../Deliverables/Files')+path)
const pins=JSON.parse(readFileSync('public-world.json'))
const {city}=JSON.parse(gunzipSync(read(pins.world.url)))
const raw=f=>read(city.files['mat/'+f])
const doc=JSON.parse(raw('materials.json'))
// Check the initial compressed uploads independently of the streamed mips.
// Each mip must contain the entire set of pages in its original order.
for(const size of [512,1024]){
 let slot=0
 const got=[],gl={
  createTexture(){return ++slot},getExtension(n){return n.includes('anisotropic')?null:{}},
  texStorage3D(){},texParameteri(){},deleteTexture(){},
  compressedTexSubImage3D(target,mip,x,y,z,w,h,n,format,d){
   if(slot!==4)return
   assert.equal(n,doc.atlas.pages)
   assert.equal(d.length,n*w*h)
   assert.equal(w,doc.atlas.size>>(mip+(size===512?1:0)))
   got.push(d)
  }
 }
 const renderer={getContext:()=>gl,state:{bindTexture(){}},properties:{get:()=>({})}}
 const load=async f=>/\.m\d+\.bin/.test(f)?new Promise(()=>{}):raw(f)
 const lib=await openMaterials({T,renderer,load,size,compressed:true})
 assert.equal(got.length,doc.atlas.levels-doc.atlas.big)
 assert.deepEqual(Buffer.concat(got),raw(doc.atlas.tail))
 lib.dispose()
 console.log('byte-identical grouped atlas tail',size,got.length)
}
const a=pageOrder(134,-287.7),b=pageOrder(-500,-860)
assert.notDeepEqual(a,b)
assert.deepEqual(pageOrder(1e22,Infinity),pageOrder(134,-288))
for(const ids of [a,b,pageOrder(0,0,60,16)])assert.deepEqual([...ids].sort((x,y)=>x-y),zones.packs.map((_,k)=>k))
assert.deepEqual(pageOrder(0,0,500,500),pageOrder(0,0))
assert.equal(zoneSource(city,{},[134,-288]),null)
globalThis.ZV_HOST='https://cdn.example'
let transferred=0
const calls=[],desk={async bring(url,{bytes}){
 assert(url.startsWith(globalThis.ZV_HOST+'/w/zone-'))
 const d=read(new URL(url).pathname)
 assert.equal(d.length,bytes)
 calls.push(url)
 return d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)
}}
const source=zoneSource(city,desk,[134,-288],n=>transferred+=n)
assert(matchingZones(doc,source))
assert(!matchingZones({...doc,hash:'old'},source))
assert.equal(zoneSource({...city,v:'old'},desk,[0,0]),null)
for(const half of [0,1]){
 const commits=[],seen=new Set(),bad=[],fallback=[]
 const original=async file=>{fallback.push(file);return raw(file)}
 transferred=calls.length=0
 const feed=zoneStream(source,half,original,(level,p,count,d)=>{
  const m=level+half
  if(seen.has([m,p].join())||count!==1||!raw('a'+String(p).padStart(2,'0')+'.m'+m+'.bin').equals(d))bad.push([m,p])
  seen.add([m,p].join())
 },(base,m)=>{
  for(let p=0;p<doc.atlas.pages;p++)for(let l=m;l<3;l++)if(!seen.has([l,p].join()))bad.push([l,p])
  commits.push(base)
 })
 assert(calls[0].endsWith(zones.packs[a[0]][0][0]))
 feed.focus(-500,-860)
 for(let k=0;feed.busy()&&k<5000;k++){
  assert(feed.busy()<=(half?2:4))
  assert(!feed.step(0,false))
  feed.step(1.2e6,true)
  await wait(1)
 }
 assert.equal(feed.busy(),0)
 assert.deepEqual(fallback,[])
 assert.deepEqual(bad,[])
 assert.deepEqual(commits,half?[0]:[1,0])
 assert.equal(seen.size,zones.packs.length*(3-half))
 assert.equal(new Set(calls).size,calls.length)
 assert.equal(calls.length,zones.packs.length*(2-half))
 console.log('byte-identical atlas uploads',half,seen.size,calls.length,transferred)
}
transferred=calls.length=0
const scans=scanLoader(source,()=>{throw Error('Unexpected scan fallback')})
await Promise.all(doc.layers.map(async({index:k})=>{
 const layer=await scans(k,2)
 assert(raw('l'+String(k).padStart(2,'0')+'.m2.bin').equals(layer))
}))
assert.equal(calls.length,zones.scans.length)
console.log('byte-identical scan layers',doc.layers.length,calls.length,transferred)

const cut={...source,read:async()=>{throw Error('lost')}}
const backup=async file=>raw(file)
assert((await scanLoader(cut,backup)(4,2)).equals(raw('l04.m2.bin')))
let uploaded=0
const recover=zoneStream(cut,0,backup,()=>uploaded++,()=>{})
for(let n=0;recover.busy()&&n<1000;n++){
 await wait(1);recover.step(4e6,true)
}
assert.equal(uploaded,66)
const close=zoneStream(source,1,backup,()=>uploaded++,()=>{})
close.close();await wait(20)
assert(!close.busy()&&!close.step(1e7,true)&&uploaded===66)
console.log('Fallback and pending disposal OK')

// Run after npm run build. Compare every decompressed mip against the
// previous CDN file with just the intended rectangles replaced.
import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {zones} from '../.build/game/engine/atlas-zone-data.js'
import {decodeBC7} from '../.build/game/engine/surface-arrays.js'
const manifest=JSON.parse(read('game/art/atlas/index.json'))
const live=process.argv.includes('--live')
const origin='https://zivinice-3d.vercel.app'
const name=readdirSync('dist').find(n=>/^game-\w+\.js$/.test(n))
async function check(path){
 const body=read('dist/'+path)
 if(live){
  const response=await fetch(origin+'/'+path,{signal:AbortSignal.timeout(60000)})
  assert.equal(response.status,200,path)
  const served=Buffer.from(await response.arrayBuffer())
  assert(served.equals(body),path)
  if(path.endsWith('.dat'))assert.match(response.headers.get('cache-control'),/immutable/)
 }
 return body
}
if(live){
 const res=await fetch(origin+'/igra')
 assert.equal(res.status,200)
 assert((await res.text()).includes('/'+name))
}
const js=(await check(name)).toString()
assert(!js.includes('signs-'))
const base=n=>read('.build/atlas-cache/'+n)
const layers=new Map()
for(const [page,files] of zones.packs.entries()){
 for(const [[name],levels] of [[files[0],[2,1]],[files[1],[0]]]){
  const data=gunzipSync(base(name))
  let offset=0
  for(const m of levels){
   const size=(2048>>m)**2
   layers.set(page+'-'+m,data.subarray(offset,offset+size))
   offset+=size
  }
  assert.equal(offset,data.length)
 }
}
const tail=base(readdirSync('.build/atlas-cache').find(n=>n.startsWith('town-atlas.tail-')))
let cursor=0
for(let m=3;m<10;m++)for(let page=0;page<zones.packs.length;page++){
 const size=(2048>>m)**2
 layers.set(page+'-'+m,tail.subarray(cursor,cursor+size))
 cursor+=size
}
assert.equal(cursor,tail.length)
let touched=0
for(const {file,rects} of Object.values(manifest.files)){
 const src=gunzipSync(read('game/art/atlas/'+file))
 let at=0
 for(const [page,m,x,y,w,h] of rects){
  const dest=layers.get(page+'-'+m)
  for(let r=y;r<y+h;r++){
   dest.set(src.subarray(at,at+16*w),16*(r*(512>>m)+x))
   at+=16*w
  }
 }
 assert.equal(at,src.length)
 touched+=at
}
const expected=new Map()
for(const page of zones.packs.keys()){
 const layer=m=>layers.get(page+'-'+m)
 expected.set(page+'-0',Buffer.concat([layer(2),layer(1)]))
 expected.set(page+'-1',layer(0))
}
expected.set('tail',tail)
const paths=readdirSync('dist').filter(n=>n.startsWith('paint-'))
assert.equal(paths.length,expected.size)
const pairs=[...expected]
await Promise.all(Array.from({length:4},async()=>{
 while(pairs.length){
  const [key,bytes]=pairs.shift()
  const original=key==='tail'?'tailURL':zones.packs[key.split('-')[0]][key.split('-')[1]][0]
  const pos=js.indexOf(original)
  assert(pos>0)
  const path=js.slice(pos,pos+80).match(/paint-[a-f0-9]{16}\.dat/)[0]
  const data=await check(path)
  assert(path.includes(createHash('sha256').update(data).digest('hex').slice(0,16)))
  const raw=key==='tail'?data:gunzipSync(data)
  assert(raw.equals(bytes),key)
  if(key.endsWith('-1'))decodeBC7(raw,2048,2048)
 }
}))
console.log({live,name,packs:paths.length,images:Object.keys(manifest.sources).length,touched,layers:layers.size})

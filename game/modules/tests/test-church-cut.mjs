import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {patron} from './parish-house.js'
import {stays} from './engine/live-rules.js'
import {inflate,unpack} from './engine/tile-worker.js'
import {decodeTile} from './engine/format.js'
import {churchCut,churchUpdates} from './engine/church-cut.js'
import {identity,createReplacer} from './engine/identity.js'
import {church} from './church.js'
import {readParish} from './parish-assets.mjs'
import {yardFinish} from './church-yard.js'

const saint=patron(T),g=saint.geometry
assert(stays(saint)&&saint.material.vertexColors)
for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.y>=-.001&&max.y>2.14&&max.y<2.17)
assert(min.x<-.52&&max.x>.45&&max.z>.34)
const count=g.index.count/3
assert(count>2*1192&&count<16000)
const scene=new T.Group()
yardFinish({T},scene,()=>0)
assert(scene.children.every(stays))
for(const name of ['paved','drive','curb','driveEdge'])assert(scene.getObjectByName(name))

const bytes=file=>readFileSync(new URL('../Assets/Cooked/city-7/'+file+'.zt',import.meta.url))
const parishRows=new Set([473,474,475,476,479,492,503])
let retired=0
for(const [key,n] of [['0/-6_-10',22788],['0/-6_-11',840],['1/-6_-10',1221],['1/-6_-11',36],['2/-2_-3',85]]){
 const raw=bytes(key),before=decodeTile(await inflate(raw)),after=await unpack(raw)
 const indices=t=>t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 const a=indices(before),b=indices(churchCut({...before,index:before.index.slice(0)})),q=new Uint16Array(before.vertex)
 const streamed=indices(after)
 let gone=0
 for(let j=0;j<streamed.length;j+=3){
  const m=q[streamed[j]*12+3]
  if(!parishRows.has(m))continue
  assert(streamed[j]===streamed[j+1]&&streamed[j]===streamed[j+2],key+' worker left a stale face')
  gone++
 }
 assert.equal(gone,n)
 assert.equal(a.length,b.length)
 let cut=0
 for(let j=0;j<a.length;j+=3){
  const mat=q[a[j]*12+3]
  if(!parishRows.has(mat)){
   assert(a[j]===b[j]&&a[j+1]===b[j+1]&&a[j+2]===b[j+2],key+' neighbour changed')
   continue
  }
  assert(b[j]===b[j+1]&&b[j]===b[j+2],key+' old church triangle visible')
  cut++
 }
 assert.equal(cut,n)
 retired+=cut
 const changed={...before,index:before.index.slice(0),vertex:before.vertex.slice(0)}
 const i=a.findIndex(v=>parishRows.has(q[v*12+3]))
 new Uint16Array(changed.vertex)[12*a[i]]^=1
 assert.deepEqual(indices(churchCut(changed)),a,'a different export with the same counts must survive')
 before.head.verts++
 churchCut(before)
 assert(a.some((i,j)=>i!==b[j]),'changed cook was not protected')
}
const assets=file=>readFileSync(new URL('../Assets/'+file,import.meta.url),'utf8')
const manifest=JSON.parse(assets('Cooked/city-7/replaced.json'))
const records=assets('Cooked/raw-7/replaced.txt').split('\n')
const updates=churchUpdates(manifest.source)
assert.equal(updates.size,8)
assert.equal(churchUpdates('another-export'),null)
const D=JSON.parse(assets('Street/world.json')),live=new T.Scene()
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const row=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*row(j)+b*row(j+1)
}
// PBR names are part of the export identity. Textures do not affect it.
const pbr={get:name=>new T.MeshStandardMaterial({name})}
church({T,scene:live,D,ground,pbr,chunks:[],mats:{},tex:{},parishAssets:await readParish(T)})
live.updateMatrixWorld(true)
const ids=[]
for(const [name,[old,current]] of updates){
 assert(manifest.list.includes(old))
 assert(records.some(row=>row.startsWith(old+'\t')&&row.includes('mesh|'+name+'<')),name+' original mesh')
 assert.equal(identity(live.getObjectByName(name)),current,name+' replacement mesh')
 ids.push(old)
}
const gone=createReplacer(ids),options={updates,keep:stays}
const curb=live.getObjectByName('curb'),parent=curb.parent
parent.remove(curb)
gone.take(live,options)
assert.deepEqual(gone.unmatched(),[[updates.get('curb')[0],1]],'a missing successor must stay visible in QA')
curb.position.x+=2
parent.add(curb)
assert.equal(gone.take(live,options).missing,1,'wrong placement must remain unmatched')
curb.position.x-=2
for(let i=0;i<2;i++){
 const stats=gone.take(live,options)
 assert.equal(stats.updated,8)
 assert.equal(stats.taken,0)
 assert.equal(stats.missing,0)
 assert.equal(stats.extra,0)
 for(const name of updates.keys())assert(live.getObjectByName(name).layers.mask!==0)
}
const duplicate=curb.clone()
parent.add(duplicate)
assert.equal(gone.take(live,options).extra,1)
assert.equal(duplicate.layers.mask,0)
gone.restore()
parent.remove(duplicate)
assert.equal(gone.stats.missing,8)
assert.equal(gone.take(live,options).updated,8)
console.log(count+' bronze triangles in one mesh, '+retired+' retired faces across five tiles')

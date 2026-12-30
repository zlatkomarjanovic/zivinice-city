import * as T from 'three'
import {readFileSync} from 'node:fs'
import {identity} from './engine/identity.js'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {startIndex} from './engine/start-index.js'
import manifest from './engine/civic-tiles.json' with {type:'json'}
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
import {prepareSchools} from './schools.js'
import {culture,prepareCulture} from './culture.js'
import where from './engine/cook/where.cjs'
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const facts=read(where.city+'start.json')
const pens={measureText:t=>({width:t.length*7}),createLinearGradient:()=>({addColorStop(){}})}
globalThis.document={createElement:()=>({getContext:()=>new Proxy(pens,{get:(o,k)=>o[k]??(()=>{})})})}
const gone=read(where.city+'replaced.json')
function run(mode){
 const D=read('../Assets/Street/world.json'),scene=new T.Scene()
 function ground(x,z){
  const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
  return oskova(x,z)+streetCut(x,z)+(1-b)*at(j)+b*at(j+1)
 }
 prepareSchools(D);prepareCulture(D)
 const index=startIndex(facts,gone,D,[],true)
 const omitted=[]
 const drawnRows=(k,ids)=>{
  assert.equal(k,'district-kit')
  assert(index.drawnRows(k,ids))
  omitted.push(...ids)
  return true
 }
 const city={T,D,scene,ground,tex:{},pbr:{maps:()=>null,has:()=>true,get:name=>new T.MeshStandardMaterial({name})},mats:{},chunks:[],tileFacades:true,facts:mode==='changed'?{...facts,source:'changed'}:facts,leaves:index.leaves,drawnRows:mode==='old'?null:drawnRows}
 const t=performance.now()
 const art=culture(city)
 const elapsed=performance.now()-t
 scene.updateMatrixWorld(true)
 const ids=[],live=[],heights=[]
 let vertices=0
 scene.traverse(o=>{
  if(!o.isMesh)return
  const id=identity(o)
  ids.push(id)
  if(Object.values(manifest.rows).includes(id)){vertices+=o.geometry.attributes.position.count;return}
  const h=createHash('sha256')
  for(const a of Object.values(o.geometry.attributes))h.update(a.array)
  if(o.geometry.index)h.update(o.geometry.index.array)
  if(o.instanceMatrix)h.update(o.instanceMatrix.array)
  live.push([id,h.digest('hex')])
 })
 for(let x=-225;x<15;x+=2)for(let z=-830;z<-540;z+=2)heights.push(art.height(x,z),art.paved(x,z))
 const lamps=[]
 for(const n of [1,0]){
  art.setDusk(n)
  scene.traverse(o=>{if(o.material?.emissive&&!Object.values(manifest.rows).includes(identity(o)))lamps.push([o.name,o.material.emissiveIntensity])})
 }
 const state={live,heights,lamps,places:art.places,lanterns:art.lanterns,circles:D.circles,blocks:D.blocks}
 for(const k of Object.keys(state))state[k]=createHash('sha256').update(JSON.stringify(state[k])).digest('hex')
 return {ids,omitted,state,elapsed,vertices}
}
if(process.argv[2]){
 console.log(JSON.stringify(run(process.argv[2])))
 process.exitCode=0
}else{
 // One process per build, since landmark registries live for the page.
 const build=mode=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),mode],{encoding:'utf8'}))
 const old=build('old'),tiles=build('tiles'),changed=build('changed')
assert.equal(tiles.omitted.length,17)
assert.equal(changed.omitted.length,0)
assert.deepEqual(changed.ids,old.ids)
assert.deepEqual([...tiles.ids,...tiles.omitted].sort(),old.ids.slice().sort())
assert.deepEqual(tiles.state,old.state)
assert.equal(tiles.vertices,0)
console.log('BKC exact tile reuse',old.vertices,'vertices. Node ms',Math.round(old.elapsed),Math.round(tiles.elapsed))
}

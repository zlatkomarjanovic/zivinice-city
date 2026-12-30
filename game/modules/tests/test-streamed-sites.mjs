import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {homes} from './homes.js'
import {corridor} from './corridor.js'
import {fuel} from './fuel.js'
import {konjuhSite} from './konjuh.js'
import {hash,text} from './engine/cook/ledger.js'
import where from './engine/cook/where.cjs'
const load=k=>JSON.parse(readFileSync('../Assets/Street/'+k+'.json','utf8'))
const index=JSON.parse(readFileSync(where.city+'start.json','utf8'))
const brush=new Proxy({measureText:t=>({width:t.length*9}),createLinearGradient:()=>({addColorStop(){}})}, {get:(a,k)=>a[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>brush})}
const ground=(x,z)=>4+x*.0003+z*.001
const checks=[
 ['homes', c=>homes(c,load('homes-graded'))],
 ['corridor',c=>corridor(c,load('corridor-graded'))],
 ['fuel',c=>fuel(c)],
 ['konjuh',c=>konjuhSite(c)]
]
for(const [name,build] of checks){
 const run=async mode=>{
  const D=load('world'),scene=new T.Scene(),asked=[]
  const city={T,D,scene,ground,tex:{},mats:{},chunks:[],facts:index,leaves:(key)=>{asked.push(key);return mode&&key==='homes'},drawn:(...keys)=>{
   asked.push(...keys)
   return mode&&keys.every(k=>index.whole.includes(k))
  }}
  const api=await build(city)
  assert(asked.includes(name))
  api.tick(30,-230,4)
  let meshes=0
  scene.traverse(o=>{if(o.isMesh)meshes++})
  const samples=[]
  for(let x=-800;x<=800;x+=13)for(let z=-1150;z<=650;z+=13)
   samples.push([!!api.paved(x,z),api.height?.(x,z)])
  return {meshes,data:hash(text([D.blocks,D.circles,D.openSites,D.trees,api.places,api.roofs,api.cars,samples]))}
 }
 const full=await run(false),tiled=await run(true)
 assert.equal(full.data,tiled.data,name+' mixed playback changed navigation or collision')
 assert(tiled.meshes<full.meshes,name+' must avoid duplicate meshes')
 console.log(name,full.meshes-tiled.meshes,'redundant meshes skipped')
}

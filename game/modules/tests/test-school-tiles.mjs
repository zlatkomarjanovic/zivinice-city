import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {schools,prepareSchools} from './schools.js'
import {prepareWalkSchool} from './walk-school.js'
import {oskova} from './mobility.js'
import {streetCut} from './highway.js'
import {identity} from './engine/identity.js'
import {hash,text} from './engine/cook/ledger.js'
import {startIndex} from './engine/start-index.js'
import where from './engine/cook/where.cjs'

const read=f=>JSON.parse(readFileSync(f,'utf8'))
const facts=read(where.city+'start.json'),gone=read(where.city+'replaced.json')
const pens={measureText:t=>({width:t.length*7}),createLinearGradient:()=>({addColorStop(){}})}
globalThis.document={createElement:()=>({getContext:()=>new Proxy(pens,{get:(o,k)=>o[k]??(()=>{})})})}

function run(tiled){
 const D=read('../Assets/Street/world.json'),scene=new T.Scene()
 const plan=startIndex(facts,gone,D,[],true)
 const omitted=[]
 function drawnRows(key,rows){
  assert.equal(key,'school-kit')
  assert(plan.drawnRows(key,rows))
  omitted.push(...rows)
  return true
 }
 function ground(x,z){
  const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
  return oskova(x,z)+streetCut(x,z)+((1-b)*at(j)+b*at(j+1))
 }
 prepareSchools(D);prepareWalkSchool(D)
 const city={T,D,scene,ground,tex:{},mats:{},chunks:[],pbr:{get:name=>new T.MeshStandardMaterial({name})},
  tileFacades:true,facts:tiled?facts:{...facts,source:'other'},drawnRows}
 const t=performance.now()
 const campus=schools(city)
 const elapsed=performance.now()-t
 scene.updateMatrixWorld(true)
 const ids=[]
 scene.traverse(o=>{if(o.isMesh)ids.push(identity(o))})
 const heights=[]
 for(const [X,Z] of [[-515,-790],[103,-143]])
  for(let x=X;x<X+425;x+=4)for(let z=Z;z<Z+140;z+=4)
   heights.push(campus.height(x,z),campus.paved(x,z),city.excludeHouse(x,z))
 const {places,cars}=campus,{posts,fixtures}=scene.userData
 return {ids,elapsed,omitted,values:{places,cars,posts,fixtures,heights,blocks:D.blocks,circles:D.circles,trees:D.trees}}
}
// A few landmark generators keep module state for the active city. Isolate
// both starts so they see the same source data, including the first visit.
if(process.argv[2]==='classic'||process.argv[2]==='tiles'){
 const state=run(process.argv[2]==='tiles')
 for(const k of Object.keys(state.values))
  state.values[k]=createHash('sha256').update(JSON.stringify(state.values[k]??null)).digest('hex')
 console.log(JSON.stringify(state))
}else{
 const build=mode=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),mode],{encoding:'utf8'}))
 const full=build('classic')
 // Reproduce the exact ordered mask for a reviewed cook without changing it.
 const ids=facts.rest['school-kit'],all=new Set(full.ids)
 if(process.argv.includes('--rows')){
  const mask=Array.from({length:Math.ceil(ids.length/4)},(_,i)=>
   ids.slice(i*4,i*4+4).reduce((m,id,j)=>m+(all.has(id)<<j),0).toString(16)).join('')
  console.log(facts.source,hash(text(ids)),mask)
 }
 const quick=build('tiles')
 assert.equal(full.omitted.length,0)
 assert.equal(quick.omitted.length,380)
 assert.deepEqual(quick.omitted,ids.filter(id=>all.has(id)))
 assert.deepEqual(quick.values,full.values)
 assert.deepEqual([...quick.ids,...quick.omitted].sort(),full.ids.sort())
 console.log('School models, lights, parking and access verified.',full.ids.length,quick.ids.length,
  'meshes. Node builder ms',Math.round(full.elapsed),Math.round(quick.elapsed))
}

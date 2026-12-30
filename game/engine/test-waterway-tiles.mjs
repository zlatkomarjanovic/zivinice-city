// node engine/test-waterway-tiles.mjs --write   after a fresh city export
// node engine/test-waterway-tiles.mjs           verify runtime against original
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {base} from '../geo-state.mjs'
import {setRelief} from '../relief.js'
import {bridges} from '../bridges.js'
import {rivers} from '../rivers.js'
import {routeStamp,coveredDecks,coveredBanks} from './waterway-plan.js'
import {hash} from './cook/ledger.js'
import {startIndex} from './start-index.js'
import {identity} from './identity.js'
import where from './cook/where.cjs'

const {T,D,ground,reliefData}=await base()
assert(setRelief(reliefData))
const read=f=>JSON.parse(readFileSync(where.city+f+'.json'))
const facts=read('start'),gone=read('replaced')
const digest=a=>createHash('sha256').update(a).digest('hex')
const names=['bridges','rivers']
function build(tiled){
 const scene=new T.Scene(),mats={},chunks=[]
 const plan=startIndex(facts,gone,D,[],true)
 const city={T,D,scene,ground,mats,chunks,tex:{},parishAssets:{garden:new T.Texture()},
  facts,tileFacades:tiled,bankSamples:tiled?null:[],drawn:plan.drawn,drawnRows:plan.drawnRows,leaves:tiled?plan.leaves:null}
 const start=performance.now()
 const span=bridges(city)
 const mid=performance.now()
 const water=rivers(city,span)
 const end=performance.now()
 const declared=plan.take(list=>({stats:{},list})).list
 const outstanding=new Map()
 for(const id of declared)outstanding.set(id,(outstanding.get(id)||0)+1)
 const ids=names.flatMap(name=>facts.rest[name]),kept=new Map(),all=[]
 const missing=ids.filter(id=>{
  const n=outstanding.get(id)
  if(!n)return true
  outstanding.set(id,n-1)
  return false
 })
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isMesh)return
  const key=identity(o)
  all.push(key)
  if(ids.includes(key))return
  const data=Object.values(o.geometry.attributes).map(a=>digest(a.array))
  if(o.geometry.index)data.push(digest(o.geometry.index.array))
  if(o.isInstancedMesh)data.push(digest(o.instanceMatrix.array))
  kept.set(key,data)
 })
 const samples=[]
 const leaves=scene.children.find(o=>o.name.endsWith(' uz obale'))
 assert(leaves?.isInstancedMesh)
 for(const [x,z] of [[-656,-643],[-115,290],[332,1522],[2501,111]]){
  water.tick(x,z,0)
  samples.push(leaves.count,digest(leaves.instanceMatrix.array))
 }
 for(const [kind,,pts,,tag] of D.roads){
  if(!tag&&kind!=='river')continue
  for(const [x,z] of pts)for(const delta of [-3,0,3]){
   samples.push(water.wet(x+delta,z),span.land(x+delta,z),span.height(x+delta,z,0),span.auto(x+delta,z,1.1),span.blocked(x+delta,z,0))
  }
 }
 for(let x=585;x<=616;x+=.5)for(let z=1095;z<=1140;z+=.5)samples.push(span.blocked(x,z,0))
 console.log(tiled?'tiles':'full','bridge ms',Math.round(mid-start),'river ms',Math.round(end-mid),'live meshes',kept.size)
 return {city,kept,all,samples,missing,info:[span.count,water.pageCount,water.length,span.routes]}
}
const full=build(false)
const rows=names.flatMap(name=>facts.rest[name])
assert.deepEqual(full.all.filter(id=>rows.includes(id)).sort(),rows.slice().sort())
assert.equal(full.missing.length,0)
if(process.argv.includes('--write')){
 const flags=full.city.bankSamples,packed=Buffer.alloc(flags.length/2)
 for(let i=0;i<flags.length;i+=2)packed[i/2]=flags[i]|(flags[i+1]<<4)
 const manifest={source:facts.source,roads:routeStamp(D),bridges:hash(JSON.stringify(facts.rest.bridges)),rivers:hash(JSON.stringify(facts.rest.rivers)),
  check:hash(packed.toString('latin1')),samples:packed.toString('base64')}
 writeFileSync(new URL('./waterway-plan.json',import.meta.url),JSON.stringify(manifest)+'\n')
 console.log('Verified',rows.length,'static meshes, packed',flags.length,'bank samples')
}else{
 const fast=build(true)
 assert.deepEqual(fast.samples,full.samples)
 assert.deepEqual(fast.info,full.info)
 assert.deepEqual(fast.kept,full.kept)
 assert.deepEqual(fast.missing.sort(),rows.sort())
 assert.deepEqual(fast.all.sort(),full.all.filter(id=>!rows.includes(id)).sort())
 const altered={...fast.city,D:{...D,roads:D.roads.slice(1)},drawn(){assert.fail()},drawnRows(){assert.fail()}}
 assert(!coveredDecks(altered));assert(!coveredBanks(altered,[]))
 const stale={...altered,D,facts:{...facts,source:'old'}}
 assert(!coveredDecks(stale));assert(!coveredBanks(stale,[]))
 assert(!coveredBanks({...altered,D},[]))
 console.log('Verified',rows.length,'static replacements,',fast.samples.length,'probes and identical live geometry')
}

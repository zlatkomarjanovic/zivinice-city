import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {base} from '../geo-state.mjs'
import {church} from '../church.js'
import {readParish} from '../parish-assets.mjs'
import {startIndex} from './start-index.js'
import {identity} from './identity.js'
import where from './cook/where.cjs'

const {T,D,ground,scope}=await base()
assert(scope.setRelief(scope.reliefData))
const facts=JSON.parse(readFileSync(where.city+'start.json'))
const gone=JSON.parse(readFileSync(where.city+'replaced.json'))
const parishAssets=await readParish(T)
const ids=facts.rest['church-parts']
const build=(tileFacades,source=facts.source)=>{
 const scene=new T.Scene(),index=startIndex(facts,gone,D,[],true)
 let skipped=0
 const out=church({T,D,ground,scene,parishAssets,chunks:[],mats:{},tex:{},tileFacades,
  facts:{...facts,source},drawnRows(k,rows){assert(index.drawnRows(k,rows));skipped+=rows.length;return true},
  pbr:{get:name=>new T.MeshStandardMaterial({name})}})
 scene.updateMatrixWorld(true)
 const digest=createHash('sha256')
 const baked=[]
 scene.traverse(o=>{
  if(!o.isMesh)return
  if(ids.includes(identity(o))){baked.push(identity(o));return}
  digest.update(o.name)
  digest.update(new Float64Array(o.matrixWorld.elements))
  for(const a of [o.geometry.index,...Object.values(o.geometry.attributes),o.instanceMatrix,o.instanceColor])if(a)digest.update(a.array)
 })
 return {out,baked:baked.sort(),skipped,live:digest.digest('hex')}
}
const classic=build(false),tiles=build(true),stale=build(true,'old')
assert.deepEqual(classic.baked,ids.slice().sort())
assert.equal(tiles.skipped,ids.length)
assert.equal(tiles.baked.length,0)
assert.equal(tiles.live,classic.live)
assert.equal(stale.skipped,0)
assert.deepEqual(stale.baked,classic.baked)
assert.deepEqual(tiles.out.places,classic.out.places)
let checks=0
for(let x=-770;x<=-675;x+=.5)for(let z=-1320;z<=-1220;z+=.5){
 for(const k of ['height','paved']){
  assert.equal(tiles.out[k](x,z),classic.out[k](x,z));checks++
 }
}
console.log('Parish:',ids.length,'static batches,',checks,'surface checks and matching live geometry')

import assert from 'node:assert/strict'
import * as T from 'three'
import {json} from './geo-state.mjs'
import {titaHousing,titaHeight} from './tita-housing.js'

const D=json('world'),scene=new T.Scene()
const lots=D.blocks.filter(([,id])=>titaHeight(id))
assert.equal(lots.length,15)
const garages=new Set([238956470,238961857])
const ground=(x,z)=>x*.002+z*.009
const city={scene,D,T,ground,mats:{},chunks:[]}
titaHousing(city)
let faces=0
for(const [,id] of lots){
 const group=scene.getObjectByName('Maršala Tita '+id)
 assert.ok(group,id)
 assert.equal(group.position.y,ground(group.position.x,group.position.z))
 const bounds=new T.Box3().setFromObject(group),height=bounds.max.y-group.position.y
 if(garages.has(id)){
  assert.ok(height>2.85&&height<3.35,id+' garage height '+height)
  assert.ok(titaHeight(id)<3.4)
  assert.ok(bounds.max.x-bounds.min.x>43)
 }else assert.ok(height>7&&height<17,id+' height '+height)
 group.traverse(o=>{
  if(!o.geometry)return
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  faces+=o.geometry.index.count/3
 })
}
assert.ok(faces>10000)
const tiled=new T.Scene()
titaHousing({...city,scene:tiled,tileFacades:true})
assert.equal(tiled.children.length,0)
console.log(lots.length,'Maršala Tita buildings,',faces,'triangles, no duplicate tiled geometry')

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startIndex} from './engine/start-index.js'
import where from './engine/cook/where.cjs'
import {tiledHouseShells} from './homes-town.js'
import {dressHomesSteps} from './homes-dress.js'

const json=file=>JSON.parse(readFileSync(file,'utf8'))
const facts=json(where.city+'start.json'),gone=json(where.city+'replaced.json')
const D=json('../Assets/Street/world.json'),mats={},chunks=[]
const exportParts=D.parts.map(([key,,model])=>{
 if(model)return null
 const mesh={material:mats[key]??={},visible:true,userData:{},isMesh:true}
 chunks.push([mesh])
 return mesh
})
const index=startIndex(facts,gone,D,exportParts)
assert(index)
const city={tileFacades:true,D,mats,chunks,exportParts,facts,drawn:index.drawn,kit:{has:()=>true}}
// Incomplete indexes and live shell geometry must leave the classic path intact.
for(const change of [
 {tileFacades:false},{facts:null},
 {facts:{...facts,whole:facts.whole.filter(k=>k!=='windows')}},
 {chunks:[...chunks,[{material:mats.tile}]]}
]){
 assert.equal(tiledHouseShells({...city,...change}),false)
 assert(chunks.every(([m])=>m.visible&&!m.userData.replaced))
}
const run=dressHomesSteps(city,[],{})
assert.deepEqual(run.next(),{done:true,value:null})
assert.equal(D.yardPlan,undefined)
assert(index.drawn('windows','house-openings'))
let retired=0
exportParts.forEach((mesh,i)=>{
 if(!mesh)return
 if(mesh.userData.replaced){
  assert.equal(facts.parts[i],'r')
  assert.equal(mesh.visible,false)
  retired++
 }
 if(facts.parts[i]==='r'&&mesh.material===mats.tile)assert(mesh.userData.replaced)
})
assert(retired>0)
console.log(retired,'retired base shells kept hidden without rebuilding the house and garden plans')

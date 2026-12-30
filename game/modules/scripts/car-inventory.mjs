// Offline audit. Run node car-inventory.mjs or add --json for the full report.
// Counts actual submitted vehicle geometry without DOM-only plate quads,
// first-person HUD, occupants, shadows or any multiplication by traffic.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {useKit} from './car-kit.js'
import {SPECS} from './car-specs.js'
import {fleetModels,useFleet} from './fleet.js'
import {streetCar,e46} from './player-car.js'
import {m4} from './m4.js'

export async function inventoryKit(){
 const models=new Map(),loader=new GLTFLoader()
 for(const id of ['car_fleet','car_e46','car_m4','car_wheel_m4f','car_wheel_m4r']){
  const b=readFileSync(new URL('../Assets/Kit/'+id+'.glb',import.meta.url))
  const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  scene.updateMatrixWorld(true)
  models.set(id,{scene})
 }
 const kit={models,has:id=>models.has(id),get(id){
  const {scene}=models.get(id)
  return id==='car_fleet'?scene:scene.getObjectByName('LOD0').clone()
 }}
 useKit(kit)
 useFleet(kit)
 return kit
}

const triangles=g=>(g.index?.count??g.attributes.position.count)/3
function inspect(id,source,{root}){
 let count=0,trim=0,clear=0
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  count+=triangles(g)
  trim+=g.userData.coachwork||0
  if(g.attributes.hub)clear+=(g.groups.find(x=>x.materialIndex===1)?.count||0)/3
  else if(o.material.transparent)clear+=triangles(g)
 })
 const wheels=root.children.filter(o=>/^(Front|Rear) (left|right)$/.test(o.name)).length
 const doors=['Driver hinge','Passenger hinge'].filter(n=>root.getObjectByName(n)?.children.length).length
 const todo=[]
 if(wheels<4)todo.push('provjeriti osovine')
 if(!clear)todo.push('provjeriti stakla')
 if(!trim)todo.push('provjeriti profile karoserije')
 if(!doors)todo.push('odvojiti vrata za animaciju')
 if(id==='police')todo.push('uporediti oznake s lokalnim vozilom')
 if(count<20000)todo.push('provjeriti detalje izbliza')
 return {id,title:SPECS[id]?.title,source,status:root.userData.status||'procedural',triangles:count,trim,clear,wheels,doors,todo}
}
export async function inventory(){
 const {models}=await inventoryKit(),rows=[]
 const levels=new Map()
 models.get('car_fleet').scene.traverse(o=>{
  if(!o.isMesh)return
  const [,key,n]=/^(.+)_(\d)$/.exec(o.name)||[]
  if(!key)return
  if(!levels.has(key))levels.set(key,[])
  levels.get(key)[+n]=triangles(o.geometry)
 })
 for(const id of fleetModels()){
  const key=id==='police'?'superb':id
  const row=inspect(id,'car_fleet/'+key,streetCar(id,SPECS[id]?.title,'',0x45484a))
  // Decoded fleet levels, before the close-only trim and roof fittings.
  row.fleetLOD=levels.get(key)
  rows.push(row)
 }
 rows.push(inspect('e46','car_e46',e46()),inspect('m4','car_m4',m4()))
 for(const row of rows)row.todo.push('vizuelna provjera prema fotografiji')
 return rows
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const rows=await inventory()
 if(process.argv.includes('--json'))console.log(JSON.stringify(rows,null,2))
 else console.table(rows.map(({fleetLOD,todo,...r})=>({...r,LOD:fleetLOD?.join('/')||'vozač',todo:todo.join(', ')})))
}

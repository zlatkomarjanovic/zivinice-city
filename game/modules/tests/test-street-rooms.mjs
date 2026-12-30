// Shops of the street buildings stay inside their house: no room, floor or shelf outside the footprint,
// no shop window beyond the end of its wall (it happened on stepped fronts, over pavement and lane).
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {readFileSync} from 'node:fs'
import {building,edges} from './street-building.js'
import {inside,edgeDistance} from './street-building-geo.js'
import * as street from './alije-data.js'
globalThis.document={createElement:()=>createCanvas(2,2)}
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),v=new T.Vector3()
let houses=0,rooms=0
const wrong=[],trades=[];let triangles=0,lamps=0,heaviest=0
for(let n=1;n<=5;n++){
 const data=await import(`./alije-${n}-data.js`)
 for(const spec of data.buildings||Object.values(data).find(x=>Array.isArray(x)&&x[0]?.roof)||[]){
  if(!spec.id&&!Array.isArray(spec.footprint))continue // placed along the street by its own module
  const scene=new T.Scene(),s={...spec};delete s.m;delete s.off
  const city={T,street,D,scene,batchStreets:true,ground:()=>0,pbr:{get:()=>new T.MeshStandardMaterial()}}
  const made=building(city,s);if(!made)continue
  for(const t of made.stats.rooms||[])trades.push({...t,house:spec.name||spec.id});triangles+=made.stats.roomTriangles||0;lamps+=scene.userData.fixtures?.length||0
  if(made.stats.rooms?.length)heaviest=Math.max(heaviest,made.stats.roomTriangles/made.stats.rooms.length)
  const P=edges(city,s).map(e=>e.a);houses++
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
   const kind=/^(Soba|shopGlass)/.exec(o.name||'')?.[1];if(!o.isMesh||!kind)return
   const p=o.geometry.attributes.position;let worst=0;if(kind==='Soba')rooms++
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(!inside(P,v.x,v.z))worst=Math.max(worst,edgeDistance(P,v.x,v.z))}
   if(worst>.05)wrong.push(`${spec.name}: ${kind} ${worst.toFixed(2)} m outside`)
  })
 }
}
assert(houses>50&&rooms>20,`${houses} houses, ${rooms} with rooms`)
assert.deepEqual(wrong,[])
// Every shop has a trade, all of them are lit and together they stay affordable.
const count={};for(const t of trades)count[t.kind]=(count[t.kind]||0)+1
if(process.argv.includes('--list'))for(const t of trades)console.log(t.kind.padEnd(11),t.width.toFixed(1),t.depth.toFixed(1),t.house,'|',t.name)
assert(trades.length>80&&Object.keys(count).length>=12,JSON.stringify(count))
assert(lamps>=trades.filter(t=>t.kind!=='vacant'&&t.depth>1.1).length,'a room without a lamp')
assert(triangles<660000&&heaviest<9000,`${triangles} triangles, ${heaviest|0} for one`)
console.log(JSON.stringify(count),triangles,'triangles',lamps,'lamps',heaviest|0,'at most for one shop')
console.log(`PASS ${houses} street buildings, ${rooms} meshes of shop rooms, none outside its house`)

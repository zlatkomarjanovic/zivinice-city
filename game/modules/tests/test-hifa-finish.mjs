// Cast rays at the assembly actually mounted in the game, from both road approaches.
// Test elevated ground (at the pump) separately from the mall datum (roof).
import assert from 'node:assert/strict'
import * as T from 'three'
import {bingoForecourt} from './bingo-forecourt.js'
import {origin,toWorld,toLocal,mapped,siteCut} from './bingo-levels.js'
import {pumps,pylon} from './bingo-hifa.js'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{})})})}
const ground=(x,z)=>mapped(x,z)+siteCut(x,z),base=ground(...origin),floor=(u,v)=>ground(...toWorld(u,v))+.152
for(const tileFacades of [false,true]){
 const scene=new T.Scene(),D={circles:[]}
 const {groups,tick}=bingoForecourt({T,scene,D,ground,tileFacades})
 const {station:r,x,z}=groups.find(g=>g.station)
 tick(x,z);scene.updateMatrixWorld(true)
 assert(r.visible&&r.userData.live&&scene.children.includes(r))
 let tris=0
 const p=new T.Vector3()
 for(const mesh of r.children){
  const g=mesh.geometry,attr=g.attributes.position
  tris+=g.index.count/3
  for(let i=0;i<attr.count;i++){
   p.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld)
   const [u,v]=toLocal(p.x,p.z),h=p.y-base
   assert(Number.isFinite(u+v+h)&&u>-52&&u< -13&&v>23&&v<54.5&&h>.14&&h<8.8,'outside station')
   if(p.y>=floor(u,v)+2.9)continue
   // Low accessories must be contained inside the pump islands, building,
   // tanker, or planted strip. Neither the shop nor the wash lane is blocked.
   const island=pumps.concat([[-21.9,28.2]]).some(([a,b])=>Math.abs(a-u)<.96&&Math.abs(b-v)<.47)
   const tanker=u> -23.5&&u< -14.55&&Math.abs(v-47.55)<1.55
   const board=Math.abs(u-pylon[0])<.55&&Math.abs(v-pylon[1])<1.35
   const jamb=Math.abs(u+46.5)<.16&&[.55,4.75,5.3,9.35].some(j=>Math.abs(v-24.6-j)<.08)
   const service=u< -42.5&&v>34.42&&v<44.65
   assert(island||tanker||board||jamb||service,'unprotected obstacle '+[u,v,h])
  }
 }
 function ray(u,v,y,du,dv){
  const [a,b]=toWorld(u,v),[c,d]=toWorld(u+du,v+dv)
  return new T.Raycaster(new T.Vector3(a,y,b),new T.Vector3(c-a,0,d-b).normalize(),0,2).intersectObjects(r.children)[0]
 }
 for(const y of [.32,1.35,2.68])assert(ray(-45,45.7,floor(-51,42)+y,0,-1)?.distance<1.3,'roller door')
 for(const s of [-1,1])assert(ray(pylon[0]+s,pylon[1],floor(...pylon)+5.71,-s,0)?.distance<.8,'pylon')
 assert(ray(-24,47.55,floor(-19,47.55)+2.31,1,0)?.object.material.name==='centre-film','tanker windscreen')
 for(const [u,v] of pumps)for(const s of [-1,1])assert(ray(u,v+s,floor(u,v)+1.68,0,-s)?.distance<.72,'dispenser')
 tick(x+170,z);assert(!r.visible)
 assert(tris<12000&&r.children.length<=6)
 console.log(tileFacades?'tiles':'classic',tris,'triangles,',r.children.length,'batches, doors, tanker, both signs, pump lanes and footprint passed')
}

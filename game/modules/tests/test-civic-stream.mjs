import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parking} from './parking.js'
import {clearHallApproach,liftBosanskaRails} from './engine/civic-clearance.js'
import {unpack,inflate} from './engine/tile-worker.js'
import {decodeTile} from './engine/format.js'
import {retireBingoBasement} from './engine/bingo-deck.js'
import {toLocal,datum,FRONT} from './bingo-levels.js'
// Verify city 10 with the real packed files, no renderer or export needed.
const root='../Assets/Cooked/city-10/'
const D=JSON.parse(fs.readFileSync('../Assets/Street/world.json'))
const scene=new T.Scene(),facts=JSON.parse(fs.readFileSync(root+'start.json'))
const mall=parking({D,T,scene,ground:()=>0,facts,drawn:k=>facts.whole.includes(k),mats:{},tex:{},chunks:[]})
assert.equal(mall.cars.length,64)
const floor=scene.getObjectByName('TC Bingo / asphalt')
assert(floor.userData.live)
const p=floor.geometry.attributes.position
let area=0
for(let i=0;i<p.count;i+=3)area+=Math.abs((p.getX(i+1)-p.getX(i))*(p.getZ(i+2)-p.getZ(i))-(p.getZ(i+1)-p.getZ(i))*(p.getX(i+2)-p.getX(i)))/2
assert(Math.abs(area-(4.2*20.5*2+1.5*5.25))<.01)
for(const level of [0,1]){
 const tile=decodeTile(await inflate(fs.readFileSync(root+level+'/-1_-6.zt')))
 assert(clearHallApproach(tile))
 assert(!clearHallApproach(tile))
}
const base=datum+FRONT
for(const l of [0,1])for(const i of [-6,-5])for(const j of [-8,-7]){
 const file='../Assets/Cooked/city-10/'+l+'/'+i+'_'+j+'.zt',data=fs.readFileSync(file)
 assert(retireBingoBasement(decodeTile(await inflate(data))),file)
 const t=await unpack(data),p=new Uint16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
 let bad=0,none=0
 for(let k=0;k<ix.length;k+=3){
  if(ix[k]===ix[k+1]){none++;continue}
  let y=0,x=0,z=0
  for(let q=0;q<3;q++){const a=ix[k+q]*12;y+=p[a+1]*t.stepY/3;x+=p[a]*t.step/3;z+=p[a+2]*t.step/3}
  const [u,v]=toLocal(x+t.base[0],z+t.base[2])
  if(u>-61&&u<61&&v<-1&&v>-76&&y+t.base[1]<base-.65)bad++
 }
 assert.equal(bad,0,file)
 assert(none>0,file)
}
console.log('PASS street garage, infill, hall approach and all eight garage tiles')

// Ray probes across the deck, along Bosanska below, and from the
// sports hall threshold to the opposite pavement. Metres in world space.
const approaches=[
 [[-169.3,6.15,-795.18],[-165.51,5.8,-799.24],[-145,5.04,-829.72],[-141.57,5.06,-834.65],[-140.33,5.66,-841.87],[-139.61,5.85,-849.02],[-139.62,5.95,-858.68]],
 [[-89.83,8.69,-793.15],[-116.17,8.28,-811.22],[-137.58,8.1,-825.21],[-150.23,8,-833],[-180.71,7.92,-850.18]],
 [[-118.96,6.8,-732.526],[-106.68,6.8,-725.2]]
]
const rays=[]
for(const path of approaches)for(let i=1;i<path.length;i++){
 const from=new T.Vector3(...path[i-1]),to=new T.Vector3(...path[i]),dir=to.clone().sub(from).normalize()
 for(const side of [-2.4,-.85,0,.85,2.4]){
  const start=from.clone().add(new T.Vector3(-dir.z*side,0,dir.x*side))
  rays.push([new T.Ray(start,dir),from.distanceTo(to)])
 }
}
// A low beam used to span the lane here, only 24 cm above asphalt.
const railPoint=new T.Vector3(-148.6875,4.02,-826.8625)
rays.push([new T.Ray(railPoint,new T.Vector3(0,1,0)),2.2])
const hit=new T.Vector3()
for(const level of [0,1])for(const id of ['-1_-6','-1_-7','-2_-7']){
 const data=fs.readFileSync(root+level+'/'+id+'.zt')
 if(id.endsWith('_-7')){
  const tile=decodeTile(await inflate(data))
  assert(liftBosanskaRails(tile))
  assert(!liftBosanskaRails(tile))
 }
 const t=await unpack(data)
 const ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index),v=new Uint16Array(t.vertex)
 const vert=q=>new T.Vector3(v[q]*t.step+t.base[0],v[q+1]*t.stepY+t.base[1],v[q+2]*t.step+t.base[2])
 for(let k=0;k<ix.length;k+=3){
  const a=vert(ix[k]*12)
  if(a.y<1||a.y>12||a.x<-220||a.x>-65||a.z<-885||a.z>-708)continue
  const b=vert(ix[k+1]*12),c=vert(ix[k+2]*12)
  for(const [r,len] of rays)if(r.intersectTriangle(a,b,c,false,hit)){
   assert(r.origin.distanceTo(hit)>=len,'Approach blocked at '+hit.toArray())
  }
 }
}
console.log('PASS sports hall and Bosanska static clearance at both LODs')

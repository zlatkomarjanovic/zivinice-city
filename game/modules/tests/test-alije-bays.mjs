// Body clearance rather than a single point under the centre of the car.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {parking} from './parking.js'
import {isBelow} from './bingo-deep.js'
import {toLocal,solidsOf,angle} from './bingo-centre.js'
import {driveSheet,kerbCars} from './kerb-cars.js'
import {grassMask} from './nature.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const garage=parking({T,D,scene:new T.Scene(),ground:()=>0,tex:{},mats:{},chunks:[]})
const lots=[[],[]],solids=solidsOf().map(p=>[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))])
for(const [x,z,a] of garage.cars){
 const [u,v]=toLocal(x,z),across=Math.abs(Math.sin(a-angle))>.5
 const lower=isBelow(x,z),occupied=lots[Number(lower)]
 if(lower)assert(Math.abs(Math.sin(a-angle))<1e-6,'lower garage bay orientation')
 const w=across?2.52:1.03,d=across?1.03:2.52
 for(const [s,l,t,r] of solids)assert(u+w<=s||u-w>=l||v+d<=t||v-d>=r,'wall vs car '+[u,v])
 for(const [X,Z,W,H] of occupied)assert(Math.abs(X-u)>=W+w||Math.abs(Z-v)>=H+d,'car vs car '+[u,v,X,Z])
 occupied.push([u,v,w,d])
 for(const i of [-2.52,0,2.52])for(const j of [-1.03,1.03]){
  const X=x+Math.sin(a)*i+Math.cos(a)*j,Z=z-Math.cos(a)*i+Math.sin(a)*j
  assert(!lower)
  assert(garage.paved(X,Z)&&garage.level(X,Z)===.152,'outside parking '+[u,v])
 }
}
const path=pts=>{
 let total=0;const seg=[]
 for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],[a,b]=pts[i],len=Math.hypot(a-x,b-z)
  if(len<.05)continue
  seg.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len,start:total});total+=len
 }
 return {total,sample(u,s=0){
  const e=seg.find(e=>e.start+e.len>=u)||seg.at(-1)
  return [e.x+(u-e.start)*e.dx-s*e.dz,e.z+(u-e.start)*e.dz+s*e.dx,Math.atan2(e.dx,-e.dz)]
 }}
}
const blank=()=>false,ground=(x,z)=>x*.008-z*.012
const {drives}=kerbCars({roads:D.roads,path,blocked:blank,pole:blank,walkable:blank,level:blank,taken:blank,ground})
const g=new T.BufferGeometry(),sheet=driveSheet(drives,ground)
g.setAttribute('position',new T.Float32BufferAttribute(sheet.position,3))
const material={},mask=grassMask([[{geometry:g,material}]],{paved:material})
let checked=0
for(const [x,z,nx,nz,reach,parallel,left,right] of drives){
 if(!parallel)continue
 for(const v of [-left+.012,0,right-.012])for(let d=-reach-.08;d<=1.12;d+=.22){
  const X=x+nx*d-nz*v,Z=z+nz*d+nx*v
  assert(!mask(X,Z),'lost contact with road '+[X,Z])
  checked++
 }
}
console.log('PASS',lots.flat().length,'Bingo body boxes,',checked,'pavement samples,',drives.filter(q=>q[6]>3).length,'paired joins in unobstructed street fixture')

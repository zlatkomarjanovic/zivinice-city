import {readFileSync} from 'node:fs'
import {unpack} from './engine/tile-worker.js'
import {districtEdits} from './engine/district-edits.js'
import {forTile,editTile} from './engine/edit-tile.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import {publicOffices} from './public-offices.js'
const scene=new T.Scene(),D={places:[],blocks:[]}
const root=publicOffices({scene,D,ground:()=>7,T,tileFacades:true,oldTiles:true})
assert(root.userData.live&&root.children.length>10)
for(const m of root.children)assert(m.geometry.attributes.position.array.every(Number.isFinite))
const fresh=new T.Scene()
const baked=publicOffices({scene:fresh,D:{places:[],blocks:[]},ground:()=>7,T,tileFacades:true,oldTiles:false})
assert(baked.userData.street&&!baked.userData.live&&baked.children.length>10)
for(const name of ['BH Pošta','Bezistan']){
 const matches=fresh.children.filter(o=>o.name===name)
 assert.equal(matches.length,1,name+' registered once')
 assert(matches[0].children.length>1)
}
const path='../Deliverables/Files/t/7631866ba58bb9ff/'
const {tiles}=JSON.parse(readFileSync(path+'city.json'))
for(const level of [0,1]){
 let n=0,left=0
 for(const r of tiles.filter(t=>t.level===level&&t.box[0]<-97&&t.box[3]>-130&&t.box[2]<-180&&t.box[5]>-205)){
  const t=await unpack(readFileSync(path+r.file)),p=new Uint16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
  function above(){
   let count=0
   for(let i=0;i<ix.length;i+=3){
    if(ix[i]===ix[i+1])continue
    const j=12*ix[i],x=t.base[0]+p[j]*t.step+113.685,z=t.base[2]+p[j+2]*t.step+192.205,y=t.base[1]+p[j+1]*(t.stepY||t.step)
    if(Math.abs(x*.969+z*.245)<13.3&&Math.abs(z*.969-x*.245)<8.62&&y>15.5)count++
   }
   return count
  }
  n+=above()
  editTile(t,forTile(districtEdits,t))
  left+=above()
 }
 console.log({level,n,left})
 assert(n>0&&left===0)
}

for(const level of [0,1]){
 const get=async j=>unpack(readFileSync(path+level+'/-1_'+j+'.zt'),{streetLots:true})
 const lamps=(await get(-3)).sets.filter(s=>[47,48].includes(s.proto))
 const original=await unpack(readFileSync(path+level+'/-1_-3.zt'))
 // Only near tiles ship instanced luminaire meshes.
 let expected=0
 for(const {proto,matrix:a} of original.sets)if(proto===47||proto===48){
  for(let j=0;j<a.length;j+=12)if(Math.hypot(a[j+9]+17.59,a[j+11]+370.43)<.09)expected++
 }
 if(!level)assert.equal(expected,2)
 let moved=0
 for(const {matrix:a} of lamps)for(let i=0;i<a.length;i+=12){
  assert(Math.hypot(a[i+9]+17.59,a[i+11]+370.43)>.1)
  if(Math.hypot(a[i+9]+19.805,a[i+11]+372.7)<.03)moved++
 }
 assert.equal(moved,expected)
 const park=await get(-4)
 for(const {matrix:a,proto} of park.sets)if(proto===1)for(let j=0;j<a.length;j+=12){
  if(Math.hypot(a[j+9]+44.81,a[j+11]+463.14)<4)assert(a.slice(j,j+9).every(x=>x===0))
 }
}

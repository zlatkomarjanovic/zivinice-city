import {streetPlates} from './streets.js'
import {sidewalks} from './sidewalks.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sites,prepareSites} from './sites.js'
import {bingoCross,prepareBingo} from './bingo-cross.js'
import {boulevardStone,dressPaving,stoneUV,slabPitch} from './paving.js'
const data=n=>JSON.parse(readFileSync('../Assets/Street/'+n+'.json','utf8'))
const D=data('world'),walk=data('sidewalks'),scene=new T.Scene(),mats={}
const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
for(const k of ['square','path','plaza'])mats[k]=new T.MeshStandardMaterial()
dressPaving(T,mats)
assert.equal(slabPitch/8,.44)
for(const k of ['square','path','plaza']){
 assert.equal(mats[k].map,boulevardStone(T,mats).map)
 assert.equal(mats[k].normalMap,mats.plaza.normalMap)
 assert.equal(mats[k].color.getHex(),0x8f908c) // darker since 24 December, the stone glared white at noon
}
assert(stoneUV(111,-311).every(Number.isFinite))
const ground=(x,z)=>{
 const g=D.grid,u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const h=r=>g[r][i]*(1-u+i)+g[r][i+1]*(u-i)
 return h(j)*(1-v+j)+h(j+1)*(v-j)
}
const city={D,T,scene,ground,mats,chunks:[],tex:{}}
const before=walk.tri.length
prepareBingo(walk,D);prepareSites(D,data('homes-graded'),data('corridor-graded'))
const citySites=sites(city),cross=bingoCross(city)
const sidewalks9=sidewalks(city,{},data('walk'),walk)
const plaques=streetPlates(city,D.roads,sidewalks9,cross,()=>false)
assert(plaques.positions.length>12)
assert(plaques.positions.every(({x,z})=>sidewalks9.height(x,z)>=.185))
console.log(plaques.positions.length,'potential street plates on',plaques.labels.length,'streets before checking solids')
assert(walk.tri.length<before)
assert.equal(citySites.stalls.length,112)
assert(D.openSites.includes(-200240))
assert(citySites.cars.length>=28)
assert(!D.trees.some(([x,z])=>citySites.excludes(x,z)||cross.paved(x,z)))
assert.equal(cross.height(-581.84,-1028.9),.17)
assert.equal(cross.isFootway(-581.84,-1028.9),false)
assert(cross.isFootway(-572.4,-990),'Bingo map arrival uses the east sidewalk')
for(const point of [[-580.349,-1004.947],[-584.28,-1052.8],[-589.31,-1023.97],[-573.51,-1015.85]])assert.equal(cross.height(...point),.323)
for(const p of cross.footpaths)for(let j=1;j<p.length;j++){
 const [x,z]=p[j-1],[u,v]=p[j]
 for(let k=0;k<=40;k++)assert(cross.isFootway(x+(u-x)*k/40,z+(v-z)*k/40),'Pedestrian route enters road')
}
for(const [name,x,z,angle,tilt] of citySites.places){
 assert([x,z,angle,tilt].every(Number.isFinite),name)
 citySites.tick(x,z,2)
}
citySites.tick(2000,-2000,1)
assert(!scene.getObjectByName('Balon sala · Meše Selimovića').visible)
let count=0
scene.traverse(m=>{
 if(m.isInstancedMesh){assert(m.instanceMatrix.array.every(Number.isFinite));count+=m.count}
 if(m.isMesh)for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite))
})
console.log('PASS shared slabs, school, 112 marked spaces,',citySites.cars.length,'cars, construction, splitters and footpaths,',count,'instances')

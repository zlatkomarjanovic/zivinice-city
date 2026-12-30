import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chapelQuarter} from './chapel-quarter.js'
import {at as chapel,level} from './school-chapel.js'
import {frame} from './school-block.js'
import {place} from './school-kit.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const land=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const r=k=>D.grid[k][i]*(1-u+i)+D.grid[k][i+1]*(u-i)
 return r(j)*(1-v+j)+r(j+1)*(v-j)
}
for(const offset of [0,1.9]){
 const scene=new T.Scene(),ground=(x,z)=>land(x,z)+offset
 const city={T,D,scene,ground}
 chapelQuarter(city);chapelQuarter(city)
 scene.updateMatrixWorld(true)
 assert.equal(scene.children.length,2)
 const shrine=scene.children.find(q=>q.name.startsWith('Kapelica sv. Ante Padovanskoga'))
 const school=scene.children.find(q=>q.name.startsWith('Prva osnovna škola'))
 assert.ok(shrine&&school,'both sites independently switchable during time travel')
 let n=0
 for(const group of [shrine,school]){
  const map=new T.Matrix4()
  assert.ok(group.userData.live)
  assert.ok(group.getObjectByName('Cvjetna bordura'))
  for(const mesh of group.children){
   assert.ok(mesh.isInstancedMesh)
   for(let i=0;i<mesh.count;i++){
    n++
    mesh.getMatrixAt(i,map)
    assert.ok(map.elements.every(Number.isFinite)&&map.determinant()>0)
   }
  }
 }
 assert.ok(n<1000&&school.children.length<=3&&shrine.children.length<=3)
 const ray=(group,x,y,z,dx,dy,dz,range)=>new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz).normalize(),0,range).intersectObject(group,true)
 // The direct walk to the shrine stays clear along the full row of planters.
 for(const s of [-.55,0,.55]){
  const [x,z]=place(chapel,s,17)
  for(const h of [.38,.91,1.66])assert.equal(ray(shrine,x,ground(x,z)+level+h,z,-chapel.s,0,-chapel.c,14.2).length,0)
 }
 // Previously isolated north arch meets the lane all the way across the lawn.
 for(const t of [-10.1,-8.7,-7.3,-6.6]){
  for(const s of [-11.68,-12.746,-13.634,-14.528]){
   const [x,z]=place(frame,s,t)
   assert.ok(ray(school,x,ground(x,z)+.6,z,0,-1,0,.52).length,'gap near the arch '+s+','+t)
  }
 }
 // All three porch openings are unobstructed above the stone sill.
 for(const t of [-8.9,-3.4,1.1]){
  const [x,z]=place(frame,-13.8,t)
  assert.equal(ray(school,x,ground(x,z)+1.35,z,frame.c,0,-frame.s,2.85).length,0,'blocked porch '+t)
 }
 console.log({offset,instances:n})
}

import * as T from 'three'
import {walkCentre} from './walk-centre.js'
import {centre,entry,pos} from './tito-corner.js'
import {stays} from './engine/live-rules.js'
import {unpack} from './engine/tile-worker.js'
import {locate} from './alije-data.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Supply only a lettering surface. Registration and geometry run as in the game.
const scene=new T.Scene(),noop=()=>{}
const context=new Proxy({measureText:t=>({width:t.length*10}),createLinearGradient:()=>({addColorStop:noop})},{get:(a,k)=>a[k]??noop})
globalThis.document={createElement:()=>({getContext:()=>context})}
const w=walkCentre({T,scene,kit:{has:()=>false},ground:()=>7,mats:{bulevarStone:{}},D:{blocks:[],places:[]}})
delete globalThis.document
const corner=scene.getObjectByName('Tito · ugao 25. novembra')
const star=corner.getObjectByName('Petokraka')
assert(stays(star))
assert.deepEqual([star.position.x,star.position.z],centre)
assert.equal(star.geometry.attributes.position.count,150)
assert(Math.abs(star.position.y-7-w.height(...centre))<.001)
const walk=corner.children.find(o=>o.geometry?.index&&o.geometry?.attributes.position.count>10&&!o.isInstancedMesh)
const v=walk.geometry.attributes.position
const points=Array.from({length:v.count},(_,i)=>locate(v.getX(i),v.getZ(i)))
assert(points.every(p=>p.metres>=6&&p.offset< -9.55))
assert(points.some(p=>p.offset>=-9.6))
assert(entry(...pos(0,4.9))>0)
assert.equal(entry(...pos(4,0)),0)
const stop=scene.getObjectByName('Markanova stanica · autobuska stajališta')
// soften splits each batch by finish. Count the roof slats in every batch.
let vault=0
const transform=new T.Matrix4(),size=new T.Vector3()
stop.traverse(o=>{
 if(o.isInstancedMesh)for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,transform)
  size.setFromMatrixScale(transform)
  if(Math.abs(size.x-.932)<.001&&Math.abs(size.y-.037)<.001)vault++
 }
})
assert.equal(vault,5*12)
for(const root of [corner,stop])root.traverse(o=>{
 if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite))
})
for(const level of [0,1]){
 const data=readFileSync('../Deliverables/Files/t/7631866ba58bb9ff/'+level+'/-1_-4.zt')
 const count=t=>{
  const p=new Uint16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index)
  let n=0
  for(let j=0;j<ix.length;j+=3){
   if(ix[j]===ix[j+1])continue
   const i=ix[j]*12
   if(![840,841,847].includes(p[i+3]))continue
   if(Math.hypot(t.base[0]+p[i]*t.step+44.81,t.base[2]+p[i+2]*t.step+463.14)<5.3)n++
  }
  return n
 }
 const before=count(await unpack(data)),after=count(await unpack(data,{streetLots:true}))
 assert(before>100&&after===0)
 console.log('Tito',level,before,'legacy faces,',after,'left')
}

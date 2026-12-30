import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {bingoCross} from './bingo-cross.js'
import {prepareElvisa,elvisa} from './elvisa.js'
const D=JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url)))
const scene=new T.Scene(),city={T,D,scene,ground:()=>0,tex:{},mats:{},chunks:[]}
const count=D.blocks.length
const info=prepareElvisa(D)
assert.equal(prepareElvisa(D),info)
assert.equal(D.blocks.length,count+1)
const crossing=bingoCross(city),site=elvisa(city)
assert.equal(elvisa(city),site)
const root=scene.getObjectByName('ELVISA TREND · Dubravska')
assert(root)
for(const id of [966828209,966828210,966828211,966828212])assert(D.openSites.includes(id))
assert(site.paved(-561,-1078))
assert(site.paved(-578,-1079))
assert(!site.paved(-560,-1048))
assert(site.cars.length===13)
for(const [x,z] of site.cars){
 assert(site.paved(x,z))
 assert(!crossing.height(x,z))
 for(const [a,b] of site.cars)if(x!==a||z!==b)assert(Math.hypot(a-x,b-z)>2.45)
}
const [[label,x,z,a,tilt]]=site.places
site.tick(x,z,0)
scene.updateMatrixWorld(true)
const ray=new T.Raycaster(new T.Vector3(x,1.7,z),new T.Vector3(Math.sin(a),Math.tan(tilt),-Math.cos(a)).normalize(),0,52)
assert(ray.intersectObject(root,true).length)
for(const [u,v] of info.ring)assert(!crossing.height(u,v))
let batches=0,parts=0
root.traverse(o=>{
 if(!o.isMesh)return
 batches++
 assert(o.geometry.attributes.position.array.every(Number.isFinite))
 if(o.instanceMatrix){parts+=o.count;assert(o.instanceMatrix.array.every(Number.isFinite))}
})
for(let u=-576;u< -535;u+=.25)for(let v=-1068;v< -1033;v+=.25)if(site.paved(u,v))assert(!crossing.height(u,v),[u,v].join(','))
site.tick(0,0,0)
assert(!root.visible)
console.log('PASS',label,batches,parts)

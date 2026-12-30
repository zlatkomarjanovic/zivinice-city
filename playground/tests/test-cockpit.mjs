import assert from 'node:assert/strict'
import * as T from 'three'
import {cockpit,dashboard,seat} from '../src/vehicle/cockpit.js'
import {SPECS} from '../src/vehicle/car-specs.js'
let paints=0
const text=[]
const ctx=new Proxy({fillRect(){paints++},fillText(v){text.push(v)}},{get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const scene=new T.Scene(),car=new T.Group(),dash=cockpit(scene)
scene.add(car);car.position.set(18,2,-8);car.rotation.set(.12,1.7,.08)
const families=new Set()
for(const [model,spec] of Object.entries(SPECS)){
 const style=dashboard(model);families.add(style.type)
 assert(style.max*1000>spec.redline&&style.speed>=spec.vt)
 const p=seat(4.42,1.82,1.51)
 const state={model,speed:20,gears:spec.gears,rpm:3100,gear:3,steer:.11}
 text.length=0;dash.show(car,p,state)
 assert(text.includes(72));assert(text.includes(3))
 const plate=dash.group.getObjectByName('Skale').material.map
 const display=dash.group.getObjectByName('Putni računar').material.map
 const before=[plate.version,display.version]
 const rpm=dash.group.getObjectByName('Obrtomjer'),angle=rpm.rotation.z
 dash.show(car,p,{...state,rpm:2950})
 assert.notEqual(rpm.rotation.z,angle)
 assert.deepEqual([plate.version,display.version],before,'rpm change must move only the needle')
 const count=paints
 dash.show(car,p,state);assert.equal(paints,count)
 assert.equal(dash.group.getObjectByName('Volan').rotation.z,-.11*4.4)
 assert(dash.group.position.distanceTo(new T.Vector3(p.x,p.y,p.z).applyMatrix4(car.matrixWorld))<1e-5)
 dash.hide();assert.equal(dash.group.visible,false)
 dash.show(car,p,{model,speed:10,steer:-.04})
 assert.equal(dash.group.visible,true)
}
assert.equal(families.size,4)
let draws=0
dash.group.traverse(o=>{
 if(!o.isMesh)return
 draws++
 o.geometry.computeBoundingSphere()
 assert(Number.isFinite(o.geometry.boundingSphere.radius))
})
assert(draws<=12)
console.log('PASS',Object.keys(SPECS).length,'vehicle profiles,',families.size,'cluster styles,',draws,'cockpit meshes, stable display uploads, steering and seat transforms')

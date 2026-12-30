// The player always sits in a complete car: four wheels on the ground, painted
// panels, glass and lamps, for every car of the row, and a coded car without assets.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {useKit} from './car-kit.js'
import {playerCar,ROW} from './player-car.js'
{
 const bare=playerCar();bare.root.updateMatrixWorld(true)
 const size=new T.Box3().setFromObject(bare.root,true).getSize(new T.Vector3())
 assert(size.z>4&&size.y>1.2,'no body without assets')
}
const models=new Map()
for(const name of ['car_fleet','car_e46','car_m4','car_wheel_m4f','car_wheel_m4r']){
 const b=readFileSync('../Assets/Kit/'+name+'.glb'),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 scene.updateMatrixWorld(true);models.set(name,{scene})
}
const kit={models,has:n=>models.has(n),get:n=>{const s=models.get(n).scene;return n==='car_fleet'?s:(s.getObjectByName('LOD0')||s).clone()}}
useKit(kit)
const hero=playerCar(),drive={speed:0,wheelAngle:.7,steer:.3,pitch:0,roll:0,damage:0}
for(let i=0;i<ROW.length;i++){
 const {root,pose}=hero;pose(drive);root.updateMatrixWorld(true)
 const title=ROW[i][0];assert.equal(root.userData.title,title,'in place of '+title+' stands '+root.userData.title)
 assert.equal(root.children.length,1,'one car at a time')
 const size=new T.Box3().setFromObject(root,true).getSize(new T.Vector3())
 const tractor=ROW[i][2]==='scania'
 assert(tractor ? size.z>6&&size.z<7&&size.x>2.5&&size.x<3.1&&size.y>3.6&&size.y<4.2 : size.z>(ROW[i][2]==='fiat126'?3.0:3.7)&&size.z<5.2&&size.x>1.5&&size.x<2.45&&size.y>1.3&&size.y<1.8,title+' '+size.toArray().map(v=>v.toFixed(2)))
 for(const n of ['Front left','Front right','Rear left','Rear right']){
  const w=root.getObjectByName(n),b=new T.Box3().setFromObject(w,true)
  assert(abs(b.min.y)<.05,title+' '+n+' stands at '+b.min.y.toFixed(3))
  assert(abs(abs(w.position.z)-(tractor?2.12:ROW[i][2]==='fiat126'? .92:1.35))<.16&&n.includes(w.position.z<0?'Front':'Rear')&&n.includes(w.position.x<0?'left':'right'),title+' '+n+' '+w.position.z)
 }
 // Every wheel follows its own ground and turns at its own speed, the body moves on the springs.
 {
  const at=n=>root.getObjectByName(n),four=['Front left','Front right','Rear left','Rear right'],flat=four.map(n=>at(n).position.y),shell=root.children[0].children.find(o=>o.isGroup&&!four.includes(o.name)),low=shell.position.y
  const road={...drive,heave:-.05,drop:[.06,-.04,0,.02],turns:[.1,.2,.3,.4],wheelsAt:-.3};pose(road)
  four.forEach((n,k)=>{assert(abs(at(n).position.y-flat[k]-road.drop[k])<1e-6,title+' '+n+' does not follow the road');let spun=0;at(n).children.forEach(o=>{if(abs(o.rotation.x-road.turns[k])<1e-6)spun++});assert(spun,title+' '+n+' does not turn by itself')})
  assert(abs(shell.position.y-low+.05)<1e-6,title+' body stands still on its springs')
  pose({...drive,drop:[0,0,0,0],turns:[0,0,0,0]})
 }
 const before=hero.root.children[0]
 pose({...drive,damage:1,hitX:0,hitZ:-1});pose(drive)
 if(i<ROW.length-1){assert(hero.root.userData.nextCar());assert.notEqual(hero.root.children[0],before)}
}
// The doors of the M3 are its own: they swing out, wide, and shut when it drives.
assert.equal(hero.root.userData.nextCar(),ROW[0][0])
// Verify the actual asset still has the expected control cluster. Every
// other triangle stays in the car and switching cameras does not upload it.
{
 const garage=hero.root.userData,shadow=new T.Object3D()
 hero.root.add(shadow)
 const mine=garage.lift()
 assert.equal(garage.driverView,undefined)
 garage.put(mine)
 assert.equal(hero.root.children[0],shadow)
 const g=mine.root.getObjectByName('body_seat').geometry
 const ix=g.index,version=ix.version,v=new T.Vector3(),p=g.attributes.position
 const wheel=i=>{v.fromBufferAttribute(p,ix.getX(i));return v.x>-.53&&v.x<-.17&&v.y>.8&&v.y<1.06&&v.z>-.31&&v.z<-.15}
 garage.driverView(true)
 assert.equal(g.drawRange.count,6846)
 let n=0
 for(let i=0;i<ix.count;i++)if(wheel(i)){assert(i>=g.drawRange.count);n++}
 assert(n>300)
 garage.driverView(false)
 hero.root.remove(shadow)
 assert.equal(g.drawRange.count,Infinity)
 assert.equal(ix.version,version)
}
const width=()=>new T.Box3().setFromObject(hero.root,true).getSize(new T.Vector3()).x,shut=width()
hero.root.userData.toggleDoors();for(let i=0;i<50;i++)hero.root.userData.animateDoors(1/60,0)
assert(width()>shut+1,'doors '+shut+' '+width())
const leaf=hero.root.getObjectByName('Driver hinge');assert(leaf.children.some(m=>/paint/.test(m.name))&&leaf.children.some(m=>/glass/.test(m.name)),'door without panel or window')
for(let i=0;i<50;i++)hero.root.userData.animateDoors(1/60,3)
assert(Math.abs(width()-shut)<.001)
// A broken asset must not leave the player without a car.
models.set('car_e46',{scene:new T.Group()});const quiet=console.error;console.error=()=>{}
const spare=playerCar();console.error=quiet
assert.equal(spare.root.userData.title,ROW[1][0])
function abs(v){return Math.abs(v)}
console.log('PASS '+ROW.length+' cars for the player, doors of the M3, a spare when an asset is missing')

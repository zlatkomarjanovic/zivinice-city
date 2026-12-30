// The kiosk DUHAN: the papers of the middle window are gone, the others stay, a seller stands behind it.
import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {openKiosk,kioskSeller,WINDOW} from './kiosk.js'
const part=(name,...boxes)=>{
 const pos=[],ix=[];for(const [x0,y0,z0,x1,y1,z1] of boxes){const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),n=pos.length/3;pos.push(...g.attributes.position.array);ix.push(...[...g.index.array].map(i=>i+n))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return new T.Mesh(g,new T.MeshStandardMaterial({name:'duhan_'+name}))
}
// The parts of the real model that matter, measured in the cooked dump.
const booth=new T.Group(),press=part('press',[-.672,1.171,1.448,.672,2.011,1.472],[.754,1.1,1.44,1.606,1.5,1.46],[-1.606,1.1,1.44,-.754,1.5,1.46],[-.67,.26,1.916,.67,.74,1.936])
const seal=part('seal',[-1.625,0,-1.21,1.625,2.46,1.21],[-.695,1.05,1.337,.695,2.41,1.447],[-.716,1.023,1.267,-.679,2.372,1.515]),cold=part('cold',[-.71,1.215,1.205,.71,2.365,1.231],[-.724,.956,1.36,-.016,.982,1.9])
const shared=press.geometry;booth.add(press,seal,cold);booth.position.set(5,2,-3);booth.rotation.y=.7;booth.updateMatrixWorld(true)
openKiosk(T,booth)
assert.deepEqual(booth.userData.kiosk.taken.slice(0,4),[1,1,1,1]);assert.equal(press.geometry.index.count/36,3,'left, right and lower papers stay');assert.equal(shared.index.count/36,4,'the shared model is untouched')
assert(booth.userData.live)
// A free view from the street to the face of the seller, and none through the walls.
booth.updateMatrixWorld(true);const ray=new T.Raycaster(),look=(from,to)=>{const a=booth.localToWorld(new T.Vector3(...from)),b=booth.localToWorld(new T.Vector3(...to));ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);return ray.intersectObject(booth,true).length}
for(const x of [-.5,0,.5])assert.equal(look([x,1.68,3],[0,1.62,.5]),0,'free view');for(const x of [-1.2,1.2])assert(look([x,1.5,3],[x,1.5,.5])>0)
assert(look([0,1.6,-3],[0,1.6,.5])>0)
let tris=0;booth.traverse(o=>{if(o.isMesh)tris+=o.geometry.index.count/3});assert(tris<30000,tris)
console.log('PASS kiosk opened,',tris,'triangles with the room, window',WINDOW.high-WINDOW.low,'m high')
const scene=new T.Scene();let asked=0;const tick=kioskSeller(scene,{x:1,y:2,z:3,yaw:.5});assert.equal(tick(),null)
scene.userData.crowd={place:q=>{asked++;return {id:7,female:true,...q}}};const s=tick();tick();assert.equal(asked,1);assert.equal(s.card.job,'prodavačica u trafici');assert.deepEqual(s.r.sample(),[1,3,.5]);assert.equal(s.fixedY,2)
console.log('PASS seller registered once')

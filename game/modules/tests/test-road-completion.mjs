// Owner reports 13 and 18: check the actual floor mesh and traversable paths.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {shopStreet,markanovaPoint} from './shop-street.js'
import {bingoCross} from './bingo-cross.js'
import {plateBacks} from './sign-plan.js'
import {boundariesSteps} from './boundaries.js'
import {kerbs} from './road-surface.js'

const ground=(x,z)=>x*.007-z*.004,scene=new T.Scene()
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const shops=shopStreet({T,D,scene,ground},D.roads)
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
function floor(mesh,x,z,h){
 ray.ray.origin.set(x,ground(x,z)+5,z)
 const hit=ray.intersectObject(mesh)[0]
 assert(hit&&Math.abs(hit.point.y-ground(x,z)-h)<.008,'floor mismatch at '+[x,z])
}
for(let a=.05;a<1.55;a+=.013){
 const p=markanovaPoint(6-6.3*Math.sin(a),6-6.3*Math.cos(a))
 assert(shops.walkable(...p))
 floor(scene.children[0].children[0],...p,shops.height(...p))
}

const cross=bingoCross({T,scene,ground})
const path=scene.getObjectByName('Otoci i pješačke staze')
assert(path)
const east=cross.footpaths.filter(p=>p.some(([x])=>x> -540))
assert.equal(east.length,2)
for(const route of east)for(let i=1;i<route.length;i++){
 const [x,z]=route[i-1],[u,v]=route[i]
 for(let k=0;k<50;k++){
  const p=[x+k*(u-x)/50,z+k*(v-z)/50]
  assert(cross.isFootway(...p))
  floor(path,...p,.28)
 }
}
for(let k=0;k<400;k++){
 const x=-565+k/10,z=-1034.2-(x+564.91)*20.3/68.44
 for(const d of [-2.43,0,2.43])assert(!cross.isFootway(x,z+d),'walk in road 31')
}

const models=new Map()
for(const kind of ['crossing','parking','priority','direction']){
 const name='prop_sign_'+kind,b=readFileSync('../Assets/Kit/'+name+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 models.set(name,{levels:scene.children})
}
plateBacks(T,{models})
for(const {levels} of models.values())for(const node of levels){
 assert(node.userData.backPlate)
 let galvanized=false
 node.traverse(o=>{
  if(!o.material?.name.startsWith('metal_galvanized'))return
  o.geometry.computeBoundingBox()
  galvanized ||= o.geometry.boundingBox.max.x>.3
 })
 assert(galvanized)
}
// A fence clipped at a flared junction still needs a final post.
const site={T,D:{roads:[]},scene:new T.Scene(),ground,kit:{has:()=>false}}
kerbs.set(site.D.roads,{gap:x=>x-2424})
Array.from(boundariesSteps(site,[[[2430,1875],[2420,1875]]],[],()=>false))
const [rails,posts,caps]=site.scene.children
assert.equal(rails.count,24)
assert.equal(posts.count,3)
assert.equal(caps.count,3)
console.log('ADITEX corner, east junction, signs and clipped railings OK')

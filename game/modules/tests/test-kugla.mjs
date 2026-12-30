// The water tower of the Konjuh works: measures, normals, ground and collision.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {kugla,prepareTower,anchors,profile,tower,CENTRE,RADIUS,seams} from './kugla.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1];return (1-b)*at(j)+b*at(j+1)}
prepareTower(D)
// The baked tower goes, a yard triangle at its foot stays.
const chunk=(material,y)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([tower[0],y,tower[1],tower[0]+1,y,tower[1],tower[0],y,tower[1]+1],3));g.computeBoundingSphere();const m=new T.Mesh(g,material);return [m,g.boundingSphere]}
const mats={iron3:new T.MeshStandardMaterial(),yard:new T.MeshStandardMaterial()},old=chunk(mats.iron3,40),yard=chunk(mats.yard,7),kept=[...yard[0].geometry.attributes.position.array]
const scene=new T.Scene(),made=kugla({T,scene,ground,mats,chunks:[old,yard]})
const p=old[0].geometry.attributes.position.array
assert(p[0]===p[3]&&p[3]===p[6]);assert.deepEqual([...yard[0].geometry.attributes.position.array],kept)
scene.updateMatrixWorld(true)
let triangles=0,calls=0
scene.traverse(o=>{
 if(!o.isMesh)return
 calls++;const g=o.geometry,a=g.attributes.position,n=g.attributes.normal,A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3()
 assert([...a.array,...n.array].every(Number.isFinite))
 let turned=0
 for(let i=0;i<g.index.count;i+=3){
  const [x,y,z]=[0,1,2].map(k=>g.index.getX(i+k));A.fromBufferAttribute(a,x);B.fromBufferAttribute(a,y).sub(A);C.fromBufferAttribute(a,z).sub(A);B.cross(C)
  if(B.length()<1e-7)continue
  N.fromBufferAttribute(n,x).add(new T.Vector3().fromBufferAttribute(n,y)).add(new T.Vector3().fromBufferAttribute(n,z))
  if(B.dot(N)<0)turned++;triangles++
 }
 assert.equal(turned,0,o.name+' faces inward')
})
assert(calls<=3&&triangles<60000,calls+' calls '+triangles)
const base=ground(...tower),box=new T.Box3().setFromObject(scene.getObjectByName('Živinička kugla · plašt'))
assert(Math.abs(box.max.x-box.min.x-2*RADIUS)<.03,'diameter 8.9 m')
assert(Math.abs(box.max.y-base-36.6)<.2)
// Silhouette of the film: a cone below the last seam, 3.07 to 1.24 m in 1.63 m.
const q=profile(),at=q.findIndex(([,y])=>Math.abs(y-RADIUS*Math.sin(seams[3]))<.01)
assert(Math.abs(q[at][0]-3.07)<.02&&q.at(-1)[0]===1.24&&Math.abs(q[at][1]-q.at(-1)[1]-1.63)<.01)
// Seen from the pose of the drone at second 622 the sphere hides nothing but itself.
const from=new T.Vector3(-425.23,49.835,-396.69),ray=(x,y,z)=>new T.Raycaster(from,new T.Vector3(x,y,z).sub(from).normalize()).intersectObject(scene,true)[0]
assert.equal(ray(tower[0],base+CENTRE,tower[1]).object.name.startsWith('Živinička kugla'),true)
// Cable feet: on the ground, outside every house and road, closed for walking.
assert.equal(anchors().length,6)
for(const [x,z] of anchors()){
 assert(D.circles.some(c=>c[0]===x&&c[1]===z))
 for(const [poly,id] of D.blocks){
  let inside=false
  for(let j=0,i=poly.length-1;j<poly.length;i=j++){const [a,b]=poly[i],[c,d]=poly[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside}
  assert(!inside,'foot in house '+id)
 }
}
made.tick(tower[0]+500,tower[1]);assert.equal(made.near.visible,false);made.tick(tower[0]+30,tower[1]);assert.equal(made.near.visible,true)
console.log('PASS kugla',triangles,'triangles in',calls,'meshes, 6 cable feet clear of houses')

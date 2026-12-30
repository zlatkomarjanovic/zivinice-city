// Three normally recomputes every district, even those hidden by distance.
// Update visible branches only. Let the engine handle skeletons, custom object
// types, and all explicit full updates (including exports).
//
// Nearly everything in the town stands still. So the values a matrix was made from
// are kept, and an object is computed again only when they or its parent changed.
// stamp is a number that no other change ever had: a child remembers the stamp of its
// parent, which also covers branches that were hidden or hung elsewhere in between.
import {branches} from './engine/branches.js'
const WIDE=16
export function visibleTransforms(scene,T,cull=true){
 const native=T.Object3D.prototype.updateMatrixWorld
 const full=scene.updateMatrixWorld
 let pool=new Float64Array(WIDE*4096),used=0,count=1,walks=0,shifts=0
 // slot: place in the pool, stamp: last change, from: stamp of the parent it was made with.
 const enter=o=>{
  if((used+1)*WIDE>pool.length){const p=new Float64Array(pool.length*2);p.set(pool);pool=p}
  shifts++
  return o.zvPlace={slot:WIDE*used++,stamp:0,from:-1,auto:null,up:o.parent,check:walks+1+o.id%89}
 }
 function visit(o,from,all){
  if(!o.visible&&!all)return
  if(o.updateMatrixWorld!==native||o.isBone||o.isLight||o.isCamera){
   o.updateMatrixWorld(true)
   return
  }
  const r=o.zvPlace||enter(o),k=r.slot
  let moved=r.from!==from
  if(r.up!==o.parent){r.up=o.parent;shifts++}
  if(o.matrixAutoUpdate){
   const p=o.position,q=o.quaternion,s=o.scale
   if(r.auto!==true||pool[k]!==p.x||pool[k+1]!==p.y||pool[k+2]!==p.z||pool[k+3]!==q._x||pool[k+4]!==q._y||pool[k+5]!==q._z||pool[k+6]!==q._w||pool[k+7]!==s.x||pool[k+8]!==s.y||pool[k+9]!==s.z){
    pool[k]=p.x;pool[k+1]=p.y;pool[k+2]=p.z;pool[k+3]=q._x;pool[k+4]=q._y;pool[k+5]=q._z;pool[k+6]=q._w;pool[k+7]=s.x;pool[k+8]=s.y;pool[k+9]=s.z
    r.auto=moved=true;o.updateMatrix()
   }
  }else{
   const e=o.matrix.elements
   if(r.auto!==false)moved=true
   for(let i=0;i<16;i++)if(pool[k+i]!==e[i]){pool[k+i]=e[i];moved=true}
   r.auto=false
  }
  // Audit roots on different frames. A hidden branch catches up on its first visit.
  if(from===1&&walks>=r.check){r.check=walks+89;moved=true}
  if(moved){
   if(o.matrixWorldAutoUpdate){
    const w=o.matrixWorld.elements,a=w[0],b=w[5],c=w[10],d=w[12],e=w[13],f=w[14],g=w[8]
    o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
    // Another place, and not only computed again.
    if(a!==w[0]||b!==w[5]||c!==w[10]||d!==w[12]||e!==w[13]||f!==w[14]||g!==w[8])shifts++
   }
   r.from=from;r.stamp=++count
  }
  o.matrixWorldNeedsUpdate=false
  // The level of an LOD is chosen after this walk, so all of them have to be right.
  const kids=o.children,every=all||o.isLOD===true,stamp=r.stamp
  for(let i=0;i<kids.length;i++)visit(kids[i],stamp,every)
 }
 scene.updateMatrixWorld=function(force){
  if(force||this.parent)return full.call(this,force)
  if(this.matrixAutoUpdate)this.updateMatrix()
  if(this.matrixWorldAutoUpdate)this.matrixWorld.copy(this.matrix)
  this.matrixWorldNeedsUpdate=false
  walks++
  list.walk()
 }
 // Branches outside of the picture are not walked through at all (engine/branches.js).
 const list=branches(scene,T,{visit:o=>{const was=shifts;visit(o,1,false);return shifts!==was}})
 const before=scene.onBeforeRender
 scene.onBeforeRender=function(renderer,world,camera,...rest){const r=before.call(this,renderer,world,camera,...rest);if(cull)list.arm(camera);return r}
 return list
}

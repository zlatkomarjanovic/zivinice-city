// Source rows are immutable after a block is built. Keep derived transforms
// with their source, so unloading a block also frees its prepared rows.
const packedSphere=new T.Sphere()
function rowsFor(s,e){
 const memo=s.prepared||(s.prepared=new Map())
 let r=memo.get(e)
 if(r)return r
 const count=s.p.length/2,geo=e.part.geometry
 if(!geo.boundingSphere)geo.computeBoundingSphere()
 r={matrix:new Float32Array(16*count),rgb:new Float32Array(3*count),sphere:new Float64Array(4*count)}
 const color=e.role==='frame'?0:e.role==='room'?1:-1
 for(let j=0;j<count;j++){
  im.fromArray(s.m,j*16)
  pm.multiplyMatrices(im,e.part.matrix).toArray(r.matrix,j*16)
  col.setHex(color<0?0xffffff:s.c[j*2+color]).toArray(r.rgb,j*3)
  packedSphere.copy(geo.boundingSphere).applyMatrix4(im.fromArray(r.matrix,j*16))
  packedSphere.center.toArray(r.sphere,j*4)
  r.sphere[j*4+3]=packedSphere.radius
 }
 memo.set(e,r)
 return r
}
function writePool(e,list,count,cast){
 const m=e.mesh,old=e.rows
 let prefix=0
 if(old&&m.castShadow===cast){
  while(prefix<list.length&&old[prefix]===list[prefix])prefix++
  if(prefix===list.length&&prefix===old.length)return
 }
 e.rows=list
 grow(e,count)
 const mesh=e.mesh,mat=mesh.instanceMatrix,tint=mesh.instanceColor
 mesh.frustumCulled=true
 mesh.castShadow=cast
 mesh.visible=true
 mesh.count=count
 mesh.userData.checkInstances=true
 const bound=mesh.boundingSphere??=new T.Sphere()
 bound.makeEmpty()
 const compact=!cast&&count>=3
 let full=e.full
 if(compact){
  if(!full||full.cap<count)full={
   cap:mat.count,poses:new Float32Array(mat.array.length),tones:new Float32Array(tint.array.length),
   bounds:new Float32Array(mat.count*4),visibleRows:new Int32Array(mat.count)
  }
  full.count=count
  full.visibleRows.fill(-1,0,count)
  cutsDirty=true
 }else full=null
 e.full=full
 const poses=full?full.poses:mat.array,tones=full?full.tones:tint.array
 let last,r
 for(let i=0;i<count;i++){
  const s=list[i*2],j=list[i*2+1]
  if(last!==s){r=rowsFor(s,e);last=s}
  for(let k=0;k<16;k++)poses[i*16+k]=r.matrix[j*16+k]
  for(let k=0;k<3;k++)tones[i*3+k]=r.rgb[j*3+k]
  packedSphere.center.fromArray(r.sphere,j*4)
  packedSphere.radius=r.sphere[j*4+3]
  bound.union(packedSphere)
  if(full){
   packedSphere.center.toArray(full.bounds,i*4)
   full.bounds[i*4+3]=packedSphere.radius
  }
 }
 if(!full)for(const a of [mat,tint]){
  a.clearUpdateRanges()
  a.addUpdateRange(0,count*a.itemSize)
  a.needsUpdate=true
 }
}

// Houses share instance pools by kit part. Their combined sphere spans
// multiple streets. Keep whole shadow casters, but submit only visible
// non-casters to the camera. Keep the original sphere as a conservative bound.
const cutFrustum=new T.Frustum(),cutVP=new T.Matrix4(),cutBound=new T.Sphere()
const cutEye=new T.Vector3(),cutAim=new T.Vector3(),cutDir=new T.Vector3()
let cutsDirty=true,lastProjection=0,lastAspect=0
scene.userData.cullHouses=cam=>{
 cam.getWorldDirection(cutDir)
 // Leave a safety margin for camera roll, FOV changes and translation
 // between refreshes. Re-evaluate instantly after jumps and kit rebuilds.
 if(!cutsDirty&&cutEye.distanceToSquared(cam.position)<4&&cutAim.dot(cutDir)>.9994&&
  Math.abs(lastProjection-cam.fov)<1&&lastAspect===cam.aspect)return
 cutEye.copy(cam.position);cutAim.copy(cutDir)
 lastProjection=cam.fov;lastAspect=cam.aspect;cutsDirty=false
 cutFrustum.setFromProjectionMatrix(cutVP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 for(const pool of pools.values())for(const e of pool){
  const m=e.mesh,f=e.full
  if(!f)continue
  let n=0,changed=false
  for(let i=0;i<f.count;i++){
   cutBound.center.fromArray(f.bounds,i*4)
   cutBound.radius=f.bounds[i*4+3]+2.5+.082*cutEye.distanceTo(cutBound.center)
   if(!cutFrustum.intersectsSphere(cutBound))continue
   if(f.visibleRows[n]===i){n++;continue}
   f.visibleRows[n]=i
   changed=true
   for(let j=0;j<16;j++)m.instanceMatrix.array[n*16+j]=f.poses[i*16+j]
   for(let j=0;j<3;j++)m.instanceColor.array[n*3+j]=f.tones[i*3+j]
   n++
  }
  m.count=n;m.visible=n>0
  if(!changed)continue
  for(const attr of [m.instanceMatrix,m.instanceColor]){
   attr.clearUpdateRanges()
   if(n){attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true}
  }
 }
}

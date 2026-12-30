// ?engine=classic&near=300, private builds only. The town as the modules build it now,
// without the cooked tiles, drawn only around the visitor. For looking at a change before
// the next cook: the whole classic town needs 15 GB, a part of it as much as the tiles.
//   const tick=nearOnly({T,scene,radius});tick(cam)   once a frame, before the picture
export function nearOnly({T,scene,radius=300}){
 const ball=new T.Sphere(),at=new T.Vector3(1e9,0,0);let last=0
 return cam=>{
  const now=performance.now(),p=cam.position
  if(Math.hypot(p.x-at.x,p.z-at.z)<12&&now-last<1500)return
  last=now;at.copy(p)
  scene.traverse(o=>{
   if(!(o.isMesh||o.isLine||o.isPoints)||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||!o.geometry?.attributes?.position)return
   const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere()
   ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld)
   if(!(ball.radius<2500))return
   const far=Math.hypot(ball.center.x-p.x,ball.center.z-p.z)-ball.radius>radius,hidden=o.userData.nearMask!==undefined
   if(far&&!hidden){o.userData.nearMask=o.layers.mask;o.layers.mask=0}
   else if(!far&&hidden){o.layers.mask=o.userData.nearMask;delete o.userData.nearMask}
  })
 }
}

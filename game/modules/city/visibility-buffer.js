import * as T from 'three'

// A coarse maximum-depth buffer for the main view only. A single sky pixel
// keeps a tile open. Round the farthest surface away from the camera. Never
// stall rendering to wait for readback or use these results in shadow maps.
export function visibilityBuffer(renderer,source){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const material=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  uniforms:{depth:{value:source.depthTexture},nf:{value:new T.Vector2()}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   uniform highp sampler2D depth;
   uniform vec2 nf;
   void main(){
    ivec2 p=ivec2(gl_FragCoord.xy)*8,lim=textureSize(depth,0)-1;
    float v=0.;
    for(int j=0;j<8;j++)for(int i=0;i<8;i++)
     v=max(v,texelFetch(depth,min(p+ivec2(i,j),lim),0).r);
    float d=nf.x*nf.y/(nf.y-v*(nf.y-nf.x));
    gl_FragColor=vec4(ceil(20.*log2(1.+d))/255.,0.,0.,1.);
   }`
 })
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const q=new T.Mesh(new T.PlaneGeometry(2,2),material)
 q.frustumCulled=false;screen.add(q)
 const sphere=new T.Sphere()
 let front=null,back=null,busy=false,disabled=false,tick=0,attached=null
 // Reuse a single pixel pack buffer. Poll on the next animation frame,
 // never in a timer loop with SYNC_FLUSH_COMMANDS_BIT.
 const gl=renderer.getContext?.()
 let pbo=null,capacity=0,fence=null,pending=null
 const reset=()=>{
  pbo=fence=pending=front=back=null;capacity=0;busy=disabled=false
 }
 renderer.domElement?.addEventListener('webglcontextrestored',reset)
 function submit(b){
  if(!pbo)pbo=gl.createBuffer()
  if(!pbo)throw Error('Depth readback unavailable')
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo)
  try{
   if(capacity<b.data.byteLength){
    capacity=b.data.byteLength
    gl.bufferData(gl.PIXEL_PACK_BUFFER,capacity,gl.STREAM_READ)
   }
   gl.readPixels(0,0,b.w,b.h,gl.RGBA,gl.UNSIGNED_BYTE,0)
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(!fence)throw Error('Depth fence unavailable')
   pending=b
  }finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)}
 }
 function poll(cam){
  const b=pending
  const state=gl.clientWaitSync(fence,0,0)
  if(state===gl.TIMEOUT_EXPIRED)return
  gl.deleteSync(fence);fence=null;pending=null;busy=false
  if(state===gl.WAIT_FAILED){disabled=true;return}
  // A fast flight can outrun the result before it reaches the CPU.
  if(frame-b.frame>7||cam.position.distanceToSquared(b.position)>2.56)return
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo)
  try{
   gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,b.data)
   back=front;front=b
  }catch{disabled=true}finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)}
 }
 const make=()=>({matrix:new T.Matrix4(),position:new T.Vector3(),data:null})
 function capture(cam){
  if(disabled||busy||tick++%5!==0)return
  if(fast)return
  const w=Math.ceil(source.width/8),h=Math.ceil(source.height/8)
  if(!w||!h||w*h>180000)return
  const b=back||make()
  if(b.data?.length!==4*w*h)b.data=new Uint8Array(4*w*h)
  b.time=performance.now();b.frame=frame;b.rotation=cam.quaternion.clone();b.matrix.copy(cam.matrixWorldInverse);b.position.copy(cam.position)
  b.w=w;b.h=h;b.cx=source.width/16;b.cy=source.height/16
  b.fx=cam.projectionMatrix.elements[0]*b.cx;b.fy=cam.projectionMatrix.elements[5]*b.cy
  const prev=renderer.getRenderTarget()
  busy=true
  try{
   material.uniforms.nf.value.set(cam.near,cam.far)
   target.setSize(w,h)
   renderer.setRenderTarget(target);renderer.render(screen,eye)
   if(gl?.getBufferSubData)submit(b)
   else renderer.readRenderTargetPixelsAsync(target,0,0,w,h,b.data).then(()=>{
    back=front;front=b
   }).catch(()=>{disabled=true}).finally(()=>{busy=false})
  }catch{disabled=true;busy=false}finally{renderer.setRenderTarget(prev)}
 }
 // Use the last completed depth readback before packing parking instances.
 // Reject stale data after a camera cut or a slow readback.
 let frame=0
 function usable(camera){
  if(!front||disabled||frame-front.frame>7)return false
  // Time alone is a poor proxy for a camera cut when rAF is throttled.
  // Permit a late readback only from a stationary camera.
  return performance.now()-front.time<=240||
   (camera.position.distanceToSquared(front.position)<.0001&&
    camera.quaternion.angleTo(front.rotation)<.001)
 }
 function parked(point,camera){
  if(!usable(camera))return false
  const travel=camera.position.distanceTo(front.position)
  if(travel>1.6)return false
  sphere.center.copy(point);sphere.center.y+=.95;sphere.radius=3.45
  return covered(front,2+travel*front.fy/3)
 }
 const box=new T.Box3()
 const projection=new T.Matrix4(),frustum=new T.Frustum(),local=new T.Matrix4()
 function hidden(o,b,pad){
  if(!o.isMesh||o.isSkinnedMesh||o.renderOrder!==0)return false
  if(o.frustumCulled){
   const bounds=o.boundingSphere||o.geometry?.boundingSphere
   if(!bounds)return false
   sphere.copy(bounds).applyMatrix4(o.matrixWorld)
   if(covered(b,pad))return true
   // Long facades often have a sphere extending through the road.
   if(!o.isInstancedMesh&&!o.morphTargetInfluences&&
      (o.userData.facadeBounds||((o.geometry.index?.count??o.geometry.attributes.position?.count)>18000&&bounds.radius>8))){
    // Skip displaced vertex shaders, whose CPU bounds may not match.
    if(o.material?.isShaderMaterial&&!o.userData.facadeBounds)return false
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).expandByScalar(2.)
    if(!frustum.intersectsBox(box))return true
    local.multiplyMatrices(b.matrix,o.matrixWorld)
    box.copy(o.geometry.boundingBox).applyMatrix4(local).expandByScalar(1.)
    const d=-box.max.z,far=-box.min.z
    if(d>24){
     const x0=b.cx+b.fx*box.min.x/(box.min.x<0?d:far)-pad
     const x1=b.cx+b.fx*box.max.x/(box.max.x>0?d:far)+pad
     const y0=b.cy+b.fy*box.min.y/(box.min.y<0?d:far)-pad
     const y1=b.cy+b.fy*box.max.y/(box.max.y>0?d:far)+pad
     if(rect(b,Math.floor(x0),Math.ceil(x1),Math.floor(y0),Math.ceil(y1),d))return true
    }
   }
  }
  // A sidewalk row often wraps a corner. Test the parts separately if
  // the batch sphere crossed the edge of the view or a foreground wall.
  if(!o.isInstancedMesh||!o.userData.checkInstances||o.count>192)return false
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,local)
   sphere.copy(o.geometry.boundingSphere).applyMatrix4(local).applyMatrix4(o.matrixWorld)
   if(frustum.intersectsSphere(sphere)&&!covered(b,pad))return false
  }
  return true
 }
 function covered(b,pad){
  const {x,y,z}=sphere.center.applyMatrix4(b.matrix),r=sphere.radius+1.8,d=-z
  if(!(d-r>24)||!Number.isFinite(r))return false
  const u=b.cx+x*b.fx/d,v=b.cy+y*b.fy/d
  const rx=b.fx*r*(1+Math.abs(x)/d)/(d-r)+pad
  const ry=b.fy*r*(1+Math.abs(y)/d)/(d-r)+pad
  const x0=Math.floor(u-rx),x1=Math.ceil(u+rx),y0=Math.floor(v-ry),y1=Math.ceil(v+ry)
  return rect(b,x0,x1,y0,y1,d-r)
 }
 function rect(b,x0,x1,y0,y1,depth){
  if(x0<0||y0<0||x1>b.w||y1>b.h||x1<=x0||y1<=y0)return false
  const near=Math.floor(20*Math.log2(depth-2))
  for(let j=y0;j<y1;j++){
   let i=(j*b.w+x0)*4,end=i+4*(x1-x0)
   for(;i<end;i+=4)if(!b.data[i]||b.data[i]>=near)return false
  }
  return true
 }
 function filter(items,b,pad){
  let n=0,last=null,skip=false
  for(let i=0;i<items.length;i++){
   const item=items[i],o=item.object
   if(o!==last){last=o;skip=hidden(o,b,pad)}
   if(!skip)items[n++]=item
  }
  items.length=n
 }
 const prior=new T.Vector3()
 let fast=false
 function begin(world,cam){
  frame++
  fast=frame>1&&cam.position.distanceToSquared(prior)>2.56
  prior.copy(cam.position)
  if(pending)poll(cam)
  world.userData.parkedHidden=parked
  const list=renderer.renderLists?.get(world,0)
  if(!list||list===attached||!list.finish)return
  attached=list
  const finish=list.finish
  list.finish=function(){
   finish.call(this)
   const b=front
   if(!cam.isPerspectiveCamera||!usable(cam))return
   const travel=cam.position.distanceTo(b.position)
   if(travel>1.6)return
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const pad=2+travel*b.fy/3
   filter(list.opaque,b,pad);filter(list.transparent,b,pad)
  }
 }
 // For the preparation of the first frame (lens.js).
 return {begin,capture,pass:{scene:screen,camera:eye,object:q,target}}
}

// The real reflection of the town in still water near the viewer.
//
// The scene is drawn once more from below the water, cut off at its surface, into a
// small picture that covers only the part of the screen where the water is. One
// surface at a time: the nearest that is in view. The picture is older than the
// frame by up to eight frames when it costs more than its share; the water reads it
// with the matrix it was drawn with, so it does not slide.
//
// It is the same scene object with the same lights, so no program is made for it.
// Off in the compact profile and without float targets: the water then keeps the
// environment map and the screen space reflections it had before.
//
// ?mirror=0 turns it off, ?mirror=1..8 fixes the interval in frames.
import * as T from 'three'

export const mirrorUniforms={
 zvMirror:{value:null},zvMirrorAt:{value:new T.Matrix4()},
 // Height of the mirrored surface, and how much of the picture to use.
 zvMirrorIs:{value:new T.Vector2(-1e4,0)}
}
export const mirrorGLSL=`
 uniform sampler2D zvMirror;
 uniform highp mat4 zvMirrorAt;
 uniform highp vec2 zvMirrorIs;
 // rgb: what is seen along a ray that left the water at p. a: how much to trust it.
 vec4 zvMirrored(vec3 p,vec3 ray){
  float on=zvMirrorIs.y*(1.-smoothstep(.02,.05,abs(p.y-zvMirrorIs.x)));
  if(on<=0.)return vec4(0.);
  ray.y=max(ray.y,.02);
  vec4 c=zvMirrorAt*vec4(p+normalize(ray)*15.,1.);
  if(c.w<=0.)return vec4(0.);
  vec2 uv=c.xy/c.w,e=min(uv,1.-uv);
  on*=smoothstep(-.03,.012,min(e.x,e.y));
  uv=clamp(uv,.002,.998);
  // One soft step hides the smaller size of the picture.
  vec2 d=.6/vec2(textureSize(zvMirror,0));
  vec3 s=textureLod(zvMirror,uv+vec2(d.x,d.y),0.).rgb+textureLod(zvMirror,uv+vec2(-d.x,d.y),0.).rgb
   +textureLod(zvMirror,uv+vec2(d.x,-d.y),0.).rgb+textureLod(zvMirror,uv-vec2(d.x,d.y),0.).rgb;
  return vec4(min(s*.25,vec3(7.)),on);
 }
`
// To stand before <opaque_fragment>: puts the mirrored town in the place of the
// environment map. zvMirrorShare is left for the caller.
export const mirrorApply=(extra='1.')=>`
   float zvMirrorShare=0.;
   {
    vec3 at=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
    vec3 n=inverseTransformDirection(normal,viewMatrix),i=normalize(at-cameraPosition);
    vec4 seen=zvMirrored(at,reflect(i,n));
    zvMirrorShare=seen.a*(${extra});
    float fres=.0204+.9796*pow(1.-clamp(dot(-i,n),0.,1.),5.);
    outgoingLight+=zvMirrorShare*(fres*seen.rgb-reflectedLight.indirectSpecular);
   }
`
export function withMirror(shader){
 Object.assign(shader.uniforms,mirrorUniforms)
 return mirrorGLSL
}

// mesh: the water. level: its height in the mesh, points: its outline there, [x,z].
export function registerWater(scene,mesh,level,points){
 (scene.userData.waterPlanes??=[]).push({mesh,level,points})
}

const near=new T.Vector3(),corner=new T.Vector4()
// Where the outline falls on the picture of a camera: [x0,y0,x1,y1] in -1 to 1, null
// when it is outside. A corner behind the camera opens the whole picture.
export function outlineOnScreen(matrix,corners,margin=.1){
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,behind=0
 for(const p of corners){
  corner.set(p.x,p.y,p.z,1).applyMatrix4(matrix)
  if(corner.w<.05){behind++;continue}
  const x=corner.x/corner.w,y=corner.y/corner.w
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 if(behind===corners.length)return null
 if(behind){x0=-1;x1=1;y0=Math.min(y0,-1);y1=Math.max(y1,-1)}
 if(x1<=-1||x0>=1||y1<=-1||y0>=1)return null
 const mx=margin,my=margin
 return [Math.max(-1,x0-mx),Math.max(-1,y0-my),Math.min(1,x1+mx),Math.min(1,y1+my)]
}
// The camera below the water. rect: the part of its picture to draw.
export function mirrorCamera(out,cam,height,rect){
 const m=cam.matrixWorld.elements
 // Mirror the camera in the plane, then turn its x axis back: a rotation again.
 out.matrixWorld.set(
  -m[0],m[4],m[8],m[12],
  m[1],-m[5],-m[9],2*height-m[13],
  -m[2],m[6],m[10],m[14],
  0,0,0,1)
 out.matrixWorldInverse.copy(out.matrixWorld).invert()
 out.position.setFromMatrixPosition(out.matrixWorld)
 out.near=cam.near;out.far=cam.far;out.fov=cam.fov;out.aspect=cam.aspect
 out.projectionMatrix.copy(cam.projectionMatrix)
 const p=out.projectionMatrix.elements
 // The history filter leaves no jitter here; drop any shift that is left.
 p[8]=p[9]=0
 if(rect){
  const sx=2/(rect[2]-rect[0]),sy=2/(rect[3]-rect[1]),ox=-(rect[2]+rect[0])/(rect[2]-rect[0]),oy=-(rect[3]+rect[1])/(rect[3]-rect[1])
  p[0]*=sx;p[5]*=sy;p[8]=-ox;p[9]=-oy
 }
 // The near plane becomes the surface of the water (Lengyel's oblique frustum).
 const n=near.set(0,1,0).transformDirection(out.matrixWorldInverse),e=out.matrixWorldInverse.elements
 const d=-(n.x*(e[4]*height+e[12])+n.y*(e[5]*height+e[13])+n.z*(e[6]*height+e[14]))
 const qx=(Math.sign(n.x)+p[8])/p[0],qy=(Math.sign(n.y)+p[9])/p[5],qw=(1+p[10])/p[14]
 const k=2/(n.x*qx+n.y*qy-n.z+d*qw)
 p[2]=n.x*k;p[6]=n.y*k;p[10]=n.z*k+1-.0004;p[14]=d*k
 out.projectionMatrixInverse.copy(out.projectionMatrix).invert()
 return out
}
// Frames between two pictures, for a cost and a budget in milliseconds per frame.
export const intervalFor=(cost,budget)=>Math.min(8,Math.max(1,Math.ceil(cost/budget-.05)))

// What a mirror of this size does not need: blades of grass and things that would be
// a few pixels high. A group goes as a whole when nothing in it is left, which spares
// the walk through it. Lights stay, the programs depend on their number.
const ball=new T.Sphere()
export function unseen(world,centre,least=.015){
 const out=[]
 const walk=o=>{ // true when all of o may go
  if(!o.visible)return true
  if(o.isLight||o.isLOD||o.isSkinnedMesh||o.userData.town)return false
  let all=true
  const mine=o.isMesh||o.isLine||o.isPoints||o.isSprite
  if(mine){
   if(o.name==='Vlati')all=true
   else if(!o.isMesh||o.isBatchedMesh||o.frustumCulled===false||o.isInstancedMesh&&!o.boundingSphere)all=false
   else{
    if(!o.isInstancedMesh&&!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
    ball.copy(o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere).applyMatrix4(o.matrixWorld)
    all=ball.radius<least*ball.center.distanceTo(centre)
   }
  }
  const from=out.length
  for(const c of o.children)if(!walk(c))all=false
  if(all){out.length=from;out.push(o)}
  // A mesh that may go but has a child that may not stays: hiding it hides both.
  return all
 }
 for(const c of world.children)walk(c)
 return out
}

export function waterMirror(renderer,{reduced=false,width=640,height=360,budget=2.1,reach=34}={}){
 const query=new URLSearchParams(globalThis.location?.search||''),want=query.get('mirror')
 const status={on:false,interval:1,cpu:0,gpu:0,average:0,drawn:0,frames:0,name:'',calls:0,triangles:0}
 if(reduced||want==='0'||query.get('gpu')==='compact'||!renderer.extensions.has('EXT_color_buffer_float'))return {draw(){},status}
 const fixed=Number(want)>0?Math.min(8,Number(want)):0
 let target=null,current=null,age=1e9,lost=false,spare=[],listed=-1e9
 const middle=new T.Vector3()
 const view=new T.PerspectiveCamera(),clip=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
 view.matrixAutoUpdate=view.matrixWorldAutoUpdate=false;view.userData.zvMirror=true
 const eye=new T.Vector3(),plain=new WeakMap(),nothing=()=>{},corners=[]
 mirrorUniforms.zvMirror.value??=new T.Texture()
 const blank=mirrorUniforms.zvMirror.value
 renderer.domElement?.addEventListener('webglcontextrestored',()=>{timer=undefined;pending=null;age=1e9;lost=true})
 // Time on the graphics card, asked now and then and read when it is there.
 let timer,pending=null,ask=0
 function measureStart(gl){
  if(timer===undefined)timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  if(!timer)return false
  if(pending){
   if(gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
    if(!gl.getParameter(timer.GPU_DISJOINT_EXT)){const ms=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6;if(ms<60)status.gpu+=(ms-status.gpu)*(status.gpu?.25:1)}
    gl.deleteQuery(pending);pending=null
   }
   return false
  }
  if(ask++%6||gl.getQuery(timer.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return false
  pending=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,pending);return true
 }
 // The nearest surface that the viewer looks onto from above.
 function choose(world,cam){
  let best=null,least=1e9
  eye.setFromMatrixPosition(cam.matrixWorld)
  clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  for(const w of world.userData.waterPlanes||[]){
   const m=w.mesh;let shown=true
   for(let o=m;o;o=o.parent)if(!o.visible){shown=false;break}
   if(!shown)continue
   w.corners??=w.points.map(([x,z])=>new T.Vector3(x,w.level,z).applyMatrix4(m.matrixWorld))
   const y=w.corners[0].y;if(eye.y<y+.12)continue
   let d=1e9;for(const c of w.corners)d=Math.min(d,Math.hypot(c.x-eye.x,c.z-eye.z))
   // A little play at the limit, or the look would flicker there.
   if(d>reach+(w===current?3:0)||d>=least)continue
   const rect=outlineOnScreen(clip,w.corners);if(!rect)continue
   least=d;best=w;w.rect=rect
  }
  return best
 }
 function picture(world,cam,w){
  const level=w.corners[0].y,gl=renderer.getContext()
  mirrorCamera(view,cam,level,null)
  clip.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  // The cut plane changes depth only, so the outline can be asked again here.
  const rect=outlineOnScreen(clip,w.corners,.14);if(!rect)return false
  mirrorCamera(view,cam,level,rect);view.layers.mask=cam.layers.mask
  if(!target){target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:0});target.texture.name='Water mirror'}
  const town=world.userData.town,profile=town?.profile,hide=profile?.hide,small=profile?.small
  const list=renderer.renderLists?.get(world,0),finish=list?.finish,mine=list&&plain.get(list)
  const before=world.onBeforeRender,auto=world.matrixWorldAutoUpdate,rt=renderer.getRenderTarget(),clear=renderer.autoClear
  const hidden=[];for(const p of world.userData.waterPlanes)if(p.mesh.visible){p.mesh.visible=false;hidden.push(p.mesh)}
  const start=performance.now()
  // The list follows the streamed town and passing things every few seconds.
  if(status.frames-listed>300){listed=status.frames;middle.set(0,0,0);for(const c of w.corners)middle.addScaledVector(c,1/w.corners.length);spare=unseen(world,middle);status.left=spare.length}
  for(const o of spare)if(o.visible){o.visible=false;hidden.push(o)}
  const timing=measureStart(gl)
  try{
   world.matrixWorldAutoUpdate=false;world.onBeforeRender=nothing
   if(profile){profile.hide=0;profile.small=12} // small parts only right at the water
   if(mine)list.finish=mine
   renderer.autoClear=true;renderer.setRenderTarget(target);renderer.render(world,view)
   status.calls=renderer.info.render.calls;status.triangles=renderer.info.render.triangles
  }finally{
   if(timing)gl.endQuery(timer.TIME_ELAPSED_EXT)
   renderer.setRenderTarget(rt);renderer.autoClear=clear
   if(mine)list.finish=finish
   if(profile){profile.hide=hide;profile.small=small}
   world.onBeforeRender=before;world.matrixWorldAutoUpdate=auto
   for(const m of hidden)m.visible=true
  }
  const ms=performance.now()-start;status.cpu+=(Math.min(ms,40)-status.cpu)*(status.cpu?.12:1)
  mirrorUniforms.zvMirror.value=target.texture
  // Without the oblique plane the matrix is the same in x, y and w.
  mirrorUniforms.zvMirrorAt.value.multiplyMatrices(bias,clip.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
  mirrorUniforms.zvMirrorIs.value.x=level
  status.drawn++;return true
 }
 function draw(world,cam,{inside=0}={}){
  // The visibility filter of the main view wraps this once. Remember the plain one.
  const list=renderer.renderLists?.get(world,0)
  if(list&&!plain.has(list))plain.set(list,list.finish)
  const is=mirrorUniforms.zvMirrorIs.value,planes=world.userData.waterPlanes
  if(!planes?.length)return
  if(renderer.getContext().isContextLost())return
  if(lost){lost=false;is.y=0}
  const w=inside>.5||!cam.isPerspectiveCamera?null:choose(world,cam)
  status.frames++;status.on=!!w
  if(!w){is.y=0;current=null;spare=[];age=1e9;status.average*=.97;return}
  if(w!==current){current=w;age=1e9;listed=-1e9;status.name=w.mesh.name}
  status.interval=fixed||intervalFor(status.cpu+status.gpu,budget)
  let made=0
  if(++age>=status.interval){
   try{if(picture(world,cam,w)){age=0;made=1;is.y=1}else is.y=0}catch(e){is.y=0;current=null;planes.length=0;mirrorUniforms.zvMirror.value=blank;console.error('[water mirror]',e)}
  }
  status.average+=((made?status.cpu+status.gpu:0)-status.average)*.04
 }
 return {draw,status}
}

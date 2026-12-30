// The history cut uses the same four world-space rectangles and the same
// rise above terrain in both passes. Keep the normal depth shaders intact:
// the clipped variants are created only on first entering the past.
import {periodPars,periodClip} from './surface-glsl.js'

const vertexPars=`
uniform highp sampler2D zsLand;
uniform vec4 zsLandMap;
varying vec4 zsPlace;
`
const vertexMain=`
{
 vec4 site=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  site=instanceMatrix*site;
 #endif
 zsPlace=vec4((modelMatrix*site).xyz,30.);
 if(zsLandMap.w>0.)zsPlace.w=zsPlace.y-textureLod(zsLand,zsPlace.xz*zsLandMap.x+zsLandMap.y,0.).r*zsLandMap.z;
}
`
const fragmentPars=`
varying vec4 zsPlace;
#define zsRise zsPlace.w
`+periodPars+'\n'
function after(source,chunk,code){
 const key='#include <'+chunk+'>'
 if(!source.includes(key))throw Error('History shadow: missing '+key)
 return source.replace(key,()=>key+'\n'+code+'\n')
}
export function periodDepth(variant,u){
 const base=variant.onBeforeCompile,key=variant.customProgramCacheKey()
 variant.name+=' history'
 variant.customProgramCacheKey=()=>key+' period-depth-v1'
 variant.onBeforeCompile=function(s,r){
  base.call(this,s,r)
  // The cutout material still performs its atlas alpha test separately.
  for(const k of ['zsLand','zsLandMap','zsPeriod','zsDatum','zsMore','zsYaw','zsNear','zsAngles'])s.uniforms[k]=u[k]
  s.vertexShader=after(after(s.vertexShader,'common',vertexPars),'project_vertex',vertexMain)
  s.fragmentShader=after(after(s.fragmentShader,'common',fragmentPars),'clipping_planes_fragment',periodClip)
 }
 return variant
}
export function periodShadows(scene,renderer,u,made,copy){
 const slots=[]
 let active=false,old=null
 function track(mesh){slots.push({mesh,normal:mesh.customDepthMaterial,cut:null})}
 function cut(slot){
  if(!slot.cut){
   slot.cut=periodDepth(copy(slot.normal),u)
   made.push(slot.cut)
  }
  return slot.cut
 }
 function prepare(){
  return slots.map(slot=>Object.create(slot.mesh,{material:{value:cut(slot)}}))
 }
 function sync(){
  const mask=u?.zsPeriod?.value,near=u?.zsNear?.value,angles=u?.zsAngles?.value,show=mask?.z>0||near?.[0].z>0
  if(!active&&!show)return
  if(show){
   const more=u.zsMore.value,yaw=u.zsYaw.value,datum=u.zsDatum.value
   if(active&&old.mask.equals(mask)&&old.yaw.equals(yaw)&&old.datum===datum&&old.angles.equals(angles)&&near.every((r,i)=>old.near[i].equals(r))&&
      old.more[0].equals(more[0])&&old.more[1].equals(more[1])&&old.more[2].equals(more[2]))return
   old={angles:angles.clone(),near:near.map(q=>q.clone()),mask:mask.clone(),more:more.map(q=>q.clone()),yaw:yaw.clone(),datum}
  }
  if(show!==active)for(const slot of slots){
   slot.mesh.customDepthMaterial=show?cut(slot):slot.normal
  }
  active=show
  scene.userData.zvPeriodShadow=(scene.userData.zvPeriodShadow||0)+1
  if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true
 }
 return {track,sync,prepare}
}

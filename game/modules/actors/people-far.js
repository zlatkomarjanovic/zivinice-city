import * as T from 'three'
import {castTransform} from './court-walk.js'
import {baggage} from './people-bags.js'
import {streetFill} from './player.js'
import {ROWS} from './people-stock.js'
import {CORNERS,dyes,posedMaterial,standing,striding,advance,strideRow,restRow,swap,heightOf,breadthOf} from './people-pose.js'

// Everybody who is not one of the few skinned walkers. Three draw calls for the
// whole town, whoever is in it: 2500 triangles in the middle distance, 700
// behind that and a picture of the same person, in step, beyond FAR metres.
// Corners, clothes and pose are read from the arrays of people-stock.js.
const MIDDLE=25,FAR=78,BAGS=70

// One dirty span per buffer. If a frame was skipped before upload,
// merge pending changes. Three clears updateRanges on GPU transfer.
function track(attribute){
 return {attribute,first:Infinity,last:0}
}
function mark(stream,i){
 if(i<stream.first)stream.first=i
 stream.last=i+stream.attribute.itemSize
}
function flush(stream){
 if(!stream.last)return
 const q=stream.attribute
 let first=stream.first,last=stream.last
 for(const range of q.updateRanges){
  first=Math.min(first,range.start)
  last=Math.max(last,range.start+range.count)
 }
 q.clearUpdateRanges()
 q.addUpdateRange(first,last-first)
 q.needsUpdate=true
 stream.first=Infinity;stream.last=0
}
function put4(stream,i,x,y,z,w){
 const a=stream.attribute.array
 if(a[i]===x&&a[i+1]===y&&a[i+2]===z&&a[i+3]===w)return
 a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=w
 mark(stream,i)
}
export function farPeople(scene,stock,energy,cast,capacity={middle:48,far:150,picture:220}){
 const webBudget=scene.userData.webBudget,middle=(webBudget?13:MIDDLE)**2,pictured=(webBudget?58:FAR)**2,group=new T.Group();group.name='Pješaci izdaleka'
 const at={poses:stock.poses.texture,flesh:stock.flesh,skins:stock.skins}
 function crowd(tier,rows,first,n,name){
  const g=new T.BufferGeometry(),corners=tier?first.count*3:0
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(corners*3),3))
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(corners*3),3,true))
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.25);g.boundingBox=new T.Box3(new T.Vector3(-.8,0,-.8),new T.Vector3(.8,2,.8))
  const material=posedMaterial(new T.MeshStandardMaterial({roughness:.86,metalness:0,envMapIntensity:.5,side:T.DoubleSide}),{...at,row:first.row})
  if(energy)streetFill(material,energy)
  const mesh=instanced(g,material,n,name)
  // The pose lives in the vertex shader, so the shadow maps need it as well.
  mesh.castShadow=true;mesh.userData.movingCaster=true
  mesh.customDepthMaterial=posedMaterial(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),{...at,row:first.row})
  return mesh
 }
 function instanced(g,material,n,name,card=false){
  const pose=new T.InstancedBufferAttribute(card?new Uint16Array(n*4):new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
  const look=card?null:new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('aPose',pose)
  if(look)g.setAttribute('aLook',look)
  const mesh=new T.InstancedMesh(g,material,n)
  mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
  mesh.userData.pose=pose;mesh.userData.look=look
  mesh.userData.moves=track(mesh.instanceMatrix)
  mesh.userData.frames=track(pose)
  mesh.userData.clothes=look&&track(look)
  group.add(mesh)
  return mesh
 }
 const near=crowd(1,ROWS[0],{row:0,count:ROWS[0]*CORNERS/3|0},capacity.middle,'Pješaci u sredini')
 const far=crowd(1,ROWS[1],{row:ROWS[0],count:ROWS[1]*CORNERS/3|0},capacity.far,'Pješaci izdaleka')
 const picture=pictures(capacity.picture)
 // Upright cards of 1 by 2 metres, turned to the camera, lit like a standing body.
 function pictures(n){
  const g=new T.PlaneGeometry(1,2).translate(0,1,0)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.25)
  const m=new T.MeshStandardMaterial({roughness:.9,metalness:0,envMapIntensity:.5})
  const key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'/personcard'
  m.onBeforeCompile=s=>{
   s.uniforms.skins={value:stock.skins}
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aPose;varying vec3 cardAt;').replace('#include <begin_vertex>',`#include <begin_vertex>
    cardAt=vec3((aPose.x+position.x+.5)/16.,(8.+aPose.y*2.+(2.-position.y))/16.,aPose.z);`)
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform highp sampler2DArray skins;varying vec3 cardAt;').replace('#include <color_fragment>',`#include <color_fragment>
    vec4 card=texture(skins,vec3(cardAt.xy,floor(cardAt.z+.5)));
    if(card.a<.4)discard;
    diffuseColor.rgb*=card.rgb;`)
  }
  if(energy)streetFill(m,energy)
  const mesh=instanced(g,m,n,'Pješaci u daljini',true)
  mesh.userData.movingCaster=true;mesh.castShadow=false
  return mesh
 }
 scene.add(group)
 const dummy=new T.Object3D(),meshes=[near,far,picture],eye=new T.Vector3()
 function begin(camera){
  near.count=far.count=picture.count=0
  near.geometry.drawRange.count=far.geometry.drawRange.count=0
  bags.begin()
  if(camera)eye.copy(camera)
 }
 // Upright walkers need only eight variable matrix entries. Compare at
 // Float32 precision so unchanged positions do not request a GPU upload.
 const f=Math.fround
 function place(stream,i,x,y,z,s,w,turn){
  const M=stream.attribute.array,sn=Math.sin(turn)*s,cs=Math.cos(turn)*s
  const xx=f(cs*w),xz=f(-sn*w),zx=f(sn),zz=f(cs)
  x=f(x);y=f(y);z=f(z);s=f(s)
  if(M[i]!==xx||M[i+2]!==xz||M[i+5]!==s||M[i+8]!==zx||M[i+10]!==zz||
     M[i+12]!==x||M[i+13]!==y||M[i+14]!==z){
   M[i]=xx;M[i+2]=xz;M[i+5]=s;M[i+8]=zx;M[i+10]=zz
   M[i+12]=x;M[i+13]=y;M[i+14]=z
   mark(stream,i)
  }
 }
 // Rows and blend of a person: the main row, a second one and its share.
 function choose(a,lib,s,t,out){
  const {clips}=lib,share=a.gait??(a.pace>.25?1:0)
  const step=swap(a,'stepClip',advance(a,lib,s,t),t),still=swap(a,'restClip',standing(a,t),t)
  if(share>=.996){
   out[0]=strideRow(a,clips,step.now);out[2]=1-step.share
   out[1]=out[2]>.004?strideRow(a,clips,step.was):0
  }else if(share<=.004){
   out[0]=restRow(a,clips,still.now,t);out[2]=1-still.share
   out[1]=out[2]>.004?restRow(a,clips,still.was,t):0
  }else{
   // Both shader slots are needed to start or stop. Enter from the
   // dominant pose when a speed or idle change is still blending.
   out[0]=strideRow(a,clips,step.share<.5?step.was:step.now)
   out[1]=restRow(a,clips,still.share<.5?still.was:still.now,t)
   out[2]=1-share
  }
  // Avoid shrinking the body when the shader skips a negligible second row.
  if(out[2]<=.004)out[2]=0
  else if(out[2]>=.996){out[0]=out[1];out[2]=0}
  return out
 }
 const row=[0,0,0],bags=baggage(scene,stock)
 function add(a,t,distance=Infinity){
  const p=cast.bodyOf(a)
  if(!p)return false
  if(p.state!==2){stock.wish(p,distance);return false}
  const s=heightOf(a),card=distance>pictured
  let m=card?picture:distance<middle?near:far
  if(m===near&&m.count>=m.instanceMatrix.count)m=far
  if(m.count>=m.instanceMatrix.count)return false
  const i=m.count++,data=m.userData
  let y=a.y+.008
  if(a.known==='seated'){castTransform(dummy,a,p,s);y=dummy.position.y}
  if(card){
   // The card turns to the camera, the picture shows the side of the body seen from there.
   const away=Math.atan2(eye.x-a.x,eye.z-a.z)
   // Keep phase for a return to 3D. Cards use no idle reels or joint rows.
   swap(a,'stepClip',advance(a,p.lib,s,t),t)
   const side=((Math.round((Math.PI-a.turn-away)/(Math.PI/4))%8)+8)%8
   // Pose 1..6 samples the walk at k/6. Both rows may be walks
   // during acceleration, so the second row weight is not an idle flag.
   const moving=(a.gait??(a.pace>.25?1:0))>.5
   const pose=a.activity==='sit'?7:moving?1+Math.round((a.steps-Math.floor(a.steps))*6)%6:0
   const cell=side*8+pose
   place(data.moves,i*16,a.x,y,a.z,s,1,away)
   put4(data.frames,4*i,cell&15,cell>>4,p.layer,0)
   return true
  }
  // Slimmer and broader people from the same body. Never along the stride.
  place(data.moves,i*16,a.x,y,a.z,s,breadthOf(a),Math.PI-a.turn)
  // Cap each batch at its longest triangle list, skipping zero padding.
  const g=m.geometry,n=p.triangles?.[m===near?1:2]
  g.drawRange.count=Math.max(g.drawRange.count,n>0?n*3:g.attributes.position.count)
  choose(a,p.lib,s,t,row)
  const look=dyes(a,p)
  put4(data.frames,i*4,f(row[0]),f(row[1]),f(row[2]),p.lib.layer)
  put4(data.clothes,i*4,p.layer,look[0],look[1],look[2])
  if(distance<BAGS*BAGS)bags.posed(a,dummy.matrix.fromArray(m.instanceMatrix.array,i*16),p.lib,row[0],row[1],row[2])
  return true
 }
 // The shaders are ready before the first frame, see fleet.js.
 let warm=2
 function end(){
  bags.end()
  for(const m of meshes){
   m.visible=m.count>0||warm>0
   if(!m.count)continue
   const data=m.userData
   flush(data.moves);flush(data.frames)
   if(data.clothes)flush(data.clothes)
  }
  if(warm)warm--
 }
 return {group,begin,add,end,choose,bags,near,far,picture,count:()=>meshes.reduce((n,m)=>n+m.count,0)}
}
export {striding}

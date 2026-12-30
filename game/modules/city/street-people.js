import * as T from 'three'
import {castTransform} from './court-walk.js'
import {expression} from './expression.js'
import {streetFill} from './player.js'
import {skinLight} from './skin.js'
import {farPeople} from './people-far.js'
import {townCast} from './people-cast.js'
import {peopleStock,parsePeople} from './people-stock.js'
import {readStreet} from './body-rig.js'
import {dyes,dyeSkinned,standing,advance,swap,heightOf,breadthOf,JOINTS} from './people-pose.js'

// The walkers next to the camera: one skinned mesh each, 8000 triangles, with
// colours of 2048 x 1024, normals, moving jaw, eyelids and head. Bodies come from
// people-stock.js on demand, everybody else is drawn by people-far.js.
// Position, direction and speed come from the footpath simulation. Two layers
// are blended per person by pace: a way of walking and a way of standing or
// sitting. Each of them changes over half a second.
export function streetPeople(scene,figures,data,energy,capacity=9,{renderer=null,load}={}){
 const doc=parsePeople(data),small=!!scene.userData.webBudget
 function skin(map,normalMap){
  const m=new T.MeshStandardMaterial({map,normalMap,roughness:.82,metalness:0,side:T.DoubleSide,envMapIntensity:.55,normalScale:new T.Vector2(.9,-.9)})
  skinLight(m,'garment')
  if(energy)streetFill(m,energy)
  // Whoever moves shakes the snow off, see daylight.js.
  m.userData.weather={value:4};m.name='street person'
  return dyeSkinned(m)
 }
 const stock=peopleStock(doc,{renderer,...load&&{load},small:small||!!scene.userData.smallPictures,limit:small?44:96,material:skin})
 const cast=townCast(stock,scene),pool=[],owners=new Map(),near=[]
 let far=null
 try{far=farPeople(scene,stock,energy,cast)}catch(e){console.error('[people] far crowd',e)}
 const group=new T.Scene()
 group.overrideMaterial=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 scene.userData.walkerCasters=group
 group.name='Pješaci izbliza';scene.add(group)
 let frame=0
 // One small body prepares the skinned shader before anybody has arrived.
 const seed=new T.BufferGeometry()
 for(const [n,s] of [['position',3],['normal',3],['uv',2],['garment',2],['skinIndex',4],['skinWeight',4]])seed.setAttribute(n,new T.BufferAttribute(n==='skinIndex'?new Uint8Array(12):new Float32Array(3*s),s))
 const dot=(...c)=>{const t=new T.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t}
 const seedColour=dot(128,128,128,255);seedColour.colorSpace=T.SRGBColorSpace
 const seedMaterial=skin(seedColour,dot(128,128,255,255))
 function slot(){
  const mesh=new T.SkinnedMesh(seed,seedMaterial)
  const skeleton=new T.Skeleton(Array.from({length:JOINTS},()=>new T.Bone()))
  skeleton.computeBoneTexture()
  for(let i=0;i<JOINTS;i++)skeleton.boneMatrices[16*i+15]=1
  skeleton.update=()=>{}
  mesh.bindMode=T.DetachedBindMode
  mesh.bind(skeleton,new T.Matrix4())
  mesh.receiveShadow=true;mesh.frustumCulled=false
  mesh.name='Pješak';group.add(mesh)
  const item={mesh,skeleton,actor:null}
  pool.push(item)
  return item
 }
 function draw(item,a,t,dt,x,z){
  const {skeleton}=item,lib=item.spec.lib
  const d=Math.hypot(a.x-item.x,a.z-item.z)
  item.x=a.x;item.z=a.z
  if(a.distanceWalked===undefined||a.ownWay!==undefined){
   a.ownWay=(a.ownWay||0)+(d<.75?d:0)
   a.distanceWalked=a.ownWay
  }
  // If the instanced body was visible moments ago, carry its gait into the
  // detailed body before handing over to its individual style and cadence.
  if(item.fresh)item.handoff=!!a.stepClip&&a.stepTime<=t&&t-a.stepTime<.18&&!a.act
  const way=advance(a,lib,item.scale,t)
  swap(a,'stepClip',way,t)
  swap(a,'restClip',standing(a,t),t)
  // The full pose writes the whole palette. Layer a dodge over it last.
  expression(item,a,t,dt,x,z)
  a.act?.paint(skeleton.boneMatrices,lib.bind)
  skeleton.boneTexture.needsUpdate=true
 }
 // The picture somebody shows right now, for a movement that starts from it.
 function poseOf(a,out){
  const q=owners.get(a.id);if(!q||q.fresh||q.actor!==a)return false
  readStreet(q.skeleton.boneMatrices,q.spec.lib.bind,out);return true
 }
 function place(item,a){
  const mesh=item.mesh
  mesh.visible=true
  castTransform(mesh,a,item.spec,item.scale)
  mesh.scale.x*=breadthOf(a)
  mesh.rotation.z=0
 }
 function update(people,x,z,t,dt,air,altitude=Infinity){
  frame++
  near.length=0
  for(const a of people){
   const dist=(a.x-x)**2+(a.z-z)**2
   if(a.hidden||(air?dist+altitude*altitude>15**2:dist>(a.act?90:36)**2))continue
   const previous=owners.has(a.id)
   if(!previous&&!a.act&&dist>31**2)continue
   const spec=cast.bodyOf(a)
   // Until the detailed body is here the middle tier keeps drawing.
   stock.wish(spec,dist,true)
   if(spec.near?.state!==2){a.detailScore=dist;continue}
   a.detailScore=dist*(a.act?.2:1)*(previous ? .68:1)*(a.known==='flowers'?.65:a.atCafe?.64:a.atCourt?.76:1)
   near.push(a)
  }
  // Nobody near at the start: one empty body prepares the skinned shader.
  if(frame<3&&!near.length){
   const q=pool[0]||slot()
   q.mesh.visible=true;q.mesh.scale.setScalar(0)
  }else if(frame===3)for(const q of pool)if(!q.actor)q.mesh.visible=false
  group.visible=near.length>0||frame<3
  near.sort((a,b)=>a.detailScore-b.detailScore)
  near.length=Math.min(capacity,near.length)
  for(const [id,q] of owners)if(!near.some(a=>a.id===id&&cast.bodyOf(a)===q.spec)){
   q.mesh.visible=false;q.mesh.geometry=seed;q.mesh.material=seedMaterial;q.actor=null;owners.delete(id)
  }
  for(const a of near){
   let q=owners.get(a.id)
   const spec=cast.bodyOf(a)
   // Fresh clothes whose near files are not here yet: this body comes in a later frame.
   if(spec.near?.state!==2||q&&q.spec!==spec)continue
   stock.touch(spec)
   if(!q){
    q=pool.find(p=>p.actor===null)||slot()
    q.gaze=q.talk=q.hear=0
    q.actor=a;q.spec=spec;q.x=a.x;q.z=a.z
    q.mesh.geometry=spec.near.geometry;q.mesh.material=spec.near.material
    q.scale=heightOf(a)
    q.mesh.scale.setScalar(q.scale)
    q.skip=a.id%3
    q.fresh=true
    owners.set(a.id,q)
   }
   // The clothes of this person, behind the last bone of the palette.
   q.skeleton.boneMatrices.set(dyes(a,spec),JOINTS*16)
   const dist=Math.sqrt((a.x-x)**2+(a.z-z)**2)
   // Moving a skinned body every frame while only updating its feet every
   // third frame makes planted shoes skate. Keep motion and speech at full
   // rate through the near tier. Throttle distant idle rigs first.
   const moving=(a.gait??a.pace??0)>.015||q.near?.w>.015||a.x!==q.x||a.z!==q.z
   const full=dist<13||a.speaking||a.listening||a.act||moving&&(dist<(small?21:26)||a.going>2.1||dt>=1/40)
   const every=full?1:moving||dist<19?2:3
   if(q.fresh||(frame+q.skip)%every===0){
    const elapsed=q.fresh?dt:Math.min(.15,Math.max(dt,t-q.lastTime))
    draw(q,a,t,elapsed,x,z);q.lastTime=t;q.fresh=false
   }
   place(q,a)
   if(far){q.mesh.updateMatrix();far.bags.boned(a,q.mesh.matrix,q.skeleton.boneMatrices,spec.lib)}
  }
 }
 const used=p=>{for(const q of owners.values())if(q.spec===p)return true;return false}
 return {group,update,poseOf,has:a=>owners.has(a.id),count:()=>owners.size,library:stock.people,far,stock,cast,tend:()=>stock.tend(used)}
}

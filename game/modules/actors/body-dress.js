// The person chosen at the entry (city.character) as the player. The man of player.glb keeps moving,
// by gait.js, parkour-pose.js and the fists; when another body is chosen it takes over his pose, bone by
// bone: one bind pose, so a turn is the same turn (body-rig.js). The body comes from people-stock.js.
import * as T from 'three'
import {newPose,streetSkeleton,writeStreet,reach,bend,J} from './body-rig.js'
import {garment} from './join-cast.js'
import {heightOf} from './people-pose.js'
const JOINTS=37
export function createDress({actor,stock}){
 const {model,bones}=actor,theirs=[];if(!bones||!stock)return null
 model.traverse(o=>{if(o.isMesh)theirs.push(o)})
 const skeleton=new T.Skeleton(Array.from({length:JOINTS},()=>new T.Bone()));skeleton.computeBoneTexture();skeleton.update=()=>{}
 for(let i=0;i<JOINTS;i++)skeleton.boneMatrices[16*i+15]=1
 const pic=newPose(),at=new Float64Array(66),his=bones.skeleton,place=new Float64Array(66)
 let who=null,mesh=null,shown=false,frame=0,leg=1
 function set(c){
  who=c?stock.people.find(p=>p.id===c.id)||null:null
  if(who){const s=streetSkeleton(who.lib.bind),a=s.limbs[2],b=his.limbs[2];who={spec:who,s,look:garment(who,c.outfit||0)};leg=(a.A+a.B)/(b.A+b.B)}
 }
 function show(on){if(on===shown)return;shown=on;for(const o of theirs)o.visible=!on;if(mesh)mesh.visible=on}
 function paint(){
  frame++
  if(!who){show(false);return}
  const {spec,s,look}=who;stock.wish(spec,0,true);stock.touch(spec)
  if(spec.near?.state!==2){show(false);return}
  if(!mesh){mesh=new T.SkinnedMesh(spec.near.geometry,spec.near.material);mesh.bindMode=T.DetachedBindMode;mesh.bind(skeleton,new T.Matrix4());mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.name='Izabrani lik';mesh.raycast=()=>{};model.add(mesh)}
  if(mesh.geometry!==spec.near.geometry){mesh.geometry=spec.near.geometry;mesh.material=spec.near.material}
  bones.read(pic);reach(his,pic,at)
  for(let i=0;i<2;i++){const w=actor.act?.weight||0,own=curlOf(i),fist=actor.act?.body?.shape.curl[i]||0;pic.curl[i]=actor.act?.arm&&i===1?.95:own+(Math.max(own,fist>.6?1:fist)-own)*w}
  // Shorter legs carry the pelvis lower; then the feet go exactly where his stand.
  const low=min3(at[3*J.footL+1],at[3*J.footR+1]);pic.P[1]=low+(pic.P[1]-low)*leg
  reach(s,pic,place)
  for(const [limb,hip,knee,foot] of [[2,J.thighL,J.calfL,J.footL],[3,J.thighR,J.calfR,J.footR]]){
   const h=3*hip,k=3*knee,f=3*foot,mx=(at[h]+at[f])/2,my=(at[h+1]+at[f+1])/2,mz=(at[h+2]+at[f+2])/2
   bend(s,limb,pic.Q,place[h],place[h+1],place[h+2],at[f],at[f+1],at[f+2],at[k]-mx,at[k+1]-my,at[k+2]-mz+.02)
  }
  // Hands that hold an edge or a weapon with both: at the same place.
  if(actor.act?.moving||actor.act?.arm)for(const [limb,arm,fore,hand] of [[0,J.armL,J.foreL,J.handL],[1,J.armR,J.foreR,J.handR]]){
   const h=3*arm,k=3*fore,f=3*hand;bend(s,limb,pic.Q,place[h],place[h+1],place[h+2],at[f],at[f+1],at[f+2],at[k]-(at[h]+at[f])/2,at[k+1]-(at[h+1]+at[f+1])/2,at[k+2]-(at[h+2]+at[f+2])/2)
  }
  writeStreet(s,pic,spec.lib.bind,skeleton.boneMatrices);reach(s,pic,place)
  skeleton.boneMatrices.set(look,JOINTS*16);skeleton.boneTexture.needsUpdate=true;show(true);mesh.updateMatrixWorld(true)
 }
 const min3=(a,b)=>a<b?a:b
 // How far the fingers of the recording are closed.
 function curlOf(i){const q=bones.digits[i].rest[1]?.[0]?.quaternion;return q?Math.min(1,2*Math.acos(Math.min(1,Math.abs(q.w)))/1.35):.3}
 return {set,paint,get on(){return shown},get id(){return who?.spec.id||''},
  hand:to=>shown?model.localToWorld(to.set(place[3*J.handR],place[3*J.handR+1],place[3*J.handR+2])):null}
}

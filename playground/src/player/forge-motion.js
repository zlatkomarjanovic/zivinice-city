// The ActionForge clips (CC0, Quaternius) as whole bodies: hips, spine, neck, head, shoulders, arms,
// hands, legs, feet and toes. Baked by forge-bake.mjs onto the 22 joints of body-rig.js.
//   forgeClips()        all clips, each with its pictures as poses of the average man
//   fitPose(pose,...)   the same pose on a body of another size
//   forgePlayer(model)  keeps the arms of the player lively on top of his own five gaits
import {Vector3,Quaternion} from 'three'
import clips from './forge-clips.js'
import {profile} from './sprint-cycle.js'
import {N,J,newPose,plainSkeleton,turned} from '../people/body-rig.js'
const WIDTH=3*N+5
let read=null
export function forgeClips(){
 if(read)return read
 read={}
 for(const [name,c] of Object.entries(clips)){
  const b=Uint8Array.from(atob(c.data),v=>v.charCodeAt(0)),v=new Int16Array(b.buffer),poses=[]
  for(let i=0;i<=c.count;i++){
   const p=newPose(),o=i*WIDTH
   for(let j=0;j<N;j++){
    const x=v[o+3*j]/32767,y=v[o+3*j+1]/32767,z=v[o+3*j+2]/32767
    p.Q[4*j]=x;p.Q[4*j+1]=y;p.Q[4*j+2]=z;p.Q[4*j+3]=Math.sqrt(Math.max(0,1-x*x-y*y-z*z))
   }
   for(let k=0;k<3;k++)p.P[k]=v[o+3*N+k]/1e4
   p.curl[0]=v[o+3*N+3]/1e4;p.curl[1]=v[o+3*N+4]/1e4
   poses.push(p)
  }
  read[name]={name,count:c.count,duration:c.duration,...c.once&&{once:1},...c.stride&&{stride:c.stride},...c.path&&{path:c.path},poses}
 }
 return read
}
const plain=plainSkeleton()
// Turns stay, the way of the pelvis grows with the legs.
export function fitPose(pose,s,out){
 const k=s.hip/plain.hip
 out.Q.set(pose.Q);out.curl[0]=pose.curl[0];out.curl[1]=pose.curl[1]
 for(let i=0;i<3;i++)out.P[i]=pose.P[i]*k
 return out
}

// Directions of the arms in a clip: both upper arms and forearms, and the line of the shoulders.
const LIMBS=[[J.armL,0,'u'],[J.foreL,0,'l'],[J.armR,1,'u'],[J.foreR,1,'l']],tables={}
function table(name){
 return tables[name]??=(()=>{
  const c=forgeClips()[name],out=new Float32Array((c.count+1)*15)
  c.poses.forEach((p,i)=>{
   LIMBS.forEach(([j,g,k],n)=>turned(p.Q,4*j,...plain.limbs[g][k],out,15*i+3*n))
   turned(p.Q,4*J.chest,1,0,0,out,15*i+12)
  })
  return out
 })()
}
const aim=new Vector3(),src=new Vector3(),adjust=new Quaternion(),identity=new Quaternion()
export function direction(name,t,segment){
 const a=table(name),n=a.length/15-1,s=(t-Math.floor(t))*n,i=Math.floor(s),w=s-i,b=15*i+3*segment
 for(let k=0;k<3;k++)aim.setComponent(k,a[b+k]*(1-w)+a[b+15+k]*w)
 return aim.normalize()
}
export function forgePlayer(model){
 const limbs=['Left','Right'].flatMap(side=>['Arm','ForeArm','Hand'].map(n=>model.getObjectByName(side+n)))
 const chest=model.getObjectByName('Spine2')
 const neck=model.getObjectByName('Neck'),head=model.getObjectByName('Head')
 const down=new Vector3(0,-1,0),axisX=new Vector3(1,0,0),axisZ=new Vector3(0,0,1),axisY=new Vector3(0,1,0)
 const align=limbs.map((bone,k)=>k%3===2?null:new Quaternion().setFromUnitVectors(bone.children[0].position.clone().normalize(),down))
 const goal=new Quaternion(),rotation=new Quaternion(),torso=new Quaternion()
 const parent=new Quaternion(),world=new Quaternion(),u=new Vector3()
 const fingers=[]
 for(const side of ['Left','Right'])for(const digit of ['Index','Middle','Ring','Pinky']){
  for(let joint=1;joint<=3;joint++){
   const bone=model.getObjectByName(side+'Hand'+digit+joint)
   if(bone)fingers.push(bone)
  }
 }
 function runCycle(phase,weight,intensity,launch,race,cycle){
  // A left foot reaching forward at phase zero puts the RIGHT hand in
  // front. Arm motion lags the leg slightly. Work in the runner's frame
  // so the oblique bind axes cannot turn an elbow bend into a lateral flap.
  const start=intensity*launch
  const t=(phase-.038+.074*intensity+.122*start)*Math.PI*2,drive=-Math.cos(t),lag=Math.sin(t)
  // Let the upper arm lead the hand through the return. The scapula
  // follows the ribs while the forearm continues past the elbow reversal.
  const carry=intensity-start,twist=drive-.245*lag*carry
  parent.identity()
  for(let p=chest.parent;p&&p!==model;p=p.parent)parent.premultiply(p.quaternion)
  const pitch=.165+.049*intensity+.108*start+.012*Math.sin(2*t)+.016*carry*Math.cos(2*t)
  // Distribute twist around the tilted spine to avoid throwing the
  // head sideways with each shoulder.
  goal.setFromAxisAngle(axisY,-twist*(.125+.062*intensity-.102*carry))
   .multiply(rotation.setFromAxisAngle(axisX,pitch))
   .multiply(rotation.setFromAxisAngle(axisY,-twist*.156*carry))
   .multiply(rotation.setFromAxisAngle(axisZ,.06*lag+(.022-.014*carry)*drive))
  chest.quaternion.slerp(goal.premultiply(rotation.copy(parent).invert()),weight)
  torso.copy(parent).multiply(chest.quaternion)
  // Keep the gaze steady as the shoulders counter-rotate.
  neck.quaternion.slerp(goal.setFromAxisAngle(axisY,.105*twist).multiply(rotation.setFromAxisAngle(axisX,-pitch*.47)),weight)
  head.quaternion.slerp(goal.setFromAxisAngle(axisY,.052*twist).multiply(rotation.setFromAxisAngle(axisX,-pitch*.37)),weight)
  for(let i=0;i<2;i++){
   const side=i?-1:1,d=drive*side,j=i*3,collar=limbs[j].parent
   collar.quaternion.slerp(goal.setFromAxisAngle(axisY,-side*d*.043).multiply(rotation.setFromAxisAngle(axisZ,side*(.028+.027*d))),weight)
   parent.copy(torso).multiply(collar.quaternion)
   const pass=lag*side
   const swing=(1-intensity)*(-.305+.49*d)+carry*(-.257+.908*d+.171*pass)+start*(-.46+.88*d+.09*pass)
   const lift=(1-intensity)*(-.045+.67*d-.132*pass)+carry*(-.645+1.105*d-.22*pass+.217*lag*lag)+start*(-.77+1.21*d-.09*pass)
   const frame=16*cycle+8*i
   for(let k=0;k<2;k++){
    const joint=limbs[j+k],base=k?lift:swing
    const angle=(k?Math.PI/2:0)+base+race*(profile(frame,3+k)-base)
    // Bring the elbow in toward the ribs on the backswing. The hand
    // clears the hip without pulling the whole shoulder out to the side.
    const lateral=side*(k?-.205-.216*d-.085*carry*pass-.105*carry+.079*race:.123-.044*d+carry*(.187-.124*d+.05*pass)-race*(.133-.067*d))
    goal.setFromAxisAngle(axisX,-angle).multiply(rotation.setFromAxisAngle(axisZ,lateral)).multiply(align[j+k])
    joint.quaternion.slerp(goal.premultiply(rotation.copy(parent).invert()),weight)
    parent.multiply(joint.quaternion)
   }
   limbs[j+2].quaternion.slerp(goal.setFromAxisAngle(axisY,-side*(.126+.092*pass*carry)),weight)
  }
  const open=weight*intensity*(.81+.16*launch-.19*race)
  if(open>0)for(let k=0;k<fingers.length;k++){
   const q=fingers[k].quaternion,rest=1-open
   q.set(q.x*rest,q.y*rest,q.z*rest,q.w*rest+(q.w<0?-open:open)).normalize()
  }
 }
 return (phase,run,moving,still,time,sprint=0,launch=0,race=0,cycle=0)=>{
  if(moving+still<.001)return
  const drive=run*moving
  if(drive<.999)for(let k=-1;k<4;k++){
   const i=k+(k>>1),bone=k<0?chest:limbs[i],segment=k<0?4:k
   // Build the model-space frame without touching the scene graph or root
   // yaw. The child arm sees its parent's already blended pose.
   if(k===1||k===3)parent.copy(world)
   else{
    parent.identity()
    for(let p=bone.parent;p&&p!==model;p=p.parent)parent.premultiply(p.quaternion)
   }
   world.copy(parent).multiply(bone.quaternion)
   if(k<0){
    // Use the relative position of the two shoulders, independent of bind axes.
    src.copy(limbs[0].parent.position).sub(limbs[3].parent.position).normalize().applyQuaternion(world)
    if(src.x<.55)continue
   }else src.copy(limbs[i+1].position).normalize().applyQuaternion(world)
   if(moving>0){
    u.copy(direction('ForgeWalk',phase,segment))
    if(still>0)u.lerp(direction('ForgeIdle',time/2.5,segment),still/(moving+still)).normalize()
   }else u.copy(direction('ForgeIdle',time/2.5,segment))
   adjust.setFromUnitVectors(src,u).slerp(identity,1-Math.min(1,.68*moving+.56*still)*(k<0?.65:1))
   world.premultiply(adjust)
   bone.quaternion.copy(parent.invert()).multiply(world).normalize()
  }
  if(drive>.001)runCycle(phase,drive,sprint,launch,race,cycle)
 }
}

import {Quaternion,Vector3,MathUtils} from 'three'
import {jawAt} from '../people/speech-motion.js'

const {exp,sin,min,max}=Math
const {smoothstep}=MathUtils
const pulse=(time,begin,peak,end)=>smoothstep(time,begin,peak)*(1-smoothstep(time,peak,end))

// Gait has just written a fresh full-body pose. Layer the response over the
// shoulders, never over the pelvis or either planted leg.
export function conversationPose(model){
 const bone=n=>model.getObjectByName(n)
 const chest=bone('Spine2'),neck=bone('Neck'),head=bone('Head'),jaw=bone('Jaw')
 const arm=bone('RightArm'),elbow=bone('RightForeArm'),hand=bone('RightHand')
 const basis=new Quaternion(),axis=new Vector3()
 let listener=null,line=null,attend=0,voice=0,lift=0,since=0,beat=0,pause=0
 function reset(){
  listener=line=null
  attend=voice=lift=since=beat=pause=0
 }
 // The model's arm bones have oblique bind axes. Bend in the chest's
 // sagittal plane so the gesture follows the body during an in-place turn.
 function forward(joint,angle){
  basis.identity()
  for(let p=joint;p&&p!==chest;p=p.parent)basis.premultiply(p.quaternion)
  joint.rotateOnAxis(axis.set(1,0,0).applyQuaternion(basis.invert()),-angle)
 }
 function paint(dt,peer,reply){
  if(!peer&&attend<.001&&lift<.001&&voice<.001)return
  if(peer!==listener){listener=peer;since=0;pause=0}
  if(reply!==line){line=reply;beat=0}
  since+=dt;beat+=dt
  attend+=((peer?1:0)-attend)*(1-exp(-8*dt))
  const energy=reply?jawAt(reply):0
  const target=energy<0?.30+.16*sin(16*beat)+.11*sin(29*beat):energy
  voice+=(target-voice)*(1-exp(-32*dt))
  const gesture=reply?min(1,pulse(beat,0,.32,1.15)+.38*pulse(beat,.68,1.03,1.62)+.18*voice):0
  lift+=(gesture-lift)*(1-exp(-12*dt))
  // A small acknowledgment as the speaker finishes, with a refractory
  // interval to avoid nodding to every syllable.
  if(peer&&!reply&&jawAt(peer)>.22&&since>1.45&&pause===0)pause=.001
  if(pause>0)pause+=dt
  const nod=attend*max(pulse(since,.32,.53,.93),.72*pulse(pause,.18,.37,.72))
  chest.rotateX(.026*attend+.015*lift)
  chest.rotateY(.048*lift)
  neck.rotateX(-.018*attend+.035*nod)
  head.rotateX(.065*nod+.018*voice)
  head.rotateZ(.031*attend*sin(1.55*since))
  jaw.rotateX(.145*voice)
  if(lift>.001){
   forward(arm,.34*lift)
   forward(elbow,.99*lift)
   hand.rotateY(.29*lift)
   hand.rotateZ(.07*lift)
  }
 }
 return {paint,reset}
}

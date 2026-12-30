import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from '../render/mesh-pack.js'
import {parkourPose} from '../parkour/parkour-pose.js'

const {sin,cos,abs,min,max,exp,sign,floor}=Math
const {clamp,lerp,smoothstep}=T.MathUtils
const ease=(rate,dt)=>1-exp(-rate*dt)

// A shoulder boom follows the eye's orbit independently of the actor's
// facing. Sweep the near plane against both sides of the boom. Pull in
// immediately on obstruction, damp the return after the obstruction clears.
const SLIM=.85,FEELERS=[.2,.42].map((turn,i)=>({u:sin(turn),v:cos(turn),part:i?.18:.4}))
export function followRig(){
 let talk=0,check=0,lastYaw=0,lastTilt=0,lastDistance=0,lastX=0,lastZ=0,lastHead=0,clearance=0
 const prediction=[Infinity,Infinity]
 let range=3.08,goal=3.08,reach=0,shoulder=1,side=1,head=0,reset=true,lead=0,drift=0,room=1,hold=0
 const pose={}
 function update(dt,state,blocked,ground){
  const {x,z,yaw,pitch,y,speed,jump=0,seated=0,aimed=0}=state
  const pace=state.calm||state.peer?0:smoothstep(speed,1.7,5.25)
  talk=lerp(talk,state.peer?1:0,reset?1:ease(state.peer?5:7,dt))
  const response=reset?1:ease(8.4,dt)
  range=lerp(range,goal,response);side=lerp(side,shoulder,response)
  lead=lerp(lead,pace,response)
  const tilt=clamp(pitch-.157,-1.16,.814)
  // Make space for the extended leg, then let the camera settle after contact.
  const extra=state.calm||state.peer?0:state.parkour?.kind==='vault'?.38:state.parkour?.kind==='roll'?.29:0
  clearance=reset?extra:lerp(clearance,extra,ease(extra>clearance?11:5,dt))
  const boom=lerp(range,state.calm?range:2.25,talk)+clearance
  const s=sin(yaw),c=cos(yaw),distance=lerp(lerp(boom,min(boom,2.35),seated),1.55,aimed)+.335*lead
  // Seated he is looked at over the table, from the height of his eyes.
  const up=y+1.441-.36*seated+min(.28,jump*.68)+clearance*.17
  head=reset?up:clamp(lerp(head,up,ease(13.7,dt)),up-.187,up+.167)
  const over=seated>.05,probe=(a,b)=>blocked(a,b)||blocked(a+c*.118,b+s*.118)||blocked(a-c*.118,b-s*.118)
  // Over the shoulder only as far as there is room beside him: along a wall the view
  // comes behind his back instead of diving into his neck.
  // Leave space on the side the player is moving toward. Shift the boom
  // instead of steering the yaw that also determines the WASD direction.
  const lateral=((state.vx||0)*c+(state.vz||0)*s)/5.4
  const look=state.calm?0:clamp(lateral,-1,1)*.32*(1-aimed)*(1-seated)
  drift=reset?0:lerp(drift,look,ease(6,dt))
  const wide=(.37+.17*aimed+.16*talk)*side*(1-.37*lead)*(1+.35*seated)+drift;let free=1
  for(let k=1;k<=4;k++)if(blocked(x+c*(wide*k/4+sign(wide)*.12),z+s*(wide*k/4+sign(wide)*.12))){free=(k-1)/4;break}
  room=reset||free<room?lerp(room,free,reset?1:ease(16,dt)):lerp(room,free,ease(3,dt))
  const off=wide*room,horizontal=distance*cos(tilt)
  const dx=-s*horizontal+c*off,dz=c*horizontal+s*off,dy=-distance*sin(tilt)
  // How far along a way back the view is free, as a part of it. A post, a trunk or a
  // sign is narrower than SLIM and does not count, unless the view would stand in it.
  // Seated, a group of tables and chairs is looked over: it ends again within 2.6 metres.
  const sweep=(dx,dz,fine)=>{
   const steps=Math.ceil(distance/fine),slim=over?2.6:SLIM
   for(let k=1;k<=steps;k++){
    const t=k/steps,a=x+dx*t,b=z+dz*t
    if(head+dy*t<ground(a,b)+.245)return max(0,t-.207/distance)
    if(!(fine>.2?blocked(a,b):probe(a,b)))continue
    let u=t+.1/distance;for(;(u-t)*distance<slim;u+=.1/distance)if(!probe(x+dx*u,z+dz*u))break
    if((u-t)*distance>=slim||!over&&u>1-.12/distance)return max(0,t-.207/distance)
    k=max(k,floor(u*steps))
   }
   return 1
  }
  const limit=sweep(dx,dz,.124),cap=distance*limit
  // Feelers to both sides see a wall before the view swings into it: it comes closer
  // in good time and not at once.
  // The actual camera path is always swept. Interleave just the two
  // predictive pairs, refreshing both on rapid turns or a change of floor.
  const fast=dt>.028||abs(yaw-lastYaw)+abs(tilt-lastTilt)>.055||abs(x-lastX)+abs(z-lastZ)>.2||abs(head-lastHead)>.06||abs(distance-lastDistance)>.065
  if(reset||over){prediction[0]=prediction[1]=Infinity;check=0}
  else{
   for(let i=0;i<2;i++){
    if(!fast&&check!==i)continue
    const {u,v,part}=FEELERS[i]
    const near=min(sweep(dx*v-dz*u,dx*u+dz*v,.248),sweep(dx*v+dz*u,dz*v-dx*u,.248))
    prediction[i]=near<1?lerp(distance,max(1.9,distance*near),part):Infinity
   }
   check=1-check
  }
  lastYaw=yaw;lastTilt=tilt;lastDistance=distance;lastX=x;lastZ=z;lastHead=head
  const soon=min(distance,prediction[0],prediction[1])
  const aim=min(cap,soon)
  // In quickly, out only after a moment: a row of trees or cars does not pump the view.
  hold=reset?0:aim<distance-.02&&aim<reach-.02?.29:max(0,hold-dt)
  // In a nook with something solid right behind him there is no room at all. Then the view
  // closes in within a fifth of a second. At once it would be a jump into his head.
  const least=cap<reach-.3?lerp(reach,cap,ease(17,dt)):cap
  reach=reset?cap:min(least,aim<reach?lerp(reach,aim,ease(7,dt)):hold>0?reach:lerp(reach,aim,ease(3.4,dt)))
  const t=reach/distance
  pose.show=reach>(pose.show?.763:.977)
  const close=1-smoothstep(reach,.5,2.84)
  pose.x=x+dx*t;pose.z=z+dz*t;pose.y=head+dy*t+.157*close+.16*close*close
  pose.pitch=tilt-.02*close;pose.distance=reach;pose.fov=54+lead*4+close*9-3*seated
  reset=false
  return pose
 }
 return {update,zoom(d){goal=clamp(goal*Math.exp(clamp(d,-500,500)*.00078),1.58,5.87)},
  get shoulder(){return shoulder},swap(){shoulder*=-1},reset(){reset=true}}
}

import {locomotion} from './gait.js'
import {conversationPose} from './player-conversation.js'
export {locomotion}

// Street lamps also illuminate the avatar. These are the same light pools
// sampled by architecture and asphalt, evaluated in world rather than UV space.
export function streetFill(material,energy){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'/playerLight'
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer)
  shader.uniforms.streetLamps=energy.pool
  shader.uniforms.eveningLight=energy.night
  shader.fragmentShader='uniform sampler2D streetLamps; uniform float eveningLight;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    if(eveningLight>0.001){
     vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
     vec3 here=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
     float lamp=texture2D(streetLamps,here.xz/8192.+.5).r;
     float up=clamp(.62+.38*nWorld.y,0.,1.);
     vec3 cool=vec3(.078,.113,.165)*up;
     vec3 warm=vec3(.66,.545,.41)*lamp*up;
     float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     reflectedLight.indirectDiffuse+=(cool+warm)*diffuseColor.rgb*eveningLight;
     reflectedLight.indirectSpecular+=rim*eveningLight*up*(vec3(.012,.021,.041)+warm*.12);
    }
  `)
 }
}
import {actorShadow} from '../render/actor-shadow.js'
import {J,playerBones} from '../people/body-rig.js'

// The controller handles displacement. Only the upper body recoils here,
// so both foot locks survive the impact and aiming stays under player control.
function braceShoulder(rig,bump){
 const strength=clamp(bump.strength,0,1),side=clamp(bump.side, -1,1)*strength
 const joints=rig.bones
 joints[J.spine].rotateX(.106*strength)
 joints[J.waist].rotateZ(.115*side)
 joints[J.chest].rotateY(-.17*side)
 joints[J.chest].rotateX(.043*strength)
 joints[J.neck].rotateX(-.087*strength)
 joints[J.head].rotateY(.095*side)
 joints[J.head].rotateZ(-.07*side)
 joints[J.armL].rotateZ(.096*strength+.066*side)
 joints[J.armR].rotateZ(-.096*strength+.066*side)
}
import {skinLight} from '../render/skin.js'

// The man of people/player.py: one skeleton, two materials (body and head), each with
// colour, normal and a mask (red thin parts, green roughness, blue skin).
// The alpha of the colours is a mask (skin, hair). three makes a picture smaller by drawing it
// on a canvas, and that loses the colour wherever the mask is empty: black hands and hair.
async function smaller(model,most=1024){
 const seen=new Set()
 model.traverse(o=>{for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(o.material?.[k])seen.add(o.material[k].source)})
 for(const s of seen){
  const i=s.data,f=most/Math.max(i.width,i.height);if(!(f<1))continue
  s.data=await createImageBitmap(i,{resizeWidth:Math.round(i.width*f),resizeHeight:Math.round(i.height*f),resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  s.needsUpdate=true;i.close?.()
 }
}
export async function preparePlayer(bytes,small=false){
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,''),{scene:model,animations}=gltf
 if(!model.userData.clips)Object.assign(model.userData,gltf.parser.json.scenes[0].extras)
 if(small)await smaller(model)
 return {model,animations}
}
export async function player(scene,bytes,energy){
 const {model,animations}=bytes?.model?bytes:await preparePlayer(bytes,scene.userData.smallPictures)
 const shadows=actorShadow(),group=shadows.caster
 group.add(model);group.visible=false;scene.add(group)
 model.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,head=/head/.test(m.name)
  o.frustumCulled=false;o.receiveShadow=true;o.raycast=()=>{}
  m.map.anisotropy=8;if(m.normalMap)m.normalMap.anisotropy=4
  m.metalnessMap=null;m.metalness=0
  m.envMapIntensity=head?.62:.6;m.normalScale.multiplyScalar(head?.85:1)
  skinLight(m)
  if(energy)streetFill(m,energy)
 })
 const gait=locomotion(model,animations),rig=followRig(),{state:now}=gait
 const conversation=conversationPose(model)
 const bones=playerBones(model),traversal=parkourPose(bones.skeleton)
 let used=true
 function hide(){
  if(!used)return
  used=false
  group.visible=false;gait.reset();rig.reset();conversation.reset();traversal.reset()
 }
 // state: {x,y,z,yaw,pitch,jump,seat}. seat: null or {x,y,z,yaw,height,table,drink}, the
 // middle of the seat, where he looks, its height above the floor y. As long as it is
 // given he goes there, sits down and stays; without it he gets up and walks to x, z.
 function tick(dt,cam,state,blocked,ground,soleHeight){
  used=true
  const {x,y,z,yaw,jump,seat=null}=state
  const peer=state.peer
  const facing=peer?Math.atan2(peer.x-x,z-peer.z):null
  const pitch=peer?Math.atan2((peer.y??y)-y+(peer.sat?-.42:peer.child?-.48:-.02),max(.6,Math.hypot(peer.x-x,peer.z-z))):state.pitch
  const action=state.parkour
  if(!seat&&!peer&&traversal.landsRunning(action))gait.alignStrike(0)
  const motion=gait.update(dt,x,z,yaw,jump,y,soleHeight,pitch,seat,facing,state.dip,state.landed,state.launch)
  if(action&&!seat&&!peer&&(action.kind||traversal.out.W))traversal.paint(model,bones,dt,action)
  else if(traversal.out.W)traversal.reset()
  if(state.bump?.strength>0&&!seat&&!peer&&!jump&&!action?.kind)braceShoulder(bones,state.bump)
  conversation.paint(dt,peer,state.reply)
  // Fists, cover and falls lie over the recordings: street-player.js.
  const act=out.act;act?.paint(model,dt)
  const at=motion.busy?{x:motion.cx,z:motion.cz}:null
  const p=rig.update(dt,{...state,...at,y:(state.view??motion.y)-.62*(act?.low||0),jump:state.view!=null?0:jump,aimed:act?.aiming||0,speed:motion.speed,seated:motion.seated},blocked,ground)
  group.visible=p.show
  const n=act?.nudge
  try{out.dress?.paint();out.hold?.()}catch(e){if(!out.told){out.told=true;console.error('[body]',e)}}
  cam.position.set(p.x,p.y+(n?.y||0),p.z)
  cam.rotation.set(p.pitch+(n?.pitch||0),-yaw,n?.roll||0,'YXZ')
  const fov=p.fov+6*(act?.wide||0)-9*(act?.aiming||0)
  if(abs(cam.fov-fov)>.012){cam.fov=fov;cam.updateProjectionMatrix()}
  cam.updateMatrixWorld()
 }
 const out={tick,hide,rig,shadows,bones,act:null,dress:null,hold:null,model,group,heading:()=>traversal.out.W>.5?traversal.out.turn:now.heading,
  // Without the man in the picture: only his steps go on.
  pace:(dt,{x,z,jump=0})=>gait.pace(dt,x,z,jump),
  // Rises by one whenever a shoe comes down. foot: which one, 0 left, 1 right.
  get footfall(){return now.footfall+(this.act?.steps||0)},get foot(){return now.foot},get running(){return now.running},
  // 0 standing to 1 seated; stage: free, to, down, seated, up, back.
  get seated(){return now.seated},get stage(){return now.stage}}
 return out
}

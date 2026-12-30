// The gait of the player on the visible shoes: they stand still while they carry,
// touch the ground, never go through it, and every touch is counted once.
//   node test-gait.mjs [file.glb]
import assert from 'node:assert/strict'
import {locomotion} from './gait.js'
import {createMotion} from './motion.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
const b=readFileSync(process.argv[2]||'../Assets/Street/player.glb'),loader=new GLTFLoader()
loader.register(()=>({name:'EXT_texture_webp',loadTexture(){return Promise.resolve(new T.Texture())}}))
const {scene,animations}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
scene.updateMatrixWorld(true)
let body;scene.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='Player body')body=o})
const g=body.geometry,bones=body.skeleton.bones.map(q=>q.name),{skinIndex:J,skinWeight:W,position:P}=g.attributes,point=new T.Vector3()
const soles=['Left','Right'].map(s=>[...Array(P.count).keys()].filter(i=>P.getY(i)<.02&&[0,1,2,3].reduce((n,k)=>n+(bones[J.getComponent(i,k)].startsWith(s)?W.getComponent(i,k):0),0)>.9))
assert(soles.every(s=>s.length>100))
const gait=locomotion(scene,animations),flat=()=>0
const bone=n=>scene.getObjectByName(n).getWorldPosition(new T.Vector3())
const shoes=ground=>soles.map(ids=>{
 let low=9;const at=new T.Vector3(),n=[]
 for(const i of ids){const v=body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld);const h=v.y-ground(v.x,v.z);low=Math.min(low,h);n.push([h,v.x,v.z]);at.add(v)}
 n.sort((a,b)=>a[0]-b[0]);const part=n.slice(0,20)
 return {low,at:at.multiplyScalar(1/ids.length),x:part.reduce((s,v)=>s+v[1],0)/20,z:part.reduce((s,v)=>s+v[2],0)/20}
})
const ball=['LeftToeBase','RightToeBase'],median=a=>a.sort((x,y)=>x-y)[a.length>>1],high=a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.95)]
function walk(speed,hz,ground=flat,heading=0,seconds=3){
 const dt=1/hz,slip=[],lows=[[],[]];gait.reset();let last
 const count=gait.state.footfall;let from
 for(let i=0;i<=seconds*hz;i++){
  const x=71+Math.sin(heading)*speed*i*dt,z=-75-Math.cos(heading)*speed*i*dt
  gait.update(dt,x,z,heading,0,ground(x,z),ground);scene.updateMatrixWorld(true)
  if(i<hz)continue
  from??=gait.state.footfall
  const now=shoes(ground),at=ball.map(bone)
  now.forEach((f,k)=>{lows[k].push(f.low);if(last&&last.now[k].low<.012&&f.low<.012&&gait.legs[k].held)slip.push(Math.hypot(at[k].x-last.at[k].x,at[k].z-last.at[k].z)/dt)})
  last={now,at}
 }
 const steps=gait.state.footfall-from
 return {slip:median(slip.slice()),worst:high(slip),low:Math.min(...lows.flat()),up:lows.map(l=>Math.max(...l)),steps,held:slip.length}
}
for(const hz of [30,60,144])for(const [v,name] of [[0,'standing'],[1.55,'walking'],[5.4,'running']]){
 const r=walk(v,hz)
 console.log(hz+' Hz',name,'slip median',(r.slip*1000).toFixed(0),'mm/s, 95 %',(r.worst*1000).toFixed(0),'mm/s, lowest',(r.low*1000).toFixed(1),'mm, lifts',r.up.map(u=>Math.round(u*1000)).join('/'),'mm, steps in 2 s',r.steps)
 assert(r.low>-.012,'a shoe goes through the ground')
 assert(r.slip<Math.max(.03,v*.03),'the carrying foot slides')
 if(v){const stride=v<2?1.6:3.3,want=2/(stride/v)*2;assert(Math.abs(r.steps-want)<=1.6,'steps '+r.steps+' for '+want);assert(r.up.every(u=>u>.03),'a shoe never lifts')}else assert(r.steps<=2)
}
for(const slope of [(x,z)=>.07*x+.12*z,(x,z)=>.11*x-.045*z]){const r=walk(1.55,60,slope,.4);assert(r.low>-.02,'slope '+r.low);assert(r.slip<.06)}
console.log('PASS feet on flat and sloping ground')
// Start, stop, jump, turn back: nothing jumps from one picture to the next.
for(const run of [false,true]){
 const motion=createMotion(),s={x:12,z:37,yaw:0,alt:1.78,air:false,pitch:0};gait.reset()
 let before,most=0,peak=0,rest;const names=['LeftFoot','RightFoot','Hips','Head','LeftHand']
 for(let i=0;i<420;i++){
  const back=i>250&&i<330
  motion.step(1/60,s,{forward:i>20&&i<90?1:back?-1:0,side:i>330&&i<380?1:0,run,jump:i===190},()=>false,flat)
  gait.update(1/60,s.x,s.z,s.yaw,motion.jump,0,flat);scene.updateMatrixWorld(true)
  const now=names.map(bone),e=bone('Hips');assert(now.every(v=>Number.isFinite(v.x+v.y+v.z)))
  if(before)now.forEach((v,k)=>{const d=v.distanceTo(before[k])*60;if(d>7&&process.env.V)console.log(run,i,names[k],d.toFixed(1),motion.jump.toFixed(2),gait.legs.map(l=>[l.lift.toFixed(3),l.stepping,l.held,l.error.toFixed(2)].join()).join(' | '),gait.state.speed.toFixed(2));if(d>most)most=d})
  before=now
  if(motion.jump>0)peak=Math.max(peak,Math.min(...shoes(flat).map(f=>f.low)))
  if(i===150)rest=shoes(flat)
  if(i===185)shoes(flat).forEach((f,k)=>assert(f.at.distanceTo(rest[k].at)<.12&&f.low<.012))
 }
 console.log(run?'running':'walking','fastest joint',most.toFixed(1),'m/s, highest shoe in the jump',peak.toFixed(2),'m')
 assert(process.env.V||most<(run?17:10.5),'a joint jumps');assert(peak>.3)
}
const kerb=(x,z)=>z<-1.8?.145:0;gait.reset();let hip
for(let i=0;i<150;i++){const z=-i*1.55/60;gait.update(1/60,0,z,0,0,kerb(0,z),kerb);scene.updateMatrixWorld(true);const y=bone('Hips').y;if(hip!==undefined)assert(Math.abs(y-hip)<.03,'hips jump '+(y-hip));hip=y}
console.log('PASS start, stop, jump, turning back and kerb')
// Down on a chair, a while there, and up again to where the game says.
{
 gait.reset();for(let i=0;i<30;i++)gait.update(1/60,0,0,0,0,0,flat)
 const seat={x:1,y:0,z:-.6,yaw:2.4,height:.46,table:true};let sat=0,before,most=0
 for(let i=0;i<60*22;i++){
  const on=i<60*14,st=gait.update(1/60,0,0,0,0,0,flat,0,on?seat:null);scene.updateMatrixWorld(true)
  const h=bone('Hips');if(before)most=Math.max(most,h.distanceTo(before)*60);before=h
  if(i===60*10){assert(st.seated>.97&&st.stage==='seated');assert(Math.hypot(h.x-seat.x,h.z-seat.z)<.12,'beside the chair');assert(h.y>.5&&h.y<.62);assert(Math.min(...shoes(flat).map(f=>f.low))>-.012);sat=1}
 }
 assert(sat&&gait.state.stage==='free'&&!gait.state.busy&&Math.hypot(before.x,before.z)<.15);assert(most<2.9,'hips jump '+most)
 console.log('PASS sitting down, sitting, standing up. Hips at most',most.toFixed(2),'m/s')
}
{gait.reset();const n=gait.state.footfall;for(let i=0;i<=120;i++)gait.pace(1/60,0,-i*1.55/60);const k=gait.state.footfall-n;assert(k>=3&&k<=5);
 // Back in the picture he stands where the walk ended, not where he was last seen.
 gait.update(1/60,.5,-3.1,0,0,0,flat);scene.updateMatrixWorld(true);const h=bone('Hips');assert(Math.hypot(h.x-.5,h.z+3.1)<.15&&shoes(flat).every(f=>Math.hypot(f.x-.5,f.z+3.1)<.5))
 console.log('PASS steps for the view through his eyes',k)}

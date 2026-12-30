// Climbing decisions on an invented yard (parkour-scene.mjs): over, up, along, down, never inside.
import assert from 'node:assert/strict'
import {createMotion} from '../src/player/motion.mjs'
import {createParkour} from '../src/parkour/parkour-walk.js'
import {parkourPose} from '../src/parkour/parkour-pose.js'
import {plainSkeleton} from '../src/people/body-rig.js'
import {yard} from './fixtures/parkour-scene.mjs'
const Y=yard(),P=Math.PI
function run(x,z,yaw,script,sec,fps=60){
 const motion=createMotion(),ev=[],p=createParkour({motion,...Y,event:e=>ev.push(e)}),pose=parkourPose(plainSkeleton()),s={x,z,yaw,pitch:0,alt:1.78,air:false}
 let top=0,far=0,px=x,pz=z,py=0
 for(let n=0;n<sec*fps;n++){
  p.step(1/fps,s,script(n/fps),Y.blocked,()=>0);const y=motion.feet
  assert(Number.isFinite(s.x+s.z+y),'a number')
  assert(y>-.01,'never under the ground')
  far=Math.max(far,Math.hypot(s.x-px,s.z-pz,y-py)*fps);px=s.x;pz=s.z;py=y;top=Math.max(top,y)
  if(Y.indoors(s.x,s.z)&&!p.busy)assert(y>2.4,`inside a house at ${s.x.toFixed(2)},${s.z.toFixed(2)} height ${y.toFixed(2)}`)
  const o=pose.update(1/fps,p.now);for(const q of o.pose.Q)assert(Number.isFinite(q))
 }
 return {s,y:motion.feet,top,far,ev:ev.map(e=>e.kind),p}
}
const tap=(a,b)=>t=>t>a&&t<b
{const r=run(0,0,0,t=>({jump:t>.1&&t<.4}),2);assert(r.top>1.2&&r.top<2.2,'jump '+r.top);assert(r.y===0)
 const d=run(0,0,0,t=>({jump:t>.1&&t<.3||t>.5&&t<.7}),3);assert(d.top>r.top+.5,'second jump '+d.top);console.log(`PASS   jump ${r.top.toFixed(2)} m, in the air again ${d.top.toFixed(2)} m`)}
{const r=run(15,4.4,P,t=>({forward:1,run:true,jump:tap(.45,.6)(t)}),1.6);assert(r.ev.includes('vault'));const q=run(15,10.6,P,t=>({forward:1,jump:tap(.3,.4)(t)}),2);assert(q.ev.includes('vault')||q.ev.includes('mantle')||q.ev.includes('step'),q.ev.join());console.log('PASS   over a low wall and a fence in one go')}
{const r=run(25,18.5,P,t=>({forward:1,jump:tap(.2,.4)(t)}),9);assert(r.top>8,'roof '+r.top);assert(r.far<12,'no jumps of place '+r.far)
 const b=run(25,18.5,P,t=>({forward:t<3?1:-1,jump:tap(.2,.4)(t)||tap(5,5.2)(t)}),18);assert(b.top>2.5&&b.y<.05,'back down '+b.y);console.log(`PASS   up a house to ${r.top.toFixed(1)} m and down again`)}
{const r=run(48,18.5,P,t=>({forward:1,jump:tap(.2,.4)(t)}),14);assert(r.top>11.5,'flat roof '+r.top);console.log(`PASS   up a smooth block of ${r.top.toFixed(1)} m`)}
{let n=0;for(const fps of [24,60,144])for(let k=0;k<14;k++){const a=k*.45,x=25+13*Math.sin(a),z=24.5+13*Math.cos(a);if(Y.blocked(x,z))continue
  run(x,z,a+k*.13,t=>({forward:Math.sin(t*1.3+k)>-.6?1:-1,side:Math.sin(t*.7+k*2),turn:Math.sin(t*.4+k)*.5,run:k%2===0,jump:Math.sin(t*5+k)>.4}),20,fps);n++}
 console.log(`PASS   ${n} people jumped about for 20 s each: nobody inside a house or under the ground`)}

// Run with node test-driving-crests.mjs. Fixed physics samples, no renderer.
import {createCar,H,groundGrip} from './car-physics.js'
import {SPECS,specOf} from './car-specs.js'
import {highwayLevel} from './highway.js'
import assert from 'node:assert/strict'
function seeded(speed,ground,opts={}){
 const c=createCar({ground,...opts})
 c.speed=c.u=speed
 return c
}
// Sine-like convex crest at road height 14 m. The tyre planes encounter
// the same profile at different speeds. Starting lower than the crest
// makes a mistaken integration relative to the terrain immediately visible.
const crest=(_,z)=>14+1.5*Math.cos(.11*Math.min(Math.PI/.11,Math.abs(z+22)))
const stats=[]
for(const speed of [9,36,46]){
 const c=seeded(speed,crest)
 let peak=0,air=0,landing=0,touches=0,spring=0
 const path=[]
 for(let i=0;i<510;i++){
  const was=c.airborne,vy=c.verticalSpeed
  c.step(H,was?0:.3,was?1:0)
  if(c.airborne){
   path.push(c.rideHeight)
   peak=Math.max(peak,c.airLift)
   air+=H
   if(was){
    assert(Math.abs(c.verticalSpeed-vy+9.81*H)<1e-8,'vertical acceleration')
    // The height that is drawn falls freely in the world, whatever the road below does.
    if(path.length>2)assert(Math.abs(path.at(-1)-2*path.at(-2)+path.at(-3)+9.81*H*H)<2e-4,'gravity in world coordinates')
    assert(Math.abs(c.r)<1e-8,'steering changed yaw in air')
   }
  }else if(was){
   touches++;landing=c.landing
  }
  if(touches)spring=Math.min(spring,c.heave)
 }
 if(speed<10)assert.equal(peak,0)
 else{
  assert.equal(touches,1)
  assert(peak>1&&landing>3&&spring<-.03&&Math.abs(c.heave)<.02,[speed,peak,landing,spring,c.heave]+'')
 }
 stats.push([speed,peak.toFixed(2),air.toFixed(2),landing.toFixed(2)])
}
console.log('Crest [m/s, clearance m, time aloft s, touchdown m/s]',stats)
for(const [label,ground] of Object.entries({
 seam:(_,z)=>z< -19?.04:0,
 kerb:(_,z)=>z< -19?.14:0,
 drop:(_,z)=>z< -19?-.14:0,
 ripples:(_,z)=>.015*Math.sin(z*2),
 grade:(_,z)=>-.12*z,
 M18:(_,z)=>highwayLevel(3890-z),
 underpass:(_,z)=>z< -27?-3:0
}))for(const speed of [12,25,36,45,59,80]){
 const c=seeded(speed,ground)
 let hop=0,air=0,jolt=0
 for(let i=0;i<340;i++){
  c.step(H,.3)
  hop=Math.max(hop,c.airLift);if(c.airborne)air+=H;jolt=Math.max(jolt,c.shake)
 }
 // Off a kerb at more than 100 km/h all wheels may hang for a moment. Nothing else lets go.
 if(label==='drop'&&speed>30)assert(hop<.12&&air<.12,label+' at '+speed+' hops '+hop)
 else assert.equal(hop,0,label+' triggered lift at '+speed)
 if(label==='kerb')assert(jolt>1,'a kerb is felt '+jolt)
 if(label==='M18')assert(jolt<.35,'the trunk road is smooth '+jolt)
}
// Pedal application builds pressure instead of instantly locking both axles.
function pedalTrace(wet=0,pedal=1){
 const surface=groundGrip('asphalt',wet)
 const c=seeded(100/3.6,undefined,{surface:()=>surface})
 c.step(H,-pedal)
 const initial=-c.ax
 for(let i=0;i<16;i++)c.step(H,-pedal)
 const loaded=-c.ax
 for(let i=0;i<1200&&c.speed>.25;i++)c.step(H,-pedal)
 assert(c.speed<=.25)
 return {initial,loaded,metres:-c.z}
}
const dryStop=pedalTrace()
assert(dryStop.initial>0&&dryStop.initial<dryStop.loaded*.65)
assert(pedalTrace(1).metres>dryStop.metres*1.15)
assert(pedalTrace(0,.42).metres>dryStop.metres*1.4)
function maneuver(speed,wet=0,turn=1,hz=120,model='golf4'){
 const under=groundGrip('asphalt',wet)
 const c=seeded(speed,undefined,{surface:()=>under,spec:specOf(model)})
 let peak=0,unload=0
 for(let i=0;i<3*hz;i++){
  const t=i/hz
  c.step(1/hz,t<1.25?.8:0,t<.5?turn:t<1?-turn:0)
  peak=Math.max(peak,Math.abs(c.slip));unload=Math.max(unload,c.unsettled)
 }
 assert(Math.abs(c.slip)<.03&&!c.drifting,'should recover after releasing steering '+c.slip)
 return {peak,unload,pose:[c.x,c.z,c.yaw,c.speed]}
}
const city=maneuver(16),fast=maneuver(46),wet=maneuver(46,1)
assert(city.unload<.2,'town '+city.unload)
assert(maneuver(46,0,.25).unload<.35)
assert(fast.peak>city.peak*1.5&&fast.unload>.4,'fast '+fast.unload+' '+fast.peak)
assert(wet.peak>=fast.peak*.5)
for(const hz of [20,60,144])assert.deepEqual(maneuver(46,0,1,hz).pose,fast.pose)
for(const model of Object.keys(SPECS)){
 const c=seeded(38,undefined,{spec:specOf(model)})
 for(let i=0;i<1800&&c.speed>.25;i++)c.step(H,-1)
 assert(c.speed<=.25&&Math.abs(c.x)<1e-6&&Math.abs(c.yaw)<1e-6,model+' brake pull')
}
console.log('PASS seams, M-18, braking, recovery, frame independence. Swerve peak degrees at 16 / 46 m/s:',[city,fast].map(t=>Math.round(t.peak*180/Math.PI*10)/10))

// Run with node test-driving.mjs from Source. No WebGL, network or server needed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Box3,Vector3} from 'three'
import {createCar} from './driving.mjs'
import {populate,roadHeight} from './life.js'

function run(c,seconds,throttle,steer=0,hand=false,hz=60){
 for(let i=0;i<Math.round(seconds*hz);i++)c.step(1/hz,throttle,steer,hand)
 return c
}
function scenario(hz){
 const c=createCar()
 run(c,3,1,0,false,hz)
 run(c,.5,1,1,false,hz)
 run(c,.5,1,1,true,hz)
 assert(c.drifting&&c.slip<-.28&&c.slip>-.9&&c.cameraYaw<c.yaw,'handbrake '+c.slip)
 assert(c.x>2&&c.speed>10&&c.braking)
 run(c,2,0,0,false,hz)
 assert(!c.drifting&&Math.abs(c.slip)<.03&&!c.braking&&c.speed>8,'caught '+c.slip)
 return [c.x,c.z,c.speed,c.yaw,c.wheelAngle,c.roll,c.pitch,c.cameraYaw,c.heave,c.rideHeight,...c.drop,...c.turns]
}
const base=scenario(120)
for(const hz of [20,30,60,90,144])assert.deepEqual(scenario(hz),base)
// Held for a whole second at 90 km/h the same handbrake turns the car round.
{const c=createCar();run(c,3,1);run(c,.5,1,1);run(c,1,1,1,true);run(c,1,1);assert(Math.abs(c.slip)>.9,'too long on the handbrake '+c.slip)}
const car=createCar()
run(car,2,0,1)
assert.equal(car.yaw,0)
run(car,3,1)
assert(car.speed>21&&car.speed<24)
const start=car.z
let brake=0
while(car.speed>.25&&brake<3){car.step(1/60,-1);brake+=1/60}
assert(brake<2.3&&car.braking&&car.gear===1)
assert(start-car.z>20&&start-car.z<25)
run(car,2,-1)
assert(car.speed< -5&&car.gear===-1)
run(car,1,-1,1)
assert(car.yaw<-.5&&!car.drifting)
car.reset()
run(car,24,1)
assert(car.speed>64&&car.speed<=70.5)
run(car,13,0,0,true)
assert.equal(car.speed,0)
const pavement=run(createCar(),3,1),gravel=run(createCar({onRoad:()=>false}),3,1)
const hill=run(createCar({ground:(x,z)=>-.1*z}),3,1)
assert(gravel.speed<pavement.speed&&hill.speed<pavement.speed&&!gravel.onRoad)
for(const angle of [0,.64,1.06]){
 const c=createCar({collision:(_,z)=>z< -20})
 c.reset(0,0,angle)
 let hit=false
 for(let i=0;i<600;i++){
  c.step(1/60,1)
  assert(c.z>=-20)
  if(c.impact>3){
   hit=true
   if(angle>1)assert(c.speed>7)
   if(angle===0)assert(Math.abs(c.speed)<5&&!c.damage)
   break
  }
 }
 assert(hit)
}
// Equivalent oblique impacts against rotated walls must retain tangential speed.
for(const angle of [0,.3,.6,.9,1.22,1.36]){
 const nx=Math.sin(angle),nz=-Math.cos(angle)
 const c=createCar({collision:(x,z)=>x*nx+z*nz>22})
 c.reset(0,0,angle+1.24)
 let hit=false
 for(let i=0;i<480;i++){
  c.step(1/60,1)
  assert(c.x*nx+c.z*nz<=22)
  if(c.impact>1){
   hit=true
   const then=c.speed
   run(c,.25,1)
   assert(then>19&&c.speed>.92*then)
   break
  }
 }
 assert(hit)
}
for(const slope of [-.24,.24]){
 const gradeCar=createCar({ground:(x,z)=>z*slope})
 run(gradeCar,3,0)
 assert.equal(gradeCar.speed,0)
 run(gradeCar,1,1)
 assert(gradeCar.speed>2)
 run(gradeCar,9,0,0,true)
 assert.equal(gradeCar.speed,0)
}
console.log('PASS   fixed steps, drift recovery, reverse, brakes, grade, grip, wall impacts')

// Check the real road and building footprints around the mosque.
const D=JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url)))
const scene=new Scene()
const buildings=D.blocks.map(([p])=>p).filter(p=>p.some(([x,z])=>Math.hypot(x-127,z+277)<175))
function blocked(x,z){
 for(const polygon of buildings){
  let inside=false
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
   const [a,b]=polygon[i],[c,d]=polygon[j],u=c-a,v=d-b
   const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
   if((x-a-t*u)**2+(z-b-t*v)**2<.23)return true
   if((b>z)!==(d>z)&&x<a+(z-b)*u/v)inside=!inside
  }
  if(inside)return true
 }
 return false
}
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const row=r=>D.grid[r][i]*(1-u+i)+D.grid[r][i+1]*(u-i)
 return row(j)*(1-v+j)+row(j+1)*(v-j)
}
// Load the same road triangles as the viewer, retaining the local origin.
const binary=readFileSync(new URL('../Assets/Street/mesh.bin',import.meta.url))
const roadMeshes=[]
let offset=0
for(const [material,count] of D.parts){
 if(material==='road'){
  const coords=new Float32Array(3*count)
  for(let i=0;i<count;i++)for(let axis=0;axis<3;axis++)
   coords[3*i+axis]=binary.readInt32LE((offset+i)*16+axis*4)*.001
  roadMeshes.push(coords)
 }
 offset+=count
}
assert(roadMeshes.length>0)
const ramp=roadHeight([[0,0,0,10,1,0,0,2,10]],()=>-2)
assert(Math.abs(ramp(2,3)-.812)<1e-6)
assert.equal(ramp(8,8),-2)
const life=populate({D,scene,ground,blocked,roadMeshes})
const spawn=life.road(127,-277,-1.2)
assert(Math.hypot(spawn[0]-127,spawn[1]+277)<20&&!life.collision(...spawn))
// No cars on the walk beside the mosque, the parked bus at the station is solid.
assert(!life.collision(136.16,-306.88,1.19)&&life.collision(-47,184,1.46))
life.car.reset(...spawn)
for(let i=0;i<120;i++){
 const {x,z,yaw}=life.car.step(1/60,1)
 life.tick(i/60,1/60,x,z,yaw,true,false)
 assert(!blocked(x,z))
}
assert(life.car.onRoad&&life.car.speed>5)
const exit=life.exitPoint(life.car.x,life.car.z,life.car.yaw)
assert(exit&&!blocked(...exit))
const player=scene.getObjectByName('Player sedan')
assert(player?.visible)
assert.equal(player.userData.model,'BMW M4')
assert.equal(player.userData.chassis,'G82')
const hub=part=>player.getObjectByName(part).position
assert(Math.abs(hub('Rear left').z-hub('Front left').z-2.857)<1e-6)
assert(Math.abs(hub('Front right').x-hub('Front left').x-1.617)<1e-6)
assert(Math.abs(hub('Rear right').x-hub('Rear left').x-1.605)<1e-6)
const size=new Box3().setFromObject(player,true).getSize(new Vector3())
assert(size.y>1.25&&size.y<1.8&&size.x>2&&size.z>2)
for(let i=0;i<60;i++)life.tick(2+i/60,1/60,...exit,spawn[2],false,false)
assert(!player.visible)
// Select a real uphill section with enough straight pavement for both axles.
const deck=roadHeight(roadMeshes,()=>NaN)
let tested=false
outer:for(const [kind,width,points] of D.roads){
 if(kind!=='road'||width<5.5)continue
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[u,v]=points[i],x=(a+u)/2,z=(b+v)/2
  if(Math.hypot(a-u,b-v)<20||Math.abs(x)>3700||Math.abs(z)>2700)continue
  const direction=Math.sign(ground(u,v)-ground(a,b))
  const yaw=Math.atan2((u-a)*direction,(b-v)*direction),s=Math.sin(yaw),k=Math.cos(yaw)
  const grade=(deck(x+3*s,z-3*k)-deck(x-3*s,z+3*k))/6
  if(!(grade>.055&&grade<.22)||life.collision(x,z,yaw))continue
  life.car.reset(x,z,yaw)
  for(let j=0;j<60;j++){
   const c=life.car.step(1/60,1)
   life.tick(3+j/60,1/60,c.x,c.z,c.yaw,true,false)
   assert(Math.abs(player.position.y-deck(c.x,c.z))<.14)
   assert(Number.isFinite(player.rotation.x)&&Number.isFinite(player.rotation.z))
  }
  assert(life.car.speed>2)
  tested=true
  console.log('PASS   rendered hill',Math.round(grade*100)+'%',Math.round(x),Math.round(z))
  break outer
 }
}
assert(tested)
console.log('PASS   mapped spawn, parked vehicles, traffic, road contact, safe exit, M4 wheelbase + tracks')
// Sports-car launch, braking and coasting radius, measured in fixed steps.
const launch=createCar()
let ticks=0
while(launch.speed<100/3.6&&ticks<600){launch.step(1/120,1);ticks++}
const initial=launch.z
for(let j=0;j<600&&launch.speed>.05;j++)launch.step(1/120,-1)
const metres=initial-launch.z
assert(ticks/120>=3.35&&ticks/120<4.2&&metres>31&&metres<36)
launch.reset();launch.speed=launch.u=50/3.6
run(launch,1,0,1)
const angle=launch.yaw*180/Math.PI
// The owner asked for clearly more turn at town speed, and for a car that is not glued to the road.
// A road car on real tyres reaches about 40 degrees in this second.
assert(angle>46&&angle<70&&launch.x>3.5,'one second of steering turns '+angle)
console.log('PASS   0 to 100 km/h in', (ticks/120).toFixed(2),'s, 100 to 0 in',metres.toFixed(2),'m, 1 s steering at 50 km/h',angle.toFixed(1),'degrees')

// Hit actual meshes and verify the push, rebound, restoration.
const events=[]
let upright=true
const flat={scene:new Scene(),ground:()=>0,blocked:()=>false,D:{roads:[]}}
// A real fence through a bay must prevent a parked collider spawning there.
const fenced=populate({...flat,scene:new Scene(),parking:{cars:[[0,-9,0]],fences:[[-2,-9,2,-9]],level:()=>0}})
assert(!fenced.collision(0,-9,0),'bay behind a fence is clear')
// A flight can end well outside the nearest lane.
const remote=populate({...flat,scene:new Scene(),D:{roads:[['road',7,[[180,80],[180,-80]],'',false]]}})
const [remoteX,remoteZ]=remote.road(0,0,0)
assert(Math.abs(remoteX-180)<4&&Math.abs(remoteZ)<1,'distant drive spawn uses the nearest road')
const trial=populate({...flat,parking:{cars:[[0,-9,0]],fences:[],level:()=>0},
 pole:(x,z)=>upright&&Math.hypot(x-20,z+8)<.54,
 impact:hit=>{events.push(hit);if(hit.kind==='lamp')upright=false}})
// A pushed car stays on the ground but for a short hop. It used to fly.
let hop=0
function launchAt(x){
 const c=trial.car.reset(x,0,0)
 c.speed=c.u=22
 for(let n=0;n<30;n++){
  c.step(1/60)
  trial.tick(n/60,1/60,c.x,c.z,c.yaw,true,false)
  for(const w of trial.wrecks)hop=Math.max(hop,w.lift)
 }
}
launchAt(0)
assert(trial.wrecks[0].z< -10&&hop>.004&&hop<.3)
assert(trial.car.smash>0)
trial.restore()
assert(!trial.wrecks.length&&trial.collision(0,-9,0)&&!trial.car.airLift)
launchAt(20)
assert(upright&&!events.length&&trial.car.z>-8,'a street lamp stands')
console.log('PASS   dislodged car, short hop, lamp stands, reset')

// One street crosses a footway. All spawned walkers must stay clear of it.
let red=true
const roads=[['road',7,[[0,120],[0,-120]],'',false],
 ['path',1.8,[[-60,5],[60,5]],'',false]]
const local=populate({...flat,scene:new Scene(),D:{roads},walkable:(x,z)=>Math.abs(x)>3.9&&Math.abs(x)<4.85,
 schools:[[0,0]],stopDistance:(x,z,y)=>red&&Math.cos(y)>.95?z:Infinity})
function stepStreet(n){
 local.tick(n/60,1/60,0,0,0,false,true)
 for(const a of local.walkers)assert(Math.abs(a.x)>3.835)
}
for(let j=0;j<740;j++)stepStreet(j)
assert(local.walkers.some(a=>a.school))
const waiting=local.traffic.find(b=>b.x>0&&b.z>2&&b.z<4)
assert(waiting&&Math.abs(waiting.vz)<.45)
red=false
for(let j=740;j<920;j++)stepStreet(j)
assert(local.traffic.find(b=>b.actor===waiting.actor)?.z< -4)
console.log('PASS   red and green signals, lane clearance, school foot traffic')

// Moving traffic takes the opposite impulse in an oncoming collision.
local.restore()
let oncoming,rebound=0
for(let j=0;j<1800&&!oncoming;j++){local.tick(j/60,1/60,0,0,0,false,true);oncoming=local.traffic.find(c=>c.vz>5&&c.z>-60&&c.z<20)}
assert(oncoming)
const driver=local.car.reset(-1.526,oncoming.z+9,0)
driver.u=driver.speed=8
// Too close to brake: the moving car gives its impulse to the impact.
for(let j=0,after=0;j<240&&after<4;j++){
 driver.step(1/60,local.wrecks.length?0:.4)
 if(local.wrecks.length){after++;rebound=Math.min(rebound,driver.speed)}
 local.tick(j/60,1/60,driver.x,driver.z,0,true,false)
}
assert(local.wrecks.length===1&&local.wrecks[0].vz<0)
// Thrown back. It no longer jumps into the air at town speed.
console.log("       head on: thrown back at",rebound.toFixed(1),"m/s")
assert(rebound<0)
local.restore()
assert(!local.wrecks.length&&!local.traffic.length&&!local.walkers.length)
console.log('PASS   two-way impulse against moving traffic and reset')

// No brake-induced yaw at arbitrary headings, including a hard handbrake
// application with the throttle still held. Wheel forces stay finite at rest.
for(const yaw of [.71,1.201,-3.3,5.2])for(const hand of [false,true]){
 const c=createCar()
 c.reset(0,0,yaw)
 run(c,4,1)
 let peak=0
 for(let j=0;j<720&&c.speed>.05;j++){
  c.step(1/120,hand?1:-1,.012,hand)
  peak=Math.max(peak,Math.abs(c.slip))
  assert(!c.drifting)
 }
 assert(Math.abs(c.speed)<.08&&Math.abs(c.yaw-yaw)<.001&&peak<.001)
}
const soft=run(createCar(),1,.35),hard=run(createCar(),1,1)
assert(soft.speed>hard.speed*.25&&soft.speed<hard.speed*.45)
const mild=createCar(),sharp=createCar()
for(const c of [mild,sharp])c.speed=c.u=12
run(mild,.65,0,.38)
run(sharp,.65,0,1)
assert(mild.yaw>0&&sharp.yaw>1.55*mild.yaw&&!sharp.drifting)
let hits=0
const strike=createCar({collision:(x,z)=>z< -12,strike:()=>{hits++}})
run(strike,1.88,1)
assert.equal(hits,1)
for(let i=0;i<500;i++)strike.step(1/120,1)
assert.equal(hits,1)
assert(strike.z>=-12)
console.log('PASS   stable braking, proportional controls, contact cooldown')

// Signed OSM directions index the original roads including non-traffic ways.
const directed=[['path',1.5,[[0,50],[0,-50]]],
 ['road',5,[[20,140],[20,-140]]],['road',5,[[-20,140],[-20,-140]]]]
const lanes=populate({...flat,scene:new Scene(),D:{roads:directed},
 rules:{1:{dir:1,limit:30},2:{dir:-1,limit:20}}})
for(let n=0;n<260;n++){
 lanes.tick(n/5,.2,0,0,0,false,true)
 assert(lanes.traffic.length>=4)
 for(const b of lanes.traffic){
  assert(b.x>0?b.vz<=0:b.vz>=0)
  assert(Math.abs(b.vz)<=(b.x>0?30:20)/3.6+.001)
 }
}
assert(Math.cos(lanes.road(20,0,Math.PI)[2])>.99)
assert(Math.cos(lanes.road(-20,0,0)[2])<-.99)
console.log('PASS   signed one-way traffic, speed limit and spawn direction')

// Two real crossing approaches near the high school. Sample long enough
// to include route-end turns and the first queue clearing the crossing.
const crossings=populate({...flat,scene:new Scene(),D:{roads:[D.roads[82],D.roads[247]]}})
for(let n=0;n<1200;n++){
 crossings.tick(n/10,.1,78,-87,0,false,true)
 const cars=crossings.traffic
 for(let i=0;i<cars.length;i++)for(let j=0;j<i;j++)
  assert(Math.hypot(cars[i].x-cars[j].x,cars[i].z-cars[j].z)>1.76)
}
console.log('PASS   high school junction footprint reservations')

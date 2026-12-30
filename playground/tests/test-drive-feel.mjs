import assert from 'node:assert/strict'
import {createCar,H,groundGrip} from '../src/vehicle/car-physics.js'
import {carCamera} from '../src/vehicle/car-camera.js'
import {specOf} from '../src/vehicle/car-specs.js'

function street(model='m4',kmh=0,wet=0){
 const surface=groundGrip('asphalt',wet)
 const car=createCar({spec:specOf(model),surface:()=>surface})
 car.assist=2;car.u=car.speed=kmh/3.6
 return car
}
function run(car,steps,gas,turn){
 for(let i=0;i<steps;i++)car.step(H,gas,turn)
 return car
}
const degrees=180/Math.PI
for(const model of ['m4','golf4','e46','q7','zastava']){
 const correction=run(run(street(model,30),8,0,1),112,0,0).yaw*degrees
 assert(correction>.35&&correction<1.2,model+' small correction '+correction)
 const bend=run(street(model,30),132,1,1),angle=bend.yaw*degrees
 assert(angle>45&&angle<70,model+' sustained turn '+angle)
 run(bend,200,1,0)
 assert(Math.abs(bend.r)<.02&&Math.abs(bend.yaw*degrees-angle)<10,model+' recovery')
 for(const rain of [0,1]){
  const car=street(model,100,rain)
  let slip=0
  for(let i=0;i<480;i++){
   car.step(H,1,i<132?1:0)
   slip=Math.max(slip,Math.abs(car.slip))
  }
  assert(slip<.19&&Math.abs(car.r)<.02,model+' slide '+slip)
 }
}
// Brake through a stop, release to stay still, then press again for reverse.
for(const dir of [1,-1]){
 const c=run(street(),220,dir,0)
 for(let i=0;i<500&&Math.abs(c.speed)>.04;i++)c.step(H,-dir)
 assert(Math.abs(c.speed)<=.04)
 run(c,20,-dir,0)
 assert.equal(Math.sign(c.gear),dir)
 run(c,30,0,0)
 assert.equal(c.speed,0)
 c.step(H,-dir)
 assert.equal(Math.sign(c.gear),-dir)
 run(c,70,-dir,0)
 assert(c.speed*dir<-.7)
}
{
 const c=street()
 c.v=12
 c.step(H,-1)
 assert.equal(c.gear,1)
 run(c,360,-1,0)
 assert.equal(c.gear,-1)
}
// The camera follows the visible vehicle, including the offset into a bend.
for(const hz of [30,60,144]){
 const car=street('m4',60)
 car.axs=10;car.ays=10
 let wall=true
 const hidden=(x,z)=>wall&&x<-.14&&z>=4
 const view=carCamera({blocked:hidden,height:(x,z)=>z*.05})
 for(let i=0;i<hz;i++)view.follow(car,1/hz)
 assert(view.back<4&&view.back>3.8&&!hidden(view.side,view.back),'off-axis wall')
 wall=false
 const clipped=view.back
 view.follow(car,1/hz)
 assert(view.back>=clipped&&view.back-clipped<.08,'wall release jump')
 for(let i=0;i<2*hz;i++)view.follow(car,1/hz)
 assert(view.back>7.5)
 view.fresh=true
 car.reset()
 const clean=carCamera({height:(x,z)=>z*.05}).follow(car,0)
 view.follow(car,0)
 for(const key of ['back','side','grade','fov','rise','y','seatFov'])assert.equal(view[key],clean[key],key+' reset')
}
function course(hz){
 const car=street('e46',36),cam=carCamera()
 for(let i=0;i<hz*5;i++){
  const t=i/hz
  car.step(1/hz,t<2?1:t<4?-1:1,t<.5?1:t<1?-1:0)
  cam.follow(car,1/hz)
 }
 return [car.x,car.z,car.yaw,car.speed,cam.back,cam.fov]
}
const ref=course(60)
for(const hz of [20,30,90,120,144]){
 const end=course(hz)
 end.forEach((v,i)=>assert(Math.abs(v-ref[i])<(i<4?1e-8:.25),hz+' Hz index '+i))
}
console.log('PASS assisted steering, wet bends, brake to reverse, wall clearance, camera reset and timing at 20 to 144 Hz')

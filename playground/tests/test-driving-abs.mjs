import assert from 'node:assert/strict'
import {createCar,groundGrip} from '../src/vehicle/car-physics.js'
import {carCamera} from '../src/vehicle/car-camera.js'
function stop(hz,assist,dir){
 const c=createCar({surface:()=>groundGrip('asphalt',1)})
 c.assist=2
 for(let i=0;i<3*hz;i++)c.step(1/hz,dir)
 assert(Math.abs(c.u)>7)
 c.assist=assist
 const start=c.z
 let active=false
 for(let i=0;i<3*hz&&Math.abs(c.u)>.25;i++){
  c.step(1/hz,-dir);active||=!!c.abs
 }
 assert(Math.abs(c.u)<=.25)
 assert.equal(active,!!assist)
 const dist=Math.abs(c.z-start)
 c.reset()
 assert.equal(c.axs,0);assert.equal(c.ays,0)
 return dist
}
for(const dir of [-1,1]){
 const d=[30,60,144].map(hz=>stop(hz,2,dir))
 assert(Math.max(...d)-Math.min(...d)<.03,d.join())
 if(dir<0)assert(d[1]<.9*stop(60,0,dir))
 console.log('wet stop metres',dir,d)
}
const car=createCar(),cam=carCamera()
car.speed=26
const base=cam.follow(car,1/60).seatFov
car.axs=-11
assert(Math.abs(cam.follow(car,1/60).seatFov-base)<.05)
for(let i=0;i<60;i++)cam.follow(car,1/60)
assert(cam.seatFov<base-1)
console.log('PASS smooth cockpit braking and reverse ABS')

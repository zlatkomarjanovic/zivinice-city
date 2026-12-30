// What belongs to the driver and is hooked into app.js at one place: the radio, the view from the
// seat, how much the car helps (Q), tyre marks and smoke.
//   const play=carPlay({...})   play.key(e)  play.wheel(dy)  play.tick(dt,cam)  play.stand()
//   play.eye(cam,car,body,yaw,pitch,view)   play.assist  0 nothing, 1 Sport, 2 all (car-physics.js)
import * as T from 'three'
import {carRadio} from './radio-car.js'
import {ASSIST} from './car-physics.js'
import {carCues} from './car-cues.js'
import {rollLift} from './car-bodies.js'
import {settings} from './hud-settings.js'
const {abs}=Math
// Where the eyes of a driver are, by the size of the car: from the middle, metres.
import {seat} from './cockpit.js'
export {seat}
export function carPlay({scene,city,life,state,storage,notice}){
 const radio=city.radio=carRadio({storage,state,air:()=>city.sound?.radio?.()||null,notice});let inside=false,hinted=0
 const car=life.car,vehicle=life.vehicle,KEEP='zv-assist'
 let cues=null
 const HELP=['Bez pomoći: bez ABS-a i kontrole proklizavanja. Točkovi mogu blokirati, a gas u krivini okreće auto.','Sport: ABS i kontrola proklizavanja, ali zadnji kraj može izaći. Kontra volan i gas drže drift.','Puna pomoć: auto sam hvata proklizavanje.']
 {const v=Number(storage?.getItem?.(KEEP)??2);car.assist=v===0||v===2?v:1}
 function assist(v){car.assist=v;try{storage?.setItem(KEEP,String(v))}catch{}}
 try{
  cues=carCues({scene,night:()=>vehicle.userData.night||0})
 }catch(e){console.error('[tyre marks]',e)}
 const v=new T.Vector3()
 return {radio,
  get inside(){return inside},set inside(b){inside=!!b},
  key(e){
   if(!state().driving)return false
   if(e.code==='KeyV'){if(!e.repeat)inside=!inside;return true}
   if(e.code==='KeyQ'){if(!e.repeat){assist((car.assist+1)%3);notice(HELP[car.assist],6)}return true}
   return radio.key(e)
  },
  wheel:dy=>radio.scroll(dy),
  get assist(){return car.assist},set assist(v){assist([0,1,2].includes(+v)?+v:1)},assists:ASSIST,cues,
  // The body stands as the four wheels stand in car-physics.js, drawn between two steps of it.
  stand(){
   if(car.over||!vehicle?.visible)return
   vehicle.position.y=car.rideHeight+rollLift(0,car.spec.width);vehicle.rotation.set(car.airPitch,vehicle.rotation.y,car.airRoll,'YXZ')
  },
  // Puts the camera on the seat. body: the drawn car, it carries roll, pitch and slope.
  // view: car-camera.js, the head leans against the forces of the car.
  eye(cam,car,body,yaw,pitch,view){
   if(!inside||!body)return false
   const s=car.spec,p=seat(s.length*2,s.width*2,s.height||1.45);body.updateWorldMatrix(true,false);const h=view?.head,f=view?.seatFov||68;v.set(p.x+(h?.x||0),p.y+(h?.y||0)+(car.heave||0)*.8,p.z+(h?.z||0)).applyMatrix4(body.matrixWorld)
   cam.position.copy(v);if(cam.near!==.05||abs(cam.fov-f)>.01){cam.near=.05;cam.fov=f;cam.updateProjectionMatrix()}
   cam.rotation.set(pitch+body.rotation.x*.8+(car.pitch||0)*.5+(h?.pitch||0),-yaw,body.rotation.z*.7+(car.roll||0)*.5+(h?.roll||0),'YXZ');return true
  },
  tick(dt,cam){
   const s=state()
   radio.tick(dt)
   if(cues)try{const w=scene.userData.weather?.values;cues.tick(dt,car,!!s.driving,cam,{wet:w?.wet||0,snow:w?.snow||0,rain:w?.rain||0,calm:!!settings.values.calm})}catch(e){console.error('[tyre marks]',e);cues=null}
   if(s.driving&&!hinted){hinted=1;if(!radio.current)notice('R uključuje radio, V mijenja pogled, Q pomoć u vožnji.')}
  }}
}

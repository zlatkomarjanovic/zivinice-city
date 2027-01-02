// The ears of the game: reads the running town once per update for sound-scene.js.
// Every source is optional. What a module does not offer is left out of the mix.
import {createSound} from './sound.js'
import {floor} from './sound-mix.js'
import {createStorm} from './sound-storm.js'
import {clock} from './world-clock.js'
const {hypot,sin,cos,min,PI}=Math
// g: functions and modules of app.js, see the call there.
// It writes scene.userData.lightning {flash,n,x,y,z,d,azimuth,ground,seed} for the light.
export function gameSound(city,g){
 let old=null,oldEye=null,green=.4,look=0,said=0,door=0,meetAt,walls=0,roofs=0,canopy=0,standing=0,landing=0,wasRaining=false
 const water=[{key:'park',x:44,z:-289,y:g.ground(44,-289)+.75,ref:5,far:42,level:.39}]
 if(g.fountain?.position)water.push({key:'court',...g.fountain.position,ref:2.6,far:23,level:.28})
 const safe=(f,fallback)=>{try{const v=f();return v===undefined||Number.isNaN(v)?fallback:v}catch{return fallback}}
 function read(dt){
  const p=g.player(),cam=g.cam,m=cam.matrixWorld.elements,l=hypot(m[0],m[2])||1,eye=cam.position
  const ear={x:eye.x,y:eye.y,z:eye.z,rx:m[0]/l,rz:m[2]/l,vx:0,vz:0}
  if(oldEye){const vx=(eye.x-oldEye.x)/dt,vz=(eye.z-oldEye.z)/dt;if(hypot(vx,vz)<95){ear.vx=vx;ear.vz=vz}}
  oldEye={x:eye.x,z:eye.z}
  const moved=old?hypot(p.x-old.x,p.z-old.z):0;old={x:p.x,z:p.z}
  // Which room: the car body first, then the big halls, garages and passages.
  const low=!p.air||p.alt<12,hall=low?safe(()=>g.hall(p.x,p.z),0):0,church=low?safe(()=>g.church(p.x,p.z),0):0
  const garage=low&&safe(()=>g.garageHeight(p.x,p.z),Infinity)<9,under=low&&(safe(()=>g.passageHeight(p.x,p.z),Infinity)<9||safe(()=>g.deckAbove(p.x,p.z),false))
  // Only the one who sits in the car hears its cabin. From behind it the street is open.
  const ride=safe(()=>g.riding?.(),null),riding=!!ride,seat=!!(p.driving&&city.play?.inside)||riding&&p.rideFirst!==false,shop=low&&!p.driving&&!riding?safe(()=>city.inside?.value(p.x,p.z),0)||0:0
  let room='out',inside=1
  if(seat)room='cabin'
  else if(hall>.02){room='hall';inside=hall}
  else if(church>.02){room='church';inside=church}
  else if(shop>.02){room='shop';inside=shop}
  else if(garage)room='garage'
  else if(under)room='passage'
  const w=g.weather?.values||{},life=g.life,traffic=life?.traffic||[]
  const raining=w.rain>=.02
  const scan=--look<0||moved>10
  if(scan){
   look=16;let n=0
   for(let i=0;i<8;i++)if(safe(()=>g.grass(p.x+sin(i*.785)*(i%2?9:22),p.z+cos(i*.785)*(i%2?9:22)),0)>0)n++
   green+=(n/8-green)*.5
  }
  if(raining&&(scan||!wasRaining)){
   // What stands around the ears: walls within a few steps have downpipes, roofs within a
   // street's width are heard in the rain, and so is a car that stands close.
   const X=p.driving?eye.x:p.x,Z=p.driving?eye.z:p.z;let a=0,b=0
   if(g.solid)for(let i=0;i<12;i++){const u=sin(i*PI/6),v=cos(i*PI/6);if(safe(()=>g.solid(X+u*4.5,Z+v*4.5),false))a++;for(const r of [9,17])if(safe(()=>g.solid(X+u*r,Z+v*r),false)){b++;break}}
   walls+=(min(1,a/4)-walls)*.6;roofs+=(min(1,b/6)-roofs)*.6
   canopy=room==='out'||seat&&!garage&&!under?safe(()=>(g.weather?.shelter||city.scene.userData.weather?.shelter)?.over?.(eye.x,eye.y,eye.z),0)||0:0;if(!(canopy>0&&canopy<30))canopy=0
   let c1=1e9;for(const c of g.life?.traffic||[])c1=min(c1,hypot(c.x-X,c.z-Z));if(!p.driving&&g.life?.car)c1=min(c1,hypot(g.life.car.x-X,g.life.car.z-Z))
   standing=min(1,Math.max(0,1-(c1-2)/7))
  }
  wasRaining=raining
  // A line of the people team: played when its recording exists.
  const talk=city.scene.userData.peopleTalk
  if(talk&&talk.n!==said){said=talk.n;sound.say(talk.id,{x:talk.x,y:talk.y,z:talk.z,level:talk.player?1.25:1,actor:talk.actor,who:talk.actor?.id,take:talk.actor?.take,first:talk.player})}
  // The doors that open by themselves.
  const d=city.scene.userData.doorEvent
  if(d&&d.n!==door){door=d.n;sound.play(d.open?'slide1':'slide0',{x:d.x,y:d.y,z:d.z,level:.5,ref:2.2,far:24})}
  if(meetAt===undefined){const five=(g.meet?.parked||[]).slice(0,5);meetAt=five.length?{x:five.reduce((a,c)=>a+c[1],0)/five.length,z:five.reduce((a,c)=>a+c[2],0)/five.length}:null}
  const friends=[];let rideSpeed=p.rideSpeed
  for(const [id,o] of safe(()=>g.friends?.(),null)||[])if(o.box&&o.car?.root?.visible!==false){
   friends.push({...o.box,id:'f'+id})
   if(id===ride)rideSpeed??=hypot(o.box.vx||0,o.box.vz||0)
  }
  const landed=landing;landing=0
  return {ear,water,hour:g.hour(),month:Math.floor(clock.now().date/30.42)%12+1,alt:p.air?p.alt:0,air:p.air,weather:w,weatherId:g.weather?.current,green,room,rainRoom:seat&&garage?'garage':seat&&under?'passage':room,inside,walls,roofs,canopy,standing,friends,
   people:life?.walkers||[],traffic,horn:life?.sound?.horn,car:life?.car,driving:!!p.driving,seat,rideSpeed:riding?rideSpeed||0:undefined,model:life?.vehicle?.userData?.key,pushed:!!p.pushed,
   walk:{x:p.x,y:p.feet??eye.y-1.6,z:p.z,landed,moved:moved<2?moved:0,run:p.running??(dt>0&&moved/dt>3.1&&moved<2),fall:p.fall,foot:p.foot,grounded:p.grounded!==false},
   floor:floor({hall,church,garage,snow:w.snow,wet:w.wet,cover:under,grass:safe(()=>g.grass(p.x,p.z),0)>0}),
   talking:p.talking||0,
   meet:meetAt?{...meetAt,car:g.meet.showcar}:null,trains:g.railway?.trains,gates:g.railway?.gates,solid:g.solid}
 }
 const sound=createSound({read})
 // Thunderstorms: the same bolts for all players (sound-storm.js). The flash is worked out in every
 // picture, also with the sound off, and the light reads it from scene.userData.lightning.
 const storm=sound.storm=createStorm({held:()=>clock.held.weather}),beat=sound.tick
 sound.tick=(dt,story,impact=0)=>{
  // Landing is a one-frame pulse. Hold it for the next spatial mix.
  landing=story||sound.paused||!sound.context?0:Math.max(landing,impact)
  city.scene.userData.lightning=storm.tick(g.cam.position,g.weather?.values?.rain||0,(bolt,what)=>sound.thunder(bolt,what))
  beat(dt,story)
 }
 // The horn of the player's own car.
 sound.horn=()=>{const c=g.life?.car;if(c)sound.play('tone3',{x:c.x,z:c.z,y:oldEye?g.cam.position.y-.4:1,level:.9,ref:5,far:160,rate:.96,bus:'own'})}
 return sound
}

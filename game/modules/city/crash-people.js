// The people inside the cars that were hit. The driver of a car from the traffic leans on the horn,
// puts the hazard lights on and says what they think. After a very hard hit the horn sticks.
//   const c=crashPeople({scene,play,say,ear})   c.tick(dt)
// car-world.js puts such a car into scene.userData.crash.manned the moment it leaves the traffic.
import {reaction} from './reactions.js'
const {hypot,min}=Math
export function crashPeople({scene,play=()=>null,say=()=>{},ear}){
 const list=[];let said=-9,clock=0
 function lights(w,on){const m=w.node?.material;for(const q of Array.isArray(m)?m:[m]){const s=q?.userData?.single?.carState?.value;if(s)s.z=min(.98,s.z%2)+(on?12:0)}}
 function tick(dt){
  clock+=dt
  const fresh=scene.userData.crash?.manned
  if(fresh?.length)for(const w of fresh.splice(0)){const hard=w.dents?.reduce((n,d)=>Math.max(n,d.depth),0)||0;list.push({w,t:0,hard,horns:hard>.62?1:1+(Math.random()*2|0),next:.35+Math.random()*.5,spoke:false,on:false});while(list.length>6)lights(list.shift().w,false)}
  for(let i=list.length-1;i>=0;i--){
   const c=list[i],{w}=c;c.t+=dt
   // Taken by the player, cleared away or cold.
   if(!w.node?.parent||w.left||w.car||c.t>70){lights(w,false);list.splice(i,1);continue}
   const p=ear(),d=hypot(w.x-p.x,w.z-p.z);if(c.t<.3)c.hard=w.dents?.reduce((n,q)=>Math.max(n,q.depth),0)||c.hard
   if(c.horns&&c.t>c.next){
    c.horns--;c.next=c.t+.9+Math.random()*1.2
    if(c.hard>.62)for(let k=0;k<5;k++)play('tone3',{x:w.x,z:w.z,y:1,level:.75,ref:6,far:170,rate:.94,delay:k*.92})
    else play('tone',{x:w.x,z:w.z,y:1,level:.7,ref:6,far:150})
   }
   if(!c.spoke&&c.t>1.5&&d<17&&c.hard<.62){c.spoke=true;if(clock-said>7){const r=reaction('nearmiss',null);if(r){said=clock;say('Vozač: „'+r.text+'“')}}}
   const on=c.t>1.1&&c.t%.76<.4;if(on!==c.on){c.on=on;lights(w,on)}
  }
 }
 return {tick,list}
}

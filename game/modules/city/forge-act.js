// What people can do, by name: the way from behaviour (crowd.js, resident-life.js, street-acts.js)
// to motion. The team that decides what somebody does only needs this file.
//   a.activity='news' | 'lean' | 'bus' | 'shelf' | 'window' | 'pay' | 'coffee' | 'smoke' | 'cower' | 'handsup'
//                       and as before '' | 'sit' | 'phone' | 'look' | 'flowers'      a changing row, no loop
//   gesture(a,'Point',time)                 something short, returns its seconds
//   startMove(a,'CarIn',time,{side:1})      something that moves the person, then every frame
//   if(moveOn(a,time))...                   writes a.x, a.z, a.turn; false when it is over
//   a.gazeAt=[x,z] or [x,y,z], a.watch=[x,z], a.scared=time+s with a.scaredOf=[x,z]
import {SECONDS,wayAt} from './forge-moves.js'
import {heightOf} from './people-pose.js'
// Seconds of the recordings that are played once and a half at most.
const RECORDED={Wave:2.8,WaveB:3.4,Nod:2,NodB:2.4,Shrug:1.8,Laugh:4,Clap:4,Cheer:4.5,CheerB:3.2,CheerC:4,Photo:5,Scratch:4,Hair:4,Leg:4.4}
const WAYS=['CarIn','CarOut','CarInL','CarOutL','DodgeL','DodgeR','JumpBack','StepBack','Hop','Vault']
export const MOTIONS={
 activities:['','sit','phone','look','flowers','news','lean','bus','shelf','window','pay','coffee','smoke','cower','handsup'],
 gestures:{...RECORDED,...Object.fromEntries(Object.entries(SECONDS).filter(([n])=>!WAYS.includes(n)))},
 moves:Object.fromEntries(WAYS.map(n=>[n,SECONDS[n]]))
}
export function gesture(a,name,time){
 const s=MOTIONS.gestures[name];if(!s||a.move)return 0
 a.gesture=name;a.gestureAt=time;a.gestureUntil=time+s
 return s
}
// side: 1 the car stands on the right of the person, -1 on the left.
export function startMove(a,name,time,{side=1}={}){
 if(side<0&&(name==='CarIn'||name==='CarOut'))name+='L'
 const s=MOTIONS.moves[name];if(!s)return 0
 a.gesture=a.gestureUntil=undefined
 a.move={name,at:time,until:time+s,x:a.x,z:a.z,turn:a.turn}
 return s
}
const way=[0,0]
export function moveOn(a,time){
 const m=a.move;if(!m)return false
 // The clips are written for legs of .895 m, bodies are a little longer or shorter.
 const set=a.body?.lib?.body.hip||.895,k=set/.895*heightOf(a),t=time-m.at
 wayAt(m.name,t,way)
 const s=Math.sin(m.turn),c=Math.cos(m.turn)
 // left of the person and ahead of him, in the town
 a.x=m.x+(-c*way[0]+s*way[1])*k;a.z=m.z+(-s*way[0]-c*way[1])*k;a.turn=m.turn;a.pace=a.gait=0
 if(t<0||time>=m.until){
  // Seated in the car the picture stays until somebody clears a.move.
  if(m.name.startsWith('CarIn'))m.done=true;else a.move=null
  return false
 }
 return true
}
export const endMove=a=>{a.move=null}

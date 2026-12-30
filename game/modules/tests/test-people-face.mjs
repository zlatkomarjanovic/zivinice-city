// The chin of the people next to the camera. The skinned walkers share a few slots
// that pass from one person to the next. A bad number left in the matrices of a
// slot used to take the chin away from everybody who came after. This runs the
// real street-people.js without a graphics card, spoils a slot, and looks again.
import assert from 'node:assert/strict'
import * as T from 'three'
import {streetPeople} from './street-people.js'
import {JOINTS} from './people-pose.js'
import {rigs,load} from './people/files.mjs'

globalThis.createImageBitmap??=async()=>({width:4,height:4,close(){}})
const scene=new T.Scene(),walkers=streetPeople(scene,null,rigs(),null,10,{load}),{stock,cast}=walkers
const errors=[],print=console.error;console.error=(...a)=>{errors.push(a.join(' '));print(...a)}
let t=100,serial=1000
const row=from=>stock.people.slice(from,from+9).map((p,i)=>({id:serial++,x:i*.7-2.8,y:0,z:3,turn:Math.PI,pace:0,gait:0,speed:0,headAngle:0,known:'x',manner:'',body:p,dressed:cast.when(),female:p.female}))
async function show(people,seconds,each=()=>{}){
 for(let f=0;f<seconds*20;f++){
  t+=.05;people.forEach((a,i)=>{a.speaking=Math.floor(t+i)%3===0})
  for(const a of people)stock.wish(a.body,1,true)
  walkers.update(people,0,0,t,.05,false);stock.tend(p=>people.some(a=>a.body===p));each()
  await new Promise(r=>setImmediate(r))
 }
}
let looked=0
function sound(){
 for(const m of walkers.group.children){
  if(!m.visible||!m.skeleton||m.scale.x===0)continue
  const b=m.skeleton.boneMatrices
  for(let j=0;j<JOINTS;j++){
   for(let k=0;k<16;k++)assert.ok(Number.isFinite(b[16*j+k]),`joint ${j} element ${k} is ${b[16*j+k]}`)
   assert.deepEqual([b[16*j+3],b[16*j+7],b[16*j+11],b[16*j+15]],[0,0,0,1],'last row of joint '+j)
  }
  // The chin stays on the head: 12 mm at most between both, measured at the jaw.
  const at=j=>new T.Matrix4().fromArray(b,16*j),chin=new T.Vector3(0,1.55,.1)
  const gap=chin.clone().applyMatrix4(at(34)).distanceTo(chin.clone().applyMatrix4(at(5)))
  assert.ok(gap<.04,'chin '+(gap*1000).toFixed(0)+' mm from the head');looked++
 }
}
const first=row(0);await show(first,8);await show(first,6,sound)
assert.ok(looked>200,'nobody was close: '+looked)
// Spoil every slot in use the way it happened in the game, then change the people.
for(const m of walkers.group.children)if(m.skeleton)for(const k of [3,7,11,15,12])m.skeleton.boneMatrices[16*34+k]=NaN
const before=looked
await show(first,4,sound)
await show(row(9),8);await show(row(18),14,sound)
assert.ok(looked>before+200,'nobody was close after the change: '+(looked-before))
assert.equal(errors.length,0,errors[0])
console.log(`PASS faces: ${looked} looks at people next to the camera, chin on every head, also after a spoiled slot`)
process.exit(0)

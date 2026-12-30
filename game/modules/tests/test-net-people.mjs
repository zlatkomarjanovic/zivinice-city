// The other players as the town draws them: real bodies from the stock, walking without jumps,
// their car as a solid box, gone when they
// leave. Runs the real street-people.js and net-people.js without a graphics card.
import assert from 'node:assert/strict'
import * as T from 'three'
import {streetPeople} from './street-people.js'
import {netPeople} from './net-people.js'
import {track} from './net-track.js'
import {CAST,bodyId,outfits,titleOf} from './join-cast.js'
import {STATES} from './net-protocol.mjs'
import {rigs,load} from './people/files.mjs'
import {isMinor} from './street-acts.js'
globalThis.createImageBitmap??=async()=>({width:4,height:4,close(){}})
const errors=[],print=console.error;console.error=(...a)=>{errors.push(a.join(' '));print(...a)}
const scene=new T.Scene(),neighbours=streetPeople(scene,null,rigs(),null,10,{load}),{stock}=neighbours
// Everybody on the list exists, has the right sex, is a grown-up and wears no uniform of the police.
for(const g of ['m','f'])for(const [id,title] of CAST[g]){
 const p=stock.people.find(p=>p.id===id);assert(p,id+' is missing in rigs.json');assert(title&&titleOf(id)===title)
 assert.equal(!!p.female,g==='f',id+' has the other sex');assert(!isMinor({body:p,child:false}),id+' is a minor');assert(p.role!=='police',id);assert(outfits(p).length>=1)
}
assert.equal(bodyId('nobody','f'),CAST.f[0][0])
const ears=new Map(),peers=new Map();let ms=1e6
const net={peers,now:()=>ms,on(k,f){if(!ears.has(k))ears.set(k,[]);ears.get(k).push(f)}},tell=(k,d)=>{for(const f of ears.get(k)||[])f(d)}
const cam=new T.PerspectiveCamera(60,1.6,.1,500);cam.position.set(0,1.7,8);cam.updateMatrixWorld()
const boxes=[],all=netPeople({scene,cam,neighbours,net,floor:()=>.15,ground:()=>0,align(o,x,z,yaw){o.position.set(x,.125,z);o.rotation.y=-yaw},boxes,root:null})
const p={id:'a1',name:'Azra',gender:'f',character:'azra',outfit:1,car:null,track:track()};peers.set(p.id,p);tell('joined',p)
let x=0,state='walk',t=100
const push=v=>{p.track.push(ms-40,[x,.15,0,Math.PI/2,v,STATES.indexOf(state),80],p.car?[.2,0,0,.3,1,0]:null,ms)}
async function run(seconds,v,look=()=>{}){
 let next=0
 for(let f=0;f<seconds*60;f++){
  ms+=1000/60;t+=1/60;x+=v/60;if(ms>=next){next=ms+120;push(v)}
  all.tick(1/60,{x:0,z:5});neighbours.update([...all.actors],0,5,t,1/60,false);stock.tend(b=>all.actors.some(a=>a.body===b));look()
  await new Promise(r=>setImmediate(r))
 }
}
await run(1.5,0);assert.equal(all.actors.length,1,'nobody is drawn');const a=all.actors[0];assert.equal(a.body.id,'azra')
let last=a.x,most=0,back=0;await run(4,1.4,()=>{most=Math.max(most,a.x-last);back=Math.min(back,a.x-last);last=a.x})
assert(a.x>4&&most<.05&&back>-.004,`walk: at ${a.x.toFixed(2)}, largest step ${most.toFixed(3)}, back ${back.toFixed(3)}`)
assert(a.pace===1&&a.distanceWalked>4,'the legs do not know that he walks')
console.log(`PASS walking: largest step in one picture ${(most*1000).toFixed(0)} mm (even pace is 23 mm)`)
state='idle';await run(.5,0)
// The car: a box for traffic and for the own car.
p.car={id:'tcar1',m:'m4',l:null};tell('car',p);state='drive';await run(1,8)
assert.equal(boxes.length,1,'no car');assert.equal(all.actors.length,1);assert.equal(all.actors[0].activity,'sit');assert.equal(all.actors[0].pace,0);assert(all.near(boxes[0].x+.5,boxes[0].z)&&!all.near(boxes[0].x+9,boxes[0].z))
const body={x:boxes[0].x,z:boxes[0].z+3.5,yaw:0,vx:0,vz:-9,r:0,mass:1500,k2:2,length:2.3,width:1};let felt=0
for(let i=0;i<30;i++){body.x+=body.vx/120;body.z+=body.vz/120;all.clash(1/120,body,{feel(v){felt=Math.max(felt,v)}})}
assert(felt>1&&body.vz>-6,'drove through the car, speed '+body.vz.toFixed(1))
console.log('PASS car: solid, a hit of 9 m/s leaves '+(-body.vz).toFixed(1)+' m/s, felt '+felt.toFixed(1))
const guest={...p,id:'a2',name:'Ena',car:null,driver:p.id,track:track()}
peers.set(guest.id,guest);tell('joined',guest)
guest.track.push(ms-40,[x,.15,0,Math.PI/2,8,STATES.indexOf('ride'),80],null,ms)
await run(.12,8);assert.equal(boxes.length,1);assert.equal(all.actors.length,2)
assert(all.actors.every(a=>a.activity==='sit'&&a.pace===0))
assert(Math.hypot(all.actors[0].x-all.actors[1].x,all.actors[0].z-all.actors[1].z)>.55)
peers.delete(guest.id);tell('left',guest)
console.log('PASS two seated bodies, distinct seats and one moving collision box')
p.car=null;tell('car',p);state='idle';await run(1,0);assert.equal(boxes.length,0);assert.equal(all.actors.length,1)
peers.delete('a1');tell('left',p);await run(.2,0);assert.equal(all.actors.length,0);assert.equal(all.all.size,0);assert(!scene.children.some(c=>c.name==='Auto igrača'))
assert.deepEqual(errors,[]);console.log('PASS leaving takes person and car away');process.exit(0)

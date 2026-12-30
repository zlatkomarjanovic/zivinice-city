// Jolt Physics as the game uses it: poles, heaps, walls, cars, the joint at a foot, time per step.
//   node --test test-jolt.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import Jolt from 'jolt-physics/wasm'
import {joltWorld,FIELDS,STILL,FREE} from './jolt-world.js'
const J=await Jolt(),seeded=(h=7)=>()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return (h>>>0)/4294967296}
const {hypot,sin,cos,abs,max,min,PI}=Math
// A square of ground with a slope and waves, and walls when wanted.
export function yard(options={},{hill=0,boxes=[]}={}){
 const w=joltWorld(J,options),n=32,size=48,heights=new Float32Array(n*n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[j*n+i]=hill*(sin(i*.5)+cos(j*.4))
 w.area('0',{x:-24,z:-24,size,n,heights,boxes});return w
}
const poses=(w,at=new Map())=>{const out=new Float32Array(FIELDS*600),n=w.read(out);for(let k=0;k<n;k++)at.set(out[k*FIELDS],out.slice(k*FIELDS+1,k*FIELDS+FIELDS));return at}
const run=(w,s,each)=>{const at=new Map();for(let k=0;k<s*60;k++){w.step(1/60);poses(w,at);each?.(at,k/60)}return at}

test('a pole with a bent foot falls, lies down and comes to rest',()=>{
 const w=yard();// The body begins a little above its joint: a pole that stands on the ground wedges itself there.
 w.spawn(1,{shape:{box:[.09,3.38,.09]},mass:130,kind:'pole',pose:[0,3.62,0,0,0,0,1],spin:[0,0,-.9],foot:{at:[0,0,0],bent:true,stay:2e5}})
 let done=0;const at=run(w,9,(a,t)=>{if(!done&&a.get(1)[13]&STILL)done=t})
 const p=at.get(1);console.log('   pole lies after',done.toFixed(2),'s, middle at',p[1].toFixed(3),'m, foot moved by',(abs(hypot(p[0],p[1],p[2])-3.62)).toFixed(3))
 assert(done>1&&done<6,'rest after '+done);assert(p[1]>.02&&p[1]<.25);assert(p[0]>3.4&&p[0]<3.7,'about its foot');w.dispose()
})
test('the joint at the foot bears a push and breaks at a blow',()=>{
 const w=yard();const pole=id=>w.spawn(id,{shape:{box:[.09,3.38,.09]},mass:130,kind:'pole',pose:[id*4,3.62,0,0,0,0,1],foot:{at:[id*4,.02,0],force:4e4,torque:9e3,stay:3e4}})
 pole(1);pole(2);run(w,.5);w.push(1,[60,0,0],[4,.6,0]);w.push(2,[2600,0,0],[8,.6,0]);const at=run(w,5)
 assert(at.get(1)[1]>3.5,'a push does not fell it');assert(at.get(2)[1]<.6,'a blow does: '+at.get(2)[1]);assert(at.get(2)[13]&FREE);w.dispose()
})
test('200 pieces in a heap lie still, none sinks, the energy never grows',()=>{
 const w=yard({budget:220}),r=seeded();let id=0
 for(let k=0;k<200;k++)w.spawn(++id,{shape:{box:[.12+r()*.3,.06+r()*.2,.1+r()*.22]},kind:['brick','concrete','wood'][k%3],pose:[(r()-.5)*3,.5+k*.045,(r()-.5)*3,r(),r(),r(),r()],spin:[r()*2,r()*2,r()*2]})
 let e=w.energy(),grown=0,rest=0;const from=e
 const at=run(w,16,(a,t)=>{const now=w.energy();grown=max(grown,now-e);e=min(e,now);if(!rest&&w.active===0)rest=t})
 let low=9;for(const p of at.values())low=min(low,p[1])
 console.log('   heap: energy',from.toFixed(0),'to',e.toFixed(0),'J, largest growth',grown.toFixed(1),'J, all still after',rest.toFixed(1),'s, still awake',w.active,', lowest middle',low.toFixed(3),', lifted',w.rescued)
 assert(grown<from*.004,'grown '+grown);assert(low>.02);assert.equal(w.rescued,0);assert(w.active<=6);w.dispose()
})
test('waves of ground carry what lies on them, fast thin pieces do not go through',()=>{
 const w=yard({},{hill:.6}),r=seeded(5)
 for(let k=1;k<=60;k++)w.spawn(k,{shape:{box:k%2?[.5,.02,.06]:[.2,.2,.2]},kind:'wood',pose:[(r()-.5)*14,6+r()*4,(r()-.5)*14,0,0,0,1],velocity:[(r()-.5)*6,-30,(r()-.5)*6],spin:[r()*9,r()*9,r()*9]})
 const at=run(w,10);let worst=9;for(const p of at.values())worst=min(worst,p[1]-w.heightAt(p[0],p[2]))
 console.log('   lowest middle over the ground',worst.toFixed(3),'m, lifted',w.rescued);assert(worst>-.05);w.dispose()
})
test('walls hold what flies against them',()=>{
 const w=yard({},{boxes:[5,2,0,.15,2,8,0]});for(let k=1;k<=20;k++)w.spawn(k,{shape:{box:[.15,.1,.1]},kind:'brick',pose:[0,1+k*.1,(k-10)*.4,0,0,0,1],velocity:[25,1,0]})
 const at=run(w,5);for(const [k,p] of at)assert(p[0]<4.95,k+' at '+p[0]);w.dispose()
})
test('a car pushes a bin away and loses the speed that the bin gets',()=>{
 const w=yard();w.spawn(1,{shape:{cylinder:[.3,.5]},mass:90,kind:'bin',pose:[0,.52,-3,0,0,0,1]});run(w,1)
 const c={x:0,y:0,z:6,yaw:0,vx:0,vz:-12,hl:2.2,hw:.9,mass:1450};let lost=0
 const at=new Map();for(let k=0;k<90;k++){w.car('own',c);w.step(1/60);for(const l of w.losses){c.vz+=l.z;lost+=l.z}c.z+=c.vz/60;poses(w,at)}
 const v=at.get(1);console.log('   car 12 m/s, lost',lost.toFixed(2),'m/s, bin now at',v[2].toFixed(1),'m');assert(lost>.3&&lost<2.5,'lost '+lost);assert(v[2]<-6);assert(w.contacts!==undefined);w.dispose()
})
test('contacts say how hard',()=>{
 const w=yard(),heard=[];w.spawn(1,{shape:{box:[.3,.3,.3]},mass:50,kind:'concrete',pose:[0,3.3,0,0,0,0,1]});for(let k=0;k<120;k++){w.step(1/60);heard.push(...w.contacts)}
 assert(heard.length>0&&heard.length<20);assert(abs(heard[0].speed-hypot(7.67))<.6,'speed '+heard[0].speed);assert.equal(heard[0].kind,'concrete');w.dispose()
})
test('the budget takes the oldest one that lies still, the rest stays',()=>{
 const w=yard({budget:20});for(let k=1;k<=20;k++)w.spawn(k,{shape:{box:[.2,.2,.2]},pose:[k-10,.25,0,0,0,0,1]});run(w,3);for(let k=21;k<=30;k++)w.spawn(k,{shape:{box:[.2,.2,.2]},pose:[k-25,3,2,0,0,0,1]})
 assert.equal(w.size,20);assert(!w.list.has(1)&&w.list.has(30));const out=new Float32Array(FIELDS*60);const n=w.read(out);assert(n>=20);w.dispose()
})
test('between two steps the bodies are drawn on their way',()=>{
 const w=yard();w.spawn(1,{shape:{box:[.2,.2,.2]},pose:[0,3,0,0,0,0,1],velocity:[6,3,0]});const xs=[];for(let k=0;k<72;k++){w.step(1/144);xs.push(poses(w).get(1)[0])}
 const d=xs.slice(9).map((x,i)=>x-xs[i+8]);assert(max(...d)-min(...d)<.004,'uneven '+(max(...d)-min(...d)));w.dispose()
})
test('time for a step with 50, 200 and 500 bodies',()=>{
 for(const n of [50,200,500]){
  const w=yard({budget:n}),r=seeded(3);for(let k=0;k<n;k++)w.spawn(k+1,{shape:{box:[.1+r()*.3,.06+r()*.2,.1+r()*.2]},kind:'brick',pose:[(r()-.5)*8,.4+k*.02,(r()-.5)*8,r(),r(),r(),r()]})
  const out=new Float32Array(FIELDS*600),spent=[],at=process.cpuUsage(),began=performance.now();let busy=0
  for(let k=0;k<150;k++){const t=performance.now();w.step(1/60);w.read(out);spent.push(performance.now()-t);if(w.active>n/2)busy++}
  const cpu=process.cpuUsage(at);spent.sort((a,b)=>a-b)
  console.log('  ',n,'bodies: middle',spent[75].toFixed(2),'ms, 95 of 100 below',spent[142].toFixed(2),'ms, processor',((cpu.user+cpu.system)/1e3/150).toFixed(2),'ms a step,',busy,'of 150 steps with most awake, memory',(w.memory/1e6).toFixed(0),'MB')
  assert(spent[75]<30);w.dispose()
 }
})

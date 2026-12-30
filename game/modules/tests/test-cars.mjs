// Driving figures of every class, drift, long frames, hits between cars, walls, poles that give
// way, dents, and cars of the street that the player takes and leaves. No GPU needed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createCar,slipCurve} from './car-physics.js'
import {SPECS,specOf} from './car-specs.js'
import {slide as hang,go} from './driver-keys.mjs'
import {body,meet,collide,slide,coast,momentum,energy,inertiaOf} from './car-bodies.js'
const {abs,hypot,sin,cos,PI}=Math
const run=(c,s,t,q=0,h=false,hz=60)=>{for(let i=0;i<Math.round(s*hz);i++)c.step(1/hz,t,q,h);return c}
// ---- figures: [0 to 100 in s, top in km/h, 100 to 0 in m], each from .. to ----
const RANGE={micro:[[25,55],[98,125],[40,65]],sport:[[2.9,6.6],[242,350],[29,40]],car:[[6.5,13],[165,250],[36,49]],small:[[10,20],[140,185],[38,55]],heavy:[[7,13],[165,250],[36,46]],van:[[13,22],[140,170],[42,54]],truck:[[0,99],[85,115],[45,65]]}
const CLASS={scania:'truck',punto:'small',fiat126:'micro',m4:'sport',e46:'sport',bmw4:'sport',italia:'sport',huracan:'sport',clio:'small',felicia:'small',zastava:'small',van:'van',truck:'truck',bus:'truck',x1:'heavy',x6:'heavy',q5:'heavy',q7:'heavy',q8:'heavy',tiguan:'heavy',duster:'heavy',tucson:'heavy'}
const rows=[]
for(const m of Object.keys(SPECS)){
 const c=createCar({spec:specOf(m)}),[a,b,d]=RANGE[CLASS[m]||'car'];let t=0,over=0,shifts=0,last=1
 while(c.speed<100/3.6&&t<45){
  c.step(1/120,1);t+=1/120
  over=Math.max(over,c.rpm/c.spec.redline);if(c.gear!==last){assert(c.gear===last+1,m+' jumps to gear '+c.gear);last=c.gear;shifts++}
 }
 const hundred=t;run(c,80,1);const top=c.speed*3.6
 // The three dials belong together: rpm = speed times the gear.
 const wheel=c.speed/c.spec.radius*c.spec.ratio[c.gear-1]*30/PI
 assert(abs(c.rpm-Math.min(wheel,c.spec.redline*1.02))<c.spec.redline*.03,m+' rpm '+c.rpm+' of '+wheel)
 assert(over<=1.021&&shifts>=1,m+' rpm '+over)
 c.reset();c.u=c.speed=100/3.6;const z=c.z;for(let i=0;i<1200&&c.speed>.05;i++)c.step(1/120,-1)
 const brake=z-c.z
 assert(hundred>a[0]&&hundred<a[1]||a[1]===99,m+' 0 to 100 in '+hundred.toFixed(1))
 assert(top>b[0]&&top<b[1],m+' top '+top.toFixed(0));assert(brake>d[0]&&brake<d[1],m+' stops in '+brake.toFixed(1))
 // A steady bend: the car pulls the g its tyres have and stays under control.
 c.reset();c.u=c.speed=15;run(c,1.6,.4,.6);assert(abs(c.slip)<.2&&!c.drifting,m+' slides in a bend: '+c.slip)
 rows.push(m+' '+hundred.toFixed(1)+' s '+top.toFixed(0)+' km/h '+brake.toFixed(0)+' m')
}
console.log('PASS   '+rows.length+' cars, 0 to 100, top speed, 100 to 0:\n       '+rows.join(', '))
// The tyre: a peak near eight degrees and a fall behind it.
{let best=0,at=0;for(let a=0;a<1;a+=.005)if(slipCurve(a)>best){best=slipCurve(a);at=a}
assert(at>.1&&at<.18&&slipCurve(1)<.85*best&&slipCurve(1)>.7*best&&slipCurve(-.1)===-slipCurve(.1))}
// ---- drift: the handbrake starts it, a driver with power and countersteering holds it, letting go ends it ----
for(const m of ['m4','e46','bmw4','merc','italia']){
 const c=createCar({spec:specOf(m)});c.u=c.speed=62/3.6;let kick=0;go(c,.55,(c,t)=>[0,1,t>.1],c=>{kick=Math.min(kick,c.slip)})
 let low=0,high=-9,flying=0;go(c,3.6,hang(.42),(c,t)=>{kick=Math.min(kick,c.slip);if(t>1.5){low=Math.min(low,c.slip);high=Math.max(high,c.slip);if(c.drifting)flying+=1/120}})
 assert(kick<-.22&&kick>-.95,m+' handbrake '+kick)
 assert(low>-.75&&(m==='italia'||high<-.04)&&flying>1.5,m+' holds '+low+' to '+high+' for '+flying)
 assert(c.speed>6,m+' keeps going '+c.speed)
 run(c,2,.6);assert(abs(c.slip)<.04&&!c.drifting,m+' after '+c.slip)
}
// A driven front axle pulls the car straight again.
{const c=createCar({spec:specOf('golf4')});run(c,4,1);run(c,.8,1,1,true);run(c,1.5,1,.75);assert(abs(c.slip)<.2,'front drive '+c.slip)}
// Weight moves: the nose dives under the brakes and the body leans out of the bend.
{const c=createCar();run(c,2,1);assert(c.pitch>.004);run(c,.6,-1);assert(c.pitch<-.01);c.reset();c.u=c.speed=16;run(c,.8,.3,1);const right=c.roll;assert(abs(right)>.01);c.reset();c.u=c.speed=16;run(c,.8,.3,-1);assert(abs(c.roll+right)<1e-6)}
// A kerb under one side shakes the car and the springs calm it.
{const c=createCar({ground:(x,z)=>z<-30?.13:0});c.u=c.speed=12;let most=0;for(let i=0;i<360;i++){c.step(1/120,.2);most=Math.max(most,abs(c.heave)+abs(c.pitch))}
assert(most>.02&&most<.2&&abs(c.heave)<.01,'kerb '+most+' '+c.heave)}
// ---- no frame is too long, no input too strange ----
for(const dt of [.0001,.05,.3,5,NaN,-1,Infinity]){
 const c=createCar({ground:(x,z)=>sin(x)*.1});c.u=c.speed=60
 for(let i=0;i<200;i++)c.step(dt,[1,-1,NaN,.4][i%4],[1,-1,0,NaN][(i>>3)%4],i%50>30)
 for(const [k,v] of Object.entries(c))if(typeof v==='number')assert(Number.isFinite(v),k+' at dt '+dt)
}
console.log('PASS   drift under control, load transfer, kerbs, long frames')
// ---- two cars ----
// Momentum and angular momentum stay, energy only goes down, for any angle of the hit.
let hits=0
for(let i=0;i<4000;i++){
 const q=k=>{const v=sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
 const make=k=>{const l=2+q(k)*.5,w=.85+q(k+1)*.2;return body({x:(q(k+2)-.5)*5,z:(q(k+3)-.5)*5,yaw:q(k+4)*7,vx:(q(k+5)-.5)*50,vz:(q(k+6)-.5)*50,r:(q(k+7)-.5)*3,mass:900+q(k+8)*1500,length:l,width:w,k2:inertiaOf(l,w)})}
 const a=make(0),b=make(20),m=meet(a,b);if(!m.hit)continue
 // The contact lies in or at both cars.
 for(const c of [a,b]){const dx=m.x-c.x,dz=m.z-c.z,f=dx*sin(c.yaw)-dz*cos(c.yaw),s=dx*cos(c.yaw)+dz*sin(c.yaw);assert(abs(f)<=c.length+m.depth+1e-6&&abs(s)<=c.width+m.depth+1e-6,'contact outside')}
 const before=momentum(a,b),e=energy(a,b),hit=collide(a,b,m.nx,m.nz,m.x,m.z,.15,.35),after=momentum(a,b)
 for(let k=0;k<3;k++)assert(abs(after[k]-before[k])<1e-6*(1+abs(before[k])+3e4),'momentum '+k)
 assert(energy(a,b)<=e*(1+1e-9),'energy grew');if(hit.impulse)hits++
}
assert(hits>300,hits)
// Head to tail at 15 m/s: the player keeps a good part, the other car takes the rest and stops.
{
 const L=2.2,a=body({z:L*2,vz:-15,mass:1600,length:L,k2:2}),b=body({mass:1400,length:L,k2:2}),m=meet(a,b,0,L*2-.01)
 collide(a,b,m.nx,m.nz,m.x,m.z,.1);assert(a.vz<-5&&a.vz>-9&&b.vz<a.vz&&abs(b.r)<.01,a.vz+' '+b.vz)
 let t=0;while(b.awake&&t<20){coast(b,1/120);b.x+=b.vx/120;b.z+=b.vz/120;t+=1/120}
 assert(!b.awake&&t>.8&&t<6&&b.z<-5,'comes to rest after '+t.toFixed(1)+' s at '+b.z.toFixed(1))
 // On the corner it spins.
 const c=body({mass:1400,length:L,k2:2}),d=body({x:1.4,z:L*2-.02,vz:-15,mass:1600,length:L,k2:2}),n=meet(d,c);collide(d,c,n.nx,n.nz,n.x,n.z,.1);assert(abs(c.r)>.6,'spin '+c.r)
}
// ---- walls ----
for(const angle of [.1,.25,.45]){
 const at=(x,z)=>x>5?{whole:true}:null,b=body({vx:20*sin(angle),vz:-20*cos(angle),yaw:angle})
 for(let i=0;i<500&&!b.stuck;i++)slide(b,1/120,at);assert(b.stuck)
 assert(abs(b.vz)>.97*20*cos(angle)&&b.vx<=1e-9,'glance '+angle+' leaves '+b.vz+' '+b.vx)
}
// A pole that breaks takes its share of the energy and the car goes on through.
for(const absorb of [.1,.4]){
 let up=true;const at=(x,z)=>up&&z<-5&&z>-5.6?{kind:'lamp',x,z}:null,b=body({vz:-18})
 for(let i=0;i<120;i++)slide(b,1/120,at,()=>{up=false;return {absorb}})
 assert(b.z<-10&&abs(hypot(b.vx,b.vz)-18*Math.sqrt(1-absorb))<.01,'through the pole')
}
console.log('PASS   '+hits+' hits keep momentum, cars come to rest, walls take the normal part only, poles give way')
// ---- the street ----
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {useKit} from './car-kit.js'
import {useFleet,fleetModels,fleetSize} from './fleet.js'
import {populate} from './life.js'
import {HINT,LEFT} from './car-world.js'
const models=new Map()
for(const name of ['car_fleet','car_e46']){
 const b=readFileSync('../Assets/Kit/'+name+'.glb'),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 scene.updateMatrixWorld(true);models.set(name,{scene})
}
const kit={models,has:n=>models.has(n),get:n=>{const s=models.get(n).scene;return n==='car_fleet'?s:(s.getObjectByName('LOD0')||s).clone()}}
useKit(kit);useFleet(kit)
const scene=new T.Scene(),said=[],events=[],bays=Array.from({length:18},(_,i)=>[i*6,-20,0])
const camera=new T.PerspectiveCamera(60,1,.1,900);camera.position.set(0,2,0)
let kiosk=false
const life=populate({D:{roads:[['road',7,[[-60,40],[200,40]],'',false]]},scene,cam:camera,ground:()=>0,blocked:(x,z)=>z<-80||kiosk&&abs(x)<.95&&abs(z+21.6)<.65,models:{pooled:true},parking:{cars:bays,fences:[],level:()=>0},impact:e=>{events.push(e)}})
scene.userData.carjack=e=>said.push(e)
const tick=(x,z,yaw,driving)=>life.tick(0,1/60,x,z,yaw,driving,false)
tick(0,0,0,false)
const drive=(s,t,q=0,h=false)=>{for(let i=0;i<s*60;i++){const c=life.car.step(1/60,t,q,h);tick(c.x,c.z,c.yaw,true)}}
const enter=(x,z)=>{const p=life.takeCar(x,z);if(!p)return null;life.leaveCar(false);life.car.reset(p.x,p.z,p.yaw);tick(p.x,p.z,p.yaw,true);return p}
const exit=()=>{const c=life.car,at=life.exitPoint(c.x,c.z,c.yaw);life.leaveCar(true);tick(at[0],at[1],c.yaw,false);return at}
const hero=scene.getObjectByName('Player car')
assert(hero&&!life.carNear(0,0)&&life.carHint(0,0)==='','no car at the origin')
const bay=life.carNear(1.6,-20);assert(bay&&!bay.disabled&&life.nearCar(0,-20))
assert.equal(life.carHint(1.6,-20),HINT);assert.equal(life.conversation(1.6,-20),HINT)
// A counter across the bumper must not swallow a car or trigger a garage swap.
kiosk=true
assert.equal(life.carNear(1.6,-20),null)
assert.equal(life.takeCar(1.6,-20),null)
assert(!bay.disabled&&hero.userData.own)
kiosk=false
const p=enter(1.6,-20);assert(p&&hypot(p.x,p.z+20)<.4&&hero.visible)
assert(bay.disabled&&!life.nearCar(0,-20),'the bay is empty')
assert.equal(hero.userData.key,bay.look.model)
// Same car in the same paint, and it drives with its own figures.
const paint=(()=>{let f;hero.traverse(o=>{if(o.isMesh&&Array.isArray(o.material))f??=o});return f})().material[0].userData.single.carPaint.value;assert(abs(paint.x-bay.look.r)<1e-6&&abs(paint.z-bay.look.b)<1e-6)
assert.equal(life.car.spec.title,SPECS[bay.look.model].title);assert(life.car.spec.length<2.6)
drive(1.9,.8);assert(life.car.z<-22,'moved to '+life.car.x+' '+life.car.z+' '+life.car.speed+' '+hero.userData.key+' wrecks '+life.wrecks.length);const there=[life.car.x,life.car.z]
drive(2,0,0,true);const stop=[life.car.x,life.car.z],out=exit()
assert(!hero.visible&&life.wrecks.length===1&&life.wrecks[0].left&&hypot(life.wrecks[0].x-stop[0],life.wrecks[0].z-stop[1])<.01)
assert(life.nearCar(...stop)&&life.collision(...stop,0)&&!life.nearCar(...out),'the left car is solid')
const left=life.wrecks[0];assert.equal(left.node.parent,scene);assert(life.carNear(...out)===left)
// It can be taken again.
assert(enter(...out)&&!life.wrecks.length);exit()
// Many left cars, but not without end, and never on top of each other.
let taken=1
for(let i=1;i<16;i++){const b=life.carNear(i*6+1.5,-20);assert(b,'bay '+i);if(enter(i*6+1.5,-20)){taken++;drive(1.4,-1);drive(1.2,0,0,true);exit()}}
assert(life.wrecks.filter(w=>w.left).length===LEFT&&taken===16,'left '+life.wrecks.length)
assert.equal(hero.children.length,1,'only the shadow is left in the garage')
// The own car comes back when none is near.
life.car.use(SPECS.bus);life.ownCar();assert.equal(life.car.spec.title,SPECS.e46.title);assert.equal(hero.userData.key,'e46');assert(hero.userData.own)
life.leaveCar(false);life.car.reset(0,20,0);tick(0,20,0,true);assert(hero.visible&&hero.children.length===2)
assert.equal(life.car.spec.title,SPECS.e46.title)
console.log('PASS   '+taken+' parked cars taken, driven and left, at most '+LEFT+' stay')
// ---- a hit on the street: both cars move, momentum goes over ----
life.restore();assert(!life.wrecks.length&&life.nearCar(0,-20)&&life.nearCar(6,-20),'all cars back in the bays')
{
 const c=life.car.reset(6,-8,0);c.u=c.speed=16;events.length=0
 let v=0;for(let i=0;i<60;i++){const was=c.speed;c.step(1/60,0);if(life.wrecks.length&&!v)v=c.speed;tick(c.x,c.z,c.yaw,true)}
 const w=life.wrecks[0];assert(w&&v>4&&v<12,'the player keeps '+v)
 assert(w.z<-21&&!w.dents&&!c.dents&&!events.length,'pushed, never broken')
 for(let i=0;i<360;i++)tick(c.x,c.z,c.yaw,false);assert(!w.awake,'it comes to rest')
 console.log('PASS   a hit at 16 m/s leaves the player '+v.toFixed(1)+' m/s')
}
// Every model of the fleet can be driven.
{
 const {root}=(await import('./player-car.js')).playerCar()
 for(const m of fleetModels()){const {carLook}=await import('./fleet.js'),car=root.userData.build({model:m,look:carLook(7,m)});assert(SPECS[m],m+' has no figures');assert(car.root.children.length>=5,m);assert.equal(car.mid,fleetSize(m).mid,m+' preview and driving axles agree')}
 console.log('PASS   '+fleetModels().length+' models of the fleet have figures and a driven body')
}

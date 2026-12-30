// The computed engines: they fire as often as real ones, are more than a few pure tones, change
// with load, close on themselves, and the voice in the game follows revolutions, load and shocks.
import assert from 'node:assert/strict'
import * as shop from './engine-sound.js'
import {SPECS,specOf} from './car-specs.js'
import {createCar} from './car-physics.js'
import {createEngine} from './sound-engine.js'
import {createScene} from './sound-scene.js'
import {random} from './sound-mix.js'
import * as synth from './sound-synth.js'
import {liveText,liveLimit,startLive,PROCESSOR} from './sound-live.js'
import {rms,centre,shrill,seam,spectrum,power as band} from './sound/analyse.mjs'
const {engine,motor,anchors,KIND,between,engineOf}=shop,sr=32000
const amp=(x,f)=>{const w=2*Math.PI*f/sr,c=2*Math.cos(w);let a=0,b=0;for(const v of x){const t=v+c*a-b;b=a;a=t}return 2*Math.sqrt(Math.max(0,a*a+b*b-c*a*b))/x.length}
const power=x=>x.reduce((s,v)=>s+v*v,0)/x.length,join=(a,b,g=.45)=>a.map((v,i)=>v+b[i]*g)
// An engine that has run for .4 s, then `seconds` of it: [tail pipe, engine bay].
const listen=(kind,rpm,load,seconds=1.5,seed=7)=>{const m=motor(sr,kind,seed),n=Math.round(sr*(seconds+.4)),a=new Float32Array(n),b=new Float32Array(n);m.set(rpm,load);m.run(a,b,n,rpm,load);return [a.subarray(sr*.4),b.subarray(sr*.4)]}
for(const s of Object.values(SPECS))assert.ok(KIND[s.sound||'i4'],s.title+' has an engine sound')
const worst={over:-99},bright={}
for(const [kind,k] of Object.entries(KIND)){
 const list=anchors(kind),n=k.fire.length
 assert.ok(list[0]===k.idle&&list.at(-1)>k.red*.94&&list.length<=8,kind);for(let i=1;i<list.length;i++)assert.ok(list[i]/list[i-1]<1.6,kind+' is never bent far')
 // Loops for cars far away: they close without a click, at every speed, with and without load.
 for(const i of [0,list.length>>1,list.length-1])for(const load of [0,1]){
  const x=engine(sr,kind,list[i],load),q=seam(x,sr);let sum=0,peak=0;for(const v of x){assert.ok(Number.isFinite(v));sum+=v;peak=Math.max(peak,Math.abs(v))}
  assert.ok(peak<.6&&Math.abs(sum/x.length)<1e-3&&q.burst<3.2&&x.length>sr*3,`${kind} ${list[i]} closes on itself: ${q.burst.toFixed(1)}`)
 }
 // The running engine turns at the speed it is told: its tones stand at the orders of the crank.
 for(const rev of [.12,.5,.92]){
  const rpm=Math.round(k.idle+(k.red-k.idle)*rev),turn=rpm/60,fire=turn*n/2,[a,b]=listen(kind,rpm,1),full=join(a,b),shut=join(...listen(kind,rpm,0))
  const at=f=>{let s=0;for(let o=1;o<=8;o++)s+=amp(full,f*o)**2;return s}
  for(const off of [.94,1.06])assert.ok(at(fire)>4*at(fire*off),`${kind} fires at ${fire.toFixed(0)} Hz with ${rpm} rpm, not at ${(fire*off).toFixed(0)}`)
  // Cylinders differ a little, and there is breath beside the tones.
  let half=0;for(let o=1;o<=n*6;o++)if(o%n)half+=amp(full,turn*o/2)**2;assert.ok(half>at(fire)*.002,kind+' cylinders differ')
  // Open throttle: brighter than the overrun at the same speed.
  const open=band(spectrum(full,sr),900,6000)/band(spectrum(shut,sr),900,6000);assert.ok(open>(k.knock>.5&&rev<.3?1.05:1.5),`${kind} ${rpm} opens under load ${open.toFixed(2)}`)
  // All engines are about equally strong before the mix: no resonance jumps out of it.
  for(const x of [a,b])assert.ok(rms(x)>.025&&rms(x)<.25,`${kind} ${rpm} level ${rms(x)}`)
  for(const x of [full,shut]){const h=shrill(x,sr);if(h.over>worst.over)Object.assign(worst,h,{kind,rpm});assert.ok(h.over<6&&h.level<-34,`${kind} ${rpm} has a tone at ${h.at|0} Hz, ${h.over.toFixed(1)} dB over its surroundings`)}
  bright[kind]=(bright[kind]||0)+Math.round(centre(full,sr)/3)
 }
}
// Profiles are really different: a bus growls, a sports car sings, a diesel knocks at idle.
assert.ok(bright.v8>1.3*bright.hd&&bright.v8>1.35*bright.i4&&bright.i6t>1.1*bright.i4,JSON.stringify(bright))
{const clatter=k=>{const x=join(...listen(k,KIND[k].idle,.1,2),1),s=spectrum(x,sr);return band(s,900,4200)/band(s,25,16000)};assert.ok(clatter('tdi')>1.6*clatter('i4')&&clatter('hd')>1.6*clatter('i6'),'a diesel knocks at idle')}
// With the throttle shut the pulses are uneven, under load they are even. At idle most uneven.
{const sway=(rpm,load)=>{const x=listen('i4',rpm,load,4)[0],w=30/rpm*sr,v=[];for(let i=0;(i+1)*w<x.length;i++)v.push(rms(x,Math.round(i*w),Math.round((i+1)*w)));const m=v.reduce((s,q)=>s+q)/v.length;let d=0;for(let i=4;i<v.length;i++)d+=(v[i]-v[i-4])**2;return Math.sqrt(d/v.length)/m},a=sway(3000,0),b=sway(3000,1),c=sway(800,.05);assert.ok(a>1.2*b&&c>1.3*b,[a,b,c]+'')}
// Two of the same type do not sound alike, and an engine never repeats itself.
{const [a]=listen('i4',2400,.6,1,7),cycle=120/2400*sr,x=a.subarray(0,8000),y=a.subarray(cycle*8,cycle*8+8000);let d=0;for(let i=0;i<8000;i++)d+=(x[i]-y[i])**2;assert.ok(d/8000>power(x)*.004,'no cycle comes twice')
 const p=engineOf('golf4',SPECS.golf4,1),q=engineOf('golf4',SPECS.golf4,2);assert.ok(p.kind==='tdi'&&p.tune!==q.tune&&Math.abs(p.tune-1)<.08);assert.equal(engineOf('fiat126',SPECS.fiat126).kind,'i2');assert.equal(new Set(Array.from({length:23},(_,i)=>engineOf('nepoznat',null,i).kind)).has('i3'),true);assert.equal(engineOf('kamion',null,3,true).kind,'hd')}
// From idle to the red line in one pull, a change of gear, and down again: no click, no jump.
{const m=motor(sr,'i6t'),out=[];m.set(800,0);let seen=0
 const go=(s,r,l,pop=0)=>{const n=Math.round(s*sr/128);const r0=m.rpm;for(let i=1;i<=n;i++){const a=new Float32Array(128),b=new Float32Array(128);m.run(a,b,128,r0+(r-r0)*i/n,l,pop);out.push(join(a,b));seen++}}
 go(.4,800,.05);go(1.6,7000,1);go(.12,5000,.04);go(1,6800,1);go(1.6,1500,0,.8);go(.6,800,.05)
 const x=new Float32Array(seen*128);out.forEach((v,i)=>x.set(v,i*128));let top=0;for(const v of x){assert.ok(Number.isFinite(v));top=Math.max(top,Math.abs(v))}
 assert.ok(top<1.6,'peak '+top);const h=shrill(x,sr);assert.ok(h.over<6,'a pull through the gears has no whistle')}
// It costs little enough for several engines at a time.
let cost=0
{const m=motor(sr,'v10'),a=new Float32Array(128),b=new Float32Array(128);m.set(5000,.7);for(let i=0;i<1500;i++)m.run(a,b,128,5000,.7);cost=Infinity;for(let k=0;k<5;k++){const t=performance.now();for(let i=0;i<250;i++)m.run(a,b,128,5000,.7);cost=Math.min(cost,performance.now()-t)};assert.ok(cost<160,cost+' ms for a second of sound')}
// The audio thread gets the text of the shop: it must run alone, follow its parameters and end.
{let made=null,name='';class Base{constructor(){this.port={}}}
 new Function('AudioWorkletProcessor','registerProcessor','sampleRate',liveText())(Base,(n,c)=>{name=n;made=c},sr);assert.equal(name,PROCESSOR);assert.deepEqual(made.parameterDescriptors.map(p=>p.name),['rpm','load','pop'])
 const p=new made({processorOptions:{kind:'i4',seed:3,tune:1,rpm:3000}}),one=(r,l)=>{const o=[new Float32Array(128),new Float32Array(128)];assert.equal(p.process([],[o],{rpm:[r],load:[l],pop:[0]}),true);return o}
 let e=0;for(let i=0;i<200;i++)for(const v of one(3000,.8)[0]){assert.ok(Number.isFinite(v));e+=v*v}assert.ok(e/25600>1e-3);p.port.onmessage({data:'end'});assert.equal(p.process([],[[new Float32Array(128)]],{}),false)
 assert.ok(liveLimit(2)===1&&liveLimit(20)>liveLimit(4));assert.equal(await startLive({}),null,'an old browser plays loops')}
{const l=anchors('i6');for(let r=500;r<9000;r+=37){const {i,a,b}=between(l,r);assert.ok(i>=0&&i<l.length-1&&Math.abs(a*a+b*b-1)<1e-9)}}
for(const f of ['starter','crackle','blowoff','crash','clunk']){const x=shop[f](sr);assert.ok(x.every(Number.isFinite)&&Math.max(...x.map(Math.abs))<=1&&Math.abs(x.at(-1))<.02,f)}

// ---- the voice, driven by the real physics ----
class Context{
 constructor(){this.sampleRate=8000;this.currentTime=0;this.destination={};this.running=0;this.most=0}
 param(v=0){return {value:v,setTargetAtTime(x){assert.ok(Number.isFinite(x));this.value=x}}}
 node(o={}){return {connect(){},disconnect(){},...o}}
 createGain(){return this.node({gain:this.param(1)})}createStereoPanner(){return this.node({pan:this.param()})}createChannelMerger(){return this.node()}createConvolver(){return this.node()}
 createBiquadFilter(){return this.node({frequency:this.param(),Q:this.param(),gain:this.param()})}
 createDynamicsCompressor(){return this.node(Object.fromEntries(['threshold','knee','ratio','attack','release'].map(k=>[k,this.param()])))}
 createBuffer(c,n,sr){const d=Array.from({length:c},()=>new Float32Array(n));return {numberOfChannels:c,length:n,sampleRate:sr,duration:n/sr,getChannelData:i=>d[i],copyToChannel(x,i){d[i].set(x)}}}
 createBufferSource(){const c=this;return this.node({playbackRate:this.param(1),start(){this.on=1;c.running++;c.most=Math.max(c.most,c.running)},stop(){if(this.on){this.on=0;c.running--}}})}
}
const ear={x:0,y:1.6,z:0,rx:1,rz:0,vx:0,vz:0}
{
 const ctx=new Context(),e=createEngine(ctx,{files:{squeal:{url:'x',kind:'loop'}},fetcher:null}),scene=createScene(e,{rng:random(3)}),car=createCar({spec:specOf('m4')}),heard=[]
 const shot=e.shot;e.shot=(n,o)=>{heard.push(n);return shot(n,{...o,x:0,z:0})}
 const run=(seconds,thr,steer=0,brake=false)=>{let most=0;for(let t=0;t<seconds;t+=1/60){car.step(1/60,thr,steer,brake);ctx.currentTime+=1/60;scene.drive(1/60,{ear,car,driving:true});most=Math.max(most,e.motor.level)}return most}
 run(1.2,0);assert.deepEqual(heard,['starter']);assert.equal(e.motor.playing,'i6t')
 const quiet=e.motor.level,loud=run(4,1);assert.ok(loud>quiet*1.8,`full throttle ${loud} idle ${quiet}`)
 run(.5,0);assert.ok(heard.includes('blowoff')&&heard.some(n=>/^crackle/.test(n)),'throttle shut at speed: '+heard)
 assert.ok(e.motor.sources<=8,'few players: '+e.motor.sources)
 heard.length=0;car.feel(3,0,-2,0,-1);run(.1,0);assert.ok(/^bump/.test(heard[0]),heard+'')
 run(1,0);heard.length=0;car.feel(14,0,-2,0,-1);run(.1,0);assert.ok(/^smash/.test(heard[0]),'a hard crash sounds different: '+heard)
 for(let i=0;i<90;i++){ctx.currentTime+=1/60;scene.drive(1/60,{ear,car,driving:false})}
 assert.equal(e.motor.sources,0,'all players are given back')
 // Out of a car in traffic the engine runs on, no key is turned.
 heard.length=0;car.warm=true;run(.2,0);assert.ok(!heard.includes('starter')&&e.motor.level>0)
}
// With an audio thread the player's engine and the nearest cars run live.
{
 const ctx=new Context(),calls=[],lab={limit:3,count:0,motor(kind,o){lab.count++;const m={kind,rpm:o.rpm,load:0,ex:ctx.createGain(),en:ctx.createGain(),set(r,l,pop){m.rpm=r;m.load=l;m.pop=pop},free(){lab.count--}};calls.push(m);return m}}
 const e=createEngine(ctx,{files:{squeal:{url:'x',kind:'loop'}},fetcher:null,live:()=>lab}),scene=createScene(e,{rng:random(3)}),car=createCar({spec:specOf('e46')}),heard=[],shot=e.shot;e.shot=(n,o)=>{heard.push(n);return shot(n,{...o,x:0,z:0})}
 let popped=0;const run=(seconds,thr,seat=false)=>{for(let t=0;t<seconds;t+=1/60){car.step(1/60,thr,0,false);ctx.currentTime+=1/60;scene.drive(1/60,{ear,car,driving:true,seat});popped=Math.max(popped,calls[0]?.pop||0)}}
 run(1.6,0);assert.equal(calls.length,1);const m=calls[0];assert.equal(m.kind,'i6');assert.ok(e.motor.live&&Math.abs(m.rpm-car.rpm)<120,`idle ${m.rpm} ${car.rpm}`)
 let worst=0;for(let i=0;i<60;i++){run(.1,1);if(!car.shifting)worst=Math.max(worst,Math.abs(m.rpm-car.rpm)/car.rpm)}
 assert.ok(worst<.2,'the sound turns as fast as the engine of the physics: '+worst);assert.ok(m.load>.6&&heard.some(n=>/^clunk/.test(n)),'load and the change of gear are heard: '+heard)
 const out=e.motor.level;run(.7,0);assert.ok(m.load<.15&&popped>.2&&!heard.some(n=>/^crackle/.test(n)),'the overrun goes off in the pipe itself')
 // In the seat the exhaust steps back behind the block of the engine.
 run(.5,.5,false);const chase=m.ex.gain.value/m.en.gain.value;run(.5,.5,true);assert.ok(m.ex.gain.value/m.en.gain.value<chase*.5,'the seat is another place than behind the car')
 // Traffic: the nearest get the other live engines, the rest loops, and all are given back.
 const traffic=Array.from({length:6},(_,i)=>({id:i,x:4+i*6,z:-6,vx:8,vz:0,look:{model:'golf4'}}))
 for(let i=0;i<40;i++){ctx.currentTime+=.05;scene.tick(.05,{ear,hour:12,traffic,live:true})}
 const live=[...e.tracks].filter(([k,t])=>k[0]==='e'&&t.run);assert.equal(live.length,2);assert.ok(live.every(([k])=>+k.slice(1)<3),'the nearest: '+live.map(l=>l[0]));assert.ok([...e.tracks].some(([k,t])=>k[0]==='e'&&t.src),'the others play loops')
 for(let i=0;i<60;i++){ctx.currentTime+=.05;scene.tick(.05,{ear,hour:12,live:true});scene.drive(.05,{ear,car,driving:false})}
 assert.equal(lab.count,0,'every live engine is given back')
}
// While the own loops are cooked a similar engine is heard, never silence for long.
{const ctx=new Context(),ready=new Map(),e=shop.engineVoice(ctx,n=>/\/i6\//.test(n)?{duration:1}:null,ctx.createGain());assert.ok(e.play('v8',3000,1,.5));assert.equal(e.playing,'i6');assert.equal(e.play('tdi',2000,1,.5),false);assert.equal(e.level,0)}
console.log(`Engine sound passed: ${Object.keys(KIND).length} engines, ${cost.toFixed(0)} ms for a second of a V10, strongest tone above 6 kHz ${worst.over.toFixed(1)} dB over its surroundings (${worst.kind} ${worst.rpm})`)

// The page of sound/mix.mjs. Invented but plausible people and cars, the real engine.
import {createEngine} from '../sound-engine.js'
import {createScene} from '../sound-scene.js'
import {random,falloff} from '../sound-mix.js'
import {CLIPS} from '../sound-files.js'
const RATE=32000,fetcher=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.arrayBuffer()})
const sunny={wind:.38,cloud:.36},rainy={rain:1,wet:.86,wind:.62,fog:.2,cloud:.94},winter={flakes:1,snow:1,wind:.22,fog:.2,cloud:.82}
const crowd=(n,x,z,r,seed,known='square')=>{const q=random(seed);return Array.from({length:n},(_,i)=>({id:seed*100+i,x:x+(q()-.5)*2*r,z:z+(q()-.5)*2*r,y:0,known:i%3?known:'walk',speaking:i%4===1,distanceWalked:i%3?undefined:0,v:1.2}))}
// Cars on a street that runs past the player at `off` metres.
const street=(n,off,v,seed,names=['golf4','clio','passat','astra','bus'])=>{const q=random(seed);return Array.from({length:n},(_,i)=>({id:i+1,s:q()*420-210,dir:i%2?1:-1,v:v*(.8+.4*q()),offset:off+(i%2?3.4:0),look:{name:names[i%names.length]},renderY:0}))}
const move=(cars,dt)=>cars.forEach(c=>{c.s+=c.dir*c.v*dt;if(Math.abs(c.s)>210)c.s=-c.dir*210;c.x=(c.ox||0)+c.s;c.z=(c.oz||0)+c.offset;c.vx=c.dir*c.v;c.vz=0})
const at=(cars,x,z)=>(cars.forEach(c=>{c.ox=x;c.oz=z}),cars)
export const SITUATIONS={
 trg_podne:{x:62,z:-250,hour:12.5,weather:sunny,green:.5,people:crowd(9,58,-254,5,1).concat(crowd(5,68,-244,3,2,'seated'),crowd(14,62,-250,26,3)),cars:at(street(7,24,9,4),62,-250),walk:1.35},
 pijaca_jutro:{x:112,z:96,hour:10,weather:sunny,green:.2,people:crowd(14,116,93,6,5,'market').concat(crowd(8,108,99,8,6)),cars:at(street(5,38,8,7),112,96),walk:.8},
 kisa_ulica:{x:20,z:-120,hour:17.5,weather:rainy,green:.3,people:crowd(4,24,-118,5,8),cars:at(street(9,7,11,9),20,-120),walk:1.4},
 noc_susret:{x:-606,z:-905,hour:22.3,weather:sunny,green:.3,people:crowd(6,-612,-911,4,10,'group'),cars:at(street(3,60,12,11),-606,-905),meet:{x:-617,z:-908,car:{t:0}}},
 zima_dan:{x:40,z:-230,hour:11,weather:winter,green:.4,people:crowd(6,44,-226,6,12),cars:at(street(6,14,8,13),40,-230),walk:1.3,floor:'snow'},
 jutro_park:{x:47,z:-291,hour:4.8,weather:sunny,green:1,people:[],cars:at(street(1,60,9,14),47,-291),walk:0,water:[{key:'park',x:44,z:-289,y:.75,level:.39,ref:5,far:42}]},
 voznja:{x:0,z:-100,hour:15,weather:sunny,green:.3,people:crowd(5,20,-100,12,15),cars:at(street(6,3.6,11,16),0,-100),drive:true,room:'cabin'},
 dzamija:{x:103,z:-318,hour:13,weather:sunny,green:.3,people:[],cars:at(street(6,40,10,17),103,-318),room:'hall',walk:.9,floor:'carpet'},
 garaza:{x:-640,z:-925,hour:16,weather:sunny,green:.1,people:crowd(3,-636,-921,4,18),cars:at(street(3,12,4,19),-640,-925),room:'garage',walk:1.2},
 noc_mir:{x:60,z:-250,hour:2.5,weather:sunny,green:.5,people:[],cars:at(street(1,24,12,20),60,-250),walk:1.3}
}
async function render(name,seconds){
 const c=SITUATIONS[name],ctx=new OfflineAudioContext(2,RATE*seconds,RATE),rng=random(name.length*77+5),engine=createEngine(ctx,{files:{...CLIPS},fetcher,rng}),scene=createScene(engine,{rng})
 const drive={speed:0,gear:1,slip:0,impact:0},dt=.05,seen=new Set(),kinds={};let most=0,x=c.x,slip=0
 const state=t=>{
  move(c.cars,dt);for(const p of c.people)if(p.distanceWalked!==undefined)p.distanceWalked+=p.v*dt
  let vx=0
  if(c.drive){const goal=t<14?17:t<26?6:t<44?24:0;drive.speed+=Math.max(-5*dt,Math.min(3.4*dt,goal-drive.speed));drive.gear=[14,23,32,41].findIndex(v=>drive.speed<v)+1;drive.slip=t>26&&t<28?.5:0;drive.x=x;drive.z=c.z;vx=drive.speed;x+=vx*dt;for(const k of c.cars)k.ox=x}
  if(c.meet){const k=c.meet.car,a=t*1.05;k.x=c.meet.x+7.6*Math.cos(a);k.z=c.meet.z+3.5*Math.sin(a);k.vx=-8*Math.sin(a);k.vz=3.7*Math.cos(a)}
  return {water:c.water,ear:{x,y:1.7,z:c.z,rx:1,rz:0,vx,vz:0},hour:c.hour,month:6,weather:c.weather,green:c.green,room:c.room||'out',inside:1,people:c.people,traffic:c.cars,car:c.drive?drive:null,driving:!!c.drive,pushed:c.drive&&(t<14||t>26&&t<40),walk:c.walk?{run:c.walk>3,moved:c.walk*dt,grounded:true}:null,floor:c.floor??(c.weather.wet>.45?'wet':'stone'),meet:c.meet}
 }
 const tick=async t=>{scene.tick(dt,state(t));await engine.idle();most=Math.max(most,engine.voices);for(const s of engine.shots)if(!seen.has(s)){seen.add(s);kinds[s.name]=(kinds[s.name]||0)+1}}
 for(let i=0;i<3;i++)await tick(0)
 engine.volume(1,.05)
 for(let t=dt;t<seconds-.02;t+=dt)ctx.suspend(t).then(()=>tick(t)).then(()=>ctx.resume())
 const b=await ctx.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1),pcm=new Int16Array(l.length*2)
 for(let i=0;i<l.length;i++){pcm[2*i]=Math.max(-1,Math.min(1,l[i]))*32767;pcm[2*i+1]=Math.max(-1,Math.min(1,r[i]))*32767}
 const u=new Uint8Array(pcm.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768))
 return {rate:RATE,pcm:btoa(s),voices:most,shots:kinds,tracks:[...engine.tracks.keys()],beds:Object.fromEntries([...engine.beds].map(([k,b])=>[k,+b.level.toFixed(3)])),memory:engine.memory}
}
// Facts about the graph in the real browser: make-up gain of the limiter, sides, distance, missing file, loop seams, position of the cuts.
async function checks(){
 const rms=(x,a=0,b=x.length)=>{let s=0;for(let i=a;i<b;i++)s+=x[i]*x[i];return Math.sqrt(s/(b-a))},result={}
 const one=async(seconds,play,files={...CLIPS})=>{const ctx=new OfflineAudioContext(2,RATE*seconds,RATE),e=createEngine(ctx,{files,fetcher,rng:random(3),echo:false});e.volume(1,.001);await play(e);const b=await ctx.startRendering();return [b.getChannelData(0),b.getChannelData(1),e]}
 const ear={x:0,y:1.7,z:0,rx:1,rz:0,vx:0,vz:0},tone=(x,z)=>one(1,e=>{e.listen(ear);e.space('out');e.follow([{key:'a',sound:'pink',x,y:1.7,z,level:1,ref:2,far:200}])}).then(([l,r])=>[rms(l,16000),rms(r,16000)])
 const right=await tone(8,0),left=await tone(-8,0),ahead=await tone(0,-8),far=await tone(0,-32)
 result.right=right[1]/right[0];result.left=left[0]/left[1];result.middle=ahead[0]/ahead[1];result.fourTimesFarther=20*Math.log10(far[0]/ahead[0])
 const [l]=await one(1,e=>e.bed('t',{sound:'pink',level:1,tau:.001}));result.unityGain=20*Math.log10(rms(l,16000)/.07)
 const [m]=await one(1,async e=>{e.listen(ear);e.shot('nema',{x:1,z:1});await e.load('nema');result.missingShot=e.shot('nema',{x:1,z:1})===null&&e.missing('nema')},{nema:{url:'/a/sound-nema.m4a',kind:'shots'}});result.missingSilent=rms(m)
 result.seams={};result.cuts={}
 const probe=createEngine(new OfflineAudioContext(2,RATE,RATE),{files:{...CLIPS},fetcher,echo:false})
 for(const [n,c] of Object.entries(CLIPS)){
  const b=await probe.load(n);if(!b){result.failed=(result.failed||[]).concat(n);continue}
  const x=b.getChannelData(0)
  if(c.kind==='loop'){let worst=0,mean=0;for(let i=1;i<x.length;i+=3)mean=Math.max(mean,Math.abs(x[i]-x[i-1]));worst=Math.abs(x[0]-x[x.length-1]);result.seams[n]=+(worst/mean).toFixed(2)}
  else{let bad=0;for(const [a,d] of c.cuts){const i=Math.floor((a-.03)*RATE),j=Math.floor((a+d+.06)*RATE);if(rms(x,Math.max(0,i),Math.min(x.length,j))<.01)bad++}result.cuts[n]=bad}
 }
 return result
}
Object.assign(window,{SITUATIONS,render,checks})

// The sound of the town in Node with a counting stand-in for Web Audio.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {falloff,direction,doppler,muffle,birds,schoolBreak,hours,marketHours,roadHours,groups,floor,revs,suits,random,rainMix,gearbox} from './sound-mix.js'
import {createStorm,episodeAt,strikes,flicker,PART,SOUND} from './sound-storm.js'
import {SURFACES,ROAD} from './sound-weather.js'
import {seasonAt} from './world-clock.js'
import {rms,dB,centre,seam,swell,shrill,crest,spectrum,power,thirds} from './sound/analyse.mjs'
import {createSound,loudness} from './sound.js'
import {createEngine,TRACKS,SHOTS} from './sound-engine.js'
import {createScene} from './sound-scene.js'
import {createVoices} from './sound-voices.js'
import * as synth from './sound-synth.js'
import {CLIPS,VOICES} from './sound-files.js'
import {listing} from './sound/files.mjs'
import {RESIDENTS,sentencesOf,saidId} from './residents.js'
import {streetPrompts} from './sound/resident-lines.mjs'
import {ownLine,ME,playerLines,aroundLines} from './dialogue.js'

// ---- spatial rules ----
const ear={x:0,y:1.7,z:0,rx:1,rz:0,vx:0,vz:0}
assert.equal(falloff(1,3,100),1);assert.equal(falloff(100,3,100),0)
assert.ok(Math.abs(falloff(12,3,100)/falloff(6,3,100)-.5)<1e-9,'6 dB less for twice the distance')
for(let d=1;d<100;d++)assert.ok(falloff(d,3,100)>=falloff(d+1,3,100))
assert.ok(direction(ear,8,1.7,0).pan>.8);assert.ok(direction(ear,-8,1.7,0).pan<-.8);assert.ok(Math.abs(direction(ear,0,1.7,-8).pan)<1e-9)
assert.ok(direction(ear,0,1.7,-8).front>.99,'north is ahead when east is right');assert.ok(direction(ear,0,1.7,8).front<-.99)
assert.ok(direction(ear,.1,1.7,0).pan<.1,'a source at the head is not hard on one side')
assert.ok(doppler(ear,50,0,-14,0)>1.03&&doppler(ear,50,0,14,0)<.97&&doppler(ear,50,0,0,14)===1)
assert.ok(muffle(20,1)>4*muffle(20,.4),'a wall takes the high part')

// ---- hour, season, room ----
const summer={hour:12,wind:.38},winter={hour:12,wind:.22,snow:1}
assert.ok(birds({...summer,hour:23}).crickets>.5&&birds(summer).crickets===0);assert.equal(birds({...winter,hour:23}).crickets,0)
assert.ok(birds({...summer,hour:5}).blackbird>.6);assert.equal(birds({...winter,hour:7.9}).blackbird,0)
assert.ok(birds({...summer,hour:1}).sparrows===0);assert.ok(birds({...summer,rain:1}).sparrows<.3*birds(summer).sparrows)
assert.ok(schoolBreak(9.75)>.9&&schoolBreak(9.2)===0&&schoolBreak(22)===0)
assert.ok(hours(10,marketHours)>.9&&hours(20,marketHours)===0);assert.ok(hours(17,roadHours)>4*hours(3,roadHours));assert.ok(Math.abs(hours(23.999,roadHours)-hours(0,roadHours))<.01)
assert.equal(floor({snow:1}),'snow');assert.equal(floor({snow:1,cover:true}),'stone');assert.equal(floor({grass:true}),'grass');assert.equal(floor({wet:.8}),'wet');assert.equal(floor({hall:1,snow:1}),'carpet')
assert.ok(revs(0,1)===800&&revs(13.9,1)>6000&&revs(14.1,2)<4000&&revs(40,3)<=6900)
assert.ok(loudness(0)===0&&loudness(70)===1&&loudness(100)===2&&loudness(30)<.3)

// ---- computed sounds ----
for(const [n,x] of Object.entries({pink:synth.noise(16000,2,1,'pink'),brown:synth.noise(16000,2,2,'brown'),motor:synth.engine(16000,'i4',2000,1),overrun:synth.engine(16000,'tdi',850,0),turbo:synth.whistle(16000),grind:synth.grind(16000),siren:synth.siren(16000),horn:synth.horn(16000),bell:synth.bell(16000)})){
 let peak=0,sum=0,step=0;for(let i=0;i<x.length;i++){assert.ok(Number.isFinite(x[i]),n);peak=Math.max(peak,Math.abs(x[i]));sum+=x[i];if(i)step=Math.max(step,Math.abs(x[i]-x[i-1]))}
 assert.ok(peak<1.2&&peak>.05,n+' '+peak);assert.ok(Math.abs(sum/x.length)<.03,n+' has no standing pressure');assert.ok(Math.abs(x[0]-x.at(-1))<=step*1.05,n+' closes on itself')
}
for(const room of ['street','passage','garage','hall','church']){const [l,r]=synth.echo(16000,room);let a=0,b=0;for(let i=0;i<l.length;i++){a+=l[i]**2;b+=l[i]*r[i]}assert.ok(Math.abs(a-1)<1e-3&&Math.abs(b)<.9,room)}

// The worker gets the text of kitchen(): it must work alone and give the same samples.
{const alone=new Function('return ('+synth.kitchen+')()')();assert.equal(alone.horn(8000).length,synth.horn(8000).length);const shop=new Function('return ('+synth.motorShop+')()')();assert.deepEqual(shop.engine(8000,'i6',1700,1),synth.engine(8000,'i6',1700,1));const sky=new Function('return ('+synth.skyShop+')()')();assert.deepEqual(sky.shower(8000,'leaves',1,1),synth.shower(8000,'leaves',1,1));assert.equal(sky.thunder(8000,3000,1,4).length,2);assert.ok(sky.road(8000,'gravel',1).length===8000);assert.equal(alone.echo(8000,'hall').length,2)}
// ---- rain ----
// Every surface answers in its own way, closes on itself, and nothing in it is shrill.
const RAIN={},SR=32000
for(const n of SURFACES)for(const h of [0,1]){
 const x=synth.shower(SR,n,h);let peak=0;for(const v of x){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v))}
 const q=RAIN[n+h]={x,centre:centre(x,SR),crest:crest(x,SR),swell:swell(x,SR),bands:thirds(x,SR)}
 assert.ok(peak<.56&&rms(x)>(h?.05:.041)&&rms(x)<.053&&seam(x,SR).burst<3.2,`${n}${h} peak ${peak.toFixed(2)} seam ${seam(x,SR).burst.toFixed(1)}`)
 const s=shrill(x,SR);assert.ok(s.level<-38||s.over<4,`${n}${h}: ${s.over.toFixed(1)} dB at ${s.at|0} Hz`)
 // A downpour is even within two seconds: rain does not come in waves.
 if(h)assert.ok(q.swell<3.6,n+' swells by '+q.swell.toFixed(1)+' dB')
}
// Single drops are heard in a drizzle, a downpour is dense.
for(const n of ['asphalt','leaves','roof','car'])assert.ok(RAIN[n+0].crest>1.3*RAIN[n+1].crest,`${n} ${RAIN[n+0].crest} ${RAIN[n+1].crest}`)
const apart=(a,b)=>Math.sqrt(RAIN[a].bands.reduce((s,v,i)=>s+(Math.max(-40,v)-Math.max(-40,RAIN[b].bands[i]))**2,0)/RAIN[a].bands.length)
for(const [a,b] of [['asphalt1','leaves1'],['asphalt1','roof1'],['leaves1','roof1'],['roof1','cabin1'],['cabin1','inside1'],['window1','asphalt1'],['car1','cabin1'],['screen1','window1'],['gutter1','asphalt1']])assert.ok(apart(a,b)>2.2,`${a} and ${b} differ by ${apart(a,b).toFixed(1)} dB in every third of an octave`)
assert.ok(RAIN.asphalt1.centre>1.5*RAIN.leaves1.centre&&RAIN.leaves1.centre>2*RAIN.cabin1.centre&&RAIN.inside1.centre<400,'bright on asphalt, soft in leaves, dull in a room')
// Which of them is heard depends on where one stands.
{const at=o=>rainMix({rain:1,...o}),street=at({}),park=at({green:1}),alley=at({walls:1,roofs:1}),seat=at({room:'cabin',seat:1,driving:1}),chase=at({driving:1}),shop=at({room:'shop',walls:.6}),church=at({room:'church'})
 assert.ok(street.asphalt>street.leaves&&park.leaves>2*park.asphalt&&park.leaves>2*street.leaves);assert.ok(alley.roof>.15&&alley.gutter>.1&&street.roof===0&&street.gutter===0)
 assert.ok(seat.cabin>.3&&seat.screen>.1&&chase.cabin===0&&chase.car>0&&street.car===0);assert.ok(shop.inside>.2&&shop.window>.1&&street.inside===0&&church.window<shop.window)
 assert.ok(at({room:'cabin',seat:1,speed:28}).screen>1.5*seat.screen,'driving throws more of it at the glass');assert.ok(at({canopy:3}).asphalt<.7*street.asphalt)
 assert.ok(Object.values(rainMix({rain:0})).every(v=>v===0));for(let r=.1;r<1;r+=.1)assert.ok(rainMix({rain:r+.1}).asphalt>rainMix({rain:r}).asphalt)}
// ---- tyres ----
{const c={};for(const n of Object.keys(ROAD)){const x=synth.road(SR,n);assert.ok(seam(x,SR).burst<3.2&&shrill(x,SR).over<4.5,n);c[n]=centre(x,SR)}
 assert.ok(c.wet>2*c.asphalt&&c.gravel>1.6*c.asphalt&&c.paver<c.asphalt,JSON.stringify(c))}
// ---- thunder ----
{let last=Infinity;for(const [d,ground] of [[400,1],[1500,1],[4000,1],[10000,0]]){
  const p=synth.thunder(SR,d,ground,77),c=centre(p[0],SR);let peak=0;for(const v of p[0]){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v))}
  const n=p[0].length,w=SR>>1,env=[];for(let i=0;i+w<=n;i+=w)env.push(rms(p[0],i,i+w));const top=env.indexOf(Math.max(...env))
  assert.ok(c<last,'the farther the duller: '+d+' m '+c.toFixed(0));last=c;assert.ok(peak<=.96&&env.at(-1)<.01,'it dies away');assert.ok(n/SR>7&&n/SR<20)
  // A near bolt cracks at once and rolls after it, a far one swells first.
  if(d===400)assert.ok(top<2&&env[8]<.35*env[top]&&power(spectrum(p[0].subarray(0,SR),SR),1000,8000)>.02*power(spectrum(p[0].subarray(0,SR),SR),20,1000),'crack')
  if(d===10000)assert.ok(top>1&&peak<.4,'a far one rolls '+top+' '+peak)
  let e=0,f=0,g=0;for(let i=0;i<n;i++){e+=p[0][i]*p[1][i];f+=p[0][i]**2;g+=p[1][i]**2}assert.ok(e/Math.sqrt(f*g)<.9,'wide, not from one point')
 }
 assert.notDeepEqual(synth.thunder(8000,2000,1,1)[0].slice(0,400),synth.thunder(8000,2000,1,2)[0].slice(0,400))}
// ---- thunderstorms on the shared clock ----
let share=0
{let rains=0,storms=0;const list=[];for(let k=0;k<70000;){const e=episodeAt((k+.5)*PART);if(!e){k++;continue}rains++;if(e.storm){storms++;list.push(e)}k=e.k1+1}
 share=storms/rains;assert.ok(share>.17&&share<.24,'storms in '+(100*share).toFixed(1)+' % of the rains')
 // They fall at irregular times: gaps between them have no rhythm.
 const gaps=list.slice(1).map((e,i)=>e.k0-list[i].k0),mean=gaps.reduce((a,b)=>a+b)/gaps.length;assert.ok(Math.sqrt(gaps.reduce((s,g)=>s+(g-mean)**2,0)/gaps.length)>.5*mean)
 const e=list[7],bolts=strikes(e.k0,e.from,e.to);assert.ok(bolts.length>3&&bolts.every((b,i)=>b.t>=e.from&&b.t<=e.to&&(!i||b.t>bolts[i-1].t)));assert.ok(bolts.some(b=>b.ground)&&bolts.some(b=>!b.ground)||bolts.length<9)
 assert.ok(list.slice(0,60).every(e=>seasonAt(e.k0*PART)));assert.equal(episodeAt((list[3].k0-.5)*PART),null,'before the rain there is none')
 // Two players at different places see the same bolts and hear each after its own way.
 let t=e.from-1e3;const seen=[[],[]],heard=[[],[]],two=[0,1].map(()=>createStorm({time:()=>t})),place=[{x:0,y:2,z:0},{x:1400,y:2,z:-900}]
 for(;t<e.to+4e4;t+=50)two.forEach((s,i)=>{const n=s.light.n,l=s.tick(place[i],1,(b,what)=>what==='play'&&heard[i].push([b.seed,(t-b.t)/1e3,b.d]));if(l.n!==n)seen[i].push([l.seed,Math.round(t/100),l.x])})
 assert.ok(seen[0].length===bolts.length);assert.deepEqual(seen[0],seen[1],'the same flashes at the same time')
 for(const h of heard)for(const [seed,s,d] of h)assert.ok(Math.abs(s-d/SOUND)<.11,`${d.toFixed(0)} m, ${s.toFixed(2)} s`)
 assert.ok(heard[0].some(([seed,s])=>{const o=heard[1].find(q=>q[0]===seed);return o&&Math.abs(o[1]-s)>.8}),'at another place it comes at another time')
 // Without rain there is no storm, and a player who holds the rain has them too, one time in five.
 const dry=createStorm({time:()=>t});t=e.from;let n=0;for(;t<e.to;t+=100)dry.tick(place[0],0,()=>n++);assert.equal(n,0)
 let held=0;for(let i=0;i<4000;i++){t=i*600e3+5;if(createStorm({time:()=>t,held:()=>'kisa'}).active)held++}assert.ok(held>680&&held<920,'held rain '+held);assert.ok(!createStorm({time:()=>t,held:()=>'suncano'}).active)
 let top=0,on=0;for(let s=0;s<1.2;s+=.002){const v=flicker(41,s);top=Math.max(top,v);if(v>.25)on++}assert.ok(top>.9&&on*.002<.5&&flicker(41,2)===0,'a short flicker')
 t=1e9;const one=createStorm({time:()=>t,held:()=>'suncano'});one.tick(place[0],0);let played=0;const wait=one.strike({d:1029,seed:5});one.tick(place[0],0,()=>{});assert.ok(one.light.flash>=0&&one.light.d>1028);for(let s=0;s<3.4;s+=.02){t+=20;one.tick(place[0],0,(b,w)=>{if(w==='play')played=s+.02})}assert.ok(Math.abs(played-wait)<.05,played+' '+wait)}
// ---- a car in traffic changes gear ----
for(const [spec,heavy] of [[{idle:800,redline:6400}],[{idle:850,redline:4800,curve:'diesel'}],[{idle:600,redline:2500,curve:'diesel'},true]]){
 const q={};let v=0,top=0,gears=new Set(),jump=0,old=null
 const passing=gearbox({},28,0,.05,spec,heavy)
 assert.ok(passing.gear===5&&passing.rpm<=spec.redline,'fast entry does not rev through first gear')
 for(let t=0;t<40;t+=.05){const a=t<20?(heavy?.9:1.9)*Math.max(0,1-v/16):t<26?0:-1.8;v=Math.max(0,v+a*.05);gearbox(q,v,a,.05,spec,heavy);top=Math.max(top,q.rpm);gears.add(q.gear);if(old)jump=Math.max(jump,Math.abs(q.rpm-old));old=q.rpm;assert.ok(q.load>=0&&q.load<=1)}
 assert.ok(gears.size>=3&&top<spec.redline*.85&&jump<spec.redline*.22,`${gears.size} gears, ${top|0} rpm, step ${jump|0}`);assert.ok(Math.abs(q.rpm-spec.idle)<60,'it idles at the end')
}
// ---- a stand-in for Web Audio that counts what runs ----
const later=ms=>new Promise(r=>setTimeout(r,ms))
let contexts=0
class Context{
 constructor(){contexts++;this.sampleRate=8000;this.currentTime=0;this.state='running';this.destination={};this.running=0;this.most=0;this.offsets=[]}
 param(v=0){return {value:v,setTargetAtTime(x){assert.ok(Number.isFinite(x),'parameter');this.value=x}}}
 node(o={}){return {connect(){},disconnect(){},...o}}
 createGain(){return this.node({gain:this.param(1)})}createStereoPanner(){return this.node({pan:this.param()})}createChannelMerger(){return this.node()}createConvolver(){return this.node()}
 createBiquadFilter(){return this.node({frequency:this.param(),Q:this.param()})}
 createDynamicsCompressor(){return this.node(Object.fromEntries(['threshold','knee','ratio','attack','release'].map(k=>[k,this.param()])))}
 createBuffer(c,n,sr){const d=Array.from({length:c},()=>new Float32Array(n));return {numberOfChannels:c,length:n,sampleRate:sr,duration:n/sr,getChannelData:i=>d[i],copyToChannel(x,i){d[i].set(x)}}}
 createBufferSource(){const c=this;return this.node({playbackRate:this.param(1),start(at,from,len){this.on=1;c.offsets.push(from);c.running++;c.most=Math.max(c.most,c.running)},stop(){if(this.on){this.on=0;c.running--}}})}
 decodeAudioData(){return Promise.resolve(this.createBuffer(1,8000*30,8000))}
 suspend(){this.state='suspended';return Promise.resolve()}resume(){this.state='running';return Promise.resolve()}close(){return Promise.resolve()}
}
const town=(people,cars,seed=1)=>{const q=random(seed);return {
 people:Array.from({length:people},(_,i)=>({id:i,x:(q()-.5)*70,y:0,z:(q()-.5)*70,known:['square','seated','market','group','walk'][i%5],speaking:i%5===0,distanceWalked:q()*9})),
 traffic:Array.from({length:cars},(_,i)=>({id:i,x:(q()-.5)*150,z:(q()-.5)*150,vx:9*(q()-.5),vz:9*(q()-.5),look:{name:i%9?'golf7':'bus'}}))}}
async function live(state,seconds=20,seed=5,files=CLIPS){
 const ctx=new Context(),rng=random(seed),engine=createEngine(ctx,{files:{...files},fetcher:async()=>new ArrayBuffer(8),rng}),scene=createScene(engine,{rng}),names=new Set();let most=0
 for(let t=0;t<seconds;t+=.05){scene.tick(.05,{ear,hour:12,...state});ctx.currentTime+=.05;await engine.idle();most=Math.max(most,engine.voices);for(const s of engine.shots)names.add(s.name)}
 return {ctx,engine,scene,most,names,level:n=>engine.beds.get(n)?.level||0}
}
// ---- the number of voices has a ceiling ----
const full=await live({...town(240,160),weather:{wind:.4},meet:{x:20,z:20,car:{x:22,z:20,vx:8,vz:0}},hour:21,walk:{moved:.1,run:true}},30)
assert.ok(full.most<=TRACKS+SHOTS,'voices '+full.most);assert.ok(full.engine.tracks.size>8);assert.ok(full.ctx.most<=TRACKS+SHOTS+2*22,'sources '+full.ctx.most)
assert.ok(full.engine.memory<60e6)
// Everything that went out of reach is given back.
for(let t=0;t<8;t+=.05){full.scene.tick(.05,{ear:{...ear,x:5000},hour:12});full.ctx.currentTime+=.05}
assert.equal(full.engine.tracks.size,0)

// ---- night and day, weather, rooms ----
const noon=await live({...town(30,10),weather:{wind:.38},green:.6}),night=await live({...town(0,1),hour:2,weather:{wind:.38},green:.6})
assert.ok(noon.level('sparrows')>0&&night.level('sparrows')===0);assert.ok(night.level('crickets')>.02&&noon.level('crickets')===0);assert.ok(noon.level('roads')>4*night.level('roads'));assert.ok(noon.engine.tracks.size>night.engine.tracks.size)
assert.equal(noon.level('leaves'),0)
assert.equal(noon.level('tyres'),0)
const gusts=await live({...town(30,30),weather:{wind:1,wet:1},green:1})
assert.ok(gusts.level('leaves')>0&&gusts.level('leaves')<=.075)
assert.ok(gusts.level('tyres')>0)
const wet=await live({weather:{rain:1,wet:.9,wind:.6}});assert.ok(wet.level('rain/asphalt/1')>.15);assert.ok([...noon.engine.beds.keys()].every(k=>!k.startsWith('rain')))
const drizzle=await live({weather:{rain:.25,wet:.5,wind:.3}});assert.ok(drizzle.level('rain/asphalt/0')>4*drizzle.level('rain/asphalt/1'),'few drops, not a faint downpour')
{const inCar=await live({weather:{rain:1,wet:.9},room:'cabin',seat:true,driving:true,car:{x:0,z:0,speed:12,gear:2,slip:0}}),behind=await live({weather:{rain:1,wet:.9},driving:true,car:{x:0,z:0,speed:12,gear:2,slip:0}}),shop=await live({weather:{rain:1,wet:.9},room:'shop',inside:1,walls:.7})
 assert.ok(inCar.level('rain/cabin/1')>.3&&!behind.level('rain/cabin/1')&&behind.level('rain/car/1')>0&&inCar.engine.nodes.wall.frequency.value<1400&&behind.engine.nodes.wall.frequency.value===Math.min(18000,behind.ctx.sampleRate*.495),'the seat is a room, the camera behind the car is not')
 const sheltered=async rainRoom=>live({weather:{rain:1,wet:1},rainRoom,room:'cabin',seat:true,driving:true,car:{x:0,z:0,speed:12,gear:2,slip:0}},3)
 const garage=await sheltered('garage'),bridge=await sheltered('passage')
 for(const n of ['screen','cabin']){
  const key='rain/'+n+'/1'
  assert.equal(garage.level(key),0)
  assert.ok(bridge.level(key)>0&&bridge.level(key)<inCar.level(key)*.25)
 }
 assert.ok(garage.engine.nodes.wall.frequency.value<1400)
 const passenger=await live({weather:{rain:1},room:'cabin',seat:true,rideSpeed:28,car:{speed:0}},3)
 assert(passenger.level('rain/screen/1')>inCar.level('rain/screen/1'))
 assert.ok(shop.level('rain/inside/1')>.2&&shop.level('rain/window/1')>.05&&shop.engine.nodes.wall.frequency.value<1700);assert.ok(behind.level('spray')>.05&&inCar.level('stream')>=0)}
// Each surface under the wheels has its own sound, and wet or snowy ground changes it.
{const roll=async(o,w={})=>live({driving:true,weather:w,car:{x:0,z:0,speed:15,gear:3,slip:0,rpm:3000,load:.4,...o}},4),road=await roll({surface:'asphalt'}),stones=await roll({surface:'gravel',soft:.6}),field=await roll({surface:'grass',soft:.8}),blocks=await roll({surface:'paver'}),snow=await roll({surface:'asphalt'},{snow:1}),air=await roll({airLift:.6})
 assert.ok(road.level('rubber')>.1&&!road.level('stones')&&stones.level('stones')>.15&&field.level('brush')>.15&&blocks.level('paver')>.2&&snow.level('crunch')>.2&&air.level('rubber')===0)
 const lift=await roll({speed:28,airLift:.014,airborne:true,spin:1,squealF:1,squealR:1},{snow:.4,wet:1})
 for(const n of ['rubber','squeal','rear','slush','scrub','crunch','spray'])assert.equal(lift.level(n),0,n)
 assert(lift.level('stream')>0)
 const two=await roll({load4:[0,0,2500,2500],squealF:1,squealR:1})
 assert(!two.level('squeal')&&two.level('rear')>.2)
 const slow=await roll({speed:6}),fast=await roll({speed:45});assert.ok(slow.level('stream')===0&&fast.level('stream')>.2&&fast.level('rubber')>3*slow.level('rubber'))
 const start=await roll({squeal:.1}),full=await roll({squeal:1}),ice=await roll({squeal:1},{snow:1});assert.ok(start.level('scrub')>.05&&start.level('squeal')<.01&&full.level('squeal')>.2&&ice.level('squeal')<.3*full.level('squeal'),'rubber scrubs before it cries')}
{
 const s=await live({},.2),motor=s.engine.motor,car={x:0,z:0,speed:23,gear:3,warm:true,rpm:4700,load:0,boost:1,spec:{curve:'turbo'}}
 let note
 motor.play=(kind,hz,load,level,cut)=>{note={hz,load,level,cut}}
 function listen(){for(let i=0;i<36;i++){s.scene.tick(.05,{ear,hour:13,driving:true,car});s.ctx.currentTime+=.05}return note}
 const coast=listen()
 assert(s.level('turbo')>0)
 car.gear=0;car.spec={curve:'linear'}
 const neutral=listen()
 assert.equal(s.level('turbo'),0)
 assert(coast.cut<neutral.cut&&coast.level>neutral.level)
 car.load=1;car.gear=3
 const power=listen()
 assert(power.cut>neutral.cut&&power.level>coast.level)
}
// Thunder is made ready while it is on its way and its samples are given back.
{const q=await live({weather:{rain:1,wet:1}},2),b={x:900,z:-300,d:950,ground:true,seed:12,power:.9},s={ear,hour:12},name=q.scene.bolt(b,'cook',s),shot=q.scene.bolt(b,'play',s);assert.ok(name.startsWith('thunder/')&&shot&&shot.name===name&&shot.spot.pan.pan.value>.2);q.ctx.currentTime+=30;q.scene.tick(.05,s);assert.ok(!q.engine.shots.includes(shot))}
// ---- no sea ----
// Surf is a wide hiss that swells and falls every few seconds. All broad beds of a dry day and of a
// rainy one are summed as the scene sets them, for two minutes. Their loudness between 300 and
// 5000 Hz, where surf lives, has to stay even.
for(const [what,state,most] of [['calm day',{weather:{wind:.38}},3.5],['windy day',{weather:{wind:.62},green:.8},6],['rain',{weather:{rain:1,wet:.9,wind:.6}},3]]){
 const ctx=new Context(),e=createEngine(ctx,{files:{},fetcher:null,rng:random(8)}),sc=createScene(e,{rng:random(8)}),v=[],band=new Map()
 const share=(name,cut,low)=>{const k=name+'/'+Math.round(Math.log2(cut)*3)+'/'+low;if(band.has(k))return band.get(k);const f=name.split('/'),x=f[0]==='rain'?RAIN[f[1]+f[2]].x:f[0]==='road'?synth.road(SR,f[1]):synth.noise(SR,3,1,name),p=spectrum(x,SR);let s=0;for(let i=1;i<p.p.length;i++){const q=i*p.step;if(q>300&&q<5000)s+=p.p[i]/(1+(q/cut)**4)*(low?1/(1+(low/q)**4):1)}band.set(k,s);return s}
 for(let t=0;t<120;t+=.05){sc.tick(.05,{ear,hour:13,green:.5,...state});ctx.currentTime+=.05;if(t>8){let p=0;for(const [k,b] of e.beds)if(!/sparrow|cricket|rook|street/.test(k))p+=(b.g.gain.value**2)*share(b.id,b.lp.frequency.value,b.hp?.frequency.value||0);v.push(10*Math.log10(p+1e-12))}}
 const w=[];for(let i=0;i+20<=v.length;i+=10)w.push(v.slice(i,i+20).reduce((a,b)=>a+b)/20);w.sort((a,b)=>a-b);const depth=w[Math.floor(w.length*.9)]-w[Math.floor(w.length*.1)]
 assert.ok(depth<most,`${what}: the beds swell by ${depth.toFixed(1)} dB`);console.log(' ',what,'swell',depth.toFixed(1),'dB, level',dB(Math.sqrt(10**(w[w.length>>1]/10))).toFixed(0),'dB')
}
const hall=await live({weather:{rain:1,wind:.6},room:'hall',inside:1});assert.ok(hall.engine.nodes.wall.frequency.value<1300&&hall.engine.nodes.world.gain.value<.5&&hall.engine.nodes.wet.gain.value>.2)
const drive=await live({driving:true,pushed:true,car:{x:0,z:0,speed:15,gear:2,slip:0}});assert.ok(drive.engine.motor.level>0&&drive.engine.motor.playing==='i6t'&&drive.names.has('starter')&&drive.level('rubber')>0&&drive.level('stream')>0)
const walks=await live({walk:{moved:.07,grounded:true},floor:'snow'});assert.ok(walks.names.has('walk_snow'));assert.ok(!(await live({walk:{moved:0},floor:'snow'})).names.has('walk_snow'),'no steps while standing')
const jam=await live({traffic:[{id:1,x:4,z:-9,vx:0,vz:0,still:9,cause:'player',look:{name:'clio'}}]},9);assert.ok(['tone','tone2','tone3','horn'].some(n=>jam.names.has(n)),'a blocked driver uses the horn')
{const ctx=new Context(),e=createEngine(ctx,{files:{}}),sc=createScene(e,{rng:random(4)});let n=0;const f=e.shot;e.shot=(name,o)=>{if(/tone|horn/.test(name))n++;return f(name,o)}
 for(let t=0;t<80;t+=.05){sc.tick(.05,{ear,hour:12,horn:{x:5,z:5,at:Math.floor(t/9)}});ctx.currentTime+=.05}
 assert.equal(n,3)}
// Loops start at different places every time.
assert.ok(new Set(noon.ctx.offsets.map(v=>v?.toFixed(2))).size>5)

// ---- nothing breaks without files or with broken ones ----
const none=await live({...town(30,10),weather:{wind:.38}},5,5,{});assert.ok(none.most>0,'computed sounds still play')
{const ctx=new Context(),e=createEngine(ctx,{files:{a:{url:'/a/x.m4a',kind:'shots'}},fetcher:async()=>{throw Error('404')}});assert.equal(e.shot('a',{x:1,z:1}),null);assert.equal(await e.load('a'),null);assert.ok(e.missing('a'));assert.equal(e.shot('a',{x:1,z:1}),null);assert.equal(e.shot('nema',{x:1,z:1}),null)
 let asked=0;const f=createEngine(ctx,{files:{a:{url:'/a/x.m4a',kind:'shots'}},fetcher:async()=>{if(++asked<2)throw Error('busy');return new ArrayBuffer(8)}});for(let i=0;i<5;i++){f.sound('a');await f.idle()}assert.equal(asked,1);ctx.currentTime+=31;f.sound('a');await f.idle();assert.equal(asked,2);assert.ok(f.sound('a'),'a file that failed once is asked for again')}
// With a worker every computed sound comes a moment later, and without one after all when it fails.
{const ctx=new Context(),jobs=[],e=createEngine(ctx,{cook:(f,args)=>{jobs.push(f);return Promise.resolve(synth[f](...args))}});assert.equal(e.sound('pink'),null);assert.equal(e.sound('pink'),null);await later(0);assert.ok(e.sound('pink'));e.space('hall');await later(0);e.space('hall');assert.equal(jobs.filter(f=>f==='echo').length,1);assert.equal(jobs.filter(f=>f==='noise').length,2,'only pink and brown are prewarmed')
 const bad=createEngine(ctx,{cook:()=>Promise.reject(Error('no worker'))});bad.sound('pink');await later(0);assert.ok(bad.sound('pink'))}
// One delayed foreground event per cold clip. Old contacts cannot play out of time.
{
 const ctx=new Context(),files={door:{url:'/door',kind:'shots'},late:{url:'/late',kind:'shots'}}
 const e=createEngine(ctx,{files,fetcher:async()=>new ArrayBuffer(8)})
 e.listen(ear)
 e.shot('door');e.shot('door');e.shot('late',{grace:.02})
 ctx.currentTime+=.04;await e.idle()
 assert.deepEqual(e.shots.map(s=>s.name),['door'])
 const sc=createScene(e,{rng:random(23)})
 const walk={x:2,z:1,y:0,moved:0,grounded:true,landed:6}
 sc.tick(.05,{ear,walk,hour:13,floor:'grass'})
 const feet=e.shots.filter(s=>s.name==='run_grass')
 assert.equal(feet.length,2,'standing jump lands with weight on both shoes')
 assert.ok(feet[0].x>1.8&&feet[1].start>feet[0].start,'footstep at actor, not camera')
 ctx.currentTime+=.05;sc.tick(.05,{ear,hour:13,walk:{...walk,grounded:false}})
 assert.equal(e.shots.filter(s=>s.name==='run_grass').length,2)
 const water=[{key:'park',x:6,y:.5,z:2,ref:4,far:30,level:.4}]
 const parked=Array.from({length:12},(_,i)=>({x:1,z:i,id:i,off:true}))
 sc.tick(.05,{ear,hour:9,traffic:[...parked,{x:23,z:2,vx:2,id:77}]})
 assert.ok(e.tracks.has('e77'),'a parked row cannot silence a car passing behind it')
 sc.tick(.05,{ear,hour:9,water});assert.ok(e.tracks.get('park').spot.pan.pan.value>0)
 sc.tick(.05,{ear:{...ear,x:50},hour:9,water});assert.ok(!e.tracks.has('park'))
}
{
 const ctx=new Context(),e=createEngine(ctx)
 const five=Array.from({length:5},(_,i)=>({key:i,sound:'pink',x:6+i,z:0,y:1,ref:2,far:40,level:.2}))
 e.listen(ear,()=>false);e.follow(five)
 e.listen(ear,()=>true)
 for(let i=0;i<5;i++){ctx.currentTime+=.05;e.follow(five)}
 assert.ok([...e.tracks.values()].every(t=>t.open<1),'every source checks for new walls')
 for(let i=0;i<80;i++){ctx.currentTime+=.02;e.follow(five.map(t=>({...t,key:5*(i+1)+t.key})))}
 assert.ok(ctx.running<=TRACKS+five.length,'fading voices bounded through rapid travel')
}
// ---- spoken lines ----
{const ctx=new Context(),e=createEngine(ctx,{files:{},fetcher:async()=>new ArrayBuffer(8)}),empty=createVoices(e,[]);assert.equal(empty.ready,false);assert.equal(empty.say('kafa-01',{x:1,z:1}),0)
 const rows=[{id:'k1',speaker:'s01',tags:['cafe'],hour:[10,18],weather:[],loudness:'normal',takes:[{url:'/a/k1.mp3',seconds:2},{url:'/a/k1b.mp3',seconds:2.5}]},{id:'k2',speaker:'s04',tags:['cafe'],hour:[22,2],weather:['zima'],loudness:'quiet',takes:[{url:'/a/k2.mp3',seconds:2}]}]
 const v=createVoices(e,rows,{people:[{id:'s01',sex:'m',age:28},{id:'s04',sex:'f',age:55}]});e.listen(ear)
 assert.equal(v.line('cafe',{hour:12},{id:3,female:false}).id,'k1');assert.equal(v.line('cafe',{hour:12},{id:3,female:true}),null);assert.equal(v.line('cafe',{hour:1,weatherId:'zima'},{id:3,female:true}).id,'k2')
 assert.equal(v.say('k1',{x:1,z:1}),2);await e.idle();await 0;assert.deepEqual(e.shots.map(s=>s.name),['voice:k1']);assert.equal(v.say('k2',{x:1,z:1}),0,'one after the other')
 assert.ok(!suits(rows[0],{hour:20}))
 // Two actors for one role: a person keeps one of them, and the player may interrupt.
 const heardBy=new Set();let t=2;for(const who of [1,2,3,4,5,6,7,8]){const own=[];for(let i=0;i<2;i++){t=v.say('k1',{x:1,z:1,who,first:true});await e.idle();await 0;const s=e.shots.at(-1);assert.equal(e.shots.filter(s=>s.level>0).length,1,'the earlier line fades');own.push(s.name);assert.equal(t,s.name==='voice:k1'?2:2.5)}assert.equal(own[0],own[1]);heardBy.add(own[0])}
 assert.deepEqual([...heardBy].sort(),['voice:k1','voice:k1/1'])}
for(const r of VOICES)for(const [n,k] of r.takes.entries()){assert.ok(fs.existsSync('../Deliverables/Local'+k.url),r.id+' '+n);assert.ok(k.seconds>.4&&k.seconds<9.5,r.id+' '+k.seconds)}
const common=VOICES.filter(r=>!r.tags.includes('resident')),own=VOICES.filter(r=>r.tags.includes('resident')&&r.speaker!==ME)
// The player speaks every answer himself, in a voice that nobody else has.
for(const t of playerLines())assert.ok(ownLine(ME,t),'not recorded: '+t)
assert.equal(common.length,315);assert.equal(common.reduce((n,r)=>n+r.takes.length,0),541)
// Every sentence of every resident is recorded, in the voice this person greets with.
for(const r of RESIDENTS)for(const text of sentencesOf(r)){const l=ownLine(r.key,text);assert.ok(l,r.key+': '+text);assert.equal(l.speaker,r.voice);assert.ok(common.some(t=>t.speaker===r.voice&&t.takes[r.take]),r.key+' has no greeting by the same actor')}
// Short transitions are missed by an hourly sample.
const times=Array.from({length:24*12},(_,i)=>i/12)
for(const r of RESIDENTS)for(const text of aroundLines(r,times))assert.equal(ownLine(r.key,text)?.speaker,r.voice,r.key+' '+text)
// So is the small talk of the passers-by and what they shout, by the right actor. A
// recording that is still missing has to be named here, those people are only read.
const STREET=streetPrompts(),taken=new Map(JSON.parse(fs.readFileSync('../Assets/Sound/voices-src/takes-residents.json','utf8')).map(t=>[t.who,t])),byId=new Map(VOICES.map(v=>[v.id,v]))
const MISSING=[]
assert.deepEqual(STREET.filter(p=>!taken.has(p.who)).map(p=>p.who).sort(),[...MISSING].sort())
// The short cries of 27 December were written after the last recording day: read, not spoken yet.
const UNSPOKEN=new Set(['Auto!','Pazi!','Skloni se!','Bježi!'])
for(const p of STREET)if(taken.has(p.who)){assert.equal(taken.get(p.who).voice,p.voice);for(const [i,id] of p.ids.entries())if(!UNSPOKEN.has(p.texts[i])||byId.has(id))assert.ok(byId.get(id)?.takes.some(k=>k.url.includes('/voice-'+id.toLowerCase()+p.suffix+'-')||k.url.includes('/voice-'+id+p.suffix+'-')),p.who+' '+id)}
assert.equal(own.length,new Set([...RESIDENTS.flatMap(r=>sentencesOf(r).map(t=>saidId(r.key,t))),...STREET.filter(p=>taken.has(p.who)).flatMap(p=>p.ids.filter((id,i)=>!UNSPOKEN.has(p.texts[i])||byId.has(id)))]).size);assert.equal(ownLine('bakir','Ovo niko nije rekao.'),null)
assert.equal(new Set(RESIDENTS.map(r=>r.voice+r.take)).size,RESIDENTS.length)

// ---- the page: silence before the first input, pause, mute, memory ----
const frames=[],draw=n=>{while(n--)for(const f of frames.splice(0))f()}
const page=()=>{const on={},el=()=>({attrs:{},value:'70',l:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(n,f){this.l[n]=f}}),button=el(),slider=el(),box=new Map()
 return {on,button,slider,box,win:{addEventListener(n,f){(on[n]??=[]).push(f)},requestAnimationFrame:f=>frames.push(f)},doc:{hidden:false,dialog:null,l:{},getElementById:id=>id==='soundToggle'?button:id==='soundVolume'?slider:null,querySelector(){return this.dialog},addEventListener(n,f){this.l[n]=f}},storage:{getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,v)},fire(n,e={}){for(const f of on[n]||[])f(e)}}}
const make=(p,extra={})=>createSound({read:()=>({ear,hour:12}),doc:p.doc,win:p.win,storage:p.storage,Context,fetcher:async()=>new ArrayBuffer(8),...extra})
contexts=0
const p=page(),s=make(p);for(let i=0;i<50;i++)s.tick(.05)
assert.equal(contexts,0,'no AudioContext before the first input');assert.equal(s.context,null);assert.equal(s.say('kafa-01',{x:0,z:0}),0)
p.fire('pointerup');assert.equal(contexts,1);p.fire('pointerup');p.fire('keydown',{code:'KeyW'});assert.equal(contexts,1,'one context, one listener');for(let i=0;i<5;i++)s.tick(.05);assert.ok(s.engine.beds.size>0)
const beat=setInterval(()=>s.tick(.05),50)
p.doc.dialog={};await later(520);assert.ok(s.paused);assert.equal(s.context.state,'suspended');p.doc.dialog=null;await later(260);assert.ok(!s.paused);assert.equal(s.context.state,'running')
p.doc.hidden=true;p.doc.l.visibilitychange();assert.ok(s.paused);p.doc.hidden=false;p.doc.l.visibilitychange();assert.ok(!s.paused)
// The library and the demolition yard stop the town's frames: its sound must not hang on.
clearInterval(beat);await later(1700);assert.ok(!s.paused,'a slow computer makes no gap in the sound');draw(40);await later(520);assert.ok(s.paused);assert.equal(s.context.state,'suspended');s.tick(.05);await later(260);assert.ok(!s.paused)
p.fire('keydown',{code:'KeyU',defaultPrevented:true});assert.equal(s.on,true,'history shortcut does not mute the town')
p.doc.body={classList:{contains:k=>k==='historyView'}}
p.fire('keydown',{code:'KeyU'});assert.equal(s.on,true,'do not toggle sound inside history')
s.tick(.05,true);assert.ok(s.paused,'the separate timeline mix owns the speakers')
delete p.doc.body
s.tick(.05,false);assert.ok(!s.paused,'town returns after history')
p.fire('keydown',{code:'KeyU'});assert.equal(s.on,false);assert.equal(p.button.attrs['aria-pressed'],'false');assert.equal(JSON.parse(p.box.get('zv-sound')).on,false)
p.slider.value='35';p.slider.l.input();assert.equal(s.on,true);assert.equal(JSON.parse(p.box.get('zv-sound')).volume,35)
p.fire('keydown',{code:'KeyU'});const q=page();q.box.set('zv-sound',p.box.get('zv-sound'));contexts=0;const again=make(q);q.fire('pointerup');assert.equal(contexts,0,'muted stays muted and starts nothing');assert.equal(again.volume,35);assert.equal(+q.slider.value,35);assert.equal(q.button.attrs['aria-pressed'],'false')
s.close();again.close()
{const w=page(),bad=make(w,{Context:class{constructor(){throw Error('no device')}}}),error=console.error;console.error=()=>{};w.fire('click');console.error=error;bad.tick(1);bad.close()}

// ---- files ----
assert.equal(fs.readFileSync('sound-files.js','utf8'),listing(),'run node sound/files.mjs')
let bytes=0;const clips=JSON.parse(fs.readFileSync('../Assets/Sound/clips/clips.json','utf8')),credits=fs.readFileSync('CREDITS.md','utf8')
for(const [n,c] of Object.entries(CLIPS)){const f='../Deliverables/Local'+c.url;assert.ok(fs.existsSync(f),f);bytes+=fs.statSync(f).size;for(const source of clips[n].sources)assert.ok(credits.includes(source),'CREDITS.md names '+source)}
assert.ok(bytes<15e6,bytes+' bytes')
// The names of surfaces and roads are recipes of their own.
for(const m of fs.readFileSync('sound-scene.js','utf8').matchAll(/'road\/([a-z]+)'/g))assert.ok(ROAD[m[1]],m[1])
const text=['sound-scene.js','sound-game.js','sound-engine.js'].map(f=>fs.readFileSync(f,'utf8')).join('')
for(const m of text.matchAll(/(?:shot\(|sound:|sound\.play\()'([a-z0-9_]+)'/g))assert.ok(CLIPS[m[1]]||new RegExp('\\b'+m[1]+":\\['").test(text),m[1])
console.log(`Sound passed: ${Object.keys(CLIPS).length} clips, ${(bytes/1e6).toFixed(1)} MB, at most ${full.most} voices with 240 people and 160 cars, thunder in ${(100*share).toFixed(0)} % of the rains`)
process.exit(0)

// The audio graph. It takes any BaseAudioContext, so the same code plays in the
// game and renders the offline mixes of sound/mix.mjs.
//
//   beds      sounds without a place (wind, rain, distant roads), always the same few
//   tracks    looping sounds with a place. The scene names the ones it wants on every
//             update, the loudest TRACKS are heard, the others fade and are freed
//   shots     single sounds with a place, at most SHOTS at a time
//
// A track may ask for an engine that runs live (sound-live.js). The nearest cars get one, the
// others play a loop of the same engine, and a car that comes near fades from one to the other.
//
// World sounds pass one low pass that stands for walls (hall, church, car body).
// Every room has its echo. A limiter at the end keeps the sum below full scale.
import {falloff,direction,doppler,muffle,clamp,mix,ROOMS} from './sound-mix.js'
import * as synth from './sound-synth.js'
import {engineRecipe,engineVoice} from './engine-sound.js'
import {SURFACES} from './sound-weather.js'
export const TRACKS=18,SHOTS=12
// Ten computed steps lie half a second apart in one buffer.
export const STEPS=Array.from({length:10},(_,i)=>[i*.5+(i?.03:0),.41])
const MEMORY=44e6
// Names that carry their own recipe: engine/kind/speed/load, rain/surface/heavy, road/kind and
// thunder/metres/ground/seed/power.
const spoken=name=>{
 const [w,a,b,c,d]=name.split('/')
 return w==='engine'?engineRecipe(name):w==='rain'&&SURFACES.includes(a)?['shower',a,+b]:w==='road'?['road',a]:w==='thunder'?['thunder',+a,+b,+c,+d]:null
}
export function createEngine(ctx,{files={},fetcher=null,rng=Math.random,echo=true,cook=null,live=()=>null}={}){
 const sr=ctx.sampleRate,now=()=>ctx.currentTime
 const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;if(to)g.connect(to);return g}
 const cutoff=f=>clamp(f,60,sr*.495)
 const lowpass=(f,to)=>{const b=ctx.createBiquadFilter();b.type='lowpass';b.frequency.value=cutoff(f);b.Q.value=.35;if(to)b.connect(to);return b}
 const limit=ctx.createDynamicsCompressor()
 limit.threshold.value=-9;limit.knee.value=6;limit.ratio.value=14;limit.attack.value=.003;limit.release.value=.18
 // The compressor adds make-up gain of its own. This takes it back, measured by sound/mix.mjs.
 const master=gain(0,limit),after=gain(.634,ctx.destination);limit.connect(after)
 // Speech with the player has a way of its own past the walls, and everything in the
 // street steps back while it is heard (hush).
 const wall=lowpass(18000,master),back=gain(1,wall),world=gain(1,back),own=gain(1,master),voice=gain(1,master)
 const wet=gain(0,master),send=gain(1)
 let conv=null,room='out',ir=''
 if(echo){conv=ctx.createConvolver();conv.normalize=false;send.connect(conv);conv.connect(wet)}
 back.connect(send);own.connect(send);const room4voice=gain(.35,send);voice.connect(room4voice)
 const toBuffer=data=>{const list=Array.isArray(data)?data:[data],b=ctx.createBuffer(list.length,list[0].length,sr);list.forEach((x,i)=>b.copyToChannel?b.copyToChannel(x,i):b.getChannelData(i).set(x));return b}
 // Computed sounds, each made once: by the worker of sound-synth.js in the game (the
 // sound comes in a moment later), at once in the offline mixes and the tests.
 const recipes={
  pink:['noise',11.3,1,'pink'],brown:['noise',13.9,2,'brown'],white:['noise',7.1,3,'white'],
  basin:['water',true],spout:['water',false],
  // Cars. Engines themselves are named 'engine/kind/speed/load' (engine-sound.js) and made when needed.
  starter:['starter'],starter2:['starter',1,1.2],crackle1:['crackle',3],crackle2:['crackle',8],crackle3:['crackle',14],blowoff:['blowoff'],turbo:['whistle'],grind:['grind'],
  bump1:['crash',.3,1,.7],bump2:['crash',.3,2,.7],crash1:['crash',.65,3],crash2:['crash',.65,4],smash1:['crash',1,5,2],smash2:['crash',1,6,2],
  tone:['horn'],tone2:['horn',.32,440,554],tone3:['horn',1.1,370,466],
  // The automatic door of a shop (sound-break.js).
  slide1:['slide',1],slide0:['slide',0,6],
  thump1:['thump',1],thump2:['thump',2,8],clunk1:['clunk',1],clunk2:['clunk',2],bell:['bell'],siren:['siren'],
  // The player's shoes, ten of each. A walk and a run on every ground (kitchen().steps).
  ...Object.fromEntries(['stone','wet','wood','grass','gravel','snow'].flatMap(g=>[['walk_'+g,['steps',g,0,10]],['run_'+g,['steps',g,1,10]]]))}
 const made=new Map(),asked=new Map()
 function make(name,[f,...args]){
  const b=made.get(name);if(b||asked.has(name))return b||null
  const here=()=>{const b=toBuffer(synth[f](sr,...args));made.set(name,b);return b}
  if(!cook)return here()
  const job=cook(f,[sr,...args]).then(x=>{
   if(asked.get(name)!==job)return null
   const buffer=toBuffer(x);made.set(name,buffer);return buffer
  }).catch(()=>{cook=null;return null}).finally(()=>{if(asked.get(name)===job)asked.delete(name)})
  asked.set(name,job)
  return null
 }
 const computed=name=>make(name,recipes[name])
 // Keep first contact ahead of the long weather loops in the single worker queue.
 if(cook)for(const n of ['walk_stone','run_stone','tone3','starter','pink','brown'])computed(n)
 // Recorded clips. A file that is missing or broken is remembered and stays silent.
 const store=new Map();let held=0
 function load(name){
  const row=files[name];let e=store.get(name)
  // A failed request gets three more chances, half a minute apart.
  if(e?.state==='missing'&&e.tries<4&&now()>e.again){store.delete(name);e={again:0,tries:e.tries,old:true}}
  if(e&&!e.old){e.used=now();return e.ready}
  const tries=(e?.tries||0)+1
  if(!row||!fetcher)return Promise.resolve(null)
  e={state:'loading',tries,again:0,buffer:null,used:now(),bytes:0};store.set(name,e)
  e.ready=Promise.resolve().then(()=>fetcher(row.url)).then(data=>ctx.decodeAudioData(data)).then(b=>{
   e.buffer=row.kind==='loop'?closed(b):b;e.state='ready';e.bytes=e.buffer.length*4*e.buffer.numberOfChannels;held+=e.bytes;trim(name);return e.buffer
  }).catch(()=>{e.state='missing';e.again=now()+30;return null})
  return e.ready
 }
 // A thunder is heard once. Its samples are given back after it.
 const forget=name=>{made.delete(name);asked.delete(name);delete recipes[name]}
 function trim(keep){
  while(held>MEMORY){
   let old=null
   for(const [k,e] of store)if(k!==keep&&e.state==='ready'&&!busy(k)&&(!old||e.used<store.get(old).used))old=k
   if(!old)return
   held-=store.get(old).bytes;store.delete(old)
  }
 }
 const busy=k=>[...tracks.values()].some(t=>t.name===k)||shots.some(s=>s.name===k)
 // The coder adds a little silence at both ends. Cut it and let the end run into the start.
 function closed(b){
  const cut=Math.floor(sr*.06),n=Math.floor(sr*.8),len=b.length-2*cut-n
  if(len<n*2)return b
  const out=ctx.createBuffer(b.numberOfChannels,len,sr)
  for(let c=0;c<b.numberOfChannels;c++){
   const x=b.getChannelData(c),y=out.getChannelData(c)
   y.set(x.subarray(cut,cut+len))
   for(let i=0;i<n;i++){const t=i/n*Math.PI/2;y[i]=y[i]*Math.sin(t)+x[cut+len+i]*Math.cos(t)}
  }
  return out
 }
 function sound(name){
  if(recipes[name])return computed(name)
  if(!files[name]&&name.includes('/')&&(recipes[name]=spoken(name)))return computed(name)
  const e=store.get(name)
  if(e&&!(e.state==='missing'&&e.tries<4&&now()>e.again)){e.used=now();return e.buffer}
  load(name);return null
 }
 const player=(buffer,loop,rate)=>{const s=ctx.createBufferSource();s.buffer=buffer;s.loop=loop;s.playbackRate.value=rate;return s}
 // Static sources used to enqueue the same filter, gain and pitch ramps on every update.
 const targets=new WeakMap()
 function set(p,v,tau=.06){
  if(targets.get(p)===v)return
  targets.set(p,v);p.setTargetAtTime(v,now(),tau)
 }
 // Beds.
 const beds=new Map()
 function bed(name,{sound:id,level,cut=18000,low=0,rate=1,bus='world',tau=.35}){
  let b=beds.get(name)
  if(!b){
   if(level<.0004)return
   const buffer=sound(id);if(!buffer)return
   b={id,g:gain(0),lp:lowpass(cut),hp:null,src:player(buffer,true,rate)}
   let head=b.src
   if(low){b.hp=ctx.createBiquadFilter();b.hp.type='highpass';b.hp.frequency.value=low;b.hp.Q.value=.35;head.connect(b.hp);head=b.hp}
   // Two readings of the same noise, half a loop apart, one to each ear: wide, not flat.
   const wide=ctx.createChannelMerger(2),twin=player(buffer,true,rate*.983)
   head.connect(b.lp);b.lp.connect(wide,0,0);b.lp2=lowpass(cut)
   if(low){b.hp2=ctx.createBiquadFilter();b.hp2.type='highpass';b.hp2.frequency.value=low;b.hp2.Q.value=.35;twin.connect(b.hp2);b.hp2.connect(b.lp2)}else twin.connect(b.lp2)
   b.lp2.connect(wide,0,1);wide.connect(b.g);b.twin=twin;b.g.connect(bus==='own'?own:world)
   const at=rng()*buffer.duration;b.src.start(now(),at);twin.start(now(),(at+buffer.duration/2)%buffer.duration);beds.set(name,b)
  }
  b.level=level
  if(level<.0004&&b.quiet&&now()-b.quiet>4){b.src.stop();b.twin.stop();b.g.disconnect();beds.delete(name);return}
  b.quiet=level<.0004?b.quiet||now():0
  set(b.g.gain,level,tau);set(b.lp.frequency,cutoff(cut),tau);set(b.lp2.frequency,cutoff(cut),tau)
  if(low){set(b.hp.frequency,low,tau);set(b.hp2.frequency,low,tau)}
  set(b.src.playbackRate,rate,tau);set(b.twin.playbackRate,rate*.983,tau)
 }
 // One place in the world: low pass, level, left and right.
 function spot(bus){
  const lp=lowpass(12000),g=gain(0),pan=ctx.createStereoPanner?ctx.createStereoPanner():null,to=bus==='voice'?voice:bus==='own'?own:world
  lp.connect(g);if(pan){g.connect(pan);pan.connect(to)}else g.connect(to)
  return {lp,g,pan,free(){lp.disconnect();g.disconnect();pan?.disconnect()}}
 }
 const tracks=new Map(),shots=[]
 let ear={x:0,y:1.7,z:0,rx:1,rz:0,vx:0,vz:0},turn=0,solid=null
 // Is there a building between the ears and the source? Asked for a few sources per update.
 function sight(s){
  if(!solid||s.d<3||s.d>150)return 1
  let hit=0
  for(let i=1;i<=6;i++){const t=(i-.35)/6.4;if(solid(mix(ear.x,s.x,t),mix(ear.z,s.z,t)))hit++}
  return hit?Math.max(.38,.72-.12*hit):1
 }
 function put(s,tau){
  const p=direction(ear,s.x,s.y,s.z);s.d=p.d
  s.open??=sight(s)
  s.heard=s.level*falloff(p.d,s.ref,s.far)*mix(.3,1,s.open)
  set(s.spot.g.gain,s.heard,tau);if(s.spot.pan)set(s.spot.pan.pan,p.pan,tau)
  set(s.spot.lp.frequency,cutoff(Math.min(s.cut||18000,muffle(p.d,s.open,p.front))),tau)
  const pitch=s.still?1:doppler(ear,s.x,s.z,s.vx,s.vz)
  if(s.run){
   // Behind a car one hears its tail pipe, before it the engine.
   const v=Math.hypot(s.vx,s.vz),ahead=v>.8?((ear.x-s.x)*s.vx+(ear.z-s.z)*s.vz)/(v*Math.max(1,p.d)):0
   s.run.set(s.motor.rpm*pitch,s.motor.load,0,.05);set(s.run.ex.gain,.85-.3*ahead,tau);set(s.run.en.gain,.42+.24*ahead,tau)
  }else set(s.src.playbackRate,s.rate*pitch,tau)
 }
 // What is no longer wanted fades out here, so that what comes in its place can start at once.
 const leaving=[]
 function leave(t,tau=.12){
  set(t.spot.g.gain,0,tau);t.off=now()+tau*5;leaving.push(t)
  if(leaving.length>TRACKS)end(leaving.shift())
 }
 function end(t){t.run?t.run.free():t.src.stop();t.spot.free()}
 // wanted: [{key,sound,x,y,z,vx,vz,level,ref,far,rate,cut,bus,motor{kind,rpm,load,tune,seed}}]
 function follow(wanted){
  for(const w of wanted)w.reach=w.level*falloff(Math.hypot(w.x-ear.x,w.z-ear.z,(w.y||0)-ear.y),w.ref,w.far)*(tracks.has(w.key)?1.25:1)
  const list=wanted.filter(w=>w.reach>.0012).sort((a,b)=>b.reach-a.reach).slice(0,TRACKS),keep=new Set(),lab=live()
  // One of the live engines belongs to the player.
  let spare=lab?lab.limit-1:0
  for(let i=leaving.length-1;i>=0;i--)if(now()>leaving[i].off){end(leaving[i]);leaving.splice(i,1)}
  // Rotate the sample slot once per update, even with exactly 5, 10 or 15 sources.
  turn=(turn+1)%5
  let index=0
  for(const w of list){
   let t=tracks.get(w.key)
   const alive=!!(w.motor&&spare>0&&w.reach>(t?.run?.0035:.006)&&(t?.run||lab.count<lab.limit+2))
   if(alive)spare--
   if(t&&(t.name!==w.sound&&!t.run&&sound(w.sound)||!!t.run!==alive&&(alive||sound(w.sound)))){
    // Another clip for the same place (more people came), or the engine goes live or back.
    leave(t);tracks.delete(w.key);t=null
   }
   if(!t){
    if(tracks.size>=TRACKS)continue
    if(alive){
     const run=lab.motor(w.motor.kind,w.motor);t={name:w.sound,spot:spot(w.bus),run};run.ex.gain.value=run.en.gain.value=0;run.ex.connect(t.spot.lp);run.en.connect(t.spot.lp)
    }else{
     const buffer=sound(w.sound);if(!buffer)continue
     t={name:w.sound,spot:spot(w.bus),src:player(buffer,true,w.rate||1)};t.src.connect(t.spot.lp);t.src.start(now(),rng()*buffer.duration)
    }
    tracks.set(w.key,t);t.born=now()
   }
   keep.add(w.key)
   Object.assign(t,{x:w.x,y:w.y??1.4,z:w.z,vx:w.vx||0,vz:w.vz||0,level:w.level,ref:w.ref,far:w.far,rate:w.rate||1,cut:w.cut,motor:w.motor})
   if(index++%5===turn||t.open===undefined){t.d=Math.hypot(t.x-ear.x,t.y-ear.y,t.z-ear.z);t.goal=sight(t);t.open??=t.goal}
   t.open+=(t.goal-t.open)*.18
   put(t,t.born===now()?.2:.07)
  }
  for(const [k,t] of tracks)if(!keep.has(k)){leave(t);tracks.delete(k)}
 }
 // First-use one-shots can arrive just after the trigger. Keep at most one per clip.
 // Dialogue handles its own cancellation. Never replay a late footfall.
 const waiting=new Set()
 function shot(name,options={}){
  const {x,y=1.4,z,vx=0,vz=0,level=1,ref=2,far=60,rate=1,cut,part,bus,delay=0}=options
  const s={name,x:x??ear.x,y,z:z??ear.z,vx,vz,level,ref,far,rate,cut,still:!vx&&!vz,bus,open:bus==='voice'||bus==='own'?1:undefined}
  const reach=level*falloff(direction(ear,s.x,s.y,s.z).d,ref,far)
  if(reach<.0015)return null
  const buffer=sound(name)
  if(!buffer){
   const job=asked.get(name)??store.get(name)?.ready
   if(job&&files[name]?.kind!=='voice'&&!waiting.has(name)&&waiting.size<SHOTS){
    const at=now(),grace=options.grace??(bus==='own'?.12:.55)
    if(grace>0){
     waiting.add(name)
     job.then(b=>{
      const age=now()-at
      if(b&&age<=grace+delay&&ctx.state!=='suspended'&&ctx.state!=='closed')shot(name,{...options,delay:Math.max(0,delay-age),grace:0})
     }).finally(()=>waiting.delete(name))
    }
   }
   return null
  }
  if(shots.length>=SHOTS){
   const priority=q=>q.bus==='voice'&&q.level>0?Infinity:q.heard
   const weak=shots.reduce((a,b)=>priority(b)<priority(a)?b:a)
   if(bus!=='voice'&&priority(weak)>=reach)return null
   drop(weak)
  }
  s.spot=spot(bus);s.src=player(buffer,false,rate);s.src.connect(s.spot.lp)
  const row=files[name]||(/^(walk|run)_/.test(name)?{cuts:STEPS}:undefined),pick=part??(row?.cuts?.length?Math.floor(rng()*row.cuts.length):-1),c=row?.cuts?.[pick]
  s.part=pick
  const from=c?Math.max(0,c[0]-.03):0,len=c?c[1]+.09:buffer.duration
  put(s,.001);s.start=now()+delay;s.src.start(s.start,from,len);s.end=s.start+len/rate+.1;s.seconds=len/rate
  shots.push(s);return s
 }
 function drop(s){const i=shots.indexOf(s);if(i<0)return;shots.splice(i,1);try{s.src.stop()}catch{}s.spot.free();if(s.name.startsWith('thunder/'))forget(s.name)}
 function space(name,amount=1){
  const r=ROOMS[name]||ROOMS.out,o=ROOMS.out,a=clamp(amount)
  room=name
  set(wall.frequency,cutoff(Math.exp(mix(Math.log(o.cut),Math.log(r.cut),a))),.2);set(world.gain,mix(o.gain,r.gain,a),.2)
  if(!conv)return
  if(r.ir!==ir){
   // The echo changes only while it is silent.
   set(wet.gain,0,.05)
   if(!space.at)space.at=now()
   if(ir&&now()-space.at<.3)return
   const b=make('echo '+r.ir,['echo',r.ir]);if(!b)return
   conv.buffer=b;ir=r.ir;space.at=0
  }
  space.at=0;set(wet.gain,mix(o.wet,r.wet,a),.25)
 }
 const motor=engineVoice(ctx,sound,own,live)
 return {ctx,files,load,sound,motor,bed,follow,shot,space,forget,tracks,shots,beds,
  listen(e,wall){ear=e;solid=wall;for(let i=shots.length-1;i>=0;i--){const s=shots[i];if(now()>s.end)drop(s);else put(s,.05)}},
  // 0: the street as it is, 1: a talk face to face, the street far behind it.
  hush(v){set(back.gain,mix(1,.26,clamp(v)),v>0?.22:.7)},
  volume(v,tau=.08){set(master.gain,v,tau)},
  // For offline mixes: everything that was asked for has arrived or failed.
  idle:()=>Promise.all([...store.values()].map(e=>e.ready)),
  missing:name=>store.get(name)?.state==='missing',
  get memory(){return held},get voices(){return tracks.size+shots.length},get lives(){return live()?.count||0},get room(){return room},nodes:{master,world,back,own,voice,wet,wall,limit}}
}

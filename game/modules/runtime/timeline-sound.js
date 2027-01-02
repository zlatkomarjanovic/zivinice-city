// Original, nonmusical Foley for a moving timeline. Seed update() on entry.
// Call gesture(event) from the control, then update(trackFraction, {industrial}).
// The audio clock releases every sound even if rendering pauses during a scrub.
export function createTimelineSound({volume=1,muted=false}={}){
 const unit=x=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0
 const now=()=>performance.now()*.001,doc=globalThis.document
 let context=null,graph=null,finished=false,armed=-1,last=null,stamp=0
 let flight=0,velocity=0,distance=0,nextTooth=0,idle=0,asleep=false,pending=null,waiting=null
 let lastMix=-1,lastDirection=0,lastAmount=0,lastFly=false
 volume=unit(volume)
 const audible=()=>!finished&&!muted&&volume>0&&!doc?.hidden
 function glide(param,value,t,lag){
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t)
  else param.cancelScheduledValues(t)
  param.setTargetAtTime(value,t,lag)
 }
 function build(c){
  // Colour the moving air at source. Fold the extra 80 ms into the head
  // so neither the air nor the flywheel clicks as the loop wraps.
  const rate=24000,length=rate*2,overlap=rate*.08
  const noise=c.createBuffer(1,length,rate),belt=c.createBuffer(1,length,rate)
  const wind=noise.getChannelData(0)
  const track=belt.getChannelData(0)
  let seed=14671
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1
  let low=0,breeze=0,phase=0,knock=0
  for(let i=0;i<length+overlap;i++){
   breeze+=.088*(random()-breeze)
   low+=.044*(random()-low)
   phase+=.00039+low*.00009
   if(phase>=1){phase--;knock=.6+random()*.28}
   knock*=.995
   const motor=low*(.63+knock)
   if(i<length){wind[i]=breeze;track[i]=motor}
   else{
    const k=i-length,x=k/overlap
    wind[k]=breeze+(wind[k]-breeze)*x
    track[k]=motor+(track[k]-motor)*x
   }
  }
  const gain=(out,v=0)=>{const g=c.createGain();g.gain.value=v;g.connect(out);return g}
  const master=gain(c.destination,volume),motion=gain(master)
  const pan=c.createStereoPanner?.()
  if(pan)pan.connect(motion)
  function layer(buffer,hz,q,offset){
   const level=gain(pan||motion),filter=c.createBiquadFilter()
   filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;filter.connect(level)
   const loop=c.createBufferSource()
   loop.buffer=buffer;loop.loop=true;loop.connect(filter);loop.start(0,offset)
   return {level:level.gain,hz:filter.frequency,rate:loop.playbackRate}
  }
  const rush=layer(noise,270,.65,.37),air=layer(noise,920,.88,1.13),mill=layer(belt,145,.76,0)
  // Bake the impact, material resonances and early reflection once.
  // Rewinding draws back into a damped catch instead of ringing out.
  function strike(metal,reverse){
   const b=c.createBuffer(1,rate*.18,rate),samples=b.getChannelData(0)
   const delay=metal?936:648,hit=reverse ? .056 : 0
   let grit=0
   for(let i=0;i<samples.length;i++){
    const t=i/rate-hit,s=Math.abs(t)
    grit+=.44*(random()-grit)
    const body=.46*Math.sin(s*(metal?1210:930))*Math.exp(-s*41)
    const ring=metal
     ? .19*Math.sin(s*3980)*Math.exp(-s*25)+.13*Math.sin(s*10430)*Math.exp(-s*38)
     : .25*Math.sin(s*1970)*Math.exp(-s*58)+.10*Math.sin(s*5750)*Math.exp(-s*96)
    const impact=body+ring+.52*grit*Math.exp(-s*215)
    const dry=t<0 ? .47*Math.exp(t*24)*impact : reverse ? .72*impact*Math.exp(-t*68) : impact
    const reflection=i>=delay ? samples[i-delay]*.16 : 0
    samples[i]=Math.min(1,i/128,(samples.length-1-i)/360)*(dry+reflection)*.76
   }
   return b
  }
  const timber=[strike(false,false),strike(false,true)],steel=[strike(true,false),strike(true,true)]
  const active=new Map()
  function tooth(dir,speed,industry,t){
   const source=c.createBufferSource(),level=gain(master,(.026+.021*speed+.014*industry)*(industry ? 1 : .52))
   source.buffer=(industry>.7 ? steel : timber)[dir>0?0:1]
   source.playbackRate.value=(industry ? .92 : 1.24)+random()*.06+.14*speed
   active.set(source,level)
   source.onended=()=>{active.delete(source);source.disconnect();level.disconnect()}
   source.connect(level);source.start(t)
  }
  function release(t){
   for(const [source,level] of active){
    glide(level.gain,0,t,.004)
    source.stop(t+.024)
   }
   active.clear()
  }
  return {release,master:master.gain,motion:motion.gain,pan:pan?.pan,rush,air,mill,tooth}
 }
 function rest(){
  idle=0
  if(!context||finished)return
  const delay=armed-now()+.45
  if(delay>0){idle=setTimeout(rest,delay*1000+50);return}
  asleep=true
  context.suspend?.().catch(()=>{})
 }
 function gesture(e){
  if(!audible()||!e?.isTrusted||!['pointerdown','touchstart','touchmove','wheel','input','keydown','click'].includes(e.type))return
  if(e.ctrlKey||e.metaKey||e.altKey||e.type==='wheel'&&!e.deltaY&&!e.deltaX)return
  if(e.type==='keydown'&&!/^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown|Enter|[uU]| )$/.test(e.key))return
  if(e.type==='pointerdown'&&e.button>0)return
  unlock(e.type==='pointerdown'||e.type==='keydown'||e.type==='click')
 }
 // Called synchronously on opening a story. A URL alone never starts audio.
 function begin(){
  stop()
  if(globalThis.navigator?.userActivation?.isActive&&audible())unlock(true)
 }
 function unlock(retry=false){
  try{
   if(!context){
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!Context)return
    context=new Context({latencyHint:'interactive'})
    graph=build(context)
    doc?.addEventListener?.('visibilitychange',visibility)
   }
   if((asleep||context.state!=='running')&&(!pending||retry)){
    const resume=pending=context.resume().then(()=>{
     if(pending!==resume)return
     pending=null
     // A wheel may be refused until a later click. Never replay old movement.
     const move=waiting;waiting=null
     if(move&&graph&&audible()&&now()-move.clock<.15&&now()<armed)play(move.delta,move.dt,move.amount,move.fly)
    },()=>{if(pending===resume)pending=null})
   }
   asleep=false
   armed=now()+1.7
   if(!idle)idle=setTimeout(rest,1900)
  }catch{dispose()}
 }
 function update(progress,{industrial=0,volume:level,muted:quiet,approach=0}={}){
  if(finished||!Number.isFinite(progress))return
  if(level!==undefined)setVolume(level)
  if(quiet!==undefined)setMuted(quiet)
  const p=unit(progress),clock=now(),dt=clock-stamp,delta=last===null?0:p-last
  const lift=unit(approach),fly=Math.abs(delta)<.000001
  const travel=fly?(lift-flight)*.19:delta
  flight=lift;last=p
  if(Math.abs(travel)<.000001)return
  stamp=clock
  if(!graph||!audible()||clock>armed)return
  // Keep the gesture live while the playhead moves, not while the tab is idle.
  armed=clock+1.15
  const amount=fly?0:unit(industrial)
  if(context.state!=='running'||asleep){waiting={clock,delta:travel,dt,amount,fly};return}
  waiting=null
  play(travel,dt,amount,fly)
 }
 function play(delta,dt,amount,fly){
  const t=context.currentTime,dir=Math.sign(delta)
  if(dt>.25){velocity=0;distance=0}
  // Use elapsed time even on high-refresh screens. A 9 ms floor would
  // make the same camera sweep sound half as fast at 240 Hz.
  const pace=Math.abs(delta)/Math.max(.001,Math.min(.08,dt))
  velocity=Math.max(velocity*Math.exp(-dt*9),pace)
  const speed=Math.sqrt(velocity/(velocity+.56))
  // Smooth controls are interpolated by the audio thread. Always account
  // for distance at display rate and catch reversals immediately.
  if(t-lastMix>=.012||dir!==lastDirection||amount!==lastAmount||fly!==lastFly){
   lastMix=t;lastDirection=dir;lastAmount=amount;lastFly=fly
   const {motion,pan,rush,air,mill}=graph
   glide(rush.hz,145+speed*245+dir*36,t,.062)
   glide(rush.level,.10+.11*speed,t,.035)
   glide(air.hz,650+speed*820+dir*145,t,.05)
   glide(air.level,.012+.023*speed,t,.035)
   glide(mill.rate,.74+speed*.53+dir*.05,t,.073)
   glide(mill.level,amount*(.14+.22*speed),t,.049)
   if(pan)glide(pan,dir*(.065+.16*speed),t,.072)
   glide(motion,(fly ? .34 : .68)*(.11+.84*speed),t,.026)
   motion.setTargetAtTime(0,t+Math.min(.115,Math.max(.064,dt*1.35)),.052)
  }
  if(fly)return
  distance+=Math.abs(delta)
  if(distance>=.047&&t>=nextTooth){
   graph.tooth(dir,speed,amount,t)
   distance=0;nextTooth=t+.22-.072*speed+Math.random()*.048
  }
 }
 function silence(){
  armed=-1;waiting=null;velocity=distance=nextTooth=0;lastMix=-1
  if(graph){
   glide(graph.motion,0,context.currentTime,.016)
   graph.release(context.currentTime)
  }
 }
 function stop(){silence();last=null;flight=0;stamp=0}
 function visibility(){if(doc.hidden)stop()}
 function mix(){
  if(!audible())silence()
  if(graph)glide(graph.master,muted?0:volume,context.currentTime,.012)
 }
 function setMuted(v){if(!!v!==muted){muted=!!v;mix()}}
 function setVolume(v){const n=unit(v);if(n!==volume){volume=n;mix()}}
 function dispose(){
  if(finished)return
  finished=true;stop();clearTimeout(idle)
  doc?.removeEventListener?.('visibilitychange',visibility)
  if(context){
   const c=context
   if(graph)glide(graph.master,0,c.currentTime,.012)
   setTimeout(()=>c.close().catch(()=>{}),100)
   graph=context=null
  }
 }
 return {begin,gesture,update,stop,setVolume,setMuted,dispose}
}

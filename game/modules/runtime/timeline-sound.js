// Original, nonmusical Foley for a moving timeline. Seed update() on entry.
// Call gesture(event) from the control, then update(trackFraction, {industrial}).
// The audio clock releases every sound even if rendering pauses during a scrub.
export function createTimelineSound({volume=1,muted=false}={}){
 const unit=x=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0
 const now=()=>performance.now()*.001,doc=globalThis.document
 let context=null,graph=null,finished=false,armed=-1,last=null,stamp=0
 let flight=0,velocity=0,distance=0,nextTooth=0,idle=0,asleep=false,pending=null,waiting=null
 volume=unit(volume)
 const audible=()=>!finished&&!muted&&volume>0&&!doc?.hidden
 function glide(param,value,t,lag){
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t)
  else param.cancelScheduledValues(t)
  param.setTargetAtTime(value,t,lag)
 }
 function build(c){
  // Small reusable noise sources. A flywheel with an uneven belt seam
  // adds pressure pulses, while the moving air is free of the machinery.
  const rate=24000,seconds=2.7,noise=c.createBuffer(1,rate*seconds,rate)
  const wind=noise.getChannelData(0),belt=c.createBuffer(1,wind.length,rate)
  const track=belt.getChannelData(0)
  let low=0,grit=0,phase=0,knock=0
  for(let i=0;i<wind.length;i++){
   wind[i]=Math.random()*2-1
   const n=Math.random()*2-1
   low+=.046*(n-low);grit+=.32*(n-grit)
   phase+=.00052+low*.00012
   if(phase>=1){phase--;knock=.45+Math.random()*.5}
   knock*=.994
   track[i]=(low*1.38+grit*.07)*(.56+knock)+n*knock*.075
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
  const rush=layer(noise,350,.65,.37),air=layer(noise,1800,1.35,1.13),mill=layer(belt,165,.76,0)
  // A small wood-and-metal escapement. Two short resonances follow the
  // catch. Reverse travel draws the quieter pawl across the tooth first.
  const teeth=[1,-1].map(dir=>{
   const b=c.createBuffer(1,rate*.09,rate),samples=b.getChannelData(0)
   for(let i=0;i<samples.length;i++){
    const t=(dir>0?i:samples.length-1-i)/rate
    samples[i]=Math.min(1,t*950,(samples.length-1-i)/64,i/64)*Math.exp(-t*83)*(
     .38*Math.sin(t*2980)+.22*Math.sin(t*9517)+.34*(Math.random()*2-1)*Math.exp(-t*195))
   }
   return b
  })
  const active=new Map()
  function tooth(dir,speed,industry,t){
   const source=c.createBufferSource(),level=gain(master,.019+.024*speed+.014*industry)
   source.buffer=teeth[dir>0?0:1]
   source.playbackRate.value=(.88+Math.random()*.18+.29*speed)*(1-.28*industry)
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
  const pace=Math.abs(delta)/Math.max(.009,Math.min(.08,dt))
  velocity=Math.max(velocity*Math.exp(-dt*9),pace)
  const speed=Math.sqrt(velocity/(velocity+.56))
  const {motion,pan,rush,air,mill}=graph
  glide(rush.hz,180+speed*410+dir*65,t,.068)
  glide(rush.level,.13+.15*speed,t,.035)
  glide(air.hz,980+speed*2250+dir*300,t,.05)
  glide(air.level,.018+.046*speed,t,.035)
  glide(mill.rate,.68+speed*.7+dir*.07,t,.073)
  glide(mill.level,amount*(.21+.31*speed),t,.049)
  if(pan)glide(pan,dir*(.1+.27*speed),t,.072)
  glide(motion,(fly ? .32 : .75)*(.23+.72*speed),t,.034)
  motion.setTargetAtTime(0,t+Math.min(.15,Math.max(.078,dt*1.4)),.071)
  if(fly)return
  distance+=Math.abs(delta)
  if(distance>=.047&&t>=nextTooth){
   graph.tooth(dir,speed,amount,t)
   distance=0;nextTooth=t+.175-.065*speed+Math.random()*.024
  }
 }
 function silence(){
  armed=-1;waiting=null;velocity=distance=nextTooth=0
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

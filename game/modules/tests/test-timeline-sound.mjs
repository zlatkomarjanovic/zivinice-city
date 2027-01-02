import assert from 'node:assert/strict'
import {createTimelineSound} from './timeline-sound.js'
let clock=0
const contexts=[],activation={isActive:false}
Object.defineProperty(globalThis,'performance',{value:{now:()=>clock*1000}})
Object.defineProperty(globalThis,'navigator',{value:{userActivation:activation}})
globalThis.document=Object.assign(new EventTarget(),{hidden:false})
const param=()=>({
 value:0,events:[],
 cancelAndHoldAtTime(t){this.events=this.events.filter(e=>e.time<t)},
 setTargetAtTime(value,time,lag){
  assert.ok(Number.isFinite(value+time+lag)&&lag>0&&time>=clock)
  this.events.push({value,time,lag})
 }
})
const node=props=>Object.assign({connect(out){this.out=out},disconnect(){this.out=null}},props)
globalThis.AudioContext=class{
 constructor(){
  this.gains=[];this.sources=[];this.destination={};this.state='running'
  contexts.push(this)
 }
 get currentTime(){return clock}
 createBuffer(n,length,rate){
  assert.equal(n,1)
  const data=new Float32Array(length)
  return {getChannelData:()=>data,duration:length/rate}
 }
 createBufferSource(){
  const s=node({playbackRate:param(),start(t){this.started=t},stop(t){this.stopped=t}})
  this.sources.push(s);return s
 }
 createGain(){const g=node({gain:param()});this.gains.push(g.gain);return g}
 createBiquadFilter(){return node({frequency:param(),Q:param()})}
 createStereoPanner(){return this.pan=node({pan:param()})}
 async resume(){this.state='running'}
 async suspend(){this.state='suspended'}
 async close(){this.state='closed'}
}
const fx=createTimelineSound({volume:.7})
fx.begin()
fx.gesture({isTrusted:false,type:'click'})
fx.gesture({isTrusted:true,type:'keydown',key:'a'})
fx.update(0);fx.update(.5)
assert.equal(contexts.length,0,'a URL or synthetic click cannot create audio')
activation.isActive=true
fx.begin()
fx.update(0)
const c=contexts[0],[master,motion]=c.gains
assert.equal(master.value,.7)
const loops=c.sources.filter(s=>s.loop)
assert.equal(loops.length,3)
for(const {buffer} of loops){
 const pcm=buffer.getChannelData(0)
 let energy=0,difference=0
 for(let i=0;i<pcm.length;i++){
  energy+=pcm[i]**2
  difference+=(pcm[i]-pcm[(i+1)%pcm.length])**2
 }
 assert.ok(energy>1&&difference<energy*.3,'motion beds must be band limited, without raw hiss')
 assert.ok(Math.abs(pcm[0]-pcm.at(-1))<.16,'loop seam should not pop')
}
const move=(p,dt=.04,approach=1)=>{clock+=dt;fx.update(p,{approach,industrial:.9})}
const teeth=()=>c.sources.filter(s=>!s.loop)
for(let i=1;i<=60;i++)move(0,.05,i/60)
assert.equal(teeth().length,0,'camera approach should not rattle')
assert.ok(motion.events.at(-2).value>0)
assert.equal(motion.events.at(-1).value,0,'motion always has an audio clock release')
const liftLevel=motion.events.at(-2).value
for(let i=1;i<=120;i++)move(i/120)
assert.ok(motion.events.at(-2).value>liftLevel)
assert.ok(teeth().at(-1).started>clock-.3,'long movement must not cut out after a second')
assert.ok(teeth().length<25)
assert.ok(c.pan.pan.events.at(-1).value>0)
move(.82,.24)
assert.ok(c.pan.pan.events.at(-1).value<0)
assert.notEqual(teeth().at(-1).buffer,teeth().at(-2).buffer)
for(const source of teeth().slice(-2)){
 const pcm=source.buffer.getChannelData(0)
 assert.equal(Math.abs(pcm[0]),0)
 assert.equal(Math.abs(pcm.at(-1)),0)
 assert.ok(pcm.every(sample=>Math.abs(sample)<=1))
 assert.ok(pcm.some(sample=>Math.abs(sample)>.12))
}
const last=teeth().at(-1)
fx.stop()
assert.ok(last.stopped<=clock+.025)
last.onended()
assert.equal(last.out,null)
const count=teeth().length
move(0);move(1)
assert.equal(teeth().length,count,'skip stays silent')
fx.begin();fx.update(0);move(.1)
assert.equal(contexts.length,1)
assert.equal(teeth().length,count+1,'restart uses the same context')
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
assert.ok(teeth().at(-1).stopped)
document.hidden=false
fx.setMuted(true);fx.begin();move(0);move(.3)
assert.equal(teeth().length,count+1)
fx.setMuted(false);fx.setVolume(.25)
assert.equal(master.events.at(-1).value,.25)
let wake
c.state='suspended';c.resume=()=>new Promise(resolve=>{wake=()=>{c.state='running';resolve()}})
fx.gesture({isTrusted:true,type:'keydown',key:'ArrowRight'})
move(.9)
fx.stop();wake();await Promise.resolve()
assert.equal(teeth().length,count+1,'closing before resume must not replay a queued move')
c.state='suspended';fx.begin();fx.update(0);move(.1)
wake();await Promise.resolve()
assert.equal(teeth().length,count+2,'movement while unlocking resumes once')
const steel=teeth().at(-1)
fx.begin();fx.update(0)
clock+=.04;fx.update(.1,{industrial:.43})
const wood=teeth().at(-1)
assert.notEqual(wood.buffer,steel.buffer,'construction and factory hits have distinct material')
const startCount=teeth().length,firstWrite=motion.events.length
for(let i=1;i<=500;i++){
 clock+=.001;fx.update(.1+i*.001,{industrial:.43})
}
assert.ok(motion.events.length-firstWrite<50,'do not send audio automation on every pointer frame')
const speedLevel=.68*(.11+.84*Math.sqrt(1/1.56))
assert.ok(Math.abs(motion.events.at(-2).value-speedLevel)<.001,'same travel per second gives the same envelope at high refresh rates')
assert.ok(teeth().length-startCount<=4,'cap the number of voices while scrubbing')
assert.ok(teeth().length>startCount,'coalescing must retain travel')
assert.equal(teeth().at(-1).buffer,wood.buffer,'reuse baked samples')
assert.equal(c.sources.filter(s=>s.loop).length,3,'no new loops across stories')
clock+=.001;fx.update(.59,{industrial:.43})
assert.ok(c.pan.pan.events.at(-1).value<0,'react to reversal even between mix updates')
const tail=motion.events.at(-1)
assert.ok(tail.value===0&&tail.time+tail.lag*6<clock+.44,'pause fades without another render')
const writes=motion.events.length
clock+=.7;fx.update(.59)
assert.equal(motion.events.length,writes,'stationary playhead stays silent')
fx.dispose();fx.begin()
await new Promise(resolve=>setTimeout(resolve,115))
assert.equal(c.state,'closed')
assert.equal(contexts.length,1)
console.log('Timeline sound passed: activation, approach, filtered loops, impact materials, dense scrubs, reverse, skip, close, restart, mute, wake and disposal')

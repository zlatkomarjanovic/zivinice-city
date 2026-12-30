import assert from 'node:assert/strict'
import {createVoices} from './sound-voices.js'
import {blinkAt,jawAt} from './speech-motion.js'

let reads=0
const samples=new Float32Array(48000)
for(let i=0;i<samples.length;i++)if(i<8800||i>27000&&i<39000)samples[i]=Math.sin(i*.15)*.2
const buffer={length:samples.length,sampleRate:48000,getChannelData(){reads++;return samples}}
const ctx={currentTime:0},ready=new Set(),loaders=new Map()
const engine={ctx,files:{},shot(name){return ready.has(name)?{src:{buffer},start:ctx.currentTime}:null},
 load(name){return new Promise(resolve=>loaders.set(name,()=>{ready.add(name);resolve(buffer)}))}}
const v=createVoices(engine,['a','b','c'].map(id=>({id,takes:[{url:id,seconds:1}]})))
const a={speaking:true},b={speaking:true}
assert.equal(jawAt(a),-1)
v.say('a',{actor:a,first:true})
assert.equal(jawAt(a),0)
ctx.currentTime=.25
v.say('b',{actor:b,first:true})
loaders.get('voice:a')();await 0
assert.equal(jawAt(a),-1,'stale request must not move the original face')
assert.equal(jawAt(b),0)
ctx.currentTime=.55
loaders.get('voice:b')();await 0
for(const fps of [24,60,144]){
 for(let i=0;i<fps;i++){
  const t=i/fps
  ctx.currentTime=.55+t
  const jaw=jawAt(b)
  assert.ok(jaw>=0&&jaw<=1)
  if(t<.12||t>.63&&t<.74)assert.ok(jaw>.78,'voiced')
  if(t>.41&&t<.52)assert.ok(jaw<.015,'pause')
 }
}
ctx.currentTime=1.69
assert.equal(jawAt(b),0)
v.say('b',{actor:a,first:true})
assert.ok(jawAt(a)>.78)
assert.equal(jawAt(b),-1)
assert.equal(reads,1,'reusing decoded take')
for(let id=1;id<=75;id++){
 let closed=0,start=-1
 for(let i=0;i<30*60;i++){
  const value=blinkAt(id,i/60)
  assert.ok(value>=0&&value<=1)
  if(value>.85&&start<0){start=i;closed++}
  if(value===0)start=-1
 }
 assert.ok(closed>=5&&closed<=11)
}
console.log('PASS speech motion, delayed start, interrupt, pauses, reuse and 75 blink patterns')

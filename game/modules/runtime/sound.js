// The sound of the town: people, cars, birds, wind, rain, by place, hour and weather.
//
//   city.sound=createSound({read})      read() gives the state of sound-scene.js
//   city.sound.tick(dt)                 every frame
//   city.sound.say(id,{x,y,z})          one Bosnian line, 0 while its file is missing
//   city.sound.play(name,{x,y,z,...})   one sound of the engine at a place
//   city.sound.toggle()                 mute, also key U and the button soundToggle
//
// No AudioContext exists before the first click, touch or key. There is no music.
// The world falls silent while a dialog is open or the tab is hidden.
import {createEngine} from './sound-engine.js'
import {createScene} from './sound-scene.js'
import {startLive} from './sound-live.js'
import {createVoices} from './sound-voices.js'
import {worker} from './sound-synth.js'
import {CLIPS,VOICES,SPEAKERS} from './sound-files.js'
const KEY='zv-sound'
// 70 is the measured level of the offline mixes, 100 is 6 dB more.
export const loudness=v=>v<=0?0:v<=70?(v/70)**1.7:1+(v-70)/30
export function createSound({read,doc=globalThis.document,win=globalThis.window,storage,Context=globalThis.AudioContext||globalThis.webkitAudioContext,cook=worker,fetcher=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url+' '+r.status);return r.arrayBuffer()}),rng=Math.random}={}){
 let ctx=null,chef=null,lab=null,engine=null,scene=null,voices=null,since=0,asleep=false,preview=0,beats=0,failed=false,last=null,closed=false,frame
 try{storage??=win?.localStorage}catch{storage=null}
 let on=true,volume=70
 try{const s=JSON.parse(storage?.getItem(KEY)||'{}');if(s.on===false)on=false;if(Number.isFinite(s.volume))volume=Math.min(100,Math.max(0,s.volume))}catch{}
 const button=doc?.getElementById('soundToggle'),slider=doc?.getElementById('soundVolume')
 const keep=()=>{try{storage?.setItem(KEY,JSON.stringify({on,volume}))}catch{}}
 const paint=()=>{button?.setAttribute('aria-pressed',String(on));if(slider&&+slider.value!==volume)slider.value=volume}
 // STILL pictures of the page without a tick of the town: the model library, the demolition
 // yard and a stopped picture are not the town. A slow computer only makes few pictures.
 const STILL=25,beat=()=>{if(!closed){beats++;frame=win.requestAnimationFrame(beat)}}
 let inHistory=false
 const history=()=>!!doc?.body?.classList?.contains('historyView')
 const paused=()=>!!doc?.hidden||!on||!volume||inHistory||history()||Date.now()>preview&&(!!doc?.querySelector?.('dialog[open]')||beats>STILL)
 const level=()=>on?loudness(volume):0
 function begin(){
  if(ctx||closed||failed||!on||!volume||!Context)return
  try{
   try{ctx=new Context({latencyHint:'interactive',sampleRate:32000})}catch{ctx=new Context()}
   engine=createEngine(ctx,{files:{...CLIPS},fetcher,rng,cook:chef=cook?.(),live:()=>lab});startLive(ctx).then(l=>lab=l);voices=createVoices(engine,VOICES,{people:SPEAKERS})
   scene=createScene(engine,{rng,voices});ctx.resume?.();engine.volume(level(),.24)
   beats=0;if(win?.requestAnimationFrame)beat()
   rest()
  }catch(e){failed=true;chef?.close?.();ctx?.close?.();ctx=null;console.error('[sound]',e)}
 }
 // Fades out, then stops the clock of the context, so that every voice goes on where it was.
 let timer=0
 function rest(){
  if(!ctx)return
  const p=paused()
  if(p&&!asleep){asleep=true;engine.volume(0,.04);clearTimeout(timer);timer=setTimeout(()=>{if(asleep)ctx.suspend?.()},220)}
  else if(!p&&asleep){asleep=false;clearTimeout(timer);ctx.resume?.();engine.volume(level(),.12)}
 }
 const gesture=()=>{begin();if(ctx&&ctx.state==='suspended'&&!asleep)ctx.resume?.()}
 const key=e=>{
  if(e.code!=='KeyU'||e.defaultPrevented||doc?.body?.classList?.contains('historyView')||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')&&e.target.type!=='range')return
  toggle()
 }
 function toggle(v=!on){on=!!v;keep();paint();if(on)begin();rest();if(ctx&&!asleep)engine.volume(level(),.06);return on}
 function setVolume(v){volume=Math.min(100,Math.max(0,Math.round(+v)||0));if(volume&&!on)on=true;keep();paint();begin();if(ctx){rest();if(!asleep)engine.volume(level(),.05)}}
 const inputs=['pointerup','touchend','click','keydown']
 for(const n of inputs)win?.addEventListener?.(n,gesture,{capture:true,passive:true})
 win?.addEventListener?.('keydown',key)
 doc?.addEventListener?.('visibilitychange',rest)
 // The frame loop stops behind a dialog, so the pause has its own slow look.
 const watch=setInterval(rest,200);watch.unref?.()
 const click=()=>toggle()
 button?.addEventListener('click',click)
 // While the slider moves in the open menu the town is heard for a moment.
 const sample=()=>{preview=Date.now()+1600;setVolume(slider.value)}
 slider?.addEventListener('input',sample)
 paint()
 function tick(dt,story=false){
  beats=0
  if(story!==inHistory){inHistory=story;rest();since=.05;last=null}
  if(!ctx||asleep||closed||story)return
  // The engine of the player's car follows its revolutions in every picture.
  if(last)scene.drive(dt,last)
  since+=dt;if(since<.045)return
  const step=Math.min(.25,since);since=0
  last=read(step);if(last){last.live=true;scene.tick(step,last)}
 }
 // Live radio (radio-car.js) goes through the same mixer, so volume, mute and pause hold for it too.
 // null until the first input, and while the sound is off. element: a player for one stream.
 function radio(){begin();return ctx&&engine&&on?{ctx,to:engine.nodes.master,element:()=>new Audio()}:null}
 return {tick,toggle,setVolume,begin,radio,
  // One bolt of sound-storm.js: 'cook' makes its thunder ready, 'play' lets it be heard.
  thunder:(bolt,what)=>scene&&last&&!asleep?scene.bolt(bolt,what,last):null,
  say:(id,at)=>voices&&!asleep?voices.say(id,at):0,
  line:(tag,person)=>voices&&last?voices.line(tag,last,person):null,
  play:(name,at)=>engine&&!asleep?engine.shot(name,at):null,
  get on(){return on},get volume(){return volume},get paused(){return asleep},get context(){return ctx},get engine(){return engine},get scene(){return scene},get state(){return last},
  status:()=>({context:ctx?.state||'none',on,volume,asleep,room:engine?.room,tracks:engine?[...engine.tracks].map(([k,t])=>[k,t.name,+(t.heard||0).toFixed(4),Math.round(t.d||0)]):[],beds:engine?Object.fromEntries([...engine.beds].map(([k,b])=>[k,+(b.level||0).toFixed(4)])):{},shots:engine?.shots.map(s=>s.name)||[],memory:engine?.memory||0,lines:VOICES.length,live:lab?{limit:lab.limit,running:lab.count,own:!!engine?.motor.live}:null,motor:engine?{kind:engine.motor.playing,level:+(engine.motor.level||0).toFixed(3)}:null}),
  close(){
   if(closed)return
   closed=true;clearInterval(watch);clearTimeout(timer);win?.cancelAnimationFrame?.(frame)
   for(const n of inputs)win?.removeEventListener?.(n,gesture,true)
   win?.removeEventListener?.('keydown',key);doc?.removeEventListener?.('visibilitychange',rest)
   button?.removeEventListener?.('click',click);slider?.removeEventListener?.('input',sample)
   chef?.close?.();ctx?.close?.()
  }}
}

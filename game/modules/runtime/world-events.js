// What happens in the town and concerns everybody: something was destroyed, a
// station burns, somebody came in. One place for all parts of the game.
//
//   import {worldEvents} from './world-events.js'
//   const events=worldEvents()                     // always the same one
//   events.emit('broken',{id:'pole-118',x,z},{keep:600})
//   events.on('broken',(data,meta)=>{...})         // gives back a function that ends it
//
// Works alone and offline. With a connection (net-client.js) the same event reaches
// everybody else in the world, and what is kept reaches those who come later.
//
//   emit(kind,data,options)
//     kind      small letters, digits, hyphen, up to 24
//     data      a small plain object, up to 700 letters as JSON: numbers, short texts, flat lists
//     keep      seconds it stays true (a broken fence until it is repaired, a station 1200)
//     key       what it is about; a second event with the same kind and key replaces the first.
//               Without it data.id is taken, else the place in whole metres
//     local     true: stays on this computer
//   meta        {own, by, name, late, at, until}
//     own       it came from this computer. Whoever emits hears it too, so write the
//               effect once, in on(), and only call emit() where it happens
//     late      it happened before we came or before on() was called: show the result, no bang
//     at,until  milliseconds of the shared time (events.now())
//   state(kind)          list of what is true now: {kind,key,data,at,until}
//   find(kind,key)       one of them or null
//   end(kind,key)        over before its time (repaired). Listeners of kind+'-over' hear it,
//                        as they do when the time runs out
//
// Kinds of the game itself: character, joined, left, online, offline (never sent on).
export const LOCAL=new Set(['character','joined','left','online','offline','rubble'])
export const KIND=/^[a-z][a-z0-9-]{1,23}$/
export const KEEP_MAX=3600
export const keyOf=(data,key)=>String(key??data?.id??(Number.isFinite(data?.x)?Math.round(data.x)+','+Math.round(data.z):'')).slice(0,48)
export function createEvents({clock=()=>Date.now()+(globalThis.ZV_CLOCK_OFFSET||0)}={}){
 const ears=new Map(),kept=new Map()
 let wire=null,timer=0
 const slot=(kind,key)=>kind+'|'+key
 function tell(kind,data,meta){
  for(const name of [kind,'*'])for(const f of [...(ears.get(name)||[])])
   try{f(data,meta,kind)}catch(e){console.error('[events] '+kind,e)}
 }
 function over(k){
  const e=kept.get(k);if(!e)return
  kept.delete(k);tell(e.kind+'-over',e.data,{own:false,at:clock(),until:0,late:false})
 }
 function plan(){
  clearTimeout(timer);timer=0
  if(!kept.size)return
  const next=Math.min(...Array.from(kept.values(),e=>e.until))
  timer=setTimeout(()=>{const now=clock();for(const [k,e] of kept)if(e.until<=now)over(k);plan()},Math.min(6e4,Math.max(50,next-clock()+20)))
  timer.unref?.()
 }
 function put(kind,data,meta,key){
  if(meta.until)kept.set(slot(kind,key),{kind,key,data,at:meta.at,until:meta.until,by:meta.by||''})
  if(meta.until)plan()
  tell(kind,data,meta)
 }
 const api={
  now:clock,
  get online(){return !!wire},
  emit(kind,data={},{keep=0,key,local=false}={}){
   if(!KIND.test(kind)){console.error('[events] bad kind',kind);return false}
   const seconds=Math.min(KEEP_MAX,Math.max(0,+keep||0)),at=clock(),id=keyOf(data,key)
   put(kind,data,{own:true,by:'',name:'',late:false,at,until:seconds?at+seconds*1000:0},id)
   if(wire&&!local&&!LOCAL.has(kind))wire.send(kind,data,seconds,id)
   return true
  },
  on(kind,f){
   if(!ears.has(kind))ears.set(kind,new Set())
   ears.get(kind).add(f)
   for(const e of [...kept.values()])if(e.kind===kind||kind==='*')
    try{f(e.data,{own:false,by:e.by,name:'',late:true,at:e.at,until:e.until},e.kind)}catch(x){console.error('[events] '+kind,x)}
   return ()=>ears.get(kind)?.delete(f)
  },
  state:kind=>[...kept.values()].filter(e=>e.kind===kind&&e.until>clock()),
  find:(kind,key)=>{const e=kept.get(slot(kind,String(key)));return e&&e.until>clock()?e:null},
  end(kind,key){
   const k=slot(kind,String(key));if(!kept.has(k))return false
   over(k);plan();if(!LOCAL.has(kind))wire?.end?.(kind,String(key));return true
  },
  // For net-client.js only.
  wire(w){wire=w},
  // An event of somebody else, or the list of what is true on arrival.
  receive(kind,data,{by='',name='',late=false,at=clock(),until=0,key}={}){
   if(!KIND.test(kind)||until&&until<=clock())return
   const id=keyOf(data,key),old=kept.get(slot(kind,id))
   // After a reconnect the list comes again: what we already know is not told twice.
   if(late&&old){old.until=until;plan();return}
   put(kind,data,{own:false,by,name,late,at,until},id)
  },
  finish(kind,key){over(slot(kind,key));plan()}
 }
 return api
}
export const worldEvents=()=>globalThis.ZV_EVENTS||=createEvents()

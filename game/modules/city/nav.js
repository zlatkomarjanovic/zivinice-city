// Ways through the town off the walking lines: over yards, squares and streets, round houses and
// fences (recast-navigation, MIT, see CREDITS.md). Baked by nav-bake.mjs, worked out in nav-worker.js.
//   ?nav=1 or NAV below switches it on. Without it, and whenever something fails to load, every
//   question is answered with null and the people keep their present ways.
//
//   const nav=createNav({at:()=>({x,z})})
//   nav.path([x,z],[x,z],{who})     promise of {points:[[x,z,y],...],partial,length} or null. Never throws, never waits longer than 2 s
//   nav.near(x,z,{reach,who,y})     promise of the nearest place to stand {x,z,y,d,area} or null
//   nav.obstacle(id,{x,z,r})        something lies there now, also {x,z,yaw,hl,hw} (half length along yaw, half width). null: it is gone
//   nav.finder(before,who)          for setFinder() of street-acts.js (nav-join.js does it). before(ax,az,bx,bz): the present way
//   nav.tick()                      a few times a second (nav-join.js has a timer, the frame is not touched)
// who: walker, home, police, chase, flee (COSTS in nav-core.js). A third number in a place is its height.
import {FILES} from './nav-files.js'
import {navWatch} from './nav-watch.js'
export const NAV=false
export function navWanted(query){const q=query?.get?.('nav');return q===null||q===undefined?NAV:q!=='0'}
const {hypot}=Math,PATIENCE=2000
// Online the files are on a host of their own. production.cjs writes it into the addresses.
const whole=url=>new URL((url[0]==='/'?globalThis.ZV_HOST||'':'')+url,location.href).href
export function createNav({at=()=>null,events=null,cars=null,files=FILES,WorkerKind=globalThis.Worker}={}){
 let worker=null,state='loading',ground={tiles:0,areas:[]},serial=0,sent=null,looked=0,link='',complaints=0
 const open=new Map(),held=[]
 const off=why=>{
  if(state==='off')return
  state='off';if(why)console.warn('[nav] off, the present ways stay:',why)
  worker?.terminate();worker=null;if(link)URL.revokeObjectURL(link);link=''
  for(const o of open.values())o(null);open.clear();watch?.stop()
 }
 const post=m=>{if(worker)worker.postMessage(m);else if(state==='loading')held.push(m)}
 function hear({data:m}){
  if(m.answer){const [id,r]=m.answer;open.get(id)?.(r)}
  else if(m.ready){state='on'}
  else if(m.ground)ground=m.ground
  else if(m.error){if(m.dead)off(m.error);else if(++complaints<6)console.warn('[nav]',m.error)}
 }
 async function start(){
  if(!WorkerKind||!files?.worker||!Object.keys(files.areas||{}).length)throw Error('no files')
  // A worker may not come from another host, its text may.
  const r=await fetch(whole(files.worker));if(!r.ok)throw Error('worker '+r.status)
  link=URL.createObjectURL(new Blob([await r.text()],{type:'text/javascript'}))
  if(state==='off')return
  worker=new WorkerKind(link);worker.onmessage=hear;worker.onerror=e=>{e.preventDefault?.();off(e.message||'worker')}
  worker.postMessage({start:{wasm:whole(files.wasm),areas:Object.fromEntries(Object.entries(files.areas).map(([k,u])=>[k,whole(u)]))}})
  for(const m of held.splice(0))worker.postMessage(m)
 }
 const ask=(...what)=>new Promise(done=>{
  if(state!=='on'||!ground.tiles||open.size>60)return done(null)
  const id=++serial,late=setTimeout(()=>finish(null),PATIENCE),finish=r=>{clearTimeout(late);if(open.delete(id))done(r)}
  open.set(id,finish);post({ask:[id,...what]})
 })
 const api={
  get state(){return state},get ground(){return ground},
  path:(from,to,o={})=>from?.every?.(Number.isFinite)&&to?.every?.(Number.isFinite)?ask('path',from.slice(0,3),to.slice(0,3),{who:o.who,reach:o.reach}):Promise.resolve(null),
  near:(x,z,o={})=>Number.isFinite(x)&&Number.isFinite(z)?ask('near',x,z,{y:o.y,reach:o.reach,who:o.who}):Promise.resolve(null),
  obstacle(id,what){post({obstacle:[String(id),what?{x:what.x,z:what.z,y:what.y,r:what.r,yaw:what.yaw,hl:what.hl,hw:what.hw}:null]})},
  // Fits setFinder(): [[x,z],...] without the place where he stands. Where the mesh has no way
  // that leads nearer, the present one is asked: before(ax,az,bx,bz).
  finder:(before=null,usual='chase')=>(ax,az,bx,bz,who)=>{
   const present=()=>before?.(ax,az,bx,bz)??null
   if(state!=='on'||!ground.tiles)return present()
   return api.path([ax,az],[bx,bz],{who:typeof who==='string'?who:usual}).then(w=>{
    if(!w)return present()
    const l=w.points,e=l.at(-1);if(w.partial&&hypot(e[0]-bx,e[1]-bz)>hypot(ax-bx,az-bz)-2)return present()
    const out=(hypot(l[0][0]-ax,l[0][1]-az)<.5?l.slice(1):l).map(p=>[p[0],p[1]]);return out.length?out:present()
   }).catch(present)
  },
  tick(){
   if(state==='off')return
   const now=performance.now();if(now-looked<400)return;looked=now
   const p=at();if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return
   if(!sent||hypot(p.x-sent[0],p.z-sent[1])>30){sent=[p.x,p.z];post({at:sent})}
   watch?.tick(p)
  },
  stop:()=>off('')}
 const watch=navWatch(api,{events,cars})
 start().catch(e=>off(e?.message||e))
 return api
}

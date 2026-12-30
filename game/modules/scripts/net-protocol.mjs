// The language between the players and the room, and the room itself. The same code runs on
// Cloudflare (worker.mjs) and on this computer (host.mjs), so that one test covers both.
//
// From a player                                        To the players
//  hi   key,name,g,c,o,p     comes in                  hi   id,t,room,seed,who[],ev[]   welcome
//  p    t,p[7],d[6]          where and how             u    a[[id,t,p,d]...]            several poses in one
//  me   name,g,c,o           another character         in, me, out
//  car  id,m,l,from          takes a car               car  id,car      no  car,by      somebody has it
//  car  id:null,at,dmg       leaves it
//  e    kind,d,keep,key      event (world-events.js)   e    ...,by,at,until
//  x    kind,key             its end                   x    kind,key
//  t    n                    what time is it           t    n,t
//  '.'                       still here                ','  answered without waking the room
// w, s and h (a weapon, a blow, a wound) of older pages are taken and do nothing.
//
// p: x, y, z, heading, speed m/s, state (STATES), health. d, only in a car: steering, pitch,
// roll, damage 0 to 1, lamps (1 brake, 2 horn, 4 siren), change of heading per second.
// Clients of version 1 (the live page until 25 December 2026) keep their own small language.
import {verify} from './identity.mjs'
import {valid as oldPose} from './lobby.mjs'
export const VERSION=2,ROOM=24,TICK=50,SIGHT=450,FAR_EVERY=2000,WORLD='zivinicegrad'
export const STATES=['idle','walk','run','sprint','jump','fall','climb','sit','drive','ride','swim','crouch','guard','down','aim','talk']
export const LIMITS={size:1100,perSecond:22,burst:60,events:3,eventBurst:24,kept:220,keptEach:60,keep:3600,perAddress:10}
// Only the room itself may say these.
const OURS=new Set(['joined','left','online','offline','character','car-taken','car-left'])
const KIND=/^[a-z][a-z0-9-]{1,23}$/,WORD=/^[a-zA-Z0-9-]{1,20}$/,CAR=/^[a-z][a-z0-9_-]{1,31}$/
const num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b
const cut=(v,n=2)=>{const k=10**n;return Math.round(v*k)/k}
export const cleanName=s=>typeof s!=='string'?'':s.normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu,'').replace(/\s+/g,' ').trim().slice(0,20).trim()
export function pose(p){
 if(!Array.isArray(p)||p.length!==7)return null
 const [x,y,z,yaw,v,s,hp]=p
 if(!num(x,-4000,4000)||!num(y,-120,900)||!num(z,-3000,3000)||!num(yaw,-1e3,1e3)||!num(v,-80,140)||!Number.isInteger(s)||!STATES[s]||!num(hp,0,100))return null
 return [cut(x),cut(y),cut(z),cut(Math.atan2(Math.sin(yaw),Math.cos(yaw)),3),cut(v,1),s,Math.round(hp)]
}
export function ride(d){
 if(!Array.isArray(d)||d.length!==6)return null
 const [steer,pitch,roll,harm,lamps,turn]=d
 if(!num(steer,-1.2,1.2)||!num(pitch,-3.2,3.2)||!num(roll,-3.2,3.2)||!num(harm,0,1)||!Number.isInteger(lamps)||lamps<0||lamps>7||!num(turn,-20,20))return null
 return [cut(steer),cut(pitch),cut(roll),cut(harm),lamps,cut(turn)]
}
export function who(m){
 const name=cleanName(m.name)
 if(!name||m.g!=='m'&&m.g!=='f'||typeof m.c!=='string'||!WORD.test(m.c)||!Number.isInteger(m.o)||m.o<0||m.o>15)return null
 return {name,g:m.g,c:m.c,o:m.o}
}
export function carOf(m){
 if(typeof m.id!=='string'||!CAR.test(m.id)||typeof m.m!=='string'||!WORD.test(m.m))return null
 if(m.l!=null&&(!Array.isArray(m.l)||m.l.length!==6||!m.l.every(v=>num(v,-2,4))))return null
 return {id:m.id,m:m.m,l:m.l?m.l.map(v=>cut(v,3)):null}
}
// A small plain object: numbers, short texts, flags, flat lists. Anything else is refused.
export function tidy(d,depth=0){
 if(!d||typeof d!=='object'||Array.isArray(d))return null
 const keys=Object.keys(d),out={};if(keys.length>24)return null
 const simple=v=>typeof v==='number'?num(v,-1e13,1e13):typeof v==='string'?v.length<=80&&!/[<>\u0000-\u001f]/.test(v):typeof v==='boolean'||v===null
 for(const k of keys){
  const v=d[k];if(!/^[a-zA-Z]\w{0,19}$/.test(k)||k==='constructor'||k==='prototype')return null
  if(simple(v))out[k]=v
  else if(Array.isArray(v)){if(v.length>40||!v.every(simple))return null;out[k]=v}
  else{const o=depth?null:tidy(v,1);if(!o)return null;out[k]=o}
 }
 return out
}
const hex=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)),0,5),v=>v.toString(16).padStart(2,'0')).join('')

// links(): every open connection as {state,save(),send(text),close(code,why)}. state survives the
// sleep of the room. store keeps what is true for a while: all(), put(e), del(kind,key), seed().
export class Room{
 constructor({name='',links,store,now=Date.now,later=(f,ms)=>setTimeout(f,ms),perAddress=LIMITS.perAddress}){
  Object.assign(this,{name,links,store,now,later,perAddress})
  this.moved=new Map();this.timer=null;this.held=new Map();this.run=new WeakMap()
 }
 // Counters that may be forgotten when the room sleeps.
 of(link){let r=this.run.get(link);if(!r)this.run.set(link,r={tokens:LIMITS.burst,etokens:LIMITS.eventBurst,at:this.now(),bad:0,far:new Map()});return r}
 joined(){return [...this.links()].filter(l=>l.state.id&&l.state.in)}
 say(link,m){try{link.send(typeof m==='string'?m:JSON.stringify(m))}catch{ /* It closed while we spoke. */ }}
 // v2 players hear m, v1 players hear old, if there is something for them.
 tell(m,but=null,old=null,near=null){
  const text=JSON.stringify(m),plain=old&&JSON.stringify(old)
  for(const l of this.joined()){
   if(l===but)continue
   if(l.state.v===1){if(plain)this.say(l,plain);continue}
   if(near&&l.state.p&&Math.hypot(l.state.p[0]-near[0],l.state.p[2]-near[2])>SIGHT)continue
   this.say(l,text)
  }
 }
 // A new connection. version 1 speaks at once, version 2 says hi first. False: no room.
 open(link,{v=1,nonce=null,address=''}={}){
  const all=[...this.links()],now=this.now()
  for(const l of all)if(l!==link&&!l.state.in&&now-l.state.since>15e3)l.close(1008,'Silent')
  if(address&&all.filter(l=>l!==link&&l.state.address===address).length>=this.perAddress)return false
  if(all.length>ROOM+8||v===1&&this.joined().length>=ROOM)return false
  link.state={v,id:v===1?crypto.randomUUID():'',in:false,since:now,nonce,address};link.save()
  if(v===1){if(nonce)this.say(link,{nonce});else this.enterOld(link)}
  return true
 }
 enterOld(link){
  link.state.in=true;link.save()
  for(const l of this.joined())if(l!==link&&l.state.p)this.say(link,this.oldOf(l.state))
 }
 oldOf(s){return {id:s.id,name:s.name,x:s.p[0],z:s.p[2],yaw:s.p[3],drive:s.p[5]===8,...s.player&&{player:s.player}}}
 cardOf(s){return {id:s.id,name:s.name,g:s.g,c:s.c,o:s.o,w:s.w||'',car:s.car||null,driver:s.driver||null,p:s.p||null,d:s.d||null,t:s.t||0}}
 kept(){
  const now=this.now(),list=[]
  for(const e of this.store.all())if(e.until>now)list.push(e);else this.store.del(e.kind,e.key)
  return list
 }
 bad(link,why,much=1){
  const r=this.of(link);r.bad+=much
  if(r.bad>=10){link.close(1008,why);return false}
  return true
 }
 async message(link,text){
  const s=link.state,now=this.now(),r=this.of(link)
  if(typeof text!=='string'||text.length>LIMITS.size){link.close(1008,'Invalid packet');return}
  if(text==='.'){this.say(link,',');return}
  const gone=(now-r.at)/1000;r.at=now
  r.tokens=Math.min(LIMITS.burst,r.tokens+gone*LIMITS.perSecond);r.etokens=Math.min(LIMITS.eventBurst,r.etokens+gone*LIMITS.events);r.bad=Math.max(0,r.bad-gone*.5)
  if(r.tokens<1){this.bad(link,'Too many messages',.25);return}
  r.tokens--
  if(s.v===1)return this.old(link,text)
  let m;try{m=JSON.parse(text)}catch{link.close(1008,'Invalid packet');return}
  if(!m||typeof m!=='object'){link.close(1008,'Invalid packet');return}
  if(m.k==='hi')return this.hi(link,m)
  if(!s.in){link.close(1008,'Say hi first');return}
  const actions={seat:this.seat,social:this.social,p:this.move,me:this.me,w:this.nothing,car:this.car,s:this.nothing,h:this.nothing,e:this.event,x:this.end,t:this.time}
  if(!Object.hasOwn(actions,m.k)||actions[m.k].call(this,link,m,s,now,r)===false)this.bad(link,'Invalid '+String(m.k).slice(0,8))
 }
 seat(link,m,s){
  if(m.to==null){if(s.driver)this.passenger(link,null);return}
  const peers=this.joined(),d=peers.find(l=>l.state.id===m.to)?.state
  const refuse=text=>this.say(link,{k:'social',text})
  if(s.driver||s.car||!s.p||s.p[6]<=0||!d?.car||d.v!==2||!d.p||d.p[5]!==8||Math.abs(d.p[4])>2||Math.hypot(...[0,1,2].map(i=>d.p[i]-s.p[i]))>4)
   return refuse('Priđi zaustavljenom autu.')
  if(peers.some(l=>l.state.driver===d.id))return refuse('Suvozačko mjesto je zauzeto.')
  this.passenger(link,d.id)
 }
 passenger(link,driver){
  const s=link.state;s.driver=driver;s.d=null;link.save()
  this.tell({k:'seat',id:s.id,driver})
 }
 unload(id){for(const l of this.joined())if(l.state.driver===id)this.passenger(l,null)}
 social(link,m,s,now){
  const peers=this.joined().filter(l=>l.state.v===2),other=peers.find(l=>l!==link&&l.state.id===m.to)
  const note=text=>this.say(link,{k:'social',text})
  if(now<(s.nextSocial||0))return note('Sačekaj trenutak.')
  s.nextSocial=now+350;link.save()
  if(m.op==='invite'){
   if(!other)return note('Posjetilac nije u sobi.')
   const q=other.state
   if(q.party)return note('Posjetilac već ima grupu.')
   if(q.offer?.until>now)return note('Posjetilac već ima poziv.')
   q.offer={by:s.id,until:now+30000};other.save()
   this.say(other,{k:'social',invite:s.id,name:s.name,text:'Poziv u grupu'})
   return note('Poziv poslan.')
  }
  if(m.op==='accept'){
   if(!other||s.party||s.offer?.by!==m.to||s.offer.until<now)return note('Poziv nije važeći.')
   const q=other.state
   q.party??=crypto.randomUUID();s.party=q.party;s.offer=null;other.save();link.save()
   this.roster(q.party);return
  }
  if(m.op==='leave'){
   const id=s.party;s.party=null;link.save();this.say(link,{k:'social',group:[],text:'Izašao si iz grupe.'})
   if(id)this.roster(id);return
  }
  if(m.op!=='chat'||typeof m.text!=='string'||!['global','local','party','whisper'].includes(m.channel))return false
  const text=m.text.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,220)
  if(!text)return
  const c=m.channel
  if(c==='whisper'&&!other)return note('Izaberi posjetioca.')
  if(c==='party'&&!s.party)return note('Nisi u grupi.')
  for(const l of peers){
   const q=l.state
   if(c==='whisper'&&l!==link&&l!==other||c==='party'&&q.party!==s.party)continue
   if(c==='local'&&l!==link&&(!q.p||!s.p||Math.hypot(...q.p.slice(0,3).map((v,i)=>v-s.p[i]))>35))continue
   this.say(l,{k:'social',channel:c,id:s.id,name:s.name,text,...c==='whisper'&&{to:other.state.name}})
  }
 }
 roster(id){
  const links=this.joined().filter(l=>l.state.party===id)
  const group=links.length>1?links.map(l=>l.state.id):[]
  for(const l of links){
   if(!group.length){l.state.party=null;l.save()}
   this.say(l,{k:'social',group,text:group.length?'Grupa ('+group.length+') '+links.map(l=>l.state.name).join(', '):'Grupa je zatvorena.'})
  }
 }
 async hi(link,m){
  const s=link.state,w=who(m)
  if(s.in||s.busy)return
  if(m.v!==VERSION||!w||typeof m.key!=='string'||!/^[a-zA-Z0-9-]{16,64}$/.test(m.key)){link.close(1008,'Invalid hi');return}
  s.busy=true
  // The public name of a player says nothing about the key, so nobody can take the place of another.
  const id=await hex('zv2|'+m.key)
  s.busy=false
  const twin=this.joined().find(l=>l.state.id===id&&l!==link),list=this.joined().filter(l=>l!==twin)
  if(list.length>=ROOM){this.say(link,{k:'full'});link.close(4029,'Full');return}
  const prior=twin?.state
  if(twin){if(twin.state.driver)this.passenger(twin,null);this.unload(id);twin.state.in=false;twin.save();twin.close(4000,'Continued elsewhere')}
  const held=this.held.get(id);this.held.delete(id)
  const p=m.p===undefined?null:pose(m.p)
  Object.assign(s,w,{id,party:prior?.party||null,in:true,p:p||prior?.p||null,d:null,w:'',car:prior?.car||(held&&held.until>this.now()&&!this.ownerOf(held.car.id)?held.car:null)||null,t:0})
  link.save()
  this.say(link,{k:'hi',id,t:this.now(),room:this.name,max:ROOM,seed:this.store.seed(),car:s.car,who:list.filter(l=>l.state.name).map(l=>this.cardOf(l.state)),ev:this.kept()})
  this.tell({k:'in',who:this.cardOf(s)},link,s.p&&this.oldOf(s))
  if(s.party)this.roster(s.party)
 }
 async old(link,text){
  const s=link.state
  if(s.nonce){
   if(s.busy)return
   s.busy=true;const proof=await verify(text,s.nonce,this.name);s.busy=false
   if(!proof){link.close(1008,'Invalid sign-in');return}
   s.nonce=null;s.player=proof.player;s.signed=proof.name
   this.say(link,{signed:proof.player});this.enterOld(link);return
  }
  const now=this.now();if(now-(s.last||0)<80)return
  const o=oldPose(text);if(!o){link.close(1008,'Invalid movement');return}
  const fresh=!s.name
  // Height -99: that client does not tell it, the ground decides.
  s.last=now;s.name=s.signed||o.name;s.g='m';s.c='senad';s.o=0;s.car=o.drive?s.car||{id:'old-'+s.id.slice(0,8),m:'golf4',l:null}:null
  const before=s.p,x=cut(o.x),z=cut(o.z),v=before?Math.min(60,Math.hypot(x-before[0],z-before[2])/Math.max(.1,(now-(s.moved||now-120))/1000)):0
  s.p=[x,-99,z,cut(o.yaw,3),cut(v,1),o.drive?8:v>2.6?2:v>.1?1:0,100];s.t=now%1e6;s.moved=now;link.save()
  if(fresh)this.tell({k:'in',who:this.cardOf(s)},link)
  this.moved.set(s.id,link);this.plan()
 }
 plan(){this.timer??=this.later(()=>{this.timer=null;this.flush()},TICK)}
 move(link,m,s){
  const p=pose(m.p),d=m.d===undefined?null:ride(m.d)
  if(!p||m.d!==undefined&&!d||!Number.isInteger(m.t)||m.t<0||m.t>=1e6)return false
  if(s.driver){
   const lead=this.joined().find(l=>l.state.id===s.driver)?.state
   if(!lead?.car||!lead.p)this.passenger(link,null)
   else{for(let i=0;i<5;i++)p[i]=lead.p[i];p[5]=9}
  }
  s.p=p;s.d=s.driver?null:d;s.t=m.t;link.save();this.moved.set(s.id,link);this.plan()
 }
 // Everything that moved since the last time, in one message for each player. Who is far
 // away comes every two seconds only, enough for the map.
 flush(){
  const now=this.now(),rows=[...this.moved.values()].filter(l=>l.state.in&&l.state.p).map(l=>({s:l.state,row:l.state.d?[l.state.id,l.state.t,l.state.p,l.state.d]:[l.state.id,l.state.t,l.state.p]}))
  this.moved.clear()
  for(const l of this.joined()){
   if(l.state.v===1){for(const {s} of rows)if(s!==l.state)this.say(l,this.oldOf(s));continue}
   const a=[],far=this.of(l).far
   for(const {s,row} of rows){
    if(s===l.state)continue
    if(l.state.p&&Math.hypot(l.state.p[0]-s.p[0],l.state.p[2]-s.p[2])>SIGHT){if(now-(far.get(s.id)||0)<FAR_EVERY)continue;far.set(s.id,now)}
    a.push(row)
   }
   if(a.length)this.say(l,{k:'u',a})
  }
 }
 me(link,m,s){const w=who(m);if(!w)return false;Object.assign(s,w);link.save();this.tell({k:'me',id:s.id,...w},link)}
 nothing(){}
 time(link,m){if(!num(m.n,0,1e15))return false;this.say(link,{k:'t',n:m.n,t:this.now()})}
 ownerOf(id){
  const l=this.joined().find(l=>l.state.car?.id===id);if(l)return l.state.id
  // Somebody whose connection broke a moment ago keeps the car.
  for(const [who,h] of this.held)if(h.until<this.now())this.held.delete(who);else if(h.car.id===id)return who
  return ''
 }
 keep(kind,key,data,seconds,by){const now=this.now(),e={kind,key,data,at:now,until:now+Math.round(seconds*1000),by};this.store.put(e);return e}
 car(link,m,s){
  if(s.driver){this.say(link,{k:'no',car:m.id,by:s.driver});return}
  if(m.id===null){
   const c=s.car;if(!c)return
   this.unload(s.id);s.car=null;s.d=null;link.save();this.tell({k:'car',id:s.id,car:null},link)
   if(Array.isArray(m.at)&&m.at.length===4&&num(m.at[0],-4000,4000)&&num(m.at[1],-120,900)&&num(m.at[2],-3000,3000)&&num(m.at[3],-1e3,1e3)&&num(m.dmg,0,1)){
    const [x,y,z,yaw]=m.at,e=this.keep('car-left',c.id,{id:c.id,m:c.m,l:c.l,x:cut(x),y:cut(y),z:cut(z),yaw:cut(yaw,3),dmg:cut(m.dmg)},900,s.id)
    this.tell({k:'e',...e},link)
   }
   return
  }
  const c=carOf(m);if(!c)return false
  const owner=this.ownerOf(c.id)
  if(owner&&owner!==s.id){this.say(link,{k:'no',car:c.id,by:owner});return}
  if(s.car&&s.car.id!==c.id)this.unload(s.id)
  s.car=c;link.save();this.tell({k:'car',id:s.id,car:c},link)
  if(this.store.all().some(e=>e.kind==='car-left'&&e.key===c.id)){this.store.del('car-left',c.id);this.tell({k:'x',kind:'car-left',key:c.id},link)}
  // A car from a parking place leaves a gap there for everybody.
  if(Array.isArray(m.from)&&m.from.length===2&&num(m.from[0],-4000,4000)&&num(m.from[1],-3000,3000))
   this.tell({k:'e',...this.keep('car-taken',c.id,{id:c.id,x:cut(m.from[0]),z:cut(m.from[1])},900,s.id)},link)
 }
 event(link,m,s,now,r){
  if(typeof m.kind!=='string'||!KIND.test(m.kind)||OURS.has(m.kind)||m.key!=null&&(typeof m.key!=='string'||m.key.length>48||/[<>\u0000-\u001f]/.test(m.key)))return false
  const d=tidy(m.d);if(!d||JSON.stringify(d).length>700||m.keep!==undefined&&!num(m.keep,0,1e9))return false
  if(r.etokens<1){this.bad(link,'Too many events',.5);return}
  r.etokens--
  // Nobody breaks what is at the other end of the town.
  if(num(d.x,-1e5,1e5)&&num(d.z,-1e5,1e5)&&s.p&&Math.hypot(d.x-s.p[0],d.z-s.p[2])>600)return
  const seconds=Math.min(LIMITS.keep,m.keep||0),key=m.key??''
  let e={kind:m.kind,key,data:d,at:now,until:0,by:s.id}
  if(seconds){
   const all=this.kept(),mine=all.filter(q=>q.by===s.id&&!OURS.has(q.kind))
   const old=mine.length>=LIMITS.keptEach?mine[0]:all.length>=LIMITS.kept?all[0]:null
   if(old)this.store.del(old.kind,old.key)
   e=this.keep(m.kind,key,d,seconds,s.id)
  }
  this.tell({k:'e',...e},link,null,seconds?null:Number.isFinite(d.x)&&Number.isFinite(d.z)?[d.x,0,d.z]:null)
 }
 end(link,m,s){
  if(typeof m.kind!=='string'||typeof m.key!=='string')return false
  const e=this.store.all().find(e=>e.kind===m.kind&&e.key===m.key)
  if(e&&e.by===s.id&&!OURS.has(e.kind)){this.store.del(e.kind,e.key);this.tell({k:'x',kind:e.kind,key:e.key},link)}
 }
 close(link){
  const s=link.state;if(!s?.in)return
  if(s.car)this.unload(s.id)
  s.in=false;this.moved.delete(s.id);if(s.party)this.roster(s.party)
  if(s.car&&s.v===2)this.held.set(s.id,{car:s.car,until:this.now()+20e3})
  if(s.name)this.tell({k:'out',id:s.id},link,{id:s.id,left:true})
 }
}
export function memoryStore(){
 const m=new Map(),seed=Math.floor(Math.random()*2**31)
 return {all:()=>[...m.values()],put:e=>m.set(e.kind+'|'+e.key,e),del:(k,key)=>m.delete(k+'|'+key),seed:()=>seed}
}

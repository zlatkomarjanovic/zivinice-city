// The connection to the world. No three and no DOM, so that test-net.mjs can run it in Node.
// Everybody is in the world by default. When nobody answers, the game goes on alone and
// tries again quietly. Nothing here ever waits for the network.
import {track,fullTime} from './net-track.js'
import {STATES,VERSION,WORLD,ROOM} from './net-protocol.mjs'
export {STATES}
export const CODE=/^[a-z0-9]{8,32}$/
const {min,max,hypot,abs,round,random}=Math
const AGAIN=[2,4,8,15,30,60]
// How often a player has to say where he is, by the distance of the nearest other one.
export function every(near,driving){return near<70?driving?120:150:near<220?250:near<650?800:2000}

export function createNet({host,events=null,store=null,make=url=>new WebSocket(url),clock=()=>Date.now(),wait=(f,ms)=>setTimeout(f,ms),offset=ms=>{globalThis.ZV_CLOCK_OFFSET=ms},secret,tab=''}){
 const peers=new Map(),ears=new Map()
 const net={mode:'solo',online:false,id:'',room:'',number:0,peers,seed:0,max:ROOM,sent:0,bytes:0,received:0,why:''}
 let ws=null,want='',tries=0,again=0,number=1,round0=0,me=null,shift=0,best=1e9,alive=0,beat=null,lastPose=null,lastAt=0,car=null,gone=false,timing=0,full=0
 const now=()=>clock()+shift
 const tell=(kind,data)=>{for(const f of ears.get(kind)||[])try{f(data)}catch(e){console.error('[net] '+kind,e)}}
 net.on=(kind,f)=>{if(!ears.has(kind))ears.set(kind,new Set());ears.get(kind).add(f);return ()=>ears.get(kind).delete(f)}
 net.now=now
 const key=()=>{
  if(secret)return secret
  try{secret=store?.getItem('zv-player-key')}catch{}
  if(!/^[a-z0-9]{32}$/.test(secret||'')){
   secret=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
   try{store?.setItem('zv-player-key',secret)}catch{}
  }
  return secret
 }
 function send(m){
  if(ws?.readyState!==1||!net.online&&m.k!=='hi')return false
  const text=JSON.stringify(m);ws.send(text);net.sent++;net.bytes+=text.length;return true
 }
 const roomName=()=>net.mode==='room'?want:WORLD+number
 function connect(){
  clearTimeout(again);again=0
  if(net.mode==='solo'||!me||!host||gone)return
  const name=roomName();let socket
  try{socket=ws=make(host+'/meet/'+name+'?v='+VERSION)}catch{retry();return}
  const limit=wait(()=>{if(socket===ws&&!net.online)drop(socket)},12e3)
  socket.onopen=()=>{
   if(socket!==ws)return
   round0=clock()
   const hello={k:'hi',v:VERSION,key:key()+tab,name:me.name,g:me.gender,c:me.id,o:me.outfit||0}
   if(lastPose)hello.p=lastPose.p
   socket.send(JSON.stringify(hello))
  }
  socket.onmessage=e=>{
   if(socket!==ws)return
   alive=clock();if(e.data===',')return
   let m;try{m=JSON.parse(e.data)}catch{return}
   net.received++;if(m.k==='hi'){clearTimeout(limit);full=0}
   hear(m,name)
  }
  socket.onclose=e=>{if(socket===ws){clearTimeout(limit);lost(e?.code)}}
  socket.onerror=()=>{ /* close follows */ }
 }
 function drop(socket){try{socket.close()}catch{}if(socket===ws)lost(0)}
 function lost(code){
  ws=null;clearInterval(beat);beat=null
  const was=net.online;net.online=false;events?.wire(null)
  // Everybody stays where they were for a moment: a short break is not a farewell.
  if(was){for(const p of peers.values())p.lostAt=clock();events?.emit('offline',{},{local:true});tell('offline')}
  if(code===4029){
   // This world is full: the next one. After a dozen of them it starts over, later.
   if(net.mode==='room'){net.why='full';tell('full',{room:want});retry(30);return}
   number=number%12+1;if(++full<12){connect();return}
   full=0
  }
  net.why=code===4000?'elsewhere':code===1008?'refused':'away'
  retry(code===4000||code===1008?90:0)
  tell('status')
 }
 function retry(seconds=0){
  if(net.mode==='solo'||gone)return
  clearTimeout(again)
  const s=seconds||AGAIN[min(tries++,AGAIN.length-1)]*(.7+.6*random())
  again=wait(()=>{if(!ws)connect()},s*1000);again?.unref?.()
 }
 function add(card){
  let p=peers.get(card.id)
  const fresh=!p
  if(!p){p={id:card.id,track:track(),num:0};peers.set(card.id,p)}
  const old=p.car?.id
  Object.assign(p,{name:card.name,gender:card.g,character:card.c,outfit:card.o,car:card.car||null,driver:card.driver||null,lostAt:0,leaving:0})
  if(card.p){if(!fresh)p.track.clear();p.track.push(card.t?fullTime(card.t,now()):now()-5e3,card.p,card.d,now())}
  if(fresh||old!==p.car?.id)tell('car',p)
  return fresh?p:null
 }
 const remove=(p,quiet)=>{peers.delete(p.id);tell('left',p);if(!quiet)events?.emit('left',{id:p.id,name:p.name},{local:true})}
 function hear(m,name){
  const p=m.id&&peers.get(m.id)
  switch(m.k){
  case 'seat':
   if(p)p.driver=m.driver
   if(m.id===net.id){net.driver=m.driver;tell('seat',m.driver)}
   break
  case 'social':tell('social',m);break
  case 'hi':{
   const t=clock();best=1e9;clockFrom(m.t,round0,t)
   Object.assign(net,{online:true,id:m.id,room:m.room||name,number:net.mode==='world'?number:0,seed:m.seed||0,max:m.max||ROOM,why:''})
   tries=0;alive=t
   clearInterval(beat);beat=setInterval(pulse,20e3);beat.unref?.()
   const here=new Set((m.who||[]).map(c=>c.id))
   for(const q of [...peers.values()])if(!here.has(q.id))remove(q,true)
   for(const c of m.who||[])add(c)
   events?.wire({send:(kind,d,keep,key)=>send({k:'e',kind,d,...keep&&{keep},...key&&{key}}),end:(kind,key)=>send({k:'x',kind,key})})
   for(const e of m.ev||[])events?.receive(e.kind,e.data,{by:e.by,at:e.at,until:e.until,key:e.key,late:true})
   if(m.car&&!car)send({k:'car',id:null})
   if(car&&m.car?.id!==car.id)send({k:'car',id:car.id,m:car.m,l:car.l})
   lastAt=0;tell('online');tell('status');events?.emit('online',{room:net.room,players:peers.size+1},{local:true})
   break}
  // Said before the door closes: the farewell itself can take seconds.
  case 'full':{const s=ws;lost(4029);try{s.close()}catch{}break}
  case 'in':{const q=add(m.who);if(q){tell('joined',q);tell('status');events?.emit('joined',{id:q.id,name:q.name},{local:true})}break}
  case 'out':if(p){remove(p);tell('status')}break
  case 'u':{
   const t=now()
   for(const [id,short,pose,d] of m.a)peers.get(id)?.track.push(fullTime(short,t),pose,d,t)
   break}
  case 'me':if(p){Object.assign(p,{name:m.name,gender:m.g,character:m.c,outfit:m.o});tell('changed',p)}break
  case 'car':if(p){p.car=m.car;tell('car',p)}break
  case 'no':if(car?.id===m.car){car=null;tell('refused',{car:m.car,by:peers.get(m.by)||null})}break
  case 'e':events?.receive(m.kind,m.data,{by:m.by,name:peers.get(m.by)?.name||'',at:m.at,until:m.until,key:m.key});break
  case 'x':events?.finish(m.kind,m.key);break
  case 't':clockFrom(m.t,m.n,clock());break
  }
 }
 // The answer with the shortest way is the most exact one.
 function clockFrom(t,from,to){
  const trip=to-from;if(!(trip>=0&&trip<4000)||trip>best+15)return
  best=min(best,trip);shift=round(t+trip/2-to);offset(shift);net.offset=shift;net.ping=trip
 }
 function pulse(){
  if(ws?.readyState!==1)return
  if(clock()-alive>50e3){drop(ws);return}
  ws.send('.')
  // Once more in the first minutes, then every ten: clocks of computers drift slowly.
  if(timing++%30<2)send({k:'t',n:clock()})
 }
 // Called in every picture. pose: {x,y,z,yaw,speed,state,health,ride:[...]|null}
 net.tick=pose=>{
  const t=clock()
  for(const p of [...peers.values()])if(p.lostAt&&t-p.lostAt>8000)remove(p,true)
  const k=pose.state==='drive'?8:max(0,STATES.indexOf(pose.state))
  const p=[+pose.x.toFixed(2),+pose.y.toFixed(2),+pose.z.toFixed(2),+pose.yaw.toFixed(3),+(pose.speed||0).toFixed(1),k,round(max(0,min(100,pose.health??100)))]
  const d=pose.ride?pose.ride.map((v,i)=>i===4?v|0:+(+v||0).toFixed(2)):null
  if(!net.online||ws?.readyState!==1||ws.bufferedAmount>16e3){lastPose={p,d,t:0};return}
  if(!peers.size&&lastPose&&t-lastAt<5000)return
  let near=1e9
  for(const q of peers.values()){const a=q.track.last();if(a)near=min(near,hypot(a.x-p[0],a.z-p[2])-Math.abs(a.speed)*1.5)}
  const since=t-lastAt,old=lastPose
  const still=old&&old.t&&!d===!old.d&&abs(old.p[0]-p[0])+abs(old.p[1]-p[1])*.5+abs(old.p[2]-p[2])<.03&&abs(old.p[3]-p[3])<.03&&old.p[4]===p[4]&&old.p[5]===p[5]&&old.p[6]===p[6]&&(!d||d.every((v,i)=>i===4?v===old.d[i]:abs(v-old.d[i])<.05))
  if(still)return
  // A change of state (jump, blow, getting up) does not wait for its turn.
  const turn=old&&old.p[5]!==p[5]&&near<220
  if(since<every(near,!!d)&&!(turn&&since>60))return
  if(send({k:'p',t:round(now())%1e6,p,...d&&{d}})){lastPose={p,d,t};lastAt=t}
 }
 net.character=c=>{
  const first=!me;me={...c};if(first||!ws&&!again)connect()
  else send({k:'me',name:me.name,g:me.gender,c:me.id,o:me.outfit||0})
 }
 function change(mode,code=''){
  if(net.mode===mode&&want===code&&(ws||mode==='solo'))return
  net.mode=mode;want=code;tries=0;full=0;clearTimeout(again);again=0
  const old=ws;ws=null;clearInterval(beat);const was=net.online;net.online=false;events?.wire(null);old?.close()
  for(const p of [...peers.values()])remove(p,true)
  Object.assign(net,{room:'',id:'',number:0,why:''})
  if(was){events?.emit('offline',{},{local:true});tell('offline')}
  connect();tell('status')
 }
 net.world=()=>change('world')
 net.solo=()=>change('solo')
 // A room for friends. Whoever has the code can come in.
 net.friends=code=>{code=String(code||'').trim().toLowerCase();if(!CODE.test(code)||code.startsWith(WORLD))return false;change('room',code);return true}
 net.newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')
 // The player sat down in a car. from: the parking place it came from, or null.
 net.claim=(c,from=null)=>{car=c;send({k:'car',id:c.id,m:c.m,l:c.l||null,...from&&{from:from.map(v=>+v.toFixed(2))}})}
 net.release=(at=null,dmg=0)=>{if(!car)return;car=null;send({k:'car',id:null,...at&&{at:at.map(v=>+v.toFixed(3)),dmg:+max(0,min(1,dmg)).toFixed(2)}})}
 net.seat=to=>send({k:'seat',to})
 net.on('offline',()=>{if(net.driver){net.driver=null;tell('seat',null)}})
 net.social=m=>send({...m,k:'social'})
 net.retry=()=>{if(!ws&&net.mode!=='solo'){tries=0;connect()}}
 net.end=()=>{gone=true;clearTimeout(again);clearInterval(beat);const old=ws;ws=null;old?.close()}
 net.wake=()=>{gone=false;if(!ws)connect()}
 Object.defineProperties(net,{count:{get:()=>net.online?peers.size+1:1},car:{get:()=>car}})
 return net
}

// The game and the world of the others, tied together: what this player does goes out, what the
// others do comes in. app.js lends its functions, everything else happens here.
import {packLook} from './net-look.js'
import {titleOf} from './join-cast.js'
const {sin,cos,hypot,abs,min,max}=Math
// view: state() {x,y,z,yaw,driving,air,seated,jump,busy,hidden}, go(x,z,yaw), blocked(x,z), exitCar(), say(text)
export function netPlay({net,events,life,game,city,view,floor,doc=document,href=()=>location.href}){
 const friends=life.join({net,events,floor})
 let last=null,pace=0,ride=null,spoken='',ground=null
 const say=text=>{if(text&&text!==spoken){spoken=text;setTimeout(()=>{spoken=''},4000);view.say(text)}}
 // ---- the car under the player ----
 let serial=0
 const fresh=kind=>kind+Date.now().toString(36)+(serial++).toString(36)+Math.floor(Math.random()*46656).toString(36)
 function carNow(){
  const v=life.seat();if(!v.model)return null
  return v
 }
 function rideOf(s){
  if(!s.driving){
   if(ride){const w=life.leftCar(),left=w&&(!w.netId||w.netId===ride.id)&&hypot(w.x-ride.x,w.z-ride.z)<8?w:null;if(left)left.netId=ride.id;net.release(left?[left.x,s.y,left.z,left.yaw]:null,0);ride=null}
   return null
  }
  const v=carNow();if(!v)return null
  if(!ride||ride.key!==v.key||ride.serial!==v.serial){
   // Another car directly from the first one: that one stays where it was only if it is really there.
   if(ride&&ride.serial!==v.serial)net.release(null)
   const id=ride&&ride.serial===v.serial?ride.id:v.id||(v.id=fresh(v.own?'o':'t'))
   ride={id,key:v.key,serial:v.serial};life.nameSeat(id)
   net.claim({id,m:v.model,l:packLook(v.look)},v.from)
  }
  ride.x=s.x;ride.z=s.z
  const c=life.car
  return [c.steer||0,c.pitch||0,c.roll||0,0,(c.braking?1:0)|(view.night()>.3?2:0),c.r||0]
 }
 net.on('refused',e=>{
  if(!ride)return
  const id=ride.id;ride=null;view.exitCar();life.dropCar(id)
  say((e.by?.name||'Drugi posjetilac')+' već vozi ovaj auto.')
 })
 net.on('car',p=>{if(p.car)life.dropCar(p.car.id)})
 events.on('car-taken',(d,m)=>{if(!m.own&&Number.isFinite(d.x)&&Number.isFinite(d.z))life.hideParked(d.x,d.z,true)})
 events.on('car-taken-over',d=>{if(d&&Number.isFinite(d.x))life.hideParked(d.x,d.z,false)})
 events.on('car-left',(d,m)=>{if(!m.own&&ride?.id!==d.id)try{life.strangerCar(d)}catch(e){console.error('[net] car left',e)}})
 events.on('car-left-over',d=>{if(d?.id&&ride?.id!==d.id)life.dropCar(d.id)})
 // ---- coming in ----
 // Everybody starts at the same place: who stands inside somebody takes a step aside.
 function space(){
  const s=view.state();if(net.driver||s.driving||s.air||s.hidden)return
  const near=(x,z)=>[...net.peers.values()].some(p=>{const q=p.track.last();return q&&hypot(q.x-x,q.z-z)<1.3})
  if(!near(s.x,s.z))return
  for(let i=0;i<24;i++){const a=s.yaw+i*2.4,r=1.7+i*.2,x=s.x+r*cos(a),z=s.z+r*sin(a);if(view.blocked(x,z)||near(x,z)||life.nearCar(x,z))continue;view.go(x,z,s.yaw);return}
 }
 net.on('online',()=>{if(!view.state().driving)net.release();ride=null;setTimeout(space,400)})
 net.on('offline',()=>{ride=null;for(const id of life.strangers())life.dropCar(id)})
 net.on('joined',p=>say(p.name+(p.gender==='f'?' je ušla u grad.':' je ušao u grad.')))
 net.on('left',p=>{if(net.online&&!p.lostAt)say(p.name+(p.gender==='f'?' je izašla.':' je izašao.'))})
 net.on('full',()=>say('Ova soba je puna.'))
 function stateOf(s,v){
  if(net.driver)return 'ride'
  if(s.driving)return 'drive'
  if(s.talking)return 'talk'
  return v>5.6?'sprint':v>2.6?'run':v>.25?'walk':'idle'
 }
 let send=null
 function tick(dt){
  const s=view.state()
  try{friends.tick(dt,{x:s.x,z:s.z,hidden:s.hidden||s.photo})}catch(e){console.error('[net] people',e)}
  if(net.mode==='solo'||s.hidden)return
  // From the air nobody is seen: the person stays where he stood.
  if(!s.air||!ground){
   const v=last&&dt>0?hypot(s.x-last.x,s.z-last.z)/dt:0;last={x:s.x,y:s.y,z:s.z}
   pace=v>70?0:pace+(v-pace)*min(1,dt*12)
   const r=net.online?rideOf(s):null,state=stateOf(s,pace)
   send={x:s.x,y:s.y,z:s.z,yaw:s.driving?s.yaw:s.heading??s.yaw,speed:s.driving?abs(life.car.speed||0):pace,state,health:100,ride:state==='drive'?r||[0,0,0,0,0,0]:null}
   ground=send
  }else if(ground.state==='drive'){rideOf({...s,driving:false});ground=send={...ground,state:'idle',ride:null,speed:0}}
  else last=null
  if(send)net.tick(send)
 }
 // ---- for menu, map and list ----
 const players=()=>[...net.peers.values()].map(p=>{const a=friends.at(p.id),q=a||p.track.last();return q&&{id:p.id,name:p.name,x:q.x,z:q.z,yaw:q.yaw,driving:!!p.car,drive:!!p.car,gender:p.gender,character:titleOf(p.character)}}).filter(Boolean)
 function goTo(id){const p=players().find(p=>p.id===id)||players()[0];if(!p)return false;view.go(p.x-3*sin(p.yaw),p.z+3*cos(p.yaw),p.yaw);return true}
 async function inviteLink(){
  // A friend comes into the same room. In the open world the link is the page itself.
  const base=href().split('#')[0].split('?')[0],link=net.mode==='room'?base+'#room='+net.room:base
  try{await navigator.clipboard.writeText(link);return {link,copied:true}}catch{return {link,copied:false}}
 }
 // The window behind the button in the menu (dialog #room of index.html).
 function windowOf(){
  const $=id=>doc.getElementById(id),dialog=$('room');if(!dialog)return
  const text=()=>{
   const on=net.online,n=net.count
   const where=net.mode==='solo'?'Samostalna šetnja.':!on?(net.why==='elsewhere'?'Ovaj lik već šeta u drugom prozoru.':net.why==='full'?'Soba je puna, pokušavam ponovo.':'Server ne odgovara. Šetnja se nastavlja dok se veza ne vrati.'):net.mode==='room'?'Soba sa prijateljima':'Zajednički svijet'+(net.number>1?' '+net.number:'')
   const label=$('multilabel');if(label)label.textContent=net.mode==='solo'?'Šetaš sam':on?(net.mode==='room'?'Soba':'Svijet')+' · '+n:'Bez veze'
   const b=$('multi');if(b){b.classList.toggle('selected',on);b.dataset.count=on?String(n):'';b.title=where}
   if($('connection'))$('connection').textContent=on?where+' · posjetilaca: '+n+' od '+net.max:where
   for(const [id,mode] of [['playWorld','world'],['playSolo','solo']])$(id)?.setAttribute('aria-pressed',String(net.mode===mode))
   if($('code')&&net.mode==='room'&&doc.activeElement!==$('code'))$('code').value=net.room
   const list=$('friendList')
   if(list){const old=list.value,all=players(),key=all.map(p=>p.id+p.name).join();if(key!==list.dataset.key){list.dataset.key=key;list.replaceChildren(...all.map(p=>new Option(p.name,p.id)));if(all.some(p=>p.id===old))list.value=old}list.hidden=all.length<2}
   if($('meetHere'))$('meetHere').disabled=!net.peers.size
  }
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f}
  on('multi',()=>{text();dialog.showModal()})
  on('playWorld',()=>{net.world();text()});on('playSolo',()=>{net.solo();text()})
  on('newCode',()=>{if($('code'))$('code').value=net.newCode()})
  on('meetHere',()=>{if(goTo($('friendList')?.value))dialog.close()})
  on('changeMe',()=>{dialog.close();city.join?.open(true)})
  on('invite',async()=>{const code=$('code')?.value.trim().toLowerCase();if(net.mode!=='room'&&code)net.friends(code);const r=await inviteLink();$('connection').textContent=r.copied?'Link je kopiran. Pošalji ga prijateljima.':r.link})
  const form=$('session')
  if(form)form.onsubmit=e=>{e.preventDefault();if(net.friends($('code').value))dialog.close();else $('connection').textContent='Kod ima 8 do 32 mala slova ili brojke.'}
  for(const k of ['status','online','offline','joined','left','changed'])net.on(k,text)
  setInterval(()=>{if(dialog.open)text()},1000)
  text()
 }
 try{windowOf()}catch(e){console.error('[net] window',e)}
 Object.assign(city,{players,goTo,inviteLink,friends})
 // The page about the own person in the menu has a place for this.
 function menu(){
  const place=doc.getElementById('menuCharacter');if(!place||place.firstChild)return
  const b=doc.createElement('button');b.type='button';b.textContent='Promijeni lik, ime i odjeću'
  b.onclick=()=>{doc.getElementById('gameMenu')?.close?.();city.join?.open(true)};place.append(b)
 }
 return {tick,players,goTo,inviteLink,friends,menu}
}

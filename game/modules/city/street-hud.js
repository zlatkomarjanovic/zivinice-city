import {icon} from './hud-icons.js'
import {streetNet,follow,metres} from './hud-route.js'
import {createMap,palette,numbered} from './hud-map.js'
import {touchPad} from './hud-touch.js'
const {min,max,abs,round,hypot,atan2,sin,cos,PI,exp,floor}=Math
const near=(a,b,k)=>a+(b-a)*k
// Text of the street in parts: "E  ·  Otvori vrata    F  ·  Uđi u auto".
export function readHint(text){
 const keys=[],rest=[]
 for(const part of (text||'').split(/\u2003+|\s{4,}/)){
  const m=/^\s*([A-Z]|Space|Esc)\s+·\s+(.+?)\s*$/.exec(part)
  if(m)keys.push([m[1],m[2]]);else if(part.trim())rest.push(part.trim())
 }
 return {keys,text:rest.join('  ')}
}
export const signOf=text=>/auto|vozi|kombi|motor/i.test(text)?'car':/vrata|uđi|izađi|otvori/i.test(text)?'door':/razgov|pozdrav|prič|pitaj/i.test(text)?'talk':'hand'
const PAGE=`
<div id="radarBox"><span class="turn"></span><b class="way"></b></div>
<div id="corner">
 <div id="dash" aria-live="off">
  <div class="top"><span class="limit" hidden></span><span class="lamp">${icon('beam')}</span><span class="hold">${icon('brake')}</span><b class="kmh">0</b><span class="side"><b class="gear">1</b><small>km/h</small></span></div>
  <div class="revs"><i></i><u></u></div>
  <div class="car"></div><div class="tune" hidden>${icon('radio')}<span></span></div>
 </div>
</div>
<div id="cue"><span class="box"></span><span class="say"></span></div>
<div id="notices" role="status"></div>
<div id="place"></div>
<div id="freeHint"><b>Klikni u sliku</b> za nastavak šetnje <i>Tab</i> meni</div>`
export function streetHud(root=document.body,doc=document){
 const box=doc.createElement('div');box.id='hud';box.innerHTML=PAGE;root.append(box)
 const q=s=>box.querySelector(s),shown={}
 // Only what changed touches the page.
 const put=(k,v,f)=>{if(shown[k]!==v){shown[k]=v;f(v)}}
 const text=(k,e,v)=>put(k,v,v=>{e.textContent=v}),flag=(k,e,c,v)=>put(k,!!v,v=>e.classList.toggle(c,v)),wide=(k,e,v)=>put(k,round(v*200)/200,v=>{e.style.transform='scaleX('+v+')'})
 const E={radarBox:q('#radarBox'),turn:q('.turn'),way:q('.way'),corner:q('#corner'),dash:q('#dash'),kmh:q('.kmh'),gear:q('.gear'),revs:q('.revs i'),car:q('#dash .car'),tune:q('.tune'),song:q('.tune span'),lamp:q('.lamp'),hold:q('.hold'),limit:q('.limit'),
  cue:q('#cue'),sign:q('#cue .box'),say:q('#cue .say'),notices:q('#notices'),place:q('#place'),free:q('#freeHint')}
 let lastHint=null,parsedHint=null
 let touch=null,radarView=null,tone=null,toneAt=-1,radarSize=null,radarWidth=null
 let world=null,map=null,net=null,ride=null,target=null,offSince=0,asked=0,time=0,last=null,range=130,heading=0,station='',placeUntil=0,cue=null,free=false,flat=false,drawn=0
 const say=e=>console.error('[hud]',e)
 // ---- notices ---------------------------------------------------------------
 const live=doc.createElement('p');live.id='streetSubtitle';live.setAttribute('aria-live','polite');live.hidden=true;box.append(live)
 function notice(t,seconds=5){
  if(!t)return
  const old=[...E.notices.children].find(p=>p!==live&&p.textContent===t);if(old)old.remove()
  const p=doc.createElement('p');p.textContent=t;E.notices.append(p);while(E.notices.children.length>5)E.notices.children[1].remove()
  setTimeout(()=>{p.classList.add('gone');setTimeout(()=>p.remove(),500)},seconds*1000)
 }
 // ---- way -------------------------------------------------------------------
 function plan(to,quiet=false){
  if(!world||!net||!to)return false
  const s=world.state(),way=net.find([s.x,s.z],[to.x,to.z],{car:!!s.driving})
  asked=time;offSince=0
  if(!way){if(!quiet)notice('Do tog mjesta nema ucrtanog puta.');ride=null;map?.setWay(null);return false}
  ride=follow(way);ride.car=!!s.driving;map?.setWay(way);return true
 }
 function route(x,z,name=''){
  if(x==null){target=null;ride=null;map?.setWay(null);world?.redraw?.();return false}
  target={x,z,name};const ok=plan(target);world?.redraw?.();return ok
 }
 // ---- the world comes in once it is built -----------------------------------
 function connect(w){
  world=w
  if(!touch&&globalThis.matchMedia?.('(any-pointer:coarse)').matches)try{
   touch=touchPad({root:box,doc,state:w.state})
  }catch(e){say(e)}
  try{
   net=streetNet(w.lanes,w.rules)
   map=createMap({lanes:w.lanes,blocks:w.blocks,triangulate:w.triangulate,retired:w.retired,height:w.height})
   if(map.broken){flat=true;w.radar.append(w.flat);w.radar.classList.add('flat')}
   else w.radar.append(map.canvas)
   w.radar.append(map.over)
   // Avoid a forced layout after HUD changes. The radar has no padding.
   radarSize?.disconnect();radarWidth=null
   if(globalThis.ResizeObserver){
    radarSize=new ResizeObserver(([entry])=>{
     if(entry.target!==world.radar)return
     radarWidth=round(entry.contentRect.width);radarView=null
    })
    radarSize.observe(w.radar)
   }
  }catch(e){say(e);map=null;flat=true}
 }
 function marks(s){
  const list=[]
  for(const [name,x,z] of world.places())if(hypot(x-s.x,z-s.z)<range*2.4)list.push({x,z,kind:'place'})
  for(const p of world.peers())list.push({x:p.x,z:p.z,yaw:p.yaw,kind:'player',rim:hypot(p.x-s.x,p.z-s.z)<900})
  const own=world.ownCar();if(own&&!s.driving)list.push({x:own.x,z:own.z,yaw:own.yaw,kind:'car',rim:hypot(own.x-s.x,own.z-s.z)<400})
  if(target)list.push({x:target.x,z:target.z,kind:'pin',rim:true})
  return list
 }
 function steer(s){
  const to=target
  if(!ride)return null
  const g=ride.at(s.x,s.z)
  if(target&&(g.done||hypot(to.x-s.x,to.z-s.z)<18)){notice('Stigli ste'+(target.name?': '+target.name:'.'));route(null);return null}
  if(to&&(g.off>32||ride.car!==!!s.driving)){offSince||=time;if(time-offSince>1.2&&time-asked>2.5)plan(to,true)}else offSince=0
  return g
 }
 const wrap=a=>atan2(sin(a),cos(a))
 function tick(dt){
  if(!world)return
  time+=dt;const s=world.state(),car=s.car
  const on=!s.hidden
  flag('on',box,'off',!on);flag('drv',box,'driving',s.driving);flag('air',box,'flying',s.air);flag('free',doc.body,'freeMouse',free&&!s.menu)
  // Map. The view follows with a little inertia, twice each second is enough for the colours.
  const g=(()=>{try{return steer(s)}catch(e){say(e);return null}})()
  const north=world.settings.north
  if(!last)heading=s.view
  heading=north?0:heading+wrap(s.view-heading)*(1-exp(-dt*9))
  const want=s.air?min(900,170+s.alt*1.9):s.driving?165+min(1,abs(s.speed)/38)*195:150
  range=near(range,want,1-exp(-dt*1.5));last=s
  if(on&&map&&radarWidth!==0&&time-drawn>.03&&(!map.ready||!radarView||time-drawn>.18||
   abs(s.x-radarView.x)+abs(s.z-radarView.z)>.025||abs(heading-radarView.heading)>.001||
   abs(s.yaw-radarView.yaw)>.001||abs(range-radarView.range)>.08||s.weather.flakes>0)){
   drawn=time
   try{
    const px=min(720,round((radarWidth??world.radar.clientWidth)*min(2,world.ratio())));if(px>20){
     map.resize(px)
     const w=s.weather
     radarView??={}
     radarView.x=s.x;radarView.z=s.z;radarView.heading=heading;radarView.yaw=s.yaw;radarView.range=range
     if(!tone||time-toneAt>.18){
      tone=palette({night:s.night,rain:w.rain,fog:w.fog,snow:w.snow,season:s.season,time,plain:world.settings.calm})
      toneAt=time
     }
     tone.flakes=w.flakes
     map.draw({x:s.x,z:s.z,view:heading,heading:s.yaw,range,s:g?.s||0,time,marks:marks(s),arrow:'#fff',
      colours:tone})
    }
   }catch(e){say(e);map=null}
  }
  flag('way',E.radarBox,'on',!!g)
  if(g){put('turn',g.turn,v=>{E.turn.innerHTML=icon('turn-'+v)});text('dist',E.way,metres(g.distance))}
  touch?.tick()
  // Driving.
  if(s.driving&&car){
   text('kmh',E.kmh,round(abs(car.speed)*3.6));text('gear',E.gear,car.gear<0?'R':car.gear)
   const r=min(1,car.rpm/car.spec.redline);wide('revs',E.revs,r);flag('red',E.dash,'red',r>.92)
   text('car',E.car,s.carName);flag('lamp',E.lamp,'on',s.night>.3||s.weather.fog>.3||s.weather.rain>.4);flag('hold',E.hold,'on',car.handbrake>.4)
   const sign=world.sign();put('limit',sign.text,v=>{E.limit.hidden=!v;E.limit.textContent=v});flag('fast',E.limit,'over',sign.over)
   const tune=station||world.radio();put('tune',tune,v=>{E.tune.hidden=!v;E.song.textContent=v})
  }
  // What a key does here.
  const raw=world.note();const note=parsedHint&&raw===lastHint?parsedHint:(lastHint=raw,parsedHint=readHint(raw));let now=cue&&cue.until>time?cue:null
  if(!now&&note.keys.length)now={key:note.keys[0][0],text:note.keys[0][1],more:note.keys.slice(1)}
  if(!now&&s.near)now=s.near
  put('cue',now&&on&&!s.menu?now.key+'|'+now.text+'|'+(now.icon||'')+'|'+(now.more||[]).join():'',v=>{
   E.cue.classList.toggle('on',!!v);if(!v)return
   E.sign.innerHTML=icon(now.icon||signOf(now.text));E.say.textContent=''
   for(const [k,t] of [[now.key,now.text],...now.more||[]]){const row=doc.createElement('span'),b=doc.createElement('kbd');b.textContent=k==='C'?'F':k;row.append(b,t);E.say.append(row)}
  })
  put('live',on?note.text:'',v=>{live.hidden=!v;live.textContent=v})
  put('street',s.street,v=>{if(v){E.place.textContent=v;placeUntil=time+4.5}});flag('place',E.place,'on',time<placeUntil)
 }
 return {
  // Behind the entry screen: the driving corner is painted once, or the first ride waits a second for that.
  rehearse(on){box.classList.toggle('rehearse',on)},
  connect,tick,notice,route,
  prompt(key,t,sign){cue=t?{key,text:t,icon:sign,until:time+.25}:null},
  radio(name){station=name||''},
  get target(){return target},get way(){return ride?.way||null},get flat(){return flat},get map(){return map},
  get free(){return free},set free(v){free=!!v},
  pace(){return 1},
  // The yellow line and the pin on the large map.
  trace(b,w,h,S,X,Z){
   const at=(x,z)=>[w/2+(x-X)*S,h/2+(z-Z)*S]
   if(ride){b.save();b.lineJoin=b.lineCap='round';for(const [c,l] of [['#14181a',11],['#ffe507',7]]){b.strokeStyle=c;b.lineWidth=l;b.beginPath();for(const p of ride.way.points)b.lineTo(...at(p.x,p.z));b.stroke()}b.restore()}
   if(target){const [x,y]=at(target.x,target.z);b.save();b.translate(x,y);b.fillStyle='#4aa5e8';b.strokeStyle='#0c1013';b.lineWidth=3;b.beginPath();b.moveTo(0,0);b.bezierCurveTo(-5,-12,-15,-19,-15,-31);b.arc(0,-31,15,PI,0);b.bezierCurveTo(15,-19,5,-12,0,0);b.stroke();b.fill();b.fillStyle='#fff';b.beginPath();b.arc(0,-31,6,0,2*PI);b.fill();b.restore()}
  }
 }
}
export {numbered}

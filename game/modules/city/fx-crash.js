// The effects of a crash through Effekseer, with the functions of crash-fx.js. Everybody holds
// one object from the start. Until the runtime is there, and whenever it fails or the graphics
// context is lost, the soft discs of crash-fx.js do the work, so nothing depends on it.
//   ?fx=effekseer   on       ?fx=discs   off       FX_EFFEKSEER: what holds without a word in the address
// Beyond crash-fx.js, each returns true when it has done the job:
//   boom(x,y,z)  wall(x,y,z,dx,dz,size)  glass(x,y,z,dx,dz)  tyre(car,ground,dt)  spray(x,y,z,tx,tz)
import {crashFx,KINDS} from './crash-fx.js'
import {openEffekseer,PACK} from './fx-effekseer.js'
export const FX_EFFEKSEER=false
const {min,max,sin,cos,hypot,atan2,PI}=Math
export function wanted(search=globalThis.location?.search||''){
 const q=new URLSearchParams(search).get('fx')
 return q==='effekseer'||FX_EFFEKSEER&&q!=='discs'
}
const DUST={day:[.6,.564,.51],night:[.035,.033,.03]},MOST=110
export function effectsFor({T,scene,ground,night=()=>0,most}){
 const old=crashFx({T,scene,ground,night,most});if(!wanted()||!PACK)return old
 let run=null,state='waiting',why='',shown=0,look=0,canvas=null,jet=null,rubber=0
 // live: handles with a colour that follows the daylight. puffs: those that this file moves.
 const live=[],puffs=[],burning=new Map()
 const dark=()=>min(1,max(0,night())),tint=(h,t,n,strength=1)=>{
  if(!t)return
  const c=k=>min(255,Math.round((t.day[k]*(1-n)+t.night[k]*n)*255))
  h.setAllColor(c(0),c(1),c(2),min(255,Math.round(255*strength)))
 }
 function play(name,x,y,z,{scale=1,stretch=1,dx=0,dz=0,light=null,strength=1,speed=1}={}){
  if(!run||live.length>=MOST||!Number.isFinite(x+y+z))return null
  const h=run.play(name,x,y,z);if(!h)return null
  if(dx||dz)h.setRotation(0,atan2(dx,dz),0)
  if(scale!==1||stretch!==1)h.setScale(scale,scale,scale*stretch)
  if(speed!==1)h.setSpeed(speed)
  if(light||strength!==1)tint(h,light||{day:[1,1,1],night:[1,1,1]},dark(),strength)
  const e={h,light,strength};live.push(e);return e
 }
 function giveUp(e){
  const was=run;run=null;live.length=puffs.length=0;burning.clear();jet=null
  for(const f of old.fires.values())f.next=0
  try{was?.close()}catch{}
  if(e){state='failed';why=String(e.message||e);console.warn('[effekseer] '+why+', the simple effects stay')}
 }
 function load(renderer){
  state='loading'
  if(!canvas){
   canvas=renderer.domElement
   canvas.addEventListener('webglcontextlost',()=>{if(run||state==='loading'){giveUp();state='lost'}})
   canvas.addEventListener('webglcontextrestored',()=>{if(state==='lost'){state='waiting';shown=0}})
  }
  openEffekseer(renderer).then(r=>{if(state!=='loading')return r.close();run=r;state='on'}).catch(e=>{if(state==='loading')giveUp(e)})
 }
 // Called by lens.js for every picture of the town, after the town and before the light of the lens.
 function draw(renderer,camera){
  if(state==='waiting'){
   // Not before the town has been on the screen for a while: the start belongs to the town.
   if(document.getElementById('boot')?.hidden!==false&&++shown>180){state='soon';(globalThis.requestIdleCallback||setTimeout)(()=>{if(state==='soon')load(renderer)},{timeout:4000})}
   return
  }
  if(!run||!live.length)return
  // With samples in the target three has already resolved the picture, and nothing drawn now would show.
  if(renderer.getRenderTarget()?.samples>0)return giveUp(Error('the picture without temporal filter is not supported'))
  try{run.draw(camera)}catch(e){giveUp(e)}
 }
 const STYLE={fire:'puffire',flash:'puffflash'}
 function puff(name,x,y,z,o={}){
  const kind=KINDS[name];if(!kind)return
  const {n=1,size=1,vx=0,vy=0,vz=0,life=2,wide=.3,strength=1,wait=0}=o
  if(!run||kind.falls||live.length+n>MOST)return old.puff(name,x,y,z,o)
  for(let k=0;k<n;k++){
   const a=Math.random()*2*PI,q=Math.random(),glow=!!kind.glow
   puffs.push({name:STYLE[name]||'puff',kind,x:x+cos(a)*q*wide,y:y+Math.random()*wide*.6,z:z+sin(a)*q*wide,vx:vx+cos(a)*q*wide*1.4,vz:vz+sin(a)*q*wide*1.4,vy:vy+kind.rise*(.5+Math.random()*.6),
    wait:wait+Math.random()*.06*(n>3?2:1),scale:size*(.7+Math.random()*.6),speed:(glow?1:2)/(life*(.7+Math.random()*.6)),strength:min(1,(glow?1:kind.alpha*1.7)*strength),light:glow?null:kind,e:null})
  }
 }
 function sparks(x,y,z,nx=0,nz=0,n=14){
  const e=play('sparks',x,y,z,{dx:-nx,dz:-nz,scale:n>12?1:.7});if(!e)return old.sparks(x,y,z,nx,nz,n)
  if(n>18)play('sparks',x,y,z,{dx:-nx,dz:-nz,scale:1.2})
 }
 const quench=b=>{for(const e of [b.fire,b.smoke])try{e?.h.stopRoot()}catch{}}
 // The list of fires belongs to crash-fx.js and others look into it. Its clock runs there too,
 // only the discs are held back while Effekseer burns.
 function flames(){
  for(const [id,b] of burning)if(old.fires.get(id)!==b.f){quench(b);burning.delete(id)}
  for(const [id,f] of old.fires){
   f.next=1e6
   const p=f.at();if(!p){old.fires.delete(id);continue}
   let b=burning.get(id)
   if(p.far){if(b){quench(b);burning.delete(id)}continue}
   const k=min(1,f.left/f.all*2.2)*f.size
   if(!b){
    const fire=play('fire',p.x,p.y,p.z,{scale:k});if(!fire){f.next=0;continue}
    burning.set(id,b={f,fire,smoke:f.smoke>0?play('column',p.x,p.y,p.z,{scale:k,light:KINDS.smoke,strength:min(1,f.smoke)}):null})
   }
   for(const e of [b.fire,b.smoke])if(e){e.h.setLocation(p.x,p.y,p.z);e.h.setScale(.3+.7*k,.3+.7*k,.3+.7*k)}
  }
 }
 function step(dt){
  if(!run)return old.step(dt)
  if(!(dt>0))return
  dt=min(dt,.1)
  try{
   flames();old.step(dt)
   for(let k=puffs.length-1;k>=0;k--){
    const p=puffs[k]
    if(p.wait>0){p.wait-=dt;continue}
    if(!p.e&&!(p.e=play(p.name,p.x,p.y,p.z,p))||p.e.gone){puffs.splice(k,1);continue}
    const d=1-min(1,p.kind.drag*dt);p.vx*=d;p.vz*=d;p.vy=p.vy*d+p.kind.rise*.35*dt
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.e.h.setLocation(p.x,p.y,p.z)
   }
   if(jet&&(jet.left-=dt)<=0){jet.e.h.stopRoot();jet=null}
   if(live.length)run.update(dt)
   if((look-=dt)<=0){
    look=.25;const n=dark();let w=0
    for(const e of live){if(!e.h.exists){e.gone=true;continue}if(e.light)tint(e.h,e.light,n,e.strength);live[w++]=e}
    live.length=w
   }
  }catch(e){giveUp(e)}
 }
 return {
  puff,sparks,step,draw,burn:old.burn,put:old.put,fires:old.fires,
  clear(){old.clear();live.length=puffs.length=0;burning.clear();jet=null;try{run?.stop()}catch(e){giveUp(e)}},
  get busy(){return old.busy||live.length>0||puffs.length>0},
  get status(){return {state,why,live:live.length,puffs:puffs.length,effects:run?.names||[]}},
  boom(x,y,z){
   if(!play('boom',x,y,z))return false
   play('boomsmoke',x,y,z,{light:KINDS.smoke});play('ring',x,y,z,{light:DUST,strength:.8});return true
  },
  wall:(x,y,z,dx,dz,size=1.7,strength=.6)=>!!play('wall',x,y,z,{dx,dz,scale:min(2.2,max(.5,size/1.7)),light:DUST,strength:min(1,strength*1.5)}),
  glass:(x,y,z,dx,dz)=>!!play('glass',x,y,z,{dx,dz,light:{day:[.9,.9,.9],night:[.16,.16,.17]}}),
  // Rear wheels of a car that slides. The step keeps the number of breaths the same at any frame rate.
  tyre(car,height,dt){
   const v=hypot(car.u||0,car.v||0),slide=max(car.drifting?.8:0,(car.handbrake||0)>.4&&v>4?.7:0,min(1,car.squeal||0))
   if(!run||slide<.55||v<3||car.soft>.4){rubber=0;return false}
   if((rubber-=dt)>0)return true
   rubber=.075
   const s=sin(car.yaw),c=cos(car.yaw),L=(car.spec?.length||2.1)*.6,W=(car.spec?.width||.9)*.8
   for(const side of [-W,W]){const x=car.x-s*L+c*side,z=car.z+c*L+s*side;play('tyre',x,height(x,z),z,{light:{day:[.62,.62,.63],night:[.045,.045,.05]},strength:slide,scale:.8+.4*slide})}
   return true
  },
  // To be called again while the water runs. It stops by itself a moment after the last call.
  spray(x,y,z,tx,tz){
   const far=hypot(tx-x,tz-z)/14.7
   if(!jet){const e=play('spray',x,y,z,{dx:tx-x,dz:tz-z,stretch:far,light:{day:[.8,.8,.82],night:[.07,.07,.08]}});if(!e)return false;jet={e,left:0}}
   jet.left=.4;jet.e.h.setLocation(x,y,z);jet.e.h.setRotation(0,atan2(tx-x,tz-z),0);jet.e.h.setScale(1,1,far);return true
  }
 }
}

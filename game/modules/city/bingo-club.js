import {DRIFT,toLocal} from './bingo-levels.js'
// The clubhouse and the two short events share the existing tyre oval at Bingo.
// Local, no money or multiplayer rewards. Results require movement along the oval.
export function challenge(storage){
 let mode=0,time=0,score=0,combo=0,turn=0,angle=null,direction=0,best=0,recap='',cool=0,ready=false,damage=0
 function end(completed){
  if(completed&&score>best){best=Math.floor(score);try{storage?.setItem('bingo-v1-'+mode,String(best))}catch{}}
  recap=completed?'Bodovi '+Math.floor(score)+' · Rekord '+best:'Vožnja prekinuta'
  mode=0;cool=4
 }
 return {
  get active(){return !!mode},
  get score(){return score},
  key(code){
   if(mode&&code==='Backspace'){end(false);return true}
   if(!ready||mode||!['Digit1','Digit2'].includes(code))return false
   mode=code==='Digit1'?1:2;time=mode===1?45:60;score=combo=turn=direction=cool=best=0;angle=null
   try{best=Number(storage?.getItem('bingo-v1-'+mode))||0}catch{}
   return true
  },
  tick(dt,x,z,c){
   cool=Math.max(0,cool-dt)
   const [u,v]=toLocal(x,z),dx=(u-DRIFT.u)/DRIFT.a,dz=(v-DRIFT.v)/DRIFT.b,r=Math.hypot(dx,dz)
   ready=!!c&&Math.abs(u-DRIFT.u)<14&&Math.abs(v-DRIFT.v)<7.2&&!c.dead
   if(!mode){damage=c?.damage||0;return cool?recap:ready?'Bingo drift · 1 Slobodni stil · 2 Tri kruga':''}
   if(!ready||c.damage>damage+.025){end(false);return recap}
   time-=dt
   const a=Math.atan2(dz,dx),d=angle===null?0:Math.atan2(Math.sin(a-angle),Math.cos(a-angle))
   angle=a
   const legal=r>.53&&r<1.48&&Math.abs(d)<=Math.min(1.25,(c.speed+2)*dt/1.5+.025)
   if(mode===1){
    if(legal&&c.drifting&&c.speed>5&&Math.abs(d)>.025*dt){
     combo=Math.min(3,combo+dt*.5)
     score+=Math.abs(d)*Math.min(17,c.speed)*(1+combo)*3
    }else combo=Math.max(0,combo-3*dt)
   }else{
    if(!legal){turn=direction=0}
    else if(c.speed>1.5){
     if(!direction&&Math.abs(d)>.0001)direction=Math.sign(d)
     turn=Math.max(0,turn+direction*d)
    }
    if(turn>=Math.PI*6&&time>0){score=1000+time*40;end(true);return recap}
   }
   if(time<=0){end(mode===1);return recap}
   return (mode===1?'Drift · '+Math.floor(score)+' bodova · ×'+(1+combo).toFixed(1):'Krug '+(1+Math.floor(turn/(Math.PI*2)))+'/3 · prati trag guma')+' · '+Math.ceil(time)+' s · ⌫ izlaz'
  }
 }
}
export function bingoClub(garage,storage){
 const game=challenge(storage),el=document.createElement('div')
 el.hidden=true
 el.style.cssText='position:fixed;z-index:7;top:15%;left:50%;transform:translateX(-50%);width:max-content;max-width:92vw;background:#172129e0;color:#fff;font:600 14px/1.45 system-ui;text-align:center;border:1px solid #ffffff40;padding:8px 15px;border-radius:18px;pointer-events:none'
 document.body.append(el)
 return {
  key:e=>!e.repeat&&game.key(e.code),
  tick(dt,x,z,c){
   if(!game.active&&el.hidden&&!c)return
   const line=game.tick(dt,x,z,c)
   if(el.textContent!==line){el.textContent=line;el.hidden=!line}
   garage.competing=game.active
  }
 }
}

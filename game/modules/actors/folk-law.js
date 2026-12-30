// What the police know. They see with their eyes, not through walls: the last place where somebody saw
// him, a search around it that grows, and an end to it. Pure rules, used by street-law.js.
const {sin,cos,hypot,min,max,PI}=Math
// What each star means. foot, cars: how many come. block: they close the road ahead.
// eyes: how far they see. search: metres around the last place. fine: no arrest, a fine on the spot.
export const LEVELS=[
 {foot:0,cars:0,speed:0,eyes:0,search:0},
 {foot:1,cars:0,speed:0,eyes:34,search:30,fine:30,label:'Opomena i kazna'},
 {foot:2,cars:1,speed:15,eyes:42,search:55,label:'Patrola te traži'},
 {foot:2,cars:2,speed:18,eyes:48,search:85,label:'Potjera'},
 {foot:3,cars:3,speed:21,eyes:54,search:120,block:1,label:'Potjera i blokada ceste'},
 {foot:4,cars:4,speed:24,eyes:62,search:170,block:2,label:'Traži te cijela policija'}]
export const CAR_EYES=1.5
// Free line between two places. Every step of less than a metre is asked, both ends left out.
export function lineOfSight(free,ax,az,bx,bz){
 const d=hypot(bx-ax,bz-az),n=Math.ceil(d/.85)
 for(let k=2;k<n-1;k++)if(!free(ax+(bx-ax)*k/n,az+(bz-az)*k/n))return false
 return true
}
// eyes: [{x,z,far}]. look: what he looks like now (clothes, car).
export function createHunt({free=()=>true,rng=Math.random}={}){
 let known=null,sure=0,time=0,asked=0,last=false,desc='',turn=0
 const places=new Map()
 return {
  get known(){return known},get visible(){return sure>=1},get mode(){return !known?'none':sure>=1?'chase':'search'},get since(){return known?time-known.at:0},
  // Somebody pointed at him: a call, a crime in front of a policeman.
  point(x,z,{sure:s=0,look='',driving=false}={}){known={x,z,at:time,driving};if(look)desc=look;if(s)sure=max(sure,s);places.clear()},
  update(dt,me,eyes,{look='',dark=0}={}){
   time+=dt
   // Looking costs little: one ray for each pair of eyes, five times a second, one after the other.
   if(time>asked&&eyes.length){
    asked=time+.2/eyes.length;turn=(turn+1)%eyes.length
    const e=eyes[turn],d=hypot(e.x-me.x,e.z-me.z),far=e.far*(me.driving?1.3:1)*(1-.3*dark)
    e.eye.sees=!me.hidden&&d<far&&(d<3||lineOfSight(free,e.x,e.z,me.x,me.z));e.eye.at=time;e.eye.near=d
   }
   let seen=null;for(const e of eyes)if(e.eye.sees&&time-e.eye.at<.7&&hypot(e.x-me.x,e.z-me.z)<e.far*1.45&&(!seen||e.eye.near<seen.near))seen=e.eye
   last=!!seen
   if(seen){
    // Other clothes, another car: they have to look twice.
    const same=!desc||!look||desc===look
    sure=min(1.6,sure+dt*(same?4:seen.near<9?.8:.22))
    if(sure>=1){known={x:me.x,z:me.z,at:time,driving:me.driving};if(look)desc=look;places.clear()}
   }else sure=max(0,sure-dt*.9)
   return sure>=1
  },
  // Where number n looks for him now.
  goal(n,x,z,radius){
   if(!known)return null
   let p=places.get(n)
   if(!p||time>p.until||hypot(p.x-x,p.z-z)<3.5){
    const step=p?p.step+1:0,a=n*2.4+step*1.9+rng()*.6,r=step?min(radius,9+(time-known.at)*1.5)*(.45+.55*rng()):n?4:0
    p={x:known.x+cos(a)*r,z:known.z+sin(a)*r,step,until:time+9+rng()*5}
    for(let k=0;k<6&&!free(p.x,p.z);k++){const b=a+k;p.x=known.x+cos(b)*r*.8;p.z=known.z+sin(b)*r*.8}
    places.set(n,p)
   }
   return p
  },
  // Changed his looks: true when nobody saw it.
  changed(look){if(desc&&look!==desc&&!last){sure=0;return true}if(last)desc=look;return false},
  clear(){known=null;sure=0;desc='';places.clear();last=false}}
}

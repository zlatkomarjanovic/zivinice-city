// Thunderstorms on the clock of the town. Nothing is drawn by lot on one computer: which rain
// brings a storm, when every bolt falls and where it stands follow from the time alone
// (world-clock.js), so all players see the same flash and hear the thunder of it, each one after
// the time that sound needs to his own place.
//
//   episode     rain without a break, however many quarters of the day it lasts
//   storm       about one episode in five, more often in summer, hardly ever in winter
//   strikes()   the bolts of one storm: a cloud comes over the town, passes and leaves
//   createStorm one player's view of it: flash first, thunder after distance / 343 m/s
//
// The light is drawn by others. They read scene.userData.lightning, see tick() below.
import {weatherAt,seasonAt,chance,DAY} from './world-clock.js'
const {sin,cos,hypot,atan2,min,max,PI,floor,exp,log,sqrt}=Math
export const PART=DAY/4,SOUND=343,EPOCH=Date.UTC(2026,11,20,0,0,0)
// Chances by season. Weighted by how often it rains in each they come to one in five.
export const ODDS={spring:.2,summer:.4,autumn:.16,winter:.06}
const rainy=k=>weatherAt((k+1)*PART-1).rain>.3
// The rain around the time ms, or null. k0 and k1 are its first and last quarter of a day.
export function episodeAt(ms){
 const k=floor(ms/PART);if(!rainy(k))return null
 let k0=k,k1=k;while(k-k0<40&&rainy(k0-1))k0--;while(k1-k<40&&rainy(k1+1))k1++
 const {parts}=seasonAt((k0+.5)*PART);let p=0;for(const n in ODDS)p+=ODDS[n]*(parts[n]||0)
 return {k0,k1,storm:chance(k0,771)<p,from:k0*PART+45e3,to:(k1+1)*PART+20e3}
}
// All bolts between two times. seed: a whole number that is the same for everybody.
const kept=new Map()
export function strikes(seed,from,to){
 const key=seed+'/'+from+'/'+to;if(kept.has(key))return kept.get(key)
 let n=0;const roll=()=>chance(seed*131+n++,9173),span=to-from,list=[]
 // The cloud goes over the land on a straight line. miss: how near it comes to the middle.
 const course=roll()*2*PI,miss=(roll()<.5?-1:1)*(150+2600*roll()**1.4),speed=17+9*roll(),middle=from+span*(.32+.36*roll())
 let t=from+4e3+22e3*roll()
 while(t<to){
  const along=speed*(t-middle)/1e3,d0=hypot(along,miss)
  // Its bolts fall within some two kilometres of the core.
  const a=roll()*2*PI,r=2300*sqrt(-log(max(1e-6,1-roll())))*.62,x=sin(course)*along+cos(course)*miss+sin(a)*r,z=-cos(course)*along+sin(course)*miss+cos(a)*r
  const ground=roll()<.42,power=.45+.55*roll()
  list.push({t,x,z,y:ground?1500+900*roll():2100+1900*roll(),ground,power,seed:floor(roll()*1e6)})
  // The nearer the core, the more often. Sometimes two follow each other at once.
  const calm=17e3+34e3*min(1,d0/7000);t+=roll()<.14?1500+3500*roll():calm*(.25+-log(1-.93*roll()))
 }
 if(kept.size>12)kept.clear();kept.set(key,list);return list
}
// The flicker of one bolt: two to five strokes down the same channel. 0 to 1, s seconds after it.
export function flicker(seed,s){
 if(s<0||s>1.1)return 0
 const count=2+floor(chance(seed,5)*4);let at=0,v=0
 for(let i=0;i<count;i++){const q=s-at,g=i?.35+.6*chance(seed,20+i):1;if(q>=0)v=max(v,g*min(1,q/.004)*(.82*exp(-q/.045)+.18*exp(-q/.2)));at+=.035+.11*chance(seed,40+i)}
 return v
}
// How bright it is for somebody d metres away: near ones light up everything, far ones the horizon.
export const brightness=(d,ground,power)=>min(1,(ground?1:.75)*power*1.25/(1+(d/2600)**1.5))
const shared=()=>Date.now()+(globalThis.ZV_CLOCK_OFFSET||0)-EPOCH
// held(): the weather a solo player holds, or null. Held rain has its storms too, by blocks of time.
export function createStorm({time=shared,held=()=>null}={}){
 let last=null,count=0,extra=[],coming=[]
 const lit=[],light={flash:0,n:0,x:0,y:2000,z:-9000,d:9000,azimuth:0,ground:false,seed:0},SPAN=600e3
 function plan(ms){
  const w=held()
  if(w)return w!=='kisa'?null:chance(floor(ms/SPAN),4411)<.2?{seed:floor(ms/SPAN)%1e6+5e5,from:floor(ms/SPAN)*SPAN,to:(floor(ms/SPAN)+1)*SPAN}:null
  const e=episodeAt(ms);return e?.storm?{seed:e.k0,from:e.from,to:e.to}:null
 }
 // ear {x,y,z}, rain 0 to 1. sound(bolt,what) is called with 'cook' as soon as a bolt is known and
 // with 'play' when its thunder arrives. Gives the light of this moment.
 function tick(ear,rain,sound=()=>{}){
  const ms=time(),p=plan(ms),away=b=>hypot(b.x-ear.x,b.z-ear.z)
  if(last===null||ms<last||ms-last>4e3)last=ms
  const take=b=>{
   const d=max(120,away(b)),one={...b,d,n:++count};lit.push(one)
   Object.assign(light,{n:count,x:b.x,y:b.y,z:b.z,d,azimuth:atan2(b.x-ear.x,-(b.z-ear.z)),ground:b.ground,seed:b.seed})
   // Beyond some 16 km nobody hears it: sheet lightning.
   if(d<16e3){coming.push(one);sound(one,'cook')}
  }
  if(p&&rain>.12)for(const b of strikes(p.seed,p.from,p.to))if(b.t>last&&b.t<=ms)take(b)
  extra=extra.filter(b=>{if(b.t>ms)return true;take(b);return false})
  last=ms
  // The way of the sound is measured to where the listener is now, not where he saw the flash.
  coming=coming.filter(b=>{b.d=max(120,away(b));if((ms-b.t)/1e3<b.d/SOUND)return true;sound(b,'play');return false})
  let flash=0
  for(let i=lit.length-1;i>=0;i--){const s=(ms-lit[i].t)/1e3;if(s>1.2)lit.splice(i,1);else flash=max(flash,flicker(lit[i].seed,s)*brightness(lit[i].d,lit[i].ground,lit[i].power))}
  light.flash=flash;return light
 }
 return {tick,light,
  // For looks and tests: one bolt now, d metres off in the direction azimuth (0 north, pi/2 east).
  strike({d=1200,azimuth=0,ground=true,power=1,seed=floor(Math.random()*1e6),x=0,z=0,after=0}={}){extra.push({t:time()+after*1e3,x:x+sin(azimuth)*d,z:z-cos(azimuth)*d,y:ground?1700:2800,ground,power,seed});return d/SOUND},
  get active(){return !!plan(time())},get waiting(){return coming.length},plan}
}

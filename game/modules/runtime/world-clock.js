// One clock for everybody. Time of day, season, moon and weather are worked out from
// Date.now(), so two players on two computers see the same hour, the same rain and the
// same snow without a word over the network, and find the world moved on when they return.
//
//   import {clock} from './world-clock.js'
//   clock.now()  -> {
//     hours 0 to 24, minutes 0 to 1440, day (number of the town day, grows for ever),
//     season 'spring'|'summer'|'autumn'|'winter', name (Bosnian), index 0 to 3,
//     progress 0 to 1 through the season, next, blend 0 to 1 how far the next season has
//     already come (starts at .7 of a season), parts {spring,summer,autumn,winter} sum 1,
//     date 0 to 365 (day of the calendar year, for the sun and the stars),
//     moon {phase 0 new .5 full, lit 0 to 1, name}, dawn, dusk (minutes of the clock),
//     night 0 to 1 (from the height of the sun), temperature in degrees,
//     leaf {turn, bare, bloom, dry} 0 to 1: yellow leaves, bare crowns, blossom, dead grass,
//     weather {id 'suncano'|'kisa'|'magla'|'zima', label, rain, flakes, fog, mist, snow, wet, wind, cloud}
//   }
//   clock.set({hours,season,weather,moon})  a solo game holds some of them. null lets go
//   clock.jump(hours)                 the day goes on from another hour (solo game)
//   clock.free()                      everything runs by itself again
//   clock.shared                      true while nothing is held
//   clock.tick                        one number that changes when set() was called
//
// 24 hours last 20 minutes, a season 2 hours (6 days), a year 8 hours. The object that
// now() returns is new every time and belongs to the caller. globalThis.ZV_CLOCK_OFFSET
// (milliseconds, set by the network team from the server) corrects a wrong computer clock.
import {heavens,daylight} from './sky-astro.js'
export const DAY=20*60e3,SEASON=120*60e3,YEAR=4*SEASON,MOON=8*DAY
export const SEASONS=['spring','summer','autumn','winter']
const NAMES={spring:'Proljeće',summer:'Ljeto',autumn:'Jesen',winter:'Zima'}
// The town began on 20 December 2026 at midnight of its own clock, in spring.
const EPOCH=Date.UTC(2026,11,20,0,0,0)
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mod=(a,n)=>((a%n)+n)%n
// The same number for everybody, from two whole numbers.
export function chance(a,b=0){
 let h=Math.imul(a|0,0x9e3779b1)^Math.imul((b|0)+0x7f4a7c15,0x85ebca6b)
 h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296
}
// A held season stands at its most typical date: blossom, high summer, gold, snow.
const TYPICAL={spring:112,summer:222,autumn:296,winter:15}
const START=79 // 20 March, the first day of the first season

export function seasonAt(ms){
 const at=mod(ms,YEAR)/SEASON,index=Math.floor(at)%4,progress=at-Math.floor(at),blend=smooth(.7,1,progress)
 const parts={spring:0,summer:0,autumn:0,winter:0};parts[SEASONS[index]]=1-blend;parts[SEASONS[(index+1)%4]]+=blend
 return {index,season:SEASONS[index],next:SEASONS[(index+1)%4],progress,blend,parts,date:mod(START+at*91.3125,365.25)}
}

// What the year does to leaves and grass, from the season and the way through it.
export function leafAt(index,p){
 if(index===0)return {turn:1-smooth(0,.05,p),bare:1-smooth(.02,.30,p),bloom:smooth(.12,.32,p)*(1-smooth(.55,.8,p)),dry:1-smooth(0,.35,p)}
 if(index===1)return {turn:0,bare:0,bloom:0,dry:.25*smooth(.4,1,p)}
 if(index===2)return {turn:smooth(.05,.6,p),bare:smooth(.55,1,p),bloom:0,dry:.25+.45*p}
 return {turn:1,bare:1,bloom:0,dry:.7+.3*smooth(0,.3,p)}
}

// ---- weather ------------------------------------------------------------
// The day has four parts of six hours, five real minutes each. Each part draws its
// weather with the chances of its season. The numbers move over about a minute.
const PART=DAY/4,TURN=55e3
// sun, cloudy, wet weather (rain or snow by the temperature), fog
const ODDS={spring:[.50,.18,.26,.06],summer:[.70,.16,.12,.02],autumn:[.34,.22,.26,.18],winter:[.32,.18,.36,.14]}
const LABEL={suncano:'Sunčano',kisa:'Kiša',magla:'Magla',zima:'Snijeg'}
export function temperatureAt(parts,hours,cloud=.3){
 const mean=11*parts.spring+22*parts.summer+11*parts.autumn-2*parts.winter,swing=(6.5-3.5*cloud)*(1-.4*parts.winter)
 return mean+swing*Math.cos((hours-15)*Math.PI/12)
}
const parts4=new Map()
// only: a season held by the player, 0 to 3. Its weather is drawn with its own chances, so
// winter has snow and summer sun, whatever the shared calendar says.
function part(k,only=-1){
 const key=k*5+only+1;let p=parts4.get(key);if(p)return p
 const parts=only<0?seasonAt((k+.5)*PART).parts:Object.fromEntries(SEASONS.map((n,i)=>[n,+(i===only)])),roll=chance(k,1),odds=[0,1,2,3].map(i=>SEASONS.reduce((s,n)=>s+parts[n]*ODDS[n][i],0))
 let kind=0,sum=odds[0];while(kind<3&&roll>=sum)sum+=odds[++kind]
 // Fog lies in the first half of a day. By noon the sun has taken it up.
 const quarter=mod(k,4);if(kind===3&&quarter===2)kind=1
 const v=chance(k,2),w=chance(k,3),cold=temperatureAt(parts,quarter*6+3,.8)<1.2
 p=[
  {id:'suncano',rain:0,flakes:0,fog:0,wind:.18+.34*w,cloud:.10+.26*v},
  {id:'suncano',rain:0,flakes:0,fog:.03,wind:.28+.38*w,cloud:.52+.34*v},
  cold?{id:'zima',rain:0,flakes:.45+.55*v,fog:.12+.1*w,wind:.14+.3*w,cloud:.88+.1*v}:{id:'kisa',rain:.4+.6*v,flakes:0,fog:.1+.12*w,wind:.35+.4*w,cloud:.86+.12*v},
  {id:'magla',rain:0,flakes:0,fog:.36+.34*v,wind:.06,cloud:.6+.25*w}][kind]
 p.cold=clamp(1-temperatureAt(parts,quarter*6+3,.6)/9);p.warm=1-p.cold
 if(parts4.size>400)parts4.clear();parts4.set(key,p);return p
}
const AIR=['rain','flakes','fog','wind','cloud']
export function weatherAt(ms,only=-1){
 const k=Math.floor(ms/PART),into=ms-k*PART,here=part(k,only),last=part(k-1,only),t=smooth(0,TURN,into),out={}
 for(const n of AIR)out[n]=mix(last[n],here[n],t)
 // What lies on the ground is the sum of the parts before: water dries in minutes and
 // faster in the warmth, snow stays while it is cold.
 let wet=0,snow=0
 for(let i=k-40;i<=k;i++){
  const p=part(i,only),span=(i===k?into:PART)/1e3
  const w=p.rain?.55+.45*p.rain:p.fog>.3?.14:0
  wet+=(w-wet)*(1-Math.exp(-span/(w>wet?32:190+260*p.cold)))
  const s=p.flakes?.55+.45*p.flakes:0
  snow+=(s-snow)*(1-Math.exp(-span/(s>snow?75:p.rain?120:160+3800*Math.pow(p.cold,3))))
 }
 // A winter chosen in the menu is a winter with snow on the roofs.
 if(only===3)snow=Math.max(snow,.62)
 out.wet=clamp(wet*(1-.8*snow));out.snow=clamp(snow)
 out.id=t<.5?last.id:here.id;out.label=LABEL[out.id];return out
}

const MOONS=['Mladi mjesec','Rastući srp','Prva četvrt','Rastući mjesec','Pun mjesec','Opadajući mjesec','Posljednja četvrt','Opadajući srp']
const bare={rain:0,flakes:0,fog:0,wind:.3,cloud:.22,wet:0,snow:0}
// The four states of the menu, held by a solo game.
export const HELD={
 suncano:{...bare,id:'suncano',cloud:.36,wind:.38},kisa:{...bare,id:'kisa',rain:1,fog:.2,wet:.86,wind:.62,cloud:.94},
 magla:{...bare,id:'magla',fog:.53,wet:.12,wind:.08,cloud:.84},zima:{...bare,id:'zima',flakes:1,fog:.2,snow:1,wind:.22,cloud:.88}
}
export function createClock({time=()=>Date.now()+(globalThis.ZV_CLOCK_OFFSET||0)}={}){
 const held={hours:null,season:null,weather:null,moon:null}
 let shift=0
 const api={tick:0,held,
  get shared(){return !shift&&Object.values(held).every(v=>v===null)},
  set(v={}){
   for(const k in held)if(k in v)held[k]=v[k]??null
   if(held.hours!==null)held.hours=mod(+held.hours||0,24)
   if(held.season!==null&&!SEASONS.includes(held.season))held.season=null
   if(held.weather!==null&&!HELD[held.weather])held.weather=null
   api.tick++;return api
  },
  jump(hours){
   held.hours=null;shift=mod((+hours||0)/24*DAY-(time()-EPOCH),DAY)
   api.tick++;return api
  },
  free(){shift=0;return api.set({hours:null,season:null,weather:null,moon:null})},
  now(){
   const ms=time()-EPOCH,s=seasonAt(ms)
   if(held.season!==null){
    const i=SEASONS.indexOf(held.season);Object.assign(s,{index:i,season:held.season,next:SEASONS[(i+1)%4],progress:.4,blend:0,date:TYPICAL[held.season]})
    for(const n of SEASONS)s.parts[n]=+(n===held.season)
   }
   const hours=held.hours??mod(ms+shift,DAY)/DAY*24,phase=held.moon??mod(ms,MOON)/MOON
   const h=heavens(hours*60,s.date,phase),{rise,set}=daylight(s.date),y=h.sun[1]
   const weather=held.weather!==null?{...HELD[held.weather],label:LABEL[held.weather]}:weatherAt(ms,held.season===null?-1:SEASONS.indexOf(held.season))
   const temperature=temperatureAt(s.parts,hours,weather.cloud)
   // Damp air of the night, thickest an hour after sunrise. It lies by the river when it
   // is cold or the ground is wet, and hardly at noon in summer.
   const dawn=Math.exp(-(((hours*60-rise-35)/115)**2)),dusk=Math.exp(-(((hours*60-set-25)/105)**2)),dark=1-smooth(-.10,.12,y)
   weather.mist=clamp((.05+.10*dawn+.03*dusk+.03*dark)*(.72+.4*s.parts.autumn+.35*s.parts.winter-.12*s.parts.summer)+.16*weather.wet+.75*weather.fog-.12*weather.wind)
   return {...s,name:NAMES[s.season],hours,minutes:hours*60,day:Math.floor(ms/DAY),moon:{phase,lit:h.lit,name:MOONS[Math.round(phase*8)%8]},
    dawn:rise,dusk:set,night:1-smooth(-.172,-.058,y),temperature,weather,leaf:leafAt(s.index,s.progress),sky:h,shared:api.shared}
  }
 }
 return api
}
export const clock=globalThis.zvClock??=createClock()

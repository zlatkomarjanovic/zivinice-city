// The shared clock: the same for everybody, continuous, right length, held values.
import assert from 'node:assert/strict'
import {createClock,seasonAt,weatherAt,DAY,SEASON,YEAR,SEASONS} from './world-clock.js'
import {daylight,sunOf,towards,noonAt,starFrame,sidereal,equatorial} from './sky-astro.js'
let at=Date.UTC(2026,11,25,12)
const a=createClock({time:()=>at}),b=createClock({time:()=>at})
assert.deepEqual(a.now(),b.now())
const h0=a.now().hours;at+=DAY/4;assert(Math.abs(((a.now().hours-h0+24)%24)-6)<1e-6)
const s0=a.now().index;at+=SEASON;assert.equal(a.now().index,(s0+1)%4)
// Nothing jumps, not at midnight, not between two parts of the day and not between two seasons.
let last=null
for(let t=0;t<YEAR*2;t+=2000){
 const w=weatherAt(t),s=seasonAt(t),row=[w.rain,w.flakes,w.fog,w.snow,w.wet,w.wind,w.cloud,s.parts.spring,s.parts.summer,s.parts.autumn,s.parts.winter]
 for(const v of row)assert(v>=-1e-9&&v<=1+1e-9)
 if(last)row.forEach((v,i)=>assert(Math.abs(v-last[i])<.09,`${i} at ${t}: ${last[i]} to ${v}`));last=row
}
// Winter has snow on the ground, summer has none.
const mean=season=>{let n=0,sum=0;for(let t=0;t<YEAR*30;t+=60e3){const s=seasonAt(t);if(s.season===season&&!s.blend){n++;sum+=weatherAt(t).snow}}return sum/n}
assert(mean('winter')>.35);assert(mean('summer')<.001)
// Day length and height of the sun at 44.45 north: solstices 15.5 and 8.8 hours.
assert(Math.abs(daylight(172).length/60-15.5)<.15);assert(Math.abs(daylight(355).length/60-8.8)<.15)
assert(Math.abs(Math.asin(towards(0,sunOf(172).dec)[1])*180/Math.PI-69)<.3)
// Stars: Polaris stands in the north, as high as the town lies north. Vega passes near the zenith.
const see=(ra,dec,st)=>{const m=starFrame(st),v=[Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec)];return [0,1,2].map(c=>m[0][c]*v[0]+m[1][c]*v[1]+m[2][c]*v[2])}
const R=Math.PI/180,pole=see(37.95*R,89.264*R,1.2);assert(Math.abs(Math.asin(pole[1])/R-44.448)<1&&pole[2]<-.6)
const vega=see(279.23*R,38.78*R,279.23*R);assert(Math.asin(vega[1])/R>84)
// The frame agrees with the way of the sun.
{const d=100,m=600,s=sunOf(d),v=see(s.ra,s.dec,sidereal(m,d)),w=towards((m-noonAt(d))*Math.PI/720,s.dec);v.forEach((x,i)=>assert(Math.abs(x-w[i])<1e-9))}
// Held values stay, all four let go at once.
a.set({hours:12,season:'autumn',weather:'kisa'});assert.equal(a.shared,false)
at+=1e6;const n=a.now();assert.equal(n.hours,12);assert.equal(n.season,'autumn');assert.equal(n.weather.rain,1)
a.free();assert(a.shared);assert.deepEqual(a.now(),b.now());assert.equal(a.set({season:'x'}).held.season,null)
assert.deepEqual(SEASONS,['spring','summer','autumn','winter']);assert(equatorial(0,0).ra<1e-9)
{
 const {leafAt}=await import('./world-clock.js')
 let was=leafAt(3,1)
 for(let i=0;i<4;i++)for(let p=0;p<=1.0001;p+=.002){const l=leafAt(i,Math.min(1,p));for(const k of ['bare','dry','bloom'])assert(Math.abs(l[k]-was[k])<.03,'leaves jump '+k+' '+i+' '+p);was=l}
 let at=Date.UTC(2027,0,5,3);const c=createClock({time:()=>at});c.jump(22.5);assert(Math.abs(c.now().hours-22.5)<1e-6);assert(!c.shared)
 at+=50e3;assert(Math.abs(c.now().hours-23.5)<1e-6,'the day goes on after a jump');c.free();assert(c.shared)
}
// A season chosen in the menu brings its own weather, whatever the shared calendar says.
{
 let at=Date.UTC(2027,0,5,3);const c=createClock({time:()=>at}),seen={winter:[0,0],summer:[0,0]}
 for(const s in seen)for(c.set({season:s}),at=Date.UTC(2027,0,5,3);at<Date.UTC(2027,0,7);at+=300e3){const w=c.now().weather;seen[s][0]=Math.max(seen[s][0],w.flakes);seen[s][1]+=w.snow/576;if(s==='winter')assert(w.snow>=.62)}
 assert(seen.winter[0]>.4&&seen.winter[1]>.6);assert(seen.summer[0]===0&&seen.summer[1]===0)
}
console.log('PASS shared clock, seasons, weather without jumps, day length, stars, held values')

// The lamps of a place are found through cells. This compares them with the sum over all lamps.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lampField,spread,SIDE,CELL,REACH} from './lamp-field.js'
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
// Two streets with poles every 28 m and a square with lanterns, as dense as the town gets.
const lamps=[]
for(let i=0;i<60;i++){lamps.push({x:-840+i*28,y:14,z:-6,h:7.5});lamps.push({x:-826+i*28,y:14,z:7,h:7.5})}
for(let i=0;i<6;i++)lamps.push({x:100+i*9,y:10,z:120,h:3.6,power:.8})
for(let i=0;i<900;i++)lamps.push({x:(rnd()-.5)*7600,y:14,z:400+rnd()*3400,h:7.5})
const {data,count}=lampField(lamps)
assert.equal(count,lamps.length)
const at=(x,z)=>{
 const k=((Math.floor(z/CELL)+SIDE/2)*SIDE+Math.floor(x/CELL)+SIDE/2)*4,out=[]
 for(let i=0;i<8;i++){const two=data[k+(i>>1)],high=Math.floor(two/4096),id=i&1?high:two-high*4096;if(!id)break;const j=(SIDE*SIDE+id)*4;out.push([data[j],data[j+2],Math.floor(data[j+3])/16,2*(data[j+3]%1)])}
 return out
}
let worst=0
for(let n=0;n<20000;n++){
 const [x,z]=n%2?[(rnd()-.5)*1700,(rnd()-.5)*60]:[80+rnd()*80,95+rnd()*50]
 const found=at(x,z).reduce((s,[a,b,h,w])=>s+w*spread(Math.hypot(a-x,b-z),h),0)
 const all=lamps.reduce((s,l)=>{const d=Math.hypot(l.x-x,l.z-z);return d<REACH?s+(l.power||1)*spread(d,l.h):s},0)
 worst=Math.max(worst,Math.abs(found-all))
}
assert(worst<.03,'a lamp is lost: '+worst)
assert.equal(at(-3000,-3000).length,0,'dark where no lamp stands')
// A pool is soft: no jump between neighbouring points and nothing left at its end.
for(let d=0;d<REACH;d+=.1)assert(Math.abs(spread(d,7.5)-spread(d+.1,7.5))<.012)
assert(spread(REACH-.05,7.5)<1e-4&&spread(0,7.5)===1)
// Clothes: the season is read by the crowd between frames, never while bodies are handed out.
const cast=readFileSync(new URL('people-cast.js',import.meta.url),'utf8')
assert(!/season\(scene\)/.test(cast.slice(cast.indexOf('function bodyOf'),cast.indexOf('function describe'))),'the season must not turn inside a frame')
assert(/near\?\.state!==2\|\|q&&q\.spec!==spec/.test(readFileSync(new URL('street-people.js',import.meta.url),'utf8')),'a body without near files is not drawn')
console.log('lamp field: '+count+' lamps, largest error '+worst.toFixed(4)+', clothes change between frames only')

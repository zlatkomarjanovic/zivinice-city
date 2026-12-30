// The modern lamps run along II. ulica from Alije Izetbegovića past BKC to Bingo.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lampRow} from './lighting.js'
const D=JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url)))
const free={gap:()=>9,verge:(x,z)=>[x,z]}
const {row,replaced}=lampRow(D,free)
assert(row.length>=20&&row.length<=23,'one lamp about every 30 m: '+row.length)
for(let i=1;i<row.length;i++){const d=Math.hypot(row[i][0]-row[i-1][0],row[i][1]-row[i-1][1]);assert(d>12&&d<48,'gap of '+d.toFixed(1)+' m')}
const [first,last]=[row[0],row.at(-1)]
assert(Math.hypot(first[0]+59,first[1]+472)<30&&Math.hypot(last[0]+534,last[1]+888)<45,'from corner to corner')
assert(replaced.length>12,'plain masts of the same street go')
// North side everywhere, and the long arm (local +x) reaches over the road.
for(const [x,z,yaw] of row){
 const p=D.roads.filter(r=>r[3]==='II. ulica').sort((a,b)=>b[2].length-a[2].length)[0][2]
 let near=null,m=1e9
 for(let i=1;i<p.length;i++){const [a,b]=p[i-1],dx=p[i][0]-a,dz=p[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))),d=Math.hypot(a+t*dx-x,b+t*dz-z);if(d<m){m=d;near=[a+t*dx-x,b+t*dz-z]}}
 assert(m>2.7&&m<4.5);assert(near[0]*Math.cos(yaw)-near[1]*Math.sin(yaw)>2.6,'arm over the road')
}
console.log('lamp row: '+row.length+' lamps on II. ulica, '+replaced.length+' plain masts replaced')

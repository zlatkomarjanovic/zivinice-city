import {unpack} from './engine/tile-worker.js'
import {refitMap,refitLots} from './refit-lots.js'
import {json} from './geo-state.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const d=json('world')
refitMap(d)
for(const [i,j,k] of [[151,61,0],[152,61,0],[820,7,3],[248,269,7]]){
 const [,w,p]=d.roads[j], [x,z]=p[k], dx=p[k+1][0]-x,dz=p[k+1][1]-z
 const clearance=Math.min(...d.blocks[i][0].map(([a,b])=>Math.abs((a-x)*dz-(b-z)*dx)/Math.hypot(dx,dz)-w/2))
 assert(clearance>1.8,'insufficient pavement '+i)
 console.log(i,clearance.toFixed(2))
}
for(const key of ['-1_-5','-1_-4','-2_-4','1_-2','-2_-7'])for(const level of [0,1]){
 const t=await unpack(readFileSync('../Deliverables/Files/t/7631866ba58bb9ff/'+level+'/'+key+'.zt'))
 const p=new Uint16Array(t.vertex),old=p.slice()
 refitLots(t)
 let n=0
 for(let i=0;i<p.length;i+=12)if(old[i]!==p[i]||old[i+2]!==p[i+2]){
  n++
  assert(![121,259,260,395,445].includes(p[i+3]))
 }
 if(key!=='-2_-7')assert(n>0,key+' '+level)
 else if(level===0)assert(t.sets.some(s=>s.proto===63&&s.matrix.some((v,i)=>i%12===0&&s.matrix.slice(i,i+9).every(v=>!v))))
 console.log(key,level,n)
}

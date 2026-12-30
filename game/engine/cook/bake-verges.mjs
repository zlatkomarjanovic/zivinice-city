// node engine/cook/bake-verges.mjs [--check]
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {base} from '../../geo-state.mjs'
import {kerbOf} from '../../road-surface.js'
import {hash as stamp} from './ledger.js'
import {hash,inside,walkPath,roadWays,roadGrid,precomputedCuts,roadSignature,VERGE_STEP} from '../verges.js'

const {D,log}=await base()
for(const step of log)assert(!step.error,step.error)
const kerb=kerbOf(D.roads),ways=roadWays(D),signature=roadSignature(ways,kerb)
assert(signature)
const {crossesOther}=roadGrid(ways,kerb)
const counts=Buffer.alloc(ways.length*2),masks=[],all=[]
const begin=performance.now()
let samples=0
for(const [k,way] of ways.entries()){
 const {i,w,path}=way,row=[]
 if(w>=3.5)walkPath(path,hash(i,51)*VERGE_STEP,VERGE_STEP,(x,z,dx,dz)=>{
  if(!inside(x,z))return 20
  const e=w*.5
  row.push(+crossesOther(x+dz*e,z-dx*e,way)+2*crossesOther(x-dz*e,z+dx*e,way))
  return VERGE_STEP
 })
 counts.writeUInt16LE(row.length,k*2)
 for(let n=0;n<row.length;n+=4)masks.push(row[n]|row[n+1]<<2|row[n+2]<<4|row[n+3]<<6)
 samples+=row.length;all.push(row)
}
const data=Buffer.concat([counts,Buffer.from(masks)])
const packet={signature,checksum:stamp(data.toString('latin1')),bits:data.toString('base64')}
const built=performance.now()
const saved=precomputedCuts(ways,kerb,packet)
assert(saved)
for(const [k,way] of ways.entries()){
 assert.equal(way.count,all[k].length)
 for(let j=0;j<way.count;j++)assert.equal(saved(way,j),all[k][j])
 assert.equal(saved(way,way.count),-1)
}
const replayed=performance.now()
assert.equal(precomputedCuts(ways,kerb,{...packet,bits:packet.bits.slice(0,-8)}),null)
ways[0].w+=.005
assert.equal(precomputedCuts(ways,kerb,packet),null)
const output=JSON.stringify(packet)+'\n',file=new URL('../verge-plan.json',import.meta.url)
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8').trim()===output.trim(),true,'Rebuild verge-plan.json')
else writeFileSync(file,output)
console.log('Road verges:',ways.length,'roads,',samples*2,'corner and junction probes,',output.length,'bytes, cook',Math.round(built-begin),'ms, full verification',Math.round(replayed-built),'ms')

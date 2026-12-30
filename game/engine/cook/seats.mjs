// node engine/cook/seats.mjs [--check]
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {base,ASSETS} from '../../geo-state.mjs'
import {seats} from '../../geo-seat.js'
import {layoutStamp} from '../seat-plan.js'
import where from './where.cjs'

const {scope,D,ground,log}=await base()
for(const step of log)assert(!step.error,step.error)
assert(scope.setRelief(scope.reliefData))
const {source}=JSON.parse(readFileSync(where.city+'start.json','utf8'))
const seat=seats(D,ground),mapped=seats(D,ground),check=process.argv.includes('--check')
const binary=readFileSync(ASSETS+'/Street/mesh.bin'),ints=new Int32Array(binary.buffer,binary.byteOffset,binary.byteLength/4)
if(check)assert(mapped.prepare(ints,scope.reliefData,source),'Stale placement plan')
const values=new Map(),runs=[]
function put(n){
 assert(Number.isSafeInteger(n)&&n>=0&&n<0x80000000)
 while(n>127){runs.push((n&127)|128);n>>>=7}
 runs.push(n)
}
let offset=0,faces=0,changed=0
for(const [part,[key,count,type]] of D.parts.entries()){
 const start=offset;offset+=count
 if(type||seat.terrain(key))continue
 const p=new Float32Array(count*3)
 for(let j=0;j<count;j++)for(let k=0;k<3;k++)p[3*j+k]=ints[4*(start+j)+k]*.001
 const original=p.slice()
 seat.place(p,key,part)
 put(part);put(count)
 for(let axis=0;axis<3;axis++){
  let last=0
  for(let i=0;i<count;){
   const at=i*3+axis,d=p[at]-original[at]
   if(!d){i++;continue}
   if(!values.has(d))values.set(d,values.size)
   const first=i++
   while(i<count&&p[i*3+axis]-original[i*3+axis]===d)i++
   put(first-last+1);put(i-first);put(values.get(d))
   changed+=i-first;last=i
  }
  put(0)
 }
 if(check){
  mapped.place(original,key,part)
  assert(Buffer.from(original.buffer).equals(Buffer.from(p.buffer)),'Part '+part+' '+key)
 }
 faces+=count/3
}
assert(offset*16===binary.length)
const raw=Buffer.concat([Buffer.from(Float64Array.from(values.keys()).buffer),Buffer.from(runs)])
const packed=gzipSync(raw,{level:9}).toString('base64')
const stamp=layoutStamp(D,ints,scope.reliefData)
const next=JSON.stringify({source,stamp,size:values.size,packed})
const file=new URL('../seat-plan.json',import.meta.url)
if(check){
 assert.equal(next===readFileSync(file,'utf8').trim(),true)
 assert(!mapped.prepare(ints,scope.reliefData,source+'-stale'))
}else writeFileSync(file,next+'\n')
console.log(faces,'faces,',changed,'coordinates,',values.size,'offsets,',packed.length,'bytes',check?'matched exactly':'prepared')

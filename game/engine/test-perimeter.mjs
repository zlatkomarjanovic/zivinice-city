import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {decodeTile} from './format.js'
import {splitPerimeter,unpack,inflate} from './tile-worker.js'
const dir=createRequire(import.meta.url)('./cook/where.cjs').city+'2/'
let total=0,inside=0,tiles=0
for(const name of readdirSync(dir).filter(n=>n.endsWith('.zt'))){
 const bytes=readFileSync(dir+name)
 const original=decodeTile(await inflate(bytes))
 const src=original.wide?new Uint32Array(original.index):new Uint16Array(original.index)
 const t=await unpack(bytes)
 const ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index),v=new Uint16Array(t.vertex)
 const before=ix.slice()
 assert.deepEqual(splitPerimeter(t),t.perimeter)
 assert.deepEqual(ix,before)
 for(let k=0;k<t.perimeter.length;k++){
  const triangles=data=>{
   const values=[]
   for(let a=t.part[k*2];a<t.part[k*2]+t.part[k*2+1];a+=3)values.push(data[a]+','+data[a+1]+','+data[a+2])
   return values.sort()
  }
  assert.deepEqual(triangles(src),triangles(ix),name)
  const cell=t.flag[k*4],x=(t.i*4+cell%4)*128,z=(t.j*4+(cell>>2))*128
  for(let a=0;a<t.part[k*2+1];a+=3){
   const j=t.part[k*2]+a
   const core=[ix[j],ix[j+1],ix[j+2]].every(i=>{
    const dx=t.base[0]+v[i*12]*t.step-x,dz=t.base[2]+v[i*12+2]*t.step-z
    return dx>16&&dx<112&&dz>16&&dz<112
   })
   assert.equal(core,a>=t.perimeter[k],name)
   total++;inside+=Number(core)
  }
 }
 tiles++
}
assert(inside>0&&total>inside)
console.log({tiles,total,inside})

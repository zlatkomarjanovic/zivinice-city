import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {cutStone} from './engine/masonry.js'
import {reliefRows} from './engine/relief.js'
const base='../Deliverables/Files/t/7631866ba58bb9ff/mat/'
const doc=JSON.parse(readFileSync(base+'materials.json'))
const cells=new Float32Array(Uint8Array.from(readFileSync(base+doc.table.file)).buffer)
const original=cells.slice(),count=reliefRows(doc,cells)
assert(count>0)
for(const r of doc.rows){
 const a=16*r.id
 for(let i=0;i<16;i++)if(i!==8)assert.equal(cells[a+i],original[a+i])
 assert.equal(cells[a+8]&131071,original[a+8])
 if(original[a+8]&(8|16|65536))assert.equal(cells[a+8],original[a+8])
}
const raised=cells.slice()
assert.equal(reliefRows(doc,cells),count)
assert.deepEqual(cells,raised)
for(const curve of [0,.308]){
 const g=cutStone(T,.26,.34,.262,curve)
 const verts=new Map(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i)
  const n=new T.Vector3().fromBufferAttribute(g.attributes.normal,i)
  assert(Number.isFinite(v.length())&&Math.abs(n.length()-1)<1e-5)
  const key=v.toArray().map(x=>x.toFixed(6)).join(',')
  if(!verts.has(key))verts.set(key,verts.size)
 }
 const n=Math.round(Math.sqrt(p.count/6))-1
 assert.equal(verts.size,6*n*n+2,'watertight border')
 assert(new Set(Array.from(p.array).filter((_,i)=>i%3===1)).size>n+1,'nonplanar')
}
console.log(count,'relief rows, rigid and curved blocks checked')

import {blockFrontage} from './block-frontage.js'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const D=JSON.parse(readFileSync('../Assets/Street/world.json')),b=readFileSync('../Assets/Street/mesh.bin')
const chunks=[],mats={},scene=new T.Scene()
let i=0
for(const [k,n,t] of D.parts){
 if(!t&&['pink','blue','ivory','white','apricot','cream'].includes(k)){
  const p=new Float32Array(n*3),uv=new Float32Array(n*2)
  for(let a=0;a<n;a++){
   for(let v=0;v<3;v++)p[a*3+v]=b.readInt32LE(16*(i+a)+4*v)/1000
   uv[a*2]=b.readInt16LE((i+a)*16+12)/256
   uv[a*2+1]=b.readInt16LE((i+a)*16+14)/256
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(p,3)).setAttribute('uv',new T.BufferAttribute(uv,2))
  chunks.push([new T.Mesh(g,mats[k]??=new T.MeshStandardMaterial())])
 }
 i+=n
}
const stats=blockFrontage({T,D,chunks,mats,scene})
console.log(stats,scene.children.map(o=>[o.name,o.count]))
assert(stats.balconies>0&&stats.rows>0&&stats.clearanceSkipped>0)
for(const mesh of scene.children){
 const m=new T.Matrix4()
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  assert(m.determinant()>0)
 }
}

const closed=blockFrontage({T,D:{...D,retired:new Set(D.blocks.map(([,id])=>id))},chunks,mats,scene:new T.Scene()})
assert.equal(closed.balconies+closed.rows,0)

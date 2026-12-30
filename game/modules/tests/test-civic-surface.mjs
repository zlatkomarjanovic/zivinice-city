import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {decodeCivic,civicSurface} from './civic-surface.js'
const raw=readFileSync('civic-surface.dat')
const data=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
assert.throws(()=>decodeCivic(T,data.slice(0,-1)))
const {trim,layer}=decodeCivic(T,data)
const body=new T.Group()
body.position.set(-167.55,0,-683.49)
body.rotation.y=-.585
body.updateMatrixWorld()
const out=new T.Vector3(),mat=new T.Matrix4(),counts=[0,0,0,0,0]
const sum=counts.map(()=>new T.Vector3())
for(let j=0;j<layer.count;j++){
 layer.getMatrixAt(j,mat)
 assert(mat.determinant()>0)
 const zone=raw[8+19*j+18]
 out.setFromMatrixPosition(mat).applyMatrix4(body.matrixWorld)
 assert(out.y>.8&&out.y<29)
 counts[zone]++
 sum[zone].add(out)
}
// Hall (0), BKC (1) and tower (3) were rebuilt from other evidence in
// December 2026. Marks fitted to their old shells must not come back.
for(const j of [0,1,3])assert.equal(counts[j],0)
// Stage: the seats keep theirs, the white house does not.
assert(counts[2]>250)
sum[2].divideScalar(counts[2])
assert(sum[2].distanceTo(new T.Vector3(-94,2,-694))<14)
// Only the capping of the stage house is left of the folded trims.
assert(trim.geometry.index.count>600)
const shader={...T.ShaderLib.standard,uniforms:{}}
layer.material.onBeforeCompile(shader)
const {width,height,data:sh}=shader.uniforms.civicHarmonics.value.image
assert.equal(width,1024)
assert.equal(height,Math.ceil(layer.count/128))
assert(Math.abs(Math.abs(shader.uniforms.toSurvey.value.determinant())-1)<.001)
assert(sh[3]>0&&sh[3]<=200)
assert(sh.slice(0,32).some((v,i)=>i%4!==3&&v!==128))
assert(shader.vertexShader.includes('texelFetch(civicHarmonics'))
assert(shader.vertexShader.includes('vCivic=vec3('))
assert(shader.fragmentShader.includes('exp(-2.53125'))
let requests=0
const old=globalThis.fetch
globalThis.window={}
globalThis.fetch=async path=>{
 assert(path.startsWith('/civic-surface.dat'))
 requests++
 return new Response(data)
}
const tick=civicSurface({T},body)
tick(0,0,1.8)
assert.equal(requests,0)
tick(-143,-687,33)
tick(-143,-687,33)
await new Promise(resolve=>setImmediate(resolve))
assert.equal(requests,1)
assert.equal(body.children.length,2)
assert(body.children.every(m=>m.visible))
tick(0,0,1.8)
assert(body.children.every(m=>!m.visible))
delete globalThis.window
globalThis.fetch=old
console.log('PASS world registration, Gaussian decoder, trim and distance loading',counts)

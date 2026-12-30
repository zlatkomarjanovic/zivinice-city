// Shader contract and actual reconstruction transitions. No WebGL context.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSurface} from './surface.js'
import {periodClip,periodPars} from './surface-glsl.js'
import {periodShadows} from './period-depth.js'
import {historicalBuild} from '../history-build.js'
import {historySites} from '../history-sites.js'
import {makeCascades} from '../cascade.js'

const scene=new T.Scene(),renderer={shadowMap:{needsUpdate:false}},sun=new T.DirectionalLight()
const prior=globalThis.location
globalThis.location={search:'?cascades=0'}
const single=makeCascades({scene,renderer,sun})
globalThis.location=prior
const surface=createSurface({T,arrays:{noise:new T.Texture()},table:new T.Texture()})
const uniforms=surface.uniforms
const copy=m=>{
 const a=m.clone()
 a.onBeforeCompile=m.onBeforeCompile;a.customProgramCacheKey=m.customProgramCacheKey
 return a
}
const slots=[],made=[]
const depth=periodShadows(scene,renderer,uniforms,made,copy)
for(const alpha of [false,true])for(const instanced of [false,true]){
 const normal=alpha?copy(surface.depth.cutout):new T.MeshDepthMaterial()
 const o=instanced?new T.InstancedMesh(new T.BoxGeometry(),surface.opaque,1):new T.Mesh()
 o.customDepthMaterial=normal
 depth.track(o);slots.push({alpha,o,normal})
}
const sync=()=>{depth.sync();single.tick()}
sync()
assert.equal(made.length,0)
assert.deepEqual(depth.prepare().map(o=>o.material),made)
assert.equal(depth.prepare().length,4)
assert.equal(made.length,4)
for(const {o,normal} of slots)assert.equal(o.customDepthMaterial,normal)
assert.equal(renderer.shadowMap.needsUpdate,false)
const site=historySites.find(s=>s.id==='dzamija')
const build=historicalBuild({T,scene,site,ground:()=>2,uniforms})
const [first,last]=build.span
build.set(first)
sync()
assert.equal(made.length,4)
assert.equal(scene.userData.zvPeriodShadow,1)
assert.equal(renderer.shadowMap.needsUpdate,true)
assert.equal(sun.shadow.needsUpdate,true)
for(const {alpha,o,normal} of slots){
 const d=o.customDepthMaterial
 assert.notEqual(d,normal)
 assert.notEqual(d.customProgramCacheKey(),normal.customProgramCacheKey())
 const shader={...T.ShaderLib.depth,uniforms:{}}
 d.onBeforeCompile(shader,renderer)
 assert(shader.vertexShader.includes('site=instanceMatrix*site;'))
 assert(shader.vertexShader.includes('modelMatrix*site'))
 assert(shader.vertexShader.includes('textureLod(zsLand,'))
 assert(shader.fragmentShader.includes(periodPars)&&shader.fragmentShader.includes(periodClip))
 assert.equal(shader.fragmentShader.includes('textureGrad(zsAtlas'),alpha)
 for(const name of ['zsPeriod','zsMore','zsDatum','zsYaw','zsNear','zsAngles','zsLandMap','zsLand'])assert.equal(shader.uniforms[name],uniforms[name])
}
renderer.shadowMap.needsUpdate=sun.shadow.needsUpdate=false
build.set((first+last)/2)
sync()
assert.equal(scene.userData.zvPeriodShadow,1)
assert.equal(renderer.shadowMap.needsUpdate,false)
uniforms.zsMore.value[2].set(4,8,10,16);sync()
assert.equal(scene.userData.zvPeriodShadow,2)
uniforms.zsDatum.value+=.2;sync()
assert.equal(scene.userData.zvPeriodShadow,3)
build.set(last)
sync()
assert.equal(scene.userData.zvPeriodShadow,4)
for(const {o,normal} of slots)assert.equal(o.customDepthMaterial,normal)
build.set(first)
sync()
assert.equal(made.length,4)
build.dispose()
sync()
assert.equal(scene.userData.zvPeriodShadow,6)
for(const {o,normal} of slots)assert.equal(o.customDepthMaterial,normal)
console.log('PASS history depth: mosque, plain and instanced, opaque and alpha, mask changes, same-era cache, restoration')

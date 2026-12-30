import assert from 'node:assert/strict'
import * as T from 'three'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
const file=fileURLToPath(new URL('konjuh-sequence.js',import.meta.url))
const js=buildSync({entryPoints:[file],bundle:true,write:false,format:'esm'}).outputFiles[0]
const {konjuhSequence}=await import('data:text/javascript;base64,'+Buffer.from(js.contents).toString('base64'))
const world=new T.Scene()
const shell=new T.Mesh(new T.SphereGeometry(4.45,12,8),new T.MeshStandardMaterial({map:new T.Texture(),bumpMap:new T.Texture()}))
world.add(shell)
let shown=-1
const host={worksTarget:0,worksCaption:p=>{shown=p}}
const sequence=konjuhSequence(T,world,()=>6.5,host)
const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader}
shell.material.onBeforeCompile(shader)
assert.match(shader.fragmentShader,/konjuhWear\+scarK/)
const wear=()=>shader.uniforms.konjuhWear.value
const orbit=[-411.37,-420.67,32,0,0,46,16/9]
const frame=(route=0)=>sequence(1/60,route,...orbit)
assert.equal(frame(),undefined)
assert.equal(wear(),1)
for(const dest of [.2,.5,.8,.9,1,.6,.1,0]){
 host.worksTarget=dest
 for(let i=0;i<230;i++){
  const pose=frame()
  if(!pose)continue
  assert.ok(pose.every(Number.isFinite))
  assert.ok(pose[2]>=31.9)
  assert.ok(Math.hypot(pose[0]+411.37,pose[1]+452.67)>19)
 }
 assert.equal(shown,dest)
 if(dest===.2||dest===.5||dest===.8)assert.equal(wear(),0)
 if(dest===.9)assert.ok(wear()>0&&wear()<1)
 if(dest===1||dest===0)assert.equal(wear(),1)
}
assert.equal(frame(1),undefined)
assert.equal(world.userData.millLight,0)
assert.equal(world.children.at(-1).visible,false)
console.log('Orbit, mill flyover, coating, corrosion and return in both directions OK')

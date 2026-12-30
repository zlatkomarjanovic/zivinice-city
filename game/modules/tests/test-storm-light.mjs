// Build material hooks along the production path without a GPU. Exercise a whole
// thunder pulse under a fixed clock for every streamed surface profile.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createStorm} from './sound-storm.js'
import {daylight} from './daylight.js'
import {createSurface} from './engine/surface.js'
import {makeSky} from './atmosphere.js'
import {nightDrive} from './night.js'
const scene=new T.Scene(),sky=makeSky()
scene.fog=new T.FogExp2()
const city={T,scene,ground:()=>0,D:{blocks:[],grid:Array.from({length:421},()=>Array(421).fill(0))},mats:{},tex:{},skipDistrict:true}
const energy=daylight(city,new Uint8Array(768*384*6*4))
const gpu={light:()=>{const s=new Float32Array(38);s[1]=1;s[16]=s[17]=1;s[24]=.025;return s}}
const sim=nightDrive(city,{poles:[]},energy,new T.DirectionalLight(),new T.HemisphereLight(),sky,{color:new T.Color()},gpu,{shadowMap:{}})
const materialUniforms=[]
for(const profile of ['high','standard','phone','low']){
 const surface=createSurface({T,profile,light:energy})
 for(const k of ['opaque','glass','decal','cutout']){
  const m=surface[k]
  energy.light(m,k)
  const shader={...T.ShaderLib[m.isMeshStandardMaterial?'standard':'lambert'],uniforms:{}}
  m.onBeforeCompile(shader)
  assert.equal(shader.uniforms.lampGrid,energy.lamps,profile+' '+k)
  assert.equal(shader.uniforms.zvFlash,energy.flash)
  assert(shader.fragmentShader.includes('zvTown(streetPoint'))
  assert(!shader.fragmentShader.includes('undefined'))
  materialUniforms.push(shader.uniforms.zvFlash)
 }
}
let time=0
const storm=createStorm({time:()=>time,held:()=>'sunce'})
function frame(ms){
 time=ms
 scene.userData.lightning=storm.tick({x:0,z:0},1)
 sim.tick(.016,0,0,0,false,0)
}
frame(0)
const u=sky.material.uniforms
const unlit=scene.fog.color.clone()
storm.strike({d:900,azimuth:Math.PI/2,ground:true,seed:2034})
frame(8)
assert(u.stormRay.value.w>.1&&u.stormFork.value.y>0&&scene.fog.color.b>unlit.b)
for(const flash of materialUniforms)assert(flash.value.x>0&&flash.value.w>.01)
frame(1450)
assert.equal(u.stormRay.value.w,0)
assert(scene.fog.color.equals(unlit))
for(const flash of materialUniforms)assert.equal(flash.value.w,0)
storm.strike({d:1000,ground:false,seed:2034})
frame(1458)
assert(u.stormRay.value.w>.1&&u.stormFork.value.y===0)
console.log('PASS shared lamp and lightning uniforms on '+materialUniforms.length+' streamed shaders, ground and sheet lightning, fog recovery')

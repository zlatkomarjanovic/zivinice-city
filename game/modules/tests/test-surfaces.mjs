import assert from 'node:assert/strict'
import * as T from 'three'
import {surfaces} from './surfaces.js'
import {daylight} from './daylight.js'
import {dressPaving} from './paving.js'
import {readFileSync,statSync} from 'node:fs'

const tex={}
let total=0
for(const id of ['zvSlabs','zvTar','zvRender','zvAggregate'])for(const end of ['','_rough','_nor']){
 const name=id+end,file='../Assets/Street/'+name+'.jpg'
 const buf=readFileSync(file)
 assert.equal(buf.readUInt16BE(0),0xffd8)
 assert.equal(buf.readUInt16BE(buf.length-2),0xffd9)
 total+=statSync(file).size
 tex[name]=new T.Texture()
}
assert(total<4*1024**2)
tex.white_plaster_02=new T.Texture()
tex.asphalt_02=new T.Texture()
const mats={road:new T.MeshStandardMaterial({map:tex.asphalt_02}),
 path:new T.MeshStandardMaterial(),
 white:new T.MeshLambertMaterial({map:new T.Texture()}),
 cement:new T.MeshLambertMaterial(),
 glass:new T.MeshStandardMaterial()}
dressPaving(T,mats)
const scene=new T.Scene()
function add(name,key,opt){
 const m=new T.MeshStandardMaterial(opt)
 m.userData.cityFinish=key
 const node=new T.Mesh(new T.BoxGeometry(),m)
 node.name=name
 scene.add(node)
 return m
}
const curb=add('Kerbstones','masonry',{map:tex.white_plaster_02})
const wall=add('wall','masonry',{map:tex.white_plaster_02})
const drive=add('drive','yard',{map:tex.asphalt_02})
const path=add('paved','paved',mats.bulevarStone)
wall.onBeforeCompile=s=>{s.uniforms.contact={value:1}}
const city={T,scene,mats,D:JSON.parse(readFileSync('../Assets/Street/world.json','utf8')),tex}
const previous=path.map
assert.equal(surfaces({...city,tex:{}}),0)
assert.equal(path.map,previous)
daylight(city,new ArrayBuffer(768*384*6*4))
assert.equal(surfaces(city),8)
assert.equal(surfaces(city),0)
assert(!mats.glass.userData.scannedSurface)
assert.equal(mats.path.map,path.map)
assert.equal(path.map,tex.zvSlabs)
assert.equal(path.normalMap,tex.zvSlabs_nor)
assert.equal(path.roughnessMap,tex.zvSlabs_rough)
assert.equal(path.map.repeat.x*6,8)
assert.equal(path.normalMap.repeat.y*6,8)
assert.equal(curb.userData.scannedSurface,'zvAggregate')
assert.equal(wall.userData.scannedSurface,'zvRender')
assert.notEqual(curb.customProgramCacheKey(),wall.customProgramCacheKey())

function compile(m){
 const shader={...T.ShaderLib[m.isMeshStandardMaterial?'standard':'lambert'],uniforms:{}}
 m.onBeforeCompile(shader)
 assert(shader.uniforms.daylightGrid)
 assert(shader.uniforms.zvFlash.value.isVector4&&shader.uniforms.zvFlash.value.w===0)
 assert(shader.uniforms.lampGrid&&shader.fragmentShader.includes('zvTown(streetPoint'))
 const src=shader.fragmentShader
 assert(src.includes('probePoint=streetPoint+')&&src.includes('streetLight(probePoint)'))
 assert(!src.includes('undefined'))
 if(m.userData.scannedSurface==='slab'){
  assert(src.includes('zvNeutral'))
  assert(src.includes('1.-.88*max(.5*zvFilm*zvSheet,zvPool*')&&src.includes('zvPool*=1.-zvSnow')&&src.includes('zvRings(streetPoint.xz)'))
 }else{
  assert(shader.uniforms.zvSlopes.value)
  assert(src.indexOf('#include <normal_fragment_maps>')<src.indexOf('vec2 zvUV'))
  assert(src.indexOf('vec2 zvUV')<src.indexOf('#include <lights_fragment_begin>'))
 }
 if(!m.isMeshStandardMaterial)assert(!src.includes('roughnessFactor'))
 return shader
}
assert(compile(wall).uniforms.contact)
assert(compile(mats.road).fragmentShader.includes('float zvDry=1.-surfaceWet'))
assert(compile(drive).fragmentShader.includes('float zvDry=1.;'))
assert(compile(mats.white).fragmentShader.includes('zvTile'))
for(const m of [path,mats.path,mats.cement,curb])compile(m)
console.log('PASS four scans, '+total+' bytes, slab pitch, PBR masks, home windows and daylight shader hooks')

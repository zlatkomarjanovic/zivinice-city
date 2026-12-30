import {REPLACED} from './m18-strip.js'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {corridor} from './corridor.js'
import {parking} from './parking.js'
import {courtyard,prepCourt} from './courtyard.js'

const load=k=>JSON.parse(readFileSync('../Assets/Street/'+k+'.json','utf8'))
const D=load('world'),data=load('corridor-graded'),catalog=load('directory')
const homes=load('homes-graded')
const scene=new T.Scene()
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return at(j)*(1-b)+at(j+1)*b
}
const IDs=new Set(catalog.map(q=>q[0]))
assert.equal(catalog.length,IDs.size)
assert.equal(IDs.size,526)
assert.equal(catalog.filter(q=>q[5]&1).length,359)
assert.equal(catalog.filter(q=>q[5]&2).length,139)
assert.equal(catalog.filter(q=>q[5]===3).length,13)
const priority=catalog.slice(0,100)
assert.equal(priority.filter(q=>q[2].startsWith('estimated')).length,90)
assert.equal(priority.filter(q=>q[2]==='existing landmark').length,10)
assert.equal(new Set(priority.map(q=>q[3].join(','))).size,100)
assert.equal(data.major.filter(q=>q.model==='map destination only').length,39)
assert.equal(data.facades.length,99)
assert.equal(data.inventory.filter(q=>q.padOffset<0&&q.zoning.length).length,90)
for(const [i,name,model,view] of catalog){
 assert(D.blocks[i]&&name&&model&&view.length===4&&view.every(Number.isFinite))
 assert(Math.abs(view[0])<3998&&Math.abs(view[1])<2998)
}
const city={T,D,scene,ground,tex:{},mats:{},chunks:[]}
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
prepCourt(D,homes)
const yard=courtyard(city),district=corridor(city,data)
const mall=parking(city)
// 64 vehicles total across the forecourt and the single covered deck (test-bingo.mjs).
assert.equal(mall.cars.length,64)
for(const [x,z,a] of mall.cars.slice(0,18)){
 for(const u of [-1,1])for(const v of [-2.4,2.4]){
  const X=x+u*Math.cos(a)+v*Math.sin(a),Z=z-u*Math.sin(a)+v*Math.cos(a)
  assert.equal(mall.level(X,Z),.152)
 }
}
for(const [x,z] of mall.cars){
 assert(mall.paved(x,z))
 assert.equal(mall.level(x,z),.152)
 assert(!mall.cars.some(([a,b])=>a!==x&&Math.hypot(x-a,z-b)<2.45))
}
const lightCount=()=>{let n=0;scene.traverseVisible(o=>{if(o.isLight)n++});return n}
yard.tick(134,-287.7,0)
const cityLights=lightCount()
yard.tick(-578.2,-990.72,0)
assert.equal(lightCount(),cityLights,'Bingo travel must not invalidate every lighting shader')
yard.tick(0,0,0)
assert.equal(lightCount(),cityLights)
let tris=0
// the yards of m18-strip.js took the place of the aprons of the buildings it replaces
for(const [b,,,,,,,,tri] of data.facades)if(D.blocks[b][1]!==238690823&&!REPLACED.includes(D.blocks[b][1]))for(let i=0;i<tri.length;i+=3){
 const points=tri.slice(i,i+3),mean=k=>points.reduce((t,p)=>t+p[k]/3,0)
 assert(district.paved(mean(0),mean(1)))
 tris++
}
scene.traverse(o=>{
 if(!o.geometry)return
 for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
 if(o.instanceMatrix)assert(o.instanceMatrix.array.every(Number.isFinite))
})
const mesh=readFileSync('../Assets/Street/mesh.bin')
assert.equal(mesh.length,D.parts.reduce((n,q)=>n+q[1]*16,0))
const web=process.argv.includes('--web')
if(web){
 const root='../Deliverables/Files',pins=JSON.parse(readFileSync('public-world.json'))
 const name=Object.keys(pins.cdn).find(n=>/^world-[a-f0-9]+\.js$/.test(n))
 const script=readFileSync(root+'/w/'+name,'utf8').trim()
 assert(script.startsWith('window.WORLD=')&&script.endsWith(';'))
 const world=JSON.parse(script.slice(13,-1))
 const bytes=asset=>{
  const url=new URL(asset.url)
  assert.equal(url.origin,pins.host)
  assert.match(url.pathname,/^\/a\/[a-zA-Z0-9_.-]+$/)
  const path=root+url.pathname
  assert.equal(statSync(path).size,asset.bytes)
  assert(asset.bytes<24*1024*1024)
  return path
 }
 assert(mesh.equals(gunzipSync(readFileSync(bytes(world.geo)))))
 bytes(world.light);bytes(world.packed.geo);bytes(world.packed.light)
 assert(Object.keys(world.pbr.images).some(k=>k.endsWith('_nor')))
 for(const asset of Object.values(world.pbr.images)){
  if(typeof asset!=='string'){bytes(asset);continue}
  const image=Buffer.from(asset,'base64')
  assert(image.length>0&&image.length<24*1024*1024)
  assert.equal(image.toString('base64'),asset)
 }
 assert.deepEqual(world.flight,[])
}else{
 assert(mesh.equals(gunzipSync(Buffer.from(readFileSync('dist/geo.dat','utf8'),'base64'))))
 for(const file of ['geo.dat','light.dat','surfaces.dat','normals.dat','index.html']){
  assert(statSync('dist/'+file).size<24*1024*1024)
 }
}
const page=web?(process.env.ZV_OUT||'web-tour/public')+'/world.html':'dist/index.html'
assert(statSync(page).size<24*1024*1024)
console.log('PASS',IDs.size,'records, top 100, industrial offsets, 64 parking positions,',tris,'paved triangles, meshes, split assets and local frame')

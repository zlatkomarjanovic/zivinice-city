import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readParish} from './parish-assets.mjs'
import {church} from './church.js'
import {mound} from './church-shell.js'
import {lift,smoothPath} from './parish-paving.js'
import {daylight} from './daylight.js'
import {surfaces} from './surfaces.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const scene=new T.Scene()
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const x=-722.44,z=-1272.56,a=-.327,y=ground(x,z)
const at=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
const terrain=(u,v)=>ground(...at(u,v))-y

const tex={asphalt_02:new T.Texture(),centre_concrete:new T.Texture(),white_plaster_02:new T.Texture()}
for(const id of ['zvSlabs','zvTar','zvRender','zvAggregate'])
 for(const end of ['','_rough','_nor'])tex[id+end]=new T.Texture()
const city={T,scene,D,ground,chunks:[],mats:{},tex,parishAssets:await readParish(T)}
const parish=church(city)
const yard=scene.getObjectByName('Župno dvorište')
const pavers=yard.getObjectByName('paved'),asphalt=yard.getObjectByName('drive'),curb=yard.getObjectByName('curb')
const edges=new Map()
const point=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)]
const key=(a,b)=>[a.join('/'),b.join('/')].sort().join(' ')
let surface=0,maxHeightError=0
for(const o of [pavers,asphalt]){
 const p=o.geometry.attributes.position
 for(let i=0;i<p.count;i+=3){
  const tri=[0,1,2].map(k=>point(p,i+k))
  const [a,b,c]=tri
  const area=.5*((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))
  assert(area>0,'inverted or zero-area pavement triangle')
  surface+=area
  const [u,h,v]=a.map((q,i)=>(q+b[i]+c[i])/3)
  const ramp=u<-9&&v<-9,t=Math.max(0,Math.min(1,(u+13.7)/2.1))
  const grade=ramp?.181+Math.max(0,mound(u,v)*(1-t)+(.979-terrain(u,v))*t):o===pavers?.181:lift('drive',u,v)
  const error=Math.abs(h-terrain(u,v)-grade)
  maxHeightError=Math.max(maxHeightError,error)
  assert(error<.013,'excess deviation from terrain')
  if(v>13.5||Math.abs(u)>10){
   const step=ramp&&v>=-11.5&&u>=-11.5?1.16-terrain(u,v):grade
   assert(Math.abs(parish.height(...at(u,v))-step)<1e-6,'collision and paving heights differ')
  }
  for(let j=0;j<3;j++){
   const ab=key(tri[j],tri[(j+1)%3])
   edges.set(ab,1+(edges.get(ab)||0))
  }
 }
}
const skirt=curb.geometry.attributes.position
for(let i=0;i<skirt.count;i+=6){
 const a=point(skirt,i),b=point(skirt,i+1),c=point(skirt,i+2),d=point(skirt,i+5)
 const top=key(a,b)
 assert.equal(edges.get(top),1,'interior curb or duplicate edge')
 edges.delete(top)
 if(d[1]<terrain(d[0],d[2]))continue
 const floor=key(c,d)
 assert.equal(edges.get(floor),1,'unmatched raised edge')
 edges.delete(floor)
}
// The asphalt runs out into the grass on every free side, without an upright kerb.
const soft=yard.getObjectByName('driveEdge').geometry.attributes.position
for(let i=0;i<soft.count;i+=6){
 const p=[0,1,2,5].map(k=>point(soft,i+k)),low=p.filter(q=>q[1]<terrain(q[0],q[2])),top=p.filter(q=>!low.includes(q))
 {const [a,b,c]=p;assert((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>-1e-9,'edge of the drive faces down')}
 assert(low.length===2&&top.length===2,'edge of the drive does not reach the lawn')
 const k=key(...top);assert(edges.get(k)===1||Math.hypot(top[0][0]-top[1][0],top[0][2]-top[1][2])<.01,'edge without a drive');edges.delete(k)
}
// A right angle (1.57) becomes a run of smaller turns.
{
 const bends=smoothPath(['drive',[0,0,2],[10,0,2],[10,10,2],[20,10,2]]).slice(1)
 let most=0
 for(let i=1;i+1<bends.length;i++){const f=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]),d=Math.abs(((f(bends[i],bends[i+1])-f(bends[i-1],bends[i])+9.42478)%6.28319)-3.14159);most=Math.max(most,d)}
 assert(most<.9,'kink of the drive '+most)
}
// Pieces under one centimetre come from rounding where a curve crosses the slabs.
const size=k=>{const [a,b]=k.split(' ').map(p=>p.split('/').map(Number));return Math.hypot(...a.map((q,i)=>q-b[i]))}
assert([...edges].every(([k,n])=>n===2||size(k)<.01),'open edge or intersecting pavement')
// Old yard plus service lane, garage thresholds, stone walk and northern ramp.
assert(surface>1115&&surface<1130,'unexpected paved extent '+surface)
for(const route of [
 [[-15.4,-21.2],[-15.47,-17.1],[-15.15,-15.03],[-10.8,-10.83]],
 [[1.95,47],[27.6,47]],
 [[25.5,3.8],[26.1,-2],[27.4,-11.4],[32,-11.33],[34.5,-6],[34.5,17],[34.1,24.4]],
 [[25.5,16.5],[25.5,20.9]]
]){
 for(let i=1;i<route.length;i++)for(let k=0;k<=80;k++){
  const pt=route[i].map((r,j)=>r+(route[i-1][j]-r)*k/80)
  assert(parish.paved(...at(...pt)),'gap in approach '+pt)
 }
}
const shrubs=yard.getObjectByName('Šimšir'),mat=new T.Matrix4()
for(let k=0;k<shrubs.count;k++){
 shrubs.getMatrixAt(k,mat)
 const [u,,v]=mat.elements.slice(12,15)
 assert(!parish.paved(...at(u,v)),'shrub intersects pavement '+[u,v])
}
const badGeometry=g=>{
 const p=g.getAttribute('position'),norm=g.attributes.normal,idx=g.index.array
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 let degenerate=0,short=0
 for(let i=0;i<idx.length;i+=3){
  a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2])
  if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-20)degenerate++
 }
 for(let i=0;i<norm.count;i++)if(a.fromBufferAttribute(norm,i).lengthSq()<1e-12)short++
 return {degenerate,short,count:idx.length/3}
}

for(const f of city.parishAssets.figures){
 const {degenerate,short}=badGeometry(f.geometry)
 assert.equal(degenerate,0)
 assert.equal(short,0)
}
daylight(city,new ArrayBuffer(768*384*6*4))
surfaces(city)
function hook(o){
 const shader={...T.ShaderLib.standard,uniforms:{}}
 o.material.onBeforeCompile(shader)
 assert(!shader.fragmentShader.includes('undefined'))
 assert(!shader.vertexShader.includes('undefined'))
 return shader
}
const portal=hook(scene.getObjectByName('Ljuska · portal'))
const door=hook(scene.getObjectByName('transom'))
assert(scene.getObjectByName('Ljuska · portal').material.transparent)
assert(!scene.getObjectByName('transom').material.depthWrite)
for(const s of [portal,door]){
 assert(s.fragmentShader.includes('opacityGlass'))
 assert(!s.fragmentShader.includes('paneLevel'))
}
// Paving, steps and front wall wear the shared scanned finishes. Their night light is a skin.
const skin=scene.getObjectByName('Svjetlo ulaza')
assert.equal(skin.material.uniforms.porchDusk,door.uniforms.porchDusk)
assert(skin.material.fragmentShader.includes('sconceLux')&&!skin.material.depthWrite)
for(const v of skin.geometry.attributes.normal.array)assert(Number.isFinite(v))
assert.equal(skin.geometry.attributes.position.count%3,0)
const aisle=hook(scene.getObjectByName('floor'))
assert(aisle.uniforms.parishSaints&&aisle.uniforms.parishContact)
const light=scene.userData.lightState=new Float32Array(24)
light[21]=1;light[3]=.8;light[4]=.6
parish.tick(...at(0,8),1.8,0,100)
assert.equal(door.uniforms.porchDusk.value,0)
assert.equal(door.uniforms.porchFade.value,0)
assert.equal(aisle.uniforms.parishSunFlux.value,1)
assert(aisle.uniforms.parishSun.value.x>.7)
light[3]=-.8
parish.tick(...at(0,8),1.8,0,150)
assert(aisle.uniforms.parishSun.value.x<-.7)
light[4]=-.6;light[21]=0
parish.tick(...at(0,25),1.8,1,200)
assert.equal(door.uniforms.porchDusk.value,1)
assert.equal(aisle.uniforms.parishSunFlux.value,0)
assert(scene.getObjectByName('sconce').material.emissiveIntensity>3)
parish.tick(...at(0,45),1.8,1,260)
assert.equal(door.uniforms.porchFade.value,1)
assert.equal(scene.getObjectByName('Vrata').rotation.y,0)
console.log('PASS joined drive and paths,',surface.toFixed(1),'square metres, worst grade error', (maxHeightError*1000).toFixed(1),'mm, shrubs, lamps, changing solar rays and glass')

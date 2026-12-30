import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {site,local,aperture} from './mosque-shell.js'
import {hallRoute} from './prayer-hall.js'
import {districtProbes} from './district-probes.js'
import crop from './boulevard-light.cjs'
const {districtLight,FINE}=crop
const data=readFileSync('../Assets/Street/daylight.dat'),small=districtLight(data)
assert.equal(small.compare(data,0,FINE,0,FINE),0)
const plane=new Uint8Array(768*384*4)
const probes=districtProbes(T,small,FINE,plane,(a,n)=>{
 for(let i=4;i<n;i++)a[i]=(a[i]+a[i-4])&255
})
assert(probes)
assert.equal(districtProbes(T,data,FINE,plane,()=>{}),null)
for(let j=0;j<=96;j++){
 const a=j*Math.PI/48
 probes.aim(new T.Vector3(Math.sin(a),Math.cos(a),0))
 const {x,y,z}=probes.uniforms.bvSun.value
 assert(x!==y&&x%96===0&&y%96===0&&z>=0&&z<=.50001)
}
// Check every sky and bounce texel across all tile edges, including the halo.
const mask=data.subarray(FINE+256,FINE+256+128*96)
const count=data.readInt32LE(FINE+40)
let rank=0,tiles=0
for(let i=0;i<mask.length;i++){
 if(!mask[i])continue
 const x=i%128-64,z=(i>>7)-38
 if(x>=0&&x<4&&z>=0&&z<7){
  tiles++
  for(let k=0;k<30;k++){
   const n=k<6?16:8,layer=k<6?k%3:k-6
   const base=FINE+256+mask.length+(k<3?0:k<6?3072:6144)*count
   for(let j=0;j<n;j++){
    const sum=new Uint8Array(4)
    const src=base+rank*(k<6?3072:6144)+(layer*n+j)*n*4
    const dst=(((k<6?0:112)+z*n+j)*768+((k<6?k:layer)*4+x)*n)*4
    for(let p=0;p<n*4;p++){
     sum[p%4]+=data[src+p]
     assert.equal(plane[dst+p],sum[p%4])
    }
   }
  }
 }
 rank++
}
assert.equal(tiles,28)
const buf=readFileSync('../Assets/Kit/landmark_islamski_centar.glb')
const {scene}=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
const building=scene.getObjectByName('LOD0')
assert(building)
let changed=0
building.traverse(o=>{
 if(!o.isMesh)return
 const g=aperture(T,o.geometry)
 if(g!==o.geometry)changed++
 o.geometry=g
 for(const k of ['position','uv','normal'])assert(g.attributes[k].array.every(Number.isFinite))
 for(const m of [o.material].flat())m.side=T.DoubleSide
})
assert(changed)
building.updateMatrixWorld(true)
const route=[]
for(let i=0;i<=136;i++)route.push([-1.42,-25.29+i*.05])
for(let i=1;i<=29;i++)route.push([-1.42+i*.049,-18.49])
for(let i=1;i<=380;i++)route.push([0,-18.49+i*.05])
const cast=new T.Raycaster()
let prev=.11,changes=0
for(const [u,v] of route){
 const [x,z]=site(u,v)
 const [a,b]=local(x,z)
 assert(Math.abs(a-u)+Math.abs(b-v)<1e-8)
 const h=hallRoute(x,z)
 assert(h&&Math.abs(h-prev)<.181)
 if(Math.abs(h-prev)>.001)changes++
 prev=h
 cast.set(new T.Vector3(x-115.63,h+.09,z+305.72),new T.Vector3(0,1,0))
 cast.far=1.83
 assert.equal(cast.intersectObject(building,true).length,0,'Headroom at '+u+', '+v)
}
assert.equal(changes,21)
for(const r of [0,3,5.25,7.55,8.2])for(let i=0;i<16;i++){
 const u=r*Math.cos(i*Math.PI/8),v=r*Math.sin(i*Math.PI/8)
 const [x,z]=site(u,v)
 cast.set(new T.Vector3(x-115.63,3.98,z+305.72),new T.Vector3(0,1,0))
 cast.far=2.743+15.042*Math.sqrt(1-(r/8.586)**2)-.1
 assert.equal(cast.intersectObject(building,true).length,0,'GLB inside vault '+u+', '+v)
}
for(const k of [-1,1]){
 assert.equal(hallRoute(...site(k*5.6,0)),3.89)
 assert.equal(hallRoute(...site(k*7.55,0)),3.89)
 assert.equal(hallRoute(...site(k*6,6)),false)
}
assert.equal(hallRoute(...site(1.08,-12.5)),false)
assert.equal(hallRoute(...site(-7,-18.57)),false)
assert.equal(hallRoute(...site(.41,-21.5)),false)
assert.equal(hallRoute(...site(0,-26)),null)
console.log('PASS',tiles,'district tiles,',changed,'opened meshes,',changes,'steps,',route.length,'headroom checks')

// Actual district solids must force the approach around the corner.
// Keep the artwork and collision tests tied to the same metre-based plans.
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const district=new T.Scene()
const terrain=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>({addColorStop(){}}))})})}
const city={T,D,scene:district,ground:terrain,mats:{bulevarStone:{roughness:.77}},tex:{},chunks:[]}
const {portico}=await import('./portico.js')
const {centreSquare}=await import('./centre-square.js')
const {boulevard}=await import('./boulevard.js')
const {walkBulevar}=await import('./walk-bulevar.js')
const {retireHouse,courtOrigin,courtAt,clearHouse,clearAwnings}=await import('./sebilj-site.js')
retireHouse(D,{links:[],doors:[]},{facades:[],bg:[]})
const source=readFileSync('../Assets/Street/mesh.bin')
let start=0,removed=0,awnings=0,cutWalls=0
const {windows}=await import('./windows.js')
for(const [key,n,type] of D.parts){
 if(!type&&['white','flat','tile','metal','wood','glass','sand'].includes(key)){
  const pos=new Float32Array(n*3)
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)pos[i*3+k]=source.readInt32LE(16*(i+start)+k*4)*.001
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.computeBoundingSphere()
  const clipped=clearHouse(g,key)
  removed+=clipped;awnings+=clearAwnings(g,key)
  if(key==='white'&&clipped){
   cutWalls+=clipped
   const uv=new Float32Array(n*2)
   for(let i=0;i<n;i++)for(let k=0;k<2;k++)uv[i*2+k]=source.readInt16LE(16*(i+start)+12+k*2)/256
   g.setAttribute('uv',new T.BufferAttribute(uv,2))
   const scene=new T.Scene(),white=new T.MeshStandardMaterial()
   windows({T,D,ground:terrain,scene,chunks:[[new T.Mesh(g,white)]],mats:{white}}, {bg:[],highway:[],industrial:[]})
   const m=new T.Matrix4(),[x,z]=courtAt(64.687,-24.596)
   for(const o of scene.children)for(let j=0;j<o.count;j++){
    o.getMatrixAt(j,m)
    assert(Math.hypot(m.elements[12]-x,m.elements[14]-z)>5.6,'Detached window at retired dwelling')
   }
  }
 }
 start+=n
}
assert.equal(removed,46)
assert.equal(cutWalls,8)
// Two baked blocks beside the court, replaced by merak.js and court-north.js.
assert.equal(awnings,451)
const mall=boulevard(city)
walkBulevar(city)
const entry=portico(city,7.856,3.89)
const posts=entry.children.find(o=>o.name.endsWith(' / post'))
const railDepths=new Set()
for(let i=0;i<posts.count;i++){
 const z=posts.instanceMatrix.array[i*16+14],x=posts.instanceMatrix.array[i*16+12]
 if(Math.abs(x-.41)<.001)railDepths.add(z.toFixed(3))
}
assert.equal(railDepths.size,6,'six distinct supports on the centre rail')
const leaves=entry.children.filter(o=>o.name==='Kapija')
assert.equal(leaves.length,2)
for(const v of [-15,-13.78,-12,-21]){
 entry.userData.gates(0,v)
 assert.equal(leaves[0].rotation.y+leaves[1].rotation.y,0)
 assert.equal(Math.abs(leaves[0].rotation.y),v===-21?0:1.584)
}
const neighbourhood=centreSquare(city)
const obstacles=D.blocks.filter(([pts,id])=>!D.openSites.includes(id)&&pts.some(([x,z])=>Math.hypot(x-110,z+320)<115))
function blocked(x,z){
 if(D.circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+.48))return true
 return obstacles.some(([pts])=>{
  let inside=false
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
   const [a,b]=pts[i],[c,d]=pts[j],dx=c-a,dz=d-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   if(Math.hypot(x-a-dx*t,z-b-dz*t)<.48)return true
   if((b>z)!==(d>z)&&x<a+(z-b)*dx/dz)inside=!inside
  }
  return inside
 })
}
const A=Math.atan2(6.78,2.61)
const walk=(s,v)=>[94.635+s*Math.cos(A)+v*Math.sin(A),-437.2+s*Math.sin(A)-v*Math.cos(A)]
for(let v=-36.4;v< -25.299;v+=.05){
 const p=site(-1.45,v)
 assert(!blocked(...p),'Rear approach '+v.toFixed(2))
}
for(let s=87;s<116.25;s+=.1)assert(blocked(...walk(s,-19.2)),'Bulevar gap '+s)
for(let v=7.5;v>4.04;v-=.04)for(const u of [-.25,0,.25])
 assert(!blocked(...D.florist.at(u,v)),'Seka door '+u+', '+v)
for(const [name,x,z] of [...mall.places,...neighbourhood.places])
 assert(!blocked(x,z),'Blocked destination '+name)
assert(D.circles.some(([a,b,r])=>Math.hypot(a-courtOrigin[0],b-courtOrigin[1])<.005&&r===1.19))
for(let j=0;j<4;j++){
 const a=j*Math.PI/2
 let last
 for(let r=4.15;r>=1.72;r-=.042){
  const p=[courtOrigin[0]+r*Math.cos(A+a),courtOrigin[1]+r*Math.sin(A+a)]
  assert(!blocked(...p),'Access to tap '+j)
  const h=mall.height(...p)+terrain(...p)
  if(last)assert(Math.abs(h-last)<.2,'Step onto apron')
  last=h
 }
}
const {squareLoop}=await import('./court-walk.js')
let checks=0
for(const reverse of [true,false]){
 const points=squareLoop(reverse)
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],[a,b]=points[j],d=Math.hypot(a-x,b-z)
  for(let f=0;f<1;f+=.12/d)for(const k of [-.27,0,.27]){
   const px=x+(a-x)*f+k*(b-z)/d,pz=z+(b-z)*f-k*(a-x)/d
   assert(!blocked(px,pz),'Court path '+j+' at '+[px,pz])
   checks++
  }
 }
}
neighbourhood.tick(...courtOrigin,1.7)
const vegetation=district.children.filter(o=>o.name.includes(' · blizu'))
assert(vegetation.some(o=>o.visible&&o.count>0))
neighbourhood.tick(...courtOrigin,200)
assert(vegetation.every(o=>!o.visible))
const paving=district.getObjectByName('Bulevar · kameni pločnik').geometry.attributes.color
for(let j=0;j<paving.count;j++){
 const r=paving.getX(j),g=paving.getY(j),b=paving.getZ(j)
 assert(Math.max(r,g,b)-Math.min(r,g,b)<.06,'Coloured paving patch')
}
const roof=district.getObjectByName('Bulevar · Merak i trgovine · tiles').geometry
for(let j=0;j<roof.attributes.normal.count;j++)assert(roof.attributes.normal.getY(j)>.45)
console.log('PASS rear approach, closed Bulevar wall, neutral paving, roof and window cutouts, planted beds,',checks,'NPC path samples')
// Walk both ways and check the two independent floors at the same XZ.
{
 let h=3.89
 function walk(u,v){
  const next=hallRoute(...site(u,v),h)
  assert.ok(next&&Math.abs(next-h)<.19)
  h=next
 }
 const route=[]
 for(let i=0;i<=150;i++){
  const v=-6.65+.04*i
  route.push([6.84-.117*(Math.min(v,-1.2)+1.2)**2,v])
 }
 for(let i=1;i<=330;i++)route.push([6.84-i*.04,-.65])
 for(let i=1;i<=50;i++)route.push([-6.36,-.65+i*.04])
 for(const p of route)walk(...p)
 assert.equal(h,7.67)
 assert.equal(hallRoute(...site(0,-4)),3.89)
 assert.equal(hallRoute(...site(0,-3.4),h),7.67)
 assert.equal(hallRoute(...site(0,-.14),h),false)
 for(const k of [-1,1]){
  assert.equal(hallRoute(...site(6.5*k,1.76),h),7.67)
  assert.equal(hallRoute(...site(6.5*k,2.15),h),false)
 }
 for(const p of route.reverse())walk(...p)
 assert.equal(h,3.89)
}
{
 let h=3.89
 for(let i=0;i<=140;i++){
  const v=3.8+.04*Math.min(i,140-i)
  const next=hallRoute(...site(-3.72,v),h)
  assert.ok(next&&Math.abs(next-h)<.23)
  if(i===70)assert.ok(Math.abs(next-5.406)<.001)
  h=next
 }
 assert.equal(h,3.89)
}

assert.equal(hallRoute(...site(-6.55,-2.33)),3.89)

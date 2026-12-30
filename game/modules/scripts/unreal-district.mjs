// Offline bridge to UE. Run from Source, using the current unbundled Blender kit.
import * as T from 'three'
import {pedestrians} from './unreal-cast.mjs'
import {prepareCivicWalk} from './civic-walk.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {boulevard} from './boulevard.js'
import {walkBulevar} from './walk-bulevar.js'
import {centreSquare} from './centre-square.js'
import {prayerHall} from './prayer-hall.js'
import {council} from './council.js'
import {clearHouse,clearAwnings} from './sebilj-site.js'

const out='Unreal/Saved/District/'
mkdirSync(out,{recursive:true})
globalThis.document={createElement:()=>createCanvas(1,1)}
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>loadImage(Buffer.from(await blob.arrayBuffer()))
const D=JSON.parse(read('../Assets/Street/world.json'))
const scene=new T.Scene(), models=new Map()
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
async function load(id){
 const buf=read('../Assets/Kit/'+id+'.glb')
 const {scene:raw}=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'')
 const group=raw.getObjectByName('LOD0')??raw
 group.traverse(o=>{
  if(!o.isMesh)return
  const [name,c]=o.material.name.split('|')
  o.material.name=name
  if(c)o.material.color.set(c)
 })
 models.set(id,group)
 return group
}
const id='landmark_islamski_centar',holder=new T.Group(),lod=new T.LOD()
holder.name=id;holder.position.set(115.63,7.856,-305.72)
lod.addLevel(await load(id),0);holder.add(lod,new T.Group());scene.add(holder)
await load('monte_studio')
const kit={names:()=>models.keys(),has:n=>models.has(n),get:n=>models.get(n),entries:[{id:'landmark_gradska_uprava'}]}
const city={T,D,scene,ground,kit,mats:{},tex:{},chunks:[]}
prayerHall(city)
boulevard(city)
walkBulevar(city)
council(city)
const plantModels=['tree_linden_a','tree_spruce_a','plant_rose_a','plant_hedge_1m']
const fields={}
for(const key of plantModels)await load(key)
kit.field=(key,rows)=>{
 if(!plantModels.includes(key))throw Error(key)
 fields[key]??=[]
 fields[key].push(...rows)
 // Empty anchors retain the original batch numbering for incremental builds.
 return {group:new T.Group()}
}
centreSquare(city)
const monte=scene.getObjectByName('Monte · PZC')
for(const o of monte.children)o.visible=['Monte / Studio','Monte / paving','Monte / junction','Monte / stupovi i namještaj'].includes(o.name)
scene.updateMatrixWorld(true)
// Batch opaque and translucent surfaces independently. Preserve normals, UVs,
// per-instance paint, vertex occlusion and separate metal and roughness channels.
const manifest={parts:[],retired:[],cars:{},fields}
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16)
const maps=new Map()
function texture(t){
 if(!t?.image)return ''
 if(maps.has(t))return maps.get(t)
 const img=t.image
 const canvas=createCanvas(img.width,img.height),ctx=canvas.getContext('2d')
 if(ArrayBuffer.isView(img.data)){
  const im=ctx.createImageData(img.width,img.height)
  if(img.data.length!==im.data.length)return ''
  im.data.set(img.data);ctx.putImageData(im,0,0)
 }else ctx.drawImage(img,0,0)
 const png=canvas.toBuffer('image/png'),name='T_'+hash(png)
 write(out+name+'.png',png)
 maps.set(t,name)
 return name
}
const batches=new Map(),v=new T.Vector3(),n=new T.Vector3(),rgb=new T.Color(),uv=new T.Vector2()
const mat4=new T.Matrix4(),nm=new T.Matrix3(),white=new T.Color()
function flush(group,b){
 if(!b.i.length)return
 const a=Buffer.from(new Float32Array(b.v).buffer),i=Buffer.from(new Uint32Array(b.i).buffer)
 const content=Buffer.concat([a,i])
 if(!b.v.every(Number.isFinite)||b.i.some(j=>j<0||j>=b.v.length/14))throw Error(group+' invalid mesh')
 const name='SM_'+hash(Buffer.concat([Buffer.from(group),content]))
 write(out+name+'.bin',content)
 manifest.parts.push({name,group,tex:b.tex,kind:b.kind,n:b.v.length/14,f:b.i.length/3})
 b.v=[];b.i=[]
}
function exportMesh(o,m,paint,group,car){
 const g=o.geometry,mat=o.material
 if(Array.isArray(mat)){
  for(const {start,count,materialIndex} of g.groups){
   const part=new T.BufferGeometry()
   part.attributes=g.attributes
   part.setIndex(g.index?Array.from(g.index.array.subarray(start,start+count)):Array.from({length:count},(_,j)=>start+j))
   exportMesh({name:o.name,material:mat[materialIndex],geometry:part},m,paint,group,car)
  }
  return
 }
 const {position:p,normal:norm,color,uv:coords}=g.attributes
 const mdl=mat.name||''
 const glass=/glass|glazing/i.test(mdl+' '+o.name)||mat.transparent&&mat.opacity<.89
 if((mat.transparent&&mat.opacity<.035)||mat.isShadowMaterial||mat.depthWrite===false&&mat.isMeshBasicMaterial&&mat.transparent&&!mat.map)return
 let tex=texture(mat.map)
 const kind=mat.alphaTest>0&&tex?'leaf':glass&&!car?'glass':mat.isMeshBasicMaterial&&mat.map?'sign':car?'auto':'stone'
 const key=group+'_'+tex+'_'+kind
 if(!batches.has(key))batches.set(key,{v:[],i:[],tex,kind})
 const b=batches.get(key)
 if(b.i.length>105000&&!car)flush(group,b)
 const start=b.v.length/14
 const base=(mat.color??white).clone().multiply(paint)
 let rough=mat.roughness??.62,metal=mat.metalness??0
 if(glass){rough=.14;metal=car?.28:.16;if(!tex)base.set(car?0x273747:0x658593)}
 if(mdl==='car_paint'){base.set(car.color);rough=.24;metal=.64}
 if(/chrome|steel|aluminium/.test(mdl)){metal=.8;rough=.28}
 if(/tyre|rubber/.test(mdl))base.set(0x212125)
 nm.getNormalMatrix(m)
 mat.map?.updateMatrix()
 for(let j=0;j<p.count;j++){
  v.fromBufferAttribute(p,j).applyMatrix4(m)
  if(norm)n.fromBufferAttribute(norm,j).applyMatrix3(nm).normalize()
  else n.set(0,1,0)
  if(coords)uv.fromBufferAttribute(coords,j);else uv.set(0,0)
  if(mat.map)uv.applyMatrix3(mat.map.matrix)
  rgb.copy(base)
  if(color&&mat.vertexColors)rgb.multiply(new T.Color().fromBufferAttribute(color,j))
  if(car){
   v.set(-v.z,v.y,v.x);n.set(-n.z,n.y,n.x)
  }
  b.v.push(v.x*100,v.z*100,v.y*100,n.x,n.z,n.y,uv.x,mat.map?.flipY?1-uv.y:uv.y,
   rgb.r,rgb.g,rgb.b,rough) // Metallic is stored in a separate UV pair below.
  b.v.push(metal,0)
 }
 const index=g.index?.array,flip=m.determinant()<0
 const len=index?index.length:p.count
 for(let j=0;j<len;j+=3){
  const a=start+(index?index[j]:j),x=start+(index?index[j+1]:j+1),y=start+(index?index[j+2]:j+2)
  b.i.push(a,flip?y:x,flip?x:y)
 }
}
function bake(root,group,car=null){
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  if(!o.isInstancedMesh)return exportMesh(o,o.matrixWorld,white,group,car)
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,mat4)
   const paint=new T.Color()
   if(o.instanceColor)o.getColorAt(i,paint)
   exportMesh(o,mat4.premultiply(o.matrixWorld),paint,group,car)
  }
 })
 for(const b of batches.values())flush(group,b)
 batches.clear()
}
for(const [i,o] of scene.children.entries())bake(o,'District'+i)
for(const key of plantModels)bake(models.get(key),'Plant_'+key)
const names=['m4','golf2','golf4','golf6','golf7','passat','astra','clio','octavia','merc','tiguan','x1','x6','q5','q8','huracan','italia','van','police','truck','bus']
const paint=[0x49535f,0x812020,0xbcb9af,0x416273,0x233549,0x787e84,0x685c49,0xdad9d3,0x344644,0x232323,0xcccfd4,0x969894,0x364455,0x212c39,0xdae0e3,0xf59f17,0xb41913,0xe0dfd6,0xedeeeb,0x48667d,0xf6edda]
for(const w of ['m4f','m4r','std']){
 const wheel=await load('car_wheel_'+w)
 bake(wheel,'Wheel_'+w,{color:0x555555})
}
for(const [i,name] of names.entries()){
 const model=await load('car_'+name)
 const points=[]
 model.traverse(o=>{if(o.name.startsWith('wheel_'))points.push([-o.position.z,o.position.x,o.position.y])})
 if(points.length<4)throw Error('Wheel markers missing for '+name)
 manifest.cars[name]=points
 bake(model,'Car_'+name,{color:paint[i]})
}
// Remove only the superseded faces from legacy 30k triangle batches.
// Keep the original UVs and material of every neighbour sharing a block.
const legacy=JSON.parse(read('../Assets/world.json')),src=read('../Assets/mesh.bin')
const chunks=new Map(),outline=legacy.blocks.find(b=>b[1]===944704830)[0]
function underMonte(x,z){
 if(x<10||x>69||z< -296||z> -251)return false
 let inside=false
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
  const [a,b]=outline[i],[c,d]=outline[j]
  const t=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)))
  if(Math.hypot(x-a-t*(c-a),z-b-t*(d-b))<1.2)return true
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
 }
 return inside
}
if(legacy.parts[2382][0]!=='oxidised'||legacy.parts[2442][0]!=='civic'||legacy.parts[2454][0]!=='water')throw Error('Legacy city changed, recheck replacement indices')
if(!outline.every(([x,z])=>underMonte(x,z)))throw Error('Monte outline is not covered')
let offset=0
for(const [i,[key,size,template]] of legacy.parts.entries()){
 const p=offset;offset+=size*16
 if(template)continue
 if(!chunks.has(key))chunks.set(key,[])
 const pieces=chunks.get(key)
 const omit=(i>=2382&&i<=2435)||(i>=2441&&i<=2455)||(i>=3396&&i<=3398)||i>=3400&&i<=3402
 let kept
 if(i>=2000&&i<2382){
  const pos=new Float32Array(size*3)
  for(let j=0;j<size;j++)for(let k=0;k<3;k++)pos[3*j+k]=src.readInt32LE(p+16*j+4*k)/1000
  const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(pos,3))
  g.computeBoundingSphere()
  clearHouse(g,key);clearAwnings(g,key)
  if(g.index)kept=new Set(g.index.array)
 }
 for(let j=0;j<size;j+=3){
  const at=p+j*16
  const avg=d=>(src.readInt32LE(at+d)+src.readInt32LE(at+d+16)+src.readInt32LE(at+d+32))/3000
  // Clip both triangles of each legacy lane-marking quad at the Monte junction.
  const mid=d=>(src.readInt32LE(at-16*(j%6)+d)+src.readInt32LE(at-16*(j%6)+32+d))/2000
  const junction=key==='stripe'&&size%6===0&&Math.hypot(mid(0)-20.27,mid(8)+238.54)<5.8
  const remove=junction||omit||kept&&!kept.has(j)||i>=2000&&i<2382&&underMonte(avg(0),avg(8))
  pieces.push(remove?-1:at)
 }
}
for(const [key,pieces] of chunks)for(let i=0;i<pieces.length;i+=30000){
 const ids=pieces.slice(i,i+30000)
 if(!ids.includes(-1))continue
 const keep=ids.filter(x=>x>=0)
 const bytes=Buffer.alloc(keep.length*48)
 keep.forEach((at,k)=>src.copy(bytes,k*48,at,at+48))
 const name='Trim_'+hash(Buffer.concat([Buffer.from(key),bytes]))
 if(keep.length)write(out+name+'.bin',bytes)
 manifest.retired.push({block:'SM_Z_'+key+'_'+i/30000,key,name,f:keep.length})
}
prepareCivicWalk(legacy)
manifest.treeRows=[]
const heights=new Map(plantModels.map(key=>[key,new T.Box3().setFromObject(models.get(key)).max.y]))
for(const [x,z,height] of [...legacy.trees,...legacy.parkTrees,...legacy.memorialTrees]){
 if(Math.min(Math.hypot(x-110,z+295),Math.hypot(x+410,z+450),Math.hypot(x+722,z+1272))>225)continue
 if(underMonte(x,z)||fields.tree_linden_a.some(([a,,b])=>Math.hypot(a-x,b-z)<3))continue
 const species=(Math.round(x*37+z*11)%5===0)?'tree_spruce_a':'tree_linden_a'
 const treeHeight=heights.get(species)
 manifest.treeRows.push([species,x,ground(x,z)-.06,z,(x*z)%6.28,height/treeHeight])
}
manifest.cast=await pedestrians(out)
write(out+'manifest.json',JSON.stringify(manifest))
console.log('Exported',manifest.parts.length,'batches',manifest.parts.reduce((a,p)=>a+p.f,0),'triangles;',manifest.retired.length,'legacy changes;',maps.size,'textures')

import {clearAwnings,clearHouse} from './sebilj-site.js'
import {boulevard} from './boulevard.js'
import {walkBulevar} from './walk-bulevar.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {createCanvas} from '@napi-rs/canvas'
import {prayerHall} from './prayer-hall.js'
globalThis.document={createElement:()=>createCanvas(1,1)}
const name='landmark_islamski_centar',raw=readFileSync('../Assets/Kit/'+name+'.glb')
const {scene:kit}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
const scene=new T.Scene(),model=new T.Group(),lod=new T.LOD()
model.name=name;model.position.set(115.63,7.856,-305.72);scene.add(model);model.add(lod,new T.Group())
const obj=kit.getObjectByName('LOD0');lod.addLevel(obj,0)
obj.traverse(m=>{if(m.isMesh){const [n,c]=m.material.name.split('|');m.material.name=n;if(c)m.material.color.set(c)}})
const D=JSON.parse(readFileSync('../Assets/Street/world.json'))
prayerHall({T,D,scene,kit:{has:()=>false},ground:()=>7.856,tex:{},mats:{}})

const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const city={T,D,scene,ground,mats:{bulevarStone:{roughness:.77}},tex:{},chunks:[]}
boulevard(city);walkBulevar(city)
scene.updateMatrixWorld(true)
const out=[],v=new T.Vector3(),matrix=new T.Matrix4()
function emit(g,transform,color){
 const a=g.attributes.position,index=g.index?.array
 for(let i=0;i<(index?.length??a.count);i+=3){
  for(let j=i;j<i+3;j++){
   v.fromBufferAttribute(a,index?index[j]:j).applyMatrix4(transform)
   out.push(v.x,v.y,v.z)
  }
  out.push(color.r*.8,color.g*.8,color.b*.8)
 }
}
scene.traverseVisible(o=>{
 if(!o.isMesh||!o.material.color||o.material.isMeshBasicMaterial)return
 const c=o.material.color.clone()
 if(o.material.name.includes('glass'))c.setHex(0x435265)
 if(!o.isInstancedMesh)return emit(o.geometry,o.matrixWorld,c)
 for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,matrix)
  if(o.instanceColor)o.getColorAt(i,c)
  emit(o.geometry,matrix.premultiply(o.matrixWorld),c)
 }
})
const A='../Assets/Street/'
const first=D.parts.findIndex(([k],i)=>k==='oxidised'&&D.parts[i+1]?.[0]==='seam'&&D.parts[i+2]?.[0]==='trim')
if(first<0)throw Error('Missing central shell')
const skip=Array.from({length:50},(_,i)=>i+first)
const data=readFileSync(A+'mesh.bin')
let start=0
for(const [i,[k,n,t]] of D.parts.entries()){
 const offset=start;start+=16*n
 if(t||skip.includes(i)||!['flat','metal','vitrine','white','wood','sand','silver','charcoal','trim'].includes(k))continue
 const pos=new Float32Array(n*3)
 for(let j=0;j<n;j++)for(let d=0;d<3;d++)pos[3*j+d]=data.readInt32LE(offset+j*16+d*4)*.001
 const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(pos,3))
 g.computeBoundingSphere()
 clearHouse(g,k);clearAwnings(g,k)
 if(!g.index||g.index.count===n)continue
 skip.push(i)
 emit(g,matrix.identity(),new T.Color(parseInt(D.materials[k][0],16)||0x969492))
}
if(!out.every(Number.isFinite))throw Error('Nonfinite geometry')
writeFileSync(A+'prom-light.bin',Buffer.from(new Float32Array(out).buffer))
writeFileSync(A+'prom-replaced.json',JSON.stringify(skip))
console.log('Replaced',skip.length,'parts with',out.length/12,'triangles')

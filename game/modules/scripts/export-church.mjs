// Build a static metre-scale asset from the same mesh definitions used in WebGL.
import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {Canvas,createCanvas,loadImage,ImageData,Path2D} from '@napi-rs/canvas'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {readParish} from './parish-assets.mjs'
import {church} from './church.js'

Object.assign(globalThis,{HTMLCanvasElement:Canvas,ImageData,Path2D,
 document:{createElement(){return createCanvas(1,1)}},
 FileReader:class{
  async readAsArrayBuffer(blob){
   this.result=await blob.arrayBuffer()
   this.onloadend?.()
  }
 }
})
const stone=await loadImage(fileURLToPath(new URL('../Assets/centre_concrete.jpg',import.meta.url)))
const canvas=createCanvas(stone.width,stone.height)
canvas.getContext('2d').drawImage(stone,0,0)
const concrete=new T.CanvasTexture(canvas)
concrete.colorSpace=T.SRGBColorSpace
const terrain=JSON.parse(await readFile('../Assets/Street/world.json','utf8')).grid
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v)
 const h=b=>terrain[b][i]*(i+1-u)+terrain[b][i+1]*(u-i)
 return h(j)*(j+1-v)+h(j+1)*(v-j)
}
const {model}=church({T,parishAssets:await readParish(T),christmas:true,D:{blocks:[],openSites:[],trees:[]},mats:{},chunks:[],
 scene:new T.Scene(),tex:{centre_concrete:concrete},ground})
model.position.set(0,0,0)
model.rotation.y=0
// Keep the garden separately importable at the same metre-scale origin.
const garden=new T.Group()
garden.name='Okućnica'
garden.add(model.getObjectByName('Župno dvorište'),model.getObjectByName('Župni dvor'))
model.getObjectByName('Dnevna svjetlost').removeFromParent()
const all=new T.Group()
all.add(model,garden)
const matrix=new T.Matrix4(),color=new T.Color(),p=new T.Vector3(),normal=new T.Matrix3()
// Expand instancing per batch so standard Blender glTF import keeps one mesh per finish.
function bake(o){
 const g=o.geometry,{position,uv}=g.attributes,n=position.count,count=n*o.count
 const coords=new Float32Array(count*3),normals=new Float32Array(count*3)
 const colors=new Float32Array(count*3),tex=new Float32Array(count*2)
 const stride=g.index?.count??n
 const indices=new Uint32Array(o.count*stride)
 for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,matrix)
  normal.getNormalMatrix(matrix)
  o.getColorAt(i,color)
  for(let j=0;j<n;j++){
   const k=i*n+j
   p.fromBufferAttribute(position,j).applyMatrix4(matrix).toArray(coords,k*3)
   p.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(normal).toArray(normals,k*3)
   color.toArray(colors,k*3)
   if(uv){tex[2*k]=uv.getX(j);tex[2*k+1]=uv.getY(j)}
  }
  for(let j=0;j<stride;j++)indices[i*stride+j]=(g.index?.getX(j)??j)+i*n
 }
 const out=new T.BufferGeometry()
 for(const [name,values,size] of [['position',coords,3],['normal',normals,3],['color',colors,3],['uv',tex,2]]){
  assert(values.every(Number.isFinite))
  out.setAttribute(name,new T.BufferAttribute(values,size))
 }
 out.setIndex(new T.BufferAttribute(indices,1))
 const material=o.material.clone()
 material.vertexColors=true
 material.name=o.name
 const result=new T.Mesh(out,material)
 result.name=o.name
 return result
}
const instances=[]
all.traverse(o=>{if(o.isInstancedMesh)instances.push(o)})
for(const o of instances){
 // Microscopic grass is streamed by the browser. Keep the continuous turf in Blender.
 if(!['Trava','Djetelina'].includes(o.name)){
  if(/^(Lipa|Šimšir|Žardinjere)/.test(o.name)){
   for(let i=0;i<o.count;i++){
    const part=new T.Mesh(o.geometry,o.material)
    part.name=o.name
    o.getMatrixAt(i,matrix)
    matrix.decompose(part.position,part.quaternion,part.scale)
    o.parent.add(part)
   }
  }else o.parent.add(bake(o))
 }
 o.removeFromParent()
}
const textures=new Map()
// napi Canvas has a data() method. Exporters checking image.data would
// treat that function as raw bytes and silently embed transparent black.
all.traverse(o=>{
 const map=o.material?.map
 if(!map?.isCanvasTexture)return
 if(!textures.has(map)){
  const {width,height}=map.image
  const pixels=map.image.getContext('2d').getImageData(0,0,width,height).data
  const bytes=new Uint8Array(pixels.length),stride=width*4
  for(let y=0;y<height;y++)bytes.set(pixels.subarray(y*stride,(y+1)*stride),(map.flipY?height-1-y:y)*stride)
  const baked=new T.DataTexture(bytes,width,height)
  baked.wrapS=map.wrapS;baked.wrapT=map.wrapT
  baked.colorSpace=map.colorSpace
  baked.magFilter=T.LinearFilter
  baked.minFilter=T.LinearMipmapLinearFilter
  baked.generateMipmaps=true
  textures.set(map,baked)
 }
 o.material.map=textures.get(map)
 if(o.material.emissiveMap===map)o.material.emissiveMap=o.material.map
})
const output=await new GLTFExporter().parseAsync(model,{binary:true})
const bin=Buffer.from(output)
const json=JSON.parse(bin.subarray(20,20+bin.readUInt32LE(12)))
assert(json.images.length>=13&&json.images.every(t=>Number.isInteger(t.bufferView)))
for(const image of json.images){
 const view=json.bufferViews[image.bufferView]
 const start=28+bin.readUInt32LE(12)+view.byteOffset
 const source=await loadImage(bin.subarray(start,start+view.byteLength))
 const context=createCanvas(16,16).getContext('2d')
 context.drawImage(source,0,0,16,16)
 assert(context.getImageData(0,0,16,16).data.some((v,i)=>i%4===3&&v>190),'Empty GLB texture')
}
assert(json.nodes.some(n=>n.name==='Zvonik'))
assert(json.nodes.filter(n=>n.name==='Vrata').length===2)
const dir=new URL('../Deliverables/',import.meta.url)
await mkdir(dir,{recursive:true})
const grounds=Buffer.from(await new GLTFExporter().parseAsync(garden,{binary:true}))
const gardens=JSON.parse(grounds.subarray(20,20+grounds.readUInt32LE(12)))
assert(gardens.nodes.some(n=>n.name==='Travnjak')&&gardens.nodes.some(n=>n.name==='Župni dvor'))
assert(gardens.nodes.filter(n=>n.name==='Lipa · krošnja').length>30)
await writeFile(new URL('Sv-Ivan-Vrt.glb',dir),grounds)
console.log('Sv-Ivan-Vrt.glb',grounds.length,'bytes,',gardens.meshes.length,'meshes')
const fir=model.getObjectByName('Božićna jelka').clone()
fir.position.set(0,0,0)
fir.rotation.set(0,0,0)
const tree=Buffer.from(await new GLTFExporter().parseAsync(fir,{binary:true}))
const treeJSON=JSON.parse(tree.subarray(20,20+tree.readUInt32LE(12)))
assert(treeJSON.meshes.length>=4&&treeJSON.nodes.length<json.nodes.length)
await writeFile(new URL('Sv-Ivan-Jelka.glb',dir),tree)
console.log('Sv-Ivan-Jelka.glb',tree.length,'bytes,',treeJSON.meshes.length,'meshes')
await writeFile(new URL('Sv-Ivan.glb',dir),bin)
console.log('Sv-Ivan.glb',bin.length,'bytes,',json.meshes.length,'meshes,',json.images.length,'images')

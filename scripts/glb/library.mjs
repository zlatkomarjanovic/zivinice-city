// Build an offline, standalone glTF 2.0 library from the local production assets.
// Usage: node scripts/glb/library.mjs ../../Astra/Assets models/library
import { readFileSync, readdirSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { join, basename, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { Matrix4, Vector3, Quaternion } from 'three'
import { createCanvas, loadImage } from '@napi-rs/canvas'

const input = resolve(process.argv[2]), output = resolve(process.argv[3])
assert(input !== output)
const read = name => readFileSync(join(input, name))
const json = name => JSON.parse(read(name))
const index = json('PBR/index.json')
const records = []
function load(file) {
  const data = read(file)
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  const end = 20 + data.readUInt32LE(12)
  const doc = JSON.parse(data.subarray(20, end))
  assert.equal(doc.buffers.length, 1)
  assert(!doc.buffers[0].uri && !doc.images?.some(i => i.uri))
  return new Binary(doc, data.subarray(end+8))
}
class Binary {
  constructor(doc = {asset:{version:'2.0'},scenes:[{nodes:[]}],scene:0,meshes:[],nodes:[],materials:[],bufferViews:[],accessors:[]}, body = Buffer.alloc(0)) {
    this.doc = doc
    this.parts = [body]
    this.length = body.length
    this.textures = new Map()
  }
  view(i) {
    const {byteOffset=0,byteLength} = this.doc.bufferViews[i]
    return this.parts[0].subarray(byteOffset, byteOffset+byteLength)
  }
  append(bytes, extra = {}) {
    const v = {buffer:0,byteOffset:this.length,byteLength:bytes.byteLength,...extra}
    const raw = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const pad = -raw.length & 3
    this.parts.push(raw, Buffer.alloc(pad))
    this.length += raw.length + pad
    return this.doc.bufferViews.push(v)-1
  }
  attr(data, type, bounds=false, normalized=false) {
    const componentType = data instanceof Float32Array ? 5126 : data instanceof Uint16Array ? 5123 : data instanceof Uint32Array ? 5125 : 5121
    const size = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type]
    const a = {bufferView:this.append(data), componentType, type, count:data.length/size}
    if(normalized) a.normalized = true
    if(bounds){
      a.min = Array(size).fill(Infinity)
      a.max = Array(size).fill(-Infinity)
      for(let i=0;i<data.length;i++){
        a.min[i%size] = Math.min(a.min[i%size],data[i])
        a.max[i%size] = Math.max(a.max[i%size],data[i])
      }
    }
    return this.doc.accessors.push(a)-1
  }
  texture(name, bytes, mimeType='image/jpeg') {
    if(!this.textures.has(name)){
      const source = (this.doc.images ??= []).push({name,mimeType,bufferView:this.append(bytes)})-1
      const id = (this.doc.textures ??= []).push({source})-1
      this.textures.set(name,id)
    }
    return {index:this.textures.get(name)}
  }
  save(path, credit) {
    const d = this.doc
    d.asset.generator = 'Živinice City offline library'
    if(credit) d.asset.copyright = credit
    d.buffers = [{byteLength:this.length}]
    const text = Buffer.from(JSON.stringify(d))
    const j = Buffer.concat([text,Buffer.alloc(-text.length & 3,32)])
    const len = 28+j.length+this.length
    const h = new Uint32Array([0x46546c67,2,len,j.length,0x4e4f534a])
    const b = new Uint32Array([this.length,0x004e4942])
    mkdirSync(join(output,path,'..'),{recursive:true})
    writeFileSync(join(output,path),Buffer.concat([Buffer.from(h.buffer),j,Buffer.from(b.buffer),...this.parts]))
    records.push({path,bytes:len,images:d.images?.length||0,...(credit?{credit}:{})})
  }
}

function activeRoots(doc) {
  const all = doc.scenes[doc.scene ?? 0].nodes
  const lod = all.find(i=>doc.nodes[i].name === 'LOD0')
  return lod === undefined ? all : [lod]
}
function graftWheel(dst, source) {
  const d=dst.doc, s=source.doc, a=d.accessors.length, m=d.materials.length
  assert(!s.images?.length && !s.extensionsUsed?.length)
  d.materials.push(...s.materials)
  const views = s.bufferViews.map(({byteStride,target},i)=>dst.append(source.view(i),{byteStride,target}))
  for(const attr of s.accessors) d.accessors.push({...attr,bufferView:views[attr.bufferView]})
  const n=d.nodes.length, k=d.meshes.length
  for(const mesh of s.meshes){
    for(const p of mesh.primitives){
      for(const key of Object.keys(p.attributes)) p.attributes[key]+=a
      if(p.indices!=null) p.indices+=a
      if(p.material!=null) p.material+=m
    }
    d.meshes.push(mesh)
  }
  for(const node of s.nodes) d.nodes.push({...node,mesh:node.mesh==null?undefined:k+node.mesh,children:node.children?.map(c=>n+c)})
  return n+activeRoots(s)[0]
}
function fitWheels(bin,id) {
  const d=bin.doc
  const anchors=d.nodes.filter(n=>/^wheel_[FR][LR]$/.test(n.name))
  if(!anchors.length) return
  const own=d.nodes.findIndex(n=>n.name==='WHEEL')
  const front=own>=0 ? own : graftWheel(bin,load(id==='car_m4'?'Kit/car_wheel_m4f.glb':'Kit/car_wheel_std.glb'))
  const rear=id==='car_m4'?graftWheel(bin,load('Kit/car_wheel_m4r.glb')):front
  function clone(n) {
    const x=d.nodes[n]
    return d.nodes.push({...x,children:x.children?.map(clone)})-1
  }
  for(const node of anchors){
    const [x,r]=node.translation
    const prototype=node.name[6]==='F'?front:rear
    const k=id==='car_m4'?1:r/(d.nodes[prototype].extras?.radius||.31)
    node.children=[clone(prototype)]
    node.scale=[Math.sign(x)*k,k,k]
  }
}
const scans = new Map()
function finishKit(bin,id){
  const d=bin.doc
  d.scenes[d.scene??0].nodes=activeRoots(d)
  if(id.startsWith('car_'))fitWheels(bin,id)
  const scaled = new Map()
  for(const mesh of d.meshes) for(const p of mesh.primitives) {
    const mat=d.materials?.[p.material], uv=p.attributes.TEXCOORD_0
    if(!mat||!mat.name)continue
    const name=mat.name.split('|')[0]
    const pr=mat.pbrMetallicRoughness ??= {}
    if(name==='car_paint'){pr.metallicFactor=.32;pr.roughnessFactor=.27}
    if(/^(chrome|aluminium|steel)$/.test(name)){pr.metallicFactor=1;pr.roughnessFactor=name==='chrome'?.1:.36}
    if(/^(glass|glass_dark|glass_car|glass_shop|house_glass)$/.test(name)&&!mat.alphaMode){
      mat.alphaMode='BLEND'
      pr.baseColorFactor ??= [.16,.21,.25,1]
      pr.baseColorFactor[3]=name==='glass_shop'?.48:.74
      pr.roughnessFactor=.09
    }
    const scan=index[name]
    if(uv==null||!scan||pr.baseColorTexture && !bin.textures.has(name+'_col'))continue
    assert.equal(scan.license,'CC0')
    const map = suffix=>{
      const key=name+'_'+suffix
      if(!scans.has(key)) scans.set(key,read('PBR/'+key+'.jpg'))
      return bin.texture(key,scans.get(key))
    }
    pr.baseColorTexture=map('col')
    if(!mat.name.includes('|'))pr.baseColorFactor=[1,1,1,1]
    pr.roughnessFactor=scan.rough??1
    pr.metallicFactor=scan.metal??0
    pr.metallicRoughnessTexture=map('arm')
    mat.occlusionTexture={...map('arm'),strength:Math.min(1,scan.ao??1)}
    mat.normalTexture={...map('nor'),scale:scan.normal??1}
    // Physical UVs in the kit are in metres. Bake each scan's repeat in the UVs.
    const key=uv+'/'+scan.size
    if(!scaled.has(key)){
      const a=d.accessors[uv],view=d.bufferViews[a.bufferView]
      assert.equal(a.componentType,5126)
      const values=new Float32Array(a.count*2), b=bin.view(a.bufferView)
      for(let i=0;i<values.length;i++) values[i]=b.readFloatLE((a.byteOffset||0)+(i>>1)*(view.byteStride||8)+(i%2)*4)/(scan.size||1)
      scaled.set(key,bin.attr(values,'VEC2'))
    }
    p.attributes.TEXCOORD_0=scaled.get(key)
  }
}

async function imageCanvas(bytes) {
  const image=await loadImage(bytes)
  const canvas=createCanvas(image.width,image.height)
  canvas.getContext('2d').drawImage(image,0,0)
  return canvas
}
const atlas=load('Kit/tree_atlas.glb'), pictures=new Map(), crops=new Map()
async function picture(name) {
  if(!pictures.has(name)){
    const source=atlas.doc.images.find(i=>i.name===name)
    pictures.set(name,await imageCanvas(atlas.view(source.bufferView)))
  }
  return pictures.get(name)
}
async function tree(id) {
  const src=load('Kit/'+id+'.glb'), d=src.doc
  const p=d.meshes[0].primitives[0]
  function array(attr,Type) {
    const a=d.accessors[attr], b=src.view(a.bufferView)
    return new Type(b.buffer,b.byteOffset+(a.byteOffset||0),b.length/Type.BYTES_PER_ELEMENT)
  }
  const positions=array(p.attributes.POSITION,Float32Array), normals=array(p.attributes.NORMAL,Int8Array)
  const uv=array(p.attributes.TEXCOORD_0,Float32Array), wind=array(p.attributes._WIND,Uint8Array)
  const indices=array(p.indices,d.accessors[p.indices].componentType===5123?Uint16Array:Uint32Array)
  const bin=new Binary(), primitives=[], layers=new Map()
  for(let i=0;i<indices.length;i+=3){
    const layer=wind[4*indices[i]+3]
    if(!layers.has(layer))layers.set(layer,[])
    layers.get(layer).push(indices[i],indices[i+1],indices[i+2])
  }
  const leaf=await picture('leafcol0')
  for(const [layer,tris] of layers){
    const green=layer>200, verts=[...new Set(tris)], remap=new Map(verts.map((v,i)=>[v,i]))
    const pos=[],nor=[],tex=[]
    let left=1,right=0,top=1,bottom=0
    for(const v of verts){
      const u=uv[v*2],w=uv[v*2+1]
      left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,w);bottom=Math.max(bottom,w)
      const normal=Array.from(normals.subarray(v*4,v*4+3)), length=Math.hypot(...normal)
      pos.push(...positions.subarray(3*v,3*v+3))
      nor.push(...(length?normal.map(n=>n/length):[0,1,0]))
      tex.push(u,w)
    }
    const x=Math.max(0,Math.floor(left*leaf.width)-3), y=Math.max(0,Math.floor(top*leaf.height)-3)
    const width=Math.min(leaf.width,Math.ceil(right*leaf.width)+3)-x
    const height=Math.min(leaf.height,Math.ceil(bottom*leaf.height)+3)-y
    if(green)for(let i=0;i<tex.length;i+=2){
      tex[i]=(tex[i]*leaf.width-x)/width
      tex[i+1]=(tex[i+1]*leaf.height-y)/height
    }
    async function surface(kind) {
      const name=(green?'leaf':'bark')+kind+(green?0:layer)
      const src=await picture(name)
      const key=green?[name,x,y,width,height].join('_'):name
      const png=green&&kind==='col'
      if(!crops.has(key)){
        const dest=green?createCanvas(width,height):src
        const ctx=dest.getContext('2d')
        if(green)ctx.drawImage(src,-x,-y,leaf.width,leaf.height)
        if(kind==='nor'){
          const pixels=ctx.getImageData(0,0,dest.width,dest.height)
          const data=pixels.data
          for(let i=0;i<data.length;i+=4) {
            data[i+1]=255-data[i+1]
            if(!green){
              // Bark stores roughness in blue. Reconstruct the tangent-space Z.
              const x=data[i]/127.5-1,y=data[i+1]/127.5-1
              data[i+2]=Math.round((1+Math.sqrt(Math.max(.06,1-x*x-y*y)))*127.5)
            }
          }
          ctx.putImageData(pixels,0,0)
        }
        crops.set(key,png?dest.toBuffer('image/png'):dest.toBuffer('image/jpeg',97))
      }
      return bin.texture(key,crops.get(key),png?'image/png':'image/jpeg')
    }
    const mat={name:green?'Leaves':'Bark',doubleSided:true,pbrMetallicRoughness:{
      baseColorTexture:await surface('col'),metallicFactor:0,roughnessFactor:.93
    },normalTexture:await surface('nor')}
    if(green) Object.assign(mat,{alphaMode:'MASK',alphaCutoff:.5})
    const attrs={POSITION:bin.attr(new Float32Array(pos),'VEC3',true),NORMAL:bin.attr(new Float32Array(nor),'VEC3'),TEXCOORD_0:bin.attr(new Float32Array(tex),'VEC2')}
    primitives.push({attributes:attrs,indices:bin.attr(Uint16Array.from(tris,v=>remap.get(v)),'SCALAR'),material:bin.doc.materials.push(mat)-1})
  }
  bin.doc.meshes.push({name:id,primitives})
  bin.doc.nodes.push({name:id,mesh:0})
  bin.doc.scenes[0].nodes.push(0)
  bin.save('tree/'+id+'.glb')
}

const vehicleCredits=readFileSync(new URL('../../docs/city/CREDITS.md',import.meta.url),'utf8')
  .split('## vehicles')[1].split('## people')[0].trim()
const authors=new Map(vehicleCredits.split('\n').filter(line=>line.startsWith('| ')&&line.includes('CC BY 4.0')).map(line=>{
  const [,key,,title,author,url]=line.split('|').map(s=>s.trim())
  return ['car_'+key,title+' by '+author+' ('+url+'), CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Adapted for Živinice City, wheels assembled for glTF.']
}))
assert.equal(authors.size,23)
const kit=readdirSync(join(input,'Kit')).filter(f=>f.endsWith('.glb')&&!['car_fleet.glb','tree_atlas.glb'].includes(f)).sort()
for(const file of kit.filter(f=>f.startsWith('tree_')))await tree(basename(file,'.glb'))
console.log('Trees',records.length,records.reduce((n,r)=>n+r.bytes,0))
for(const file of kit.filter(f=>!f.startsWith('tree_'))){
  const id=basename(file,'.glb'), bin=load('Kit/'+file)
  finishKit(bin,id)
  bin.save(id.split('_')[0]+'/'+file,authors.get(id))
}
console.log('Kit',records.length,records.reduce((n,r)=>n+r.bytes,0))

// The animated street cast uses a dye mask as alpha, except on the cutout
// triangles (clothing class 5). Removing alpha through a premultiplied canvas
// would turn opaque skin black, so decode unassociated RGB with sharp.
const {default:sharp}=await import('sharp')
const microsoft='Microsoft Rocketbox, Copyright (c) 2020 Microsoft, MIT. See LICENSE-rocketbox.md'
const people=json('People/people.json'), motion=read('People/motion.bin')
const clipsBySet=new Map()
const unit=new Vector3(1,1,1)
function rig(bin,set) {
  const {joints,parent,bind}=people, rest=bind[set]
  const world=rest.map(b=>new Matrix4().compose(new Vector3().fromArray(b,4),new Quaternion().fromArray(b).normalize(),unit))
  const inv=world.map(m=>m.clone().invert())
  const nodes=bin.doc.nodes
  for(const [j,name] of joints.entries()){
    const up=parent[j], local=up<0?world[j]:inv[up].clone().multiply(world[j])
    const p=new Vector3(), r=new Quaternion()
    local.decompose(p,r,new Vector3())
    nodes.push({name,translation:p.toArray(),rotation:r.normalize().toArray()})
    if(up>=0)(nodes[up].children??=[]).push(j)
  }
  bin.doc.skins=[{joints:joints.map((_,j)=>j),skeleton:0,inverseBindMatrices:bin.attr(Float32Array.from(inv.flatMap(m=>m.toArray())),'MAT4')}]
  const source=/^[mb]$/.test(set)?'m':'f'
  // Motion stores global rotations. glTF wants parent-local rotations.
  if(!clipsBySet.has(set)){
    const clips=[]
    const stride=joints.length*4+3, first=source==='f'?people.rows.m:0
    const scale=rest[0][5]/bind[source][0][5]/10000
    for(const name of ['Idle','Walk','Run','Sprint','Talk','Wave','SitDown','StandUp']){
      const {start,count,duration}=people.clips[source][name]
      const time=[], pelvis=[], rotations=joints.map(()=>[])
      const prev=[]
      for(let f=0;f<=count;f++){
        const at=(first+start+f)*stride*2
        time.push(duration*f/count)
        for(let k=0;k<3;k++)pelvis.push(motion.readInt16LE(at+8*joints.length+2*k)*scale)
        const q=joints.map((_,j)=>new Quaternion(...[0,2,4,6].map(i=>motion.readInt16LE(at+j*8+i))).normalize())
        for(const [j,r] of q.entries()){
          const local=parent[j]<0?r:q[parent[j]].clone().invert().multiply(r).normalize()
          if(prev[j]&&prev[j].dot(local)<0)local.set(-local.x,-local.y,-local.z,-local.w)
          prev[j]=local
          rotations[j].push(...local.toArray())
        }
      }
      clips.push({name,time,pelvis,rotations})
    }
    clipsBySet.set(set,clips)
  }
  bin.doc.animations=clipsBySet.get(set).map(({name,time,pelvis,rotations})=>{
    const input=bin.attr(Float32Array.from(time),'SCALAR',true)
    const samplers=[],channels=[]
    function track(node,path,data,type){
      const output=bin.attr(Float32Array.from(data),type)
      channels.push({sampler:samplers.push({input,output})-1,target:{node,path}})
    }
    track(0,'translation',pelvis,'VEC3')
    rotations.forEach((r,j)=>track(j,'rotation',r,'VEC4'))
    return {name,samplers,channels}
  })
}
const jpeg = img=>img.jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer()
async function actor({id,set,triangles}) {
  assert(/^[a-z0-9_-]+$/i.test(id))
  const src=read('People/'+id+'-near.bin'), n=src.readUInt32LE(0), count=src.readUInt32LE(4)
  assert.equal(count,triangles[0]*3)
  const bin=new Binary(), d=bin.doc
  rig(bin,set)
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2)
  const joints=new Uint8Array(n*4),weights=new Uint8Array(n*4)
  for(let i=0;i<n;i++){
    const p=i*24+8
    for(let k=0;k<3;k++)pos[i*3+k]=src.readInt16LE(p+k*2)/15000
    const normal=[6,7,8].map(k=>src.readInt8(p+k)), len=Math.hypot(...normal)
    nor.set(len?normal.map(v=>v/len):[0,1,0],i*3)
    for(let k=0;k<2;k++)uv[i*2+k]=src.readUInt16LE(p+12+k*2)/65535
    for(let k=0;k<4;k++){
      const w=src[p+20+k]
      joints[4*i+k]=w?src[p+16+k]:0
      weights[4*i+k]=w
    }
  }
  const body=[], hair=[]
  for(let i=0;i<count;i+=3){
    const o=8+24*n+2*i, v=src.readUInt16LE(o)
    const list=src[8+24*v+9]===5?hair:body
    list.push(v,src.readUInt16LE(o+2),src.readUInt16LE(o+4))
  }
  const attributes={POSITION:bin.attr(pos,'VEC3',true), NORMAL:bin.attr(nor,'VEC3'),
    TEXCOORD_0:bin.attr(uv,'VEC2'), JOINTS_0:bin.attr(joints,'VEC4'), WEIGHTS_0:bin.attr(weights,'VEC4',false,true)}
  const base=read('People/'+id+'.webp'), source=sharp(base)
  const color=bin.texture('color',await jpeg(source.clone().removeAlpha()))
  const normal=bin.texture('normal',await jpeg(sharp(read('People/'+id+'-n.webp'))))
  const mat={name:'Outfit',doubleSided:true,normalTexture:normal,pbrMetallicRoughness:{baseColorTexture:color,metallicFactor:0,roughnessFactor:.86}}
  const primitives=[{attributes,indices:bin.attr(Uint16Array.from(body),'SCALAR'),material:d.materials.push(mat)-1}]
  if(hair.length){
    const {width:w,height:h}=await source.metadata()
    let x=w,y=h,r=0,b=0
    const cut=uv.slice()
    for(const v of hair){
      const px=uv[2*v]*w,py=uv[2*v+1]*h
      x=Math.min(x,Math.floor(px));y=Math.min(y,Math.floor(py))
      r=Math.max(r,Math.ceil(px));b=Math.max(b,Math.ceil(py))
    }
    x=Math.max(0,x-2);y=Math.max(0,y-2)
    const width=Math.min(w,r+2)-x, height=Math.min(h,b+2)-y
    for(let i=0;i<n;i++){
      cut[i*2]=(uv[i*2]*w-x)/width
      cut[i*2+1]=(uv[i*2+1]*h-y)/height
    }
    const rgba=await source.extract({left:x,top:y,width,height}).png().toBuffer()
    const mask=bin.texture('cutout',rgba,'image/png')
    const material={...mat,name:'Cutouts',normalTexture:{...normal,texCoord:1},alphaMode:'MASK',alphaCutoff:.42,
      pbrMetallicRoughness:{...mat.pbrMetallicRoughness,baseColorTexture:mask}}
    primitives.push({attributes:{...attributes,TEXCOORD_0:bin.attr(cut,'VEC2'),TEXCOORD_1:attributes.TEXCOORD_0},
      indices:bin.attr(Uint16Array.from(hair),'SCALAR'),material:d.materials.push(material)-1})
  }
  d.meshes.push({name:id,primitives})
  d.scenes[0].nodes=[0,d.nodes.push({name:id,mesh:0,skin:0})-1]
  bin.save('people/'+id+'.glb',microsoft)
}
async function player(){
  const bin=load('Street/player.glb'),d=bin.doc
  for(const image of d.images){
    const bytes=await jpeg(sharp(bin.view(image.bufferView)))
    image.bufferView=bin.append(bytes)
    image.mimeType='image/jpeg'
  }
  for(const texture of d.textures){
    texture.source=texture.extensions.EXT_texture_webp.source
    delete texture.extensions
  }
  delete d.extensionsUsed
  delete d.extensionsRequired
  bin.save('people/player.glb',microsoft)
}
await player()
copyFileSync(join(input,'People/LICENSE-rocketbox.md'),join(output,'people/LICENSE-rocketbox.md'))
for(const person of people.people) await actor(person)
for(const [source,id] of [
  ['Council/Uprava.glb','gradska_uprava'],
  ['Lighting/Zivinice2024/Stub.glb','bulevar_lamp'],
  ['Islamski centar/CentarV2.glb','islamski_centar_v2']
])load(source).save('landmark/'+id+'.glb')
writeFileSync(join(output,'library.json'),JSON.stringify(records,null,2)+'\n')
writeFileSync(join(output,'CREDITS.md'),`# Živinice City, offline library

Each GLB contains its own geometry and textures. Keep this attribution file and the Rocketbox licence with copies of the models. Individual vehicle credits also travel in the GLB asset metadata.

## People

The player and 87 street actors use Microsoft Rocketbox models and motion clips. Copyright (c) 2020 Microsoft, [MIT licence](people/LICENSE-rocketbox.md). Source [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox). The game adapts the meshes, rigs, clothing, textures and animation. This export converts the runtime skeletons and motion to glTF skinning and local joint tracks.

## Materials and trees

The PBR scans come from [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/), CC0 1.0. The project created the foliage geometry, leaf sprays and procedural bark details, using additional scans from [tree_small_02](https://polyhaven.com/a/tree_small_02). The GLBs use the highest detail mesh in the kit and embedded material maps. Wind, lighting, custom shaders and traffic behaviour belong to the engine.

## Vehicles

The filenames use car_ followed by the key from the table. This library assembles the wheels at the axle markers. The credits below come from the project's source inventory.

${vehicleCredits}
`)
console.log('Library',records.length,records.reduce((n,r)=>n+r.bytes,0))

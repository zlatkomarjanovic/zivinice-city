// node scripts/glb/trees.mjs <raw bake folder> <model root>
// One independently loadable GLB per species. The meshes, images and sampler
// data are copied byte-for-byte from the corresponding tree in library/tree.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,openSync,readSync,closeSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

const [raw,root='models',library=join(root,'library')]=process.argv.slice(2)
assert(raw,'Supply the raw bake directory and model root')
const {trees,treeRow,sets}=JSON.parse(readFileSync(join(raw,'scene.json'),'utf8'))
assert.deepEqual(treeRow,['x','y','z','yaw','scaleXZ','scaleY','r','g','b'])
const ext='EXT_mesh_gpu_instancing'

function readRows(fd,rows){
 const count=rows.reduce((n,r)=>n+r.count,0)
 const pos=new Float32Array(count*3),rot=new Float32Array(count*4)
 const scale=new Float32Array(count*3),color=new Float32Array(count*3)
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
 let j=0
 for(const group of rows){
  const a=new Float32Array(group.count*treeRow.length)
  assert.equal(readSync(fd,a,0,a.byteLength,group.rows),a.byteLength)
  for(let i=0;i<a.length;i+=9,j++){
   const [x,y,z,yaw,sx,sy,r,g,b]=a.subarray(i,i+9)
   assert(Number.isFinite(x+y+z+yaw+sx+sy+r+g+b)&&sx>0&&sy>0,'Invalid instance row')
   pos.set([x,y,z],3*j)
   rot.set([0,Math.sin(.5*yaw),0,Math.cos(.5*yaw)],4*j)
   scale.set([sx,sy,sx],3*j)
   color.set([r,g,b],3*j)
   for(let k=0;k<3;k++){
    min[k]=Math.min(min[k],pos[3*j+k])
    max[k]=Math.max(max[k],pos[3*j+k])
   }
  }
 }
 return {count,pos,rot,scale,color,min,max}
}

function populate(bytes,rows){
 const word=i=>bytes.readUInt32LE(i)
 assert.equal(word(0),0x46546c67)
 assert.equal(word(4),2)
 assert.equal(word(8),bytes.length)
 assert.equal(word(16),0x4e4f534a)
 const offset=20+word(12),doc=JSON.parse(bytes.toString('utf8',20,offset))
 assert.equal(word(offset+4),0x004e4942)
 assert.equal(offset+8+word(offset),bytes.length)
 assert.equal(doc.buffers.length,1)
 assert.equal(doc.nodes.length,1)
 const node=doc.nodes[0]
 assert(doc.meshes[node.mesh]&&!node.matrix&&!node.translation&&!node.rotation&&!node.scale,
  'Tree library models must be in local space with applied transforms')
 assert(!node.extensions?.[ext]&&!doc.buffers[0].uri&&!doc.images?.some(img=>img.uri))
 const parts=[bytes.subarray(offset+8)]
 let size=parts[0].length
 function attribute(data,type,bounds={}){
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:data.byteLength,target:34962})-1
  parts.push(Buffer.from(data.buffer,data.byteOffset,data.byteLength))
  size+=data.byteLength
  return doc.accessors.push({bufferView,count:rows.count,componentType:5126,type,...bounds})-1
 }
 const attributes={
  TRANSLATION:attribute(rows.pos,'VEC3',{min:rows.min,max:rows.max}),
  ROTATION:attribute(rows.rot,'VEC4'),
  SCALE:attribute(rows.scale,'VEC3'),
  _COLOR_0:attribute(rows.color,'VEC3')
 }
 node.extensions={...node.extensions,[ext]:{attributes}}
 for(const key of ['extensionsUsed','extensionsRequired'])doc[key]=[...new Set([...(doc[key]??[]),ext])]
 doc.buffers[0].byteLength=size
 const json=Buffer.from(JSON.stringify(doc)),length=(json.length+3)&~3
 const header=Buffer.alloc(length+28,32)
 bytes.copy(header,0,0,20)
 header.writeUInt32LE(header.length+size,8)
 header.writeUInt32LE(length,12)
 json.copy(header,20)
 header.writeUInt32LE(size,length+20)
 header.writeUInt32LE(0x004e4942,length+24)
 return Buffer.concat([header,...parts])
}

const forest=join(root,'forest')
mkdirSync(forest,{recursive:true})
const fd=openSync(join(raw,'geo.bin'),'r')
let files=0,instances=0,bytes=0
try{
 for(const [model,groups] of Object.entries(Object.groupBy(trees,t=>t.model))){
  // The grove has individual procedural crowns, matching wood and colours in
  // the city's garden meshes already. Instancing a generic linden doubles it.
  if(model==='garden_linden'){
   const n=groups.reduce((s,g)=>s+g.count,0)
   for(const part of ['deblo','krošnja']){
    const batched=sets.filter(g=>g.owner==='garden'&&g.name.startsWith('Lipa · '+part))
    assert.equal(batched.reduce((s,g)=>s+g.count,0),n,'Missing garden linden '+part)
   }
   continue
  }
  assert(/^tree_[a-z0-9_]+$/.test(model),'Unknown tree model '+model)
  const tree=readFileSync(join(library,'tree',model+'.glb'))
  const rows=readRows(fd,groups)
  const output=populate(tree,rows)
  writeFileSync(join(forest,model+'.glb'),output)
  files++
  instances+=rows.count
  bytes+=output.length
 }
}finally{closeSync(fd)}
console.log({files,instances,bytes})

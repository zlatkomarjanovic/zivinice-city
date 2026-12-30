// Grows, shapes and writes the trees of the town: node export-treegen.mjs [variant ...]
// Result: $TREE_KIT (.venv/treegen/) tree_*.glb with LOD0, LOD1 and the card, the same layout as
// blender/tree_grow.py (POSITION, NORMAL, TEXCOORD_0, _CROWN, _WIND). Then prepare-impostors.mjs.
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {growth} from './treegen-data.js'
import {shapeTree} from './treegen.js'
import {grown} from './prepare-treegen.mjs'
const OUT=(process.env.TREE_KIT||'.venv/treegen/').replace(/\/?$/,'/')

// Positions to half a millimetre and picture places to a hundredth of a texel: what the eye
// cannot see would only make the download larger.
const grid=(a,q)=>Float32Array.from(a,v=>Math.fround(Math.round(v*q)/q))
export function glb(title,name,levels,[R,H]){
 const parts=[],views=[],acc=[],meshes=[],nodes=[];let at=0
 const put=(a,target,comp,type,n,extra={})=>{
  const raw=Buffer.from(a.buffer,a.byteOffset,a.byteLength),v={buffer:0,byteOffset:at,byteLength:raw.length,target};if(extra.stride)v.byteStride=extra.stride
  views.push(v);parts.push(raw);at+=raw.length;const p=-at&3;if(p){parts.push(Buffer.alloc(p));at+=p}
  const e={bufferView:views.length-1,componentType:comp,count:n,type};if(extra.normalized)e.normalized=true
  if(extra.box){e.min=[1e9,1e9,1e9];e.max=[-1e9,-1e9,-1e9];for(let i=0;i<a.length;i++){e.min[i%3]=Math.min(e.min[i%3],a[i]);e.max[i%3]=Math.max(e.max[i%3],a[i])}}
  acc.push(e);return acc.length-1
 }
 const mesh=(label,l,material)=>{
  const n=l.pos.length/3,nor=new Int8Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<3;k++)nor[i*4+k]=Math.round(Math.max(-1,Math.min(1,l.nor[i*3+k]))*127)
  const attributes={POSITION:put(grid(l.pos,2048),34962,5126,'VEC3',n,{box:true}),NORMAL:put(nor,34962,5120,'VEC3',n,{normalized:true,stride:4}),TEXCOORD_0:put(grid(l.uv,4096),34962,5126,'VEC2',n)}
  if(l.crown){attributes._CROWN=put(Int8Array.from(l.crown,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),34962,5120,'VEC4',n,{normalized:true})
   attributes._WIND=put(Uint8Array.from(l.wind,(v,i)=>i%4===3?v:Math.round(Math.max(0,Math.min(1,v))*255)),34962,5121,'VEC4',n,{normalized:true})}
  const big=n>65535,i=put(big?Uint32Array.from(l.idx):Uint16Array.from(l.idx),34963,big?5125:5123,'SCALAR',l.idx.length)
  meshes.push({name:label,primitives:[{attributes,indices:i,material}]});nodes.push({mesh:meshes.length-1,name:label});return nodes.length-1
 }
 const roots=levels.map((l,i)=>{const k=mesh('tree'+i,l,0);nodes.push({name:'LOD'+i,children:[k]});return nodes.length-1})
 const k=mesh('card',{pos:[-R,0,0,R,0,0,-R,H,0,R,H,0],nor:[0,0,1,0,0,1,0,0,1,0,0,1],uv:[0,1,1,1,0,0,1,0],idx:[0,1,2,1,3,2]},1);nodes.push({name:'LOD2',children:[k]});roots.push(nodes.length-1)
 const grey={baseColorFactor:[.09,.13,.05,1],metallicFactor:0,roughnessFactor:.9}
 const doc={asset:{version:'2.0',generator:'Zivinice export-treegen (TreeGen Studio, MIT)'},scene:0,extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],
  scenes:[{name:'Scene',nodes:roots,extras:{title,group:'Drveće',status:'estimated'}}],nodes,meshes,accessors:acc,bufferViews:views,buffers:[{byteLength:at}],
  materials:[{name:'leaf_tree',doubleSided:true,pbrMetallicRoughness:grey},{name:'treecard|'+name,doubleSided:true,pbrMetallicRoughness:grey}]}
 let js=Buffer.from(JSON.stringify(doc));js=Buffer.concat([js,Buffer.alloc(-js.length&3,32)])
 const head=Buffer.alloc(20);head.writeUInt32LE(0x46546C67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+js.length+at,8);head.writeUInt32LE(js.length,12);head.writeUInt32LE(0x4E4F534A,16)
 const mid=Buffer.alloc(8);mid.writeUInt32LE(at,0);mid.writeUInt32LE(0x004E4942,4)
 return Buffer.concat([head,js,mid,...parts])
}
export function check(l,name,[H,R],most){
 const n=l.pos.length/3
 assert(l.idx.length/3<=most,name+' has '+l.idx.length/3+' triangles, allowed '+most)
 assert(l.idx.every(i=>i<n)&&[l.pos,l.nor,l.uv,l.crown,l.wind].every(a=>a.every(Number.isFinite)),name+' numbers')
 assert(l.crown.length===n*4&&l.wind.length===n*4&&l.uv.length===n*2,name+' attributes')
 let top=0,r=0;for(let i=0;i<n;i++){top=Math.max(top,l.pos[i*3+1]);r=Math.max(r,Math.hypot(l.pos[i*3],l.pos[i*3+2]))}
 assert(Math.abs(top-H)<.03*H&&r<R*1.10&&r>R*.8,name+' envelope '+top.toFixed(2)+' '+r.toFixed(2)+' asked '+H+' '+R)
}
if(process.argv[1]?.endsWith('export-treegen.mjs')){
 mkdirSync(OUT,{recursive:true})
 const list=process.argv.slice(2),sum=[0,0]
 for(const name of list.length?list:Object.keys(growth)){
  const {limbs,spec}=grown(name),levels=[0,1].map(l=>shapeTree(limbs,spec,l,growth[name].seed))
  levels.forEach((l,i)=>{check(l,name+' '+i,[spec.H,spec.R],((i?spec.far:spec.near)||(i?2400:13500))*1.03);sum[i]+=l.idx.length/3})
  const file=glb(spec.title,name,levels,[spec.R,spec.H]);writeFileSync(OUT+'tree_'+name+'.glb',file)
  console.log(name.padEnd(12),levels.map(l=>JSON.stringify(l.stats)).join(' '),(file.length/1024|0)+' kB')
 }
 console.log('triangles',sum)
}

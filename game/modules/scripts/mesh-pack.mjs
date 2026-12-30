// Writes smaller versions of the large downloads, without any loss, into ../Assets/Packed.
//   node mesh-pack.mjs [name ...] [--all]
// Only files whose original has changed are written again (--all: every one). pack.cjs takes
// the present ones (mesh-pack.cjs) and leaves out those older than their original, so a
// forgotten run costs download size and nothing else.
//
// PNG pictures in them become lossless WebP. Models become GLBs with EXT_meshopt_compression, without filters and without quantisation.
// Where the container of mesh-pack-codec.js is at least five percent smaller after gzip
// (the train), the model gets that. The ground, the light, the parish church and the large
// lists always get the container. A file that saves less than 3 percent or 8 kB stays as it is.
//
// Every result is unpacked again with the code of the browser before it is written and must
// equal the original: files byte for byte, vertex data byte for byte, triangles in the same
// order with the same winding (the triangle encoding may start one at another corner).
import {readFileSync,writeFileSync,renameSync,readdirSync,mkdirSync,existsSync,rmSync,statSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {MeshoptEncoder} from 'meshoptimizer'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {unpackBytes} from './mesh-pack-codec.js'
const {OUT,VERSION,KIT,sources,stamp}=createRequire(import.meta.url)('./mesh-pack.cjs'),webp=createRequire(import.meta.url)('./lossless-picture.cjs')
const gz=b=>gzipSync(b,{level:9}),size=b=>gzipSync(b,{level:6}).length
const same=(a,b)=>Buffer.compare(a,b)===0
const bytes=b=>new Uint8Array(b.buffer,b.byteOffset,b.length)
const COMP={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16}

// Columns of c[i] bytes as differences, bytes in planes.
function columns(b,n,c){
 const row=c.reduce((x,y)=>x+y,0),out=Buffer.alloc(n*row);let q=0,col=0
 for(const w of c){
  for(let k=0,last=0,i=col;k<n;k++,i+=row){
   const v=w===1?b[i]:w===2?b[i]|b[i+1]<<8:b[i]|b[i+1]<<8|b[i+2]<<16|b[i+3]<<24
   let d=v-last|0;last=v;if(w<4)d=d<<(32-8*w)>>(32-8*w)
   d=d<<1^d>>31;for(let j=0;j<w;j++)out[q+k+j*n]=d>>>8*j
  }
  q+=w*n;col+=w
 }
 return out
}
const raw=b=>({p:{k:'raw',n:b.length},d:b})
// The best of the given column layouts, or the bytes as they are.
function planes(b,layouts){
 let best=raw(b),least=size(b)
 for(const c of layouts){
  const row=c.reduce((x,y)=>x+y,0);if(!b.length||b.length%row)continue
  const d=columns(b,b.length/row,c),z=size(d);if(z<least*.98){least=z;best={p:{k:'planes',c,n:b.length/row},d}}
 }
 return best
}
function repeated(b,c){
 const row=c.reduce((x,y)=>x+y,0),n=b.length/row,seen=new Map(),back=Buffer.alloc(4*n),own=[]
 for(let k=0;k<n;k++){
  const key=b.toString('latin1',k*row,k*row+row);let v=seen.get(key),d=0
  if(v===undefined){seen.set(key,own.length);own.push(k)}else d=own.length-v
  for(let j=0;j<4;j++)back[k+j*n]=d>>>8*j
 }
 const u=Buffer.alloc(own.length*row);own.forEach((k,i)=>b.copy(u,i*row,k*row,k*row+row))
 return {p:{k:'same',c,n,u:own.length},d:Buffer.concat([back,columns(u,own.length,c)])}
}
function grid(b,w,h,left){
 const n=b.length/4,area=w*h,out=Buffer.alloc(b.length),px=new Uint8Array(area)
 for(let c=0;c<4;c++)for(let o=0;o<n;o+=area)for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  px[i]=b[(o+i)*4+c]+(left&&x?px[i-1]:0)
  const a=x?px[i-1]:0,u=y?px[i-w]:0,d=x&&y?px[i-w-1]:0
  out[c*n+o+i]=px[i]-(!x?u:!y?a:d>=Math.max(a,u)?Math.min(a,u):d<=Math.min(a,u)?Math.max(a,u):a+u-d)
 }
 return {p:{k:'grid',w,h,n:b.length,left:left?1:0},d:out}
}
const best=list=>list.map(x=>[size(x.d),x]).sort((a,b)=>a[0]-b[0])[0][1]
function contain(parts,n){
 let head=Buffer.from(JSON.stringify({n,parts:parts.map(x=>x.p)}));head=Buffer.concat([head,Buffer.alloc((4-head.length%4)%4,32)])
 const top=Buffer.alloc(8);top.write('ZVP1');top.writeUInt32LE(head.length,4)
 return Buffer.concat([top,head,...parts.map(x=>x.d)])
}
function checked(packed,original,name){
 const back=Buffer.from(unpackBytes(Uint8Array.from(packed).buffer));if(!same(back,original))throw Error(name+': the container does not give the original back')
 return packed
}

const ground=b=>contain([b.length%16?raw(b):repeated(b,[4,4,4,2,2])],b.length)
// daylight.dat: two layers of three pictures 768 x 384, a table, then the squares of 16 and 8.
function light(b){
 const F=768*384*6*4,M=256+128*96,T=(b.length-F-M)/12288
 if(!Number.isInteger(T)||T<1)return contain([raw(b)],b.length)
 const parts=[best([raw(b.subarray(0,F)),grid(b.subarray(0,F),768,384,false)]),raw(b.subarray(F,F+M))];let at=F+M
 for(const n of [T*3072,T*3072,T*6144]){
  const s=b.subarray(at,at+n);at+=n;const tries=[raw(s)]
  for(const w of [8,16])if(n%(w*w*4)===0)tries.push(grid(s,w,w,true),grid(s,w,w,false))
  parts.push(best(tries))
 }
 return contain(parts,b.length)
}
// JSON with long base64 texts in it.
function based(b,layouts){
 const text=b.toString('latin1'),parts=[],find=/"([A-Za-z0-9+/]{2000,}={0,2})"/g;let from=0,m
 const plain=s=>{if(s.length)parts.push(raw(s))}
 while(m=find.exec(text)){
  const data=Buffer.from(m[1],'base64');if(data.toString('base64')!==m[1])continue
  plain(b.subarray(from,m.index+1));from=m.index+1+m[1].length
  const picture=data.toString('latin1',0,4)==='RIFF'||data[0]===0xff&&data[1]===0xd8||data[0]===0x89
  const {p,d}=picture?raw(data):planes(data,layouts);parts.push({p:{k:'b64',of:p},d})
 }
 plain(b.subarray(from));return contain(parts,b.length)
}
// JSON that is mostly numbers.
function numbers(b){
 const val=[],dec=[],POW=[1e-6,1e-5,1e-4,1e-3,1e-2,1e-1,1,10,100,1e3,1e4,1e5,1e6]
 const rest=Buffer.from(b.toString('latin1').replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/g,m=>{
  if(m[0]==='"')return m
  const q=/^(-?)(\d+)(?:\.(\d{1,6}))?$/.exec(m);if(!q||(q[2]+(q[3]||'')).length>9||q[1]&&!Number(m))return m
  val.push(Number(q[1]+q[2]+(q[3]||'')));dec.push((q[3]||'').length);return '\x01'
 }),'latin1'),n=val.length
 return contain([best([1,2,3,4].map(s=>{
  const d=Buffer.alloc(4*n)
  for(let k=0;k<n;k++){let v=val[k]-(k>=s?Math.round(val[k-s]*POW[6+dec[k]-dec[k-s]]):0)|0;v=v<<1^v>>31;for(let j=0;j<4;j++)d[k+j*n]=v>>>8*j}
  return {p:{k:'numbers',n,t:b.length,s,m:rest.length},d:Buffer.concat([rest,Buffer.from(dec),d])}
 }))],b.length)
}

function readGlb(b){
 const n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),from=28+n
 return {g,bin:b.subarray(from,from+b.readUInt32LE(20+n)),from}
}
// For each view the one layout that all its accessors share, else null.
function views(g){
 const uses=g.bufferViews.map(()=>[]),wedge=new Set()
 for(const a of g.accessors||[]){if(a.bufferView!==undefined)uses[a.bufferView].push(a);if(a.sparse){uses[a.sparse.indices.bufferView].push(null);uses[a.sparse.values.bufferView].push(null)}}
 for(const m of g.meshes||[])for(const p of m.primitives)if(p.indices!==undefined&&(p.mode??4)===4)wedge.add(g.accessors[p.indices])
 return g.bufferViews.map((v,i)=>{
  const list=uses[i];if(!list.length||list.some(a=>!a||a.sparse||a.componentType!==list[0].componentType||a.type!==list[0].type))return null
  const w=COMP[list[0].componentType],stride=v.byteStride||w*N[list[0].type]
  return {w,stride,count:v.byteLength/stride,index:list[0].type==='SCALAR'&&w>1&&v.target===34963||list.every(a=>wedge.has(a)),triangles:list.every(a=>wedge.has(a)&&a.count%3===0)}
 })
}
const slice=(bin,v)=>bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
function meshopt(b){
 const {g,bin}=readGlb(b);if(g.buffers.length!==1||g.extensionsUsed?.includes('EXT_meshopt_compression'))return null
 const plan=views(g),parts=[];let at=0,ghost=0
 g.bufferViews.forEach((v,i)=>{
  const s=slice(bin,v),l=plan[i];let data=s,ext=null
  const attempt=(mode,stride,count)=>{const d=Buffer.from(MeshoptEncoder.encodeGltfBuffer(Uint8Array.from(s),count,stride,mode));if(size(d)<size(data)*(mode==='TRIANGLES'?.98:1)){data=d;ext={buffer:0,byteOffset:0,byteLength:d.length,byteStride:stride,count,mode}}}
  if(l&&s.length>255&&Number.isInteger(l.count)){
   if(l.index&&l.stride===l.w){attempt('INDICES',l.w,l.count);if(l.triangles&&l.count%3===0)attempt('TRIANGLES',l.w,l.count)}
   else if(l.stride%4===0&&l.stride<=256)attempt('ATTRIBUTES',l.stride,l.count)
  }
  const place=at;parts.push(data,Buffer.alloc((4-data.length%4)%4));at+=Math.ceil(data.length/4)*4
  if(ext){ext.byteOffset=place;v.buffer=1;v.byteOffset=ghost;ghost+=Math.ceil(v.byteLength/4)*4;v.extensions={...v.extensions,EXT_meshopt_compression:ext}}else v.byteOffset=place
 })
 if(!ghost)return null
 g.buffers[0].byteLength=at;g.buffers.push({byteLength:ghost,extensions:{EXT_meshopt_compression:{fallback:true}}})
 for(const k of ['extensionsUsed','extensionsRequired'])g[k]=[...new Set([...(g[k]||[]),'EXT_meshopt_compression'])]
 let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const head=Buffer.alloc(20),mid=Buffer.alloc(8);b.copy(head,0,0,20)
 head.writeUInt32LE(28+json.length+at,8);head.writeUInt32LE(json.length,12);mid.writeUInt32LE(at,0);mid.writeUInt32LE(0x004e4942,4)
 return Buffer.concat([head,json,mid,...parts])
}
function checkGlb(packed,original,name){
 const a=readGlb(original),b=readGlb(packed)
 b.g.bufferViews.forEach((v,i)=>{
  const old=slice(a.bin,a.g.bufferViews[i]),x=v.extensions?.EXT_meshopt_compression;let now
  if(x){now=Buffer.alloc(x.count*x.byteStride);const t=new Uint8Array(now.length);MeshoptDecoder.decodeGltfBuffer(t,x.count,x.byteStride,Uint8Array.from(b.bin.subarray(x.byteOffset,x.byteOffset+x.byteLength)),x.mode);now.set(t)}else now=slice(b.bin,v)
  if(x?.mode==='TRIANGLES'){
   const read=(u,k)=>x.byteStride===2?u.readUInt16LE(k*2):u.readUInt32LE(k*4)
   for(let k=0;k<x.count;k+=3){const p=[0,1,2].map(j=>read(old,k+j)),q=[0,1,2].map(j=>read(now,k+j));if(![0,1,2].some(r=>p.every((e,j)=>e===q[(j+r)%3])))throw Error(name+': triangle '+k/3+' has changed')}
  }else if(!same(now,old))throw Error(name+': view '+i+' has changed')
 })
 const strip=g=>JSON.stringify({...g,buffers:0,extensionsUsed:0,extensionsRequired:0,bufferViews:g.bufferViews.map(({buffer,byteOffset,extensions,...v})=>v)})
 if(strip(a.g)!==strip(b.g))throw Error(name+': the description has changed')
 return packed
}
// The whole GLB in the container, each view in columns.
function boxed(b){
 const {g,bin,from}=readGlb(b),plan=views(g),parts=[];let at=0
 const order=g.bufferViews.map((v,i)=>[from+(v.byteOffset||0),v.byteLength,plan[i]]).sort((x,y)=>x[0]-y[0])
 for(const [start,length,l] of order){
  if(!l||start<at)continue
  const s=b.subarray(start,start+length),x=planes(s,l.index?[[l.w],[l.w,l.w],[l.w,l.w,l.w]]:l.stride%l.w||l.stride>256?[]:[Array(l.stride/l.w).fill(l.w)])
  if(x.p.k==='raw')continue
  if(start>at)parts.push(raw(b.subarray(at,start)));parts.push(x);at=start+length
 }
 if(at<b.length)parts.push(raw(b.subarray(at)));return contain(parts,b.length)
}
// PNG pictures inside a model become lossless WebP (lossless-picture.cjs compares the pixels).
function pictures(b){
 const {g,bin}=readGlb(b),fresh=new Map(),done=new Set()
 if(g.buffers?.length!==1)return b
 for(const [i,image] of (g.images||[]).entries())if(image.mimeType==='image/png'&&image.bufferView!==undefined){
  const small=webp(slice(bin,g.bufferViews[image.bufferView]));if(!small)continue
  fresh.set(image.bufferView,small);done.add(i);image.mimeType='image/webp'
 }
 if(!done.size)return b
 for(const t of g.textures||[])if(done.has(t.source)){t.extensions={...t.extensions,EXT_texture_webp:{source:t.source}};delete t.source}
 for(const k of ['extensionsUsed','extensionsRequired'])g[k]=[...new Set([...(g[k]||[]),'EXT_texture_webp'])]
 const parts=[];let at=0
 g.bufferViews.forEach((v,i)=>{const d=fresh.get(i)||slice(bin,v);v.byteOffset=at;v.byteLength=d.length;const pad=Buffer.alloc((4-d.length%4)%4);parts.push(d,pad);at+=d.length+pad.length})
 g.buffers[0].byteLength=at
 let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const head=Buffer.alloc(20),mid=Buffer.alloc(8);b.copy(head,0,0,20)
 head.writeUInt32LE(28+json.length+at,8);head.writeUInt32LE(json.length,12);mid.writeUInt32LE(at,0);mid.writeUInt32LE(0x004e4942,4)
 return Buffer.concat([head,json,mid,...parts])
}
function model(b,name){
 b=pictures(b)
 const list=[];const ext=meshopt(b);if(ext)list.push(['meshopt',checkGlb(ext,b,name)])
 const box=boxed(b);if(!list.length||size(box)<size(ext)*.95)list.unshift(['container',checked(box,b,name)])
 return list[0]
}
const parish=[[2],[2,2],[2,2,2],[1],[1,1,1],[1,1,1,1],[2,2,2,2],Array(8).fill(1)]
const how={geo:ground,light,parish:b=>based(b,parish),rigs:b=>based(b,[[2],[4],[2,2],[4,4],[4,4,4,4]]),walks:numbers,landscape:numbers,data:numbers}

async function main(){
 await MeshoptEncoder.ready;await MeshoptDecoder.ready
 const wantedNames=process.argv.slice(2).filter(a=>a[0]!=='-'),all=process.argv.includes('--all')
 mkdirSync(OUT,{recursive:true})
 const file=OUT+'index.json',index=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{},list=sources()
 const save=()=>{const t=file+'.'+process.pid+'.tmp';writeFileSync(t,JSON.stringify(index,null,1)+'\n');renameSync(t,file)}
 for(const k of Object.keys(index))if(!list[k])delete index[k]
 let before=0,after=0
 for(const [name,src] of Object.entries(list)){
  const mark=stamp(src);if(wantedNames.length&&!wantedNames.includes(name.replace(KIT,'')))continue
  if(all||index[name]?.stamp!==mark){
   const original=src.read(),usual=size(original),[kind,packed]=name.startsWith(KIT)||name==='player'?model(original,name):['container',checked(how[name](original),original,name)]
   const small=gz(packed),worth=small.length<usual*.97&&small.length<usual-8000,entry={stamp:mark,usual,bytes:small.length,kind}
   if(worth){entry.file=name.replace(KIT,'')+'-'+createHash('sha256').update(small).digest('hex').slice(0,12)+'.gz';writeFileSync(OUT+entry.file,small)}
   index[name]=entry;save()
   console.log(name.padEnd(34),usual,'->',worth?small.length+' '+kind:'stays ('+small.length+')')
  }
  const e=index[name];before+=e.usual;after+=e.file?e.bytes:e.usual
 }
 save()
 const kept=new Set(Object.values(index).map(e=>e.file));for(const f of readdirSync(OUT))if(f.endsWith('.gz')&&!kept.has(f)&&Date.now()-statSync(OUT+f).mtimeMs>36e5)rmSync(OUT+f,{force:true})
 console.log('gzip bytes',before,'->',after,'saved',((before-after)/1e6).toFixed(2)+' MB')
}
export async function packedModel(bytes,name){
 await MeshoptEncoder.ready
 await MeshoptDecoder.ready
 return gz(model(bytes,name)[1])
}
import {pathToFileURL} from 'node:url'
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()

// Convert the local high-detail scene dump into standalone GLB layers.
// No user data, map logic, camera paths or scene source paths are serialized.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {Matrix4} from 'three'
import {createMaterials} from './materials.mjs'
import {documentFor} from './writer.mjs'

const [source,output='models',filter='']=process.argv.slice(2)
if(!source)throw Error('Pass the folder containing scene.json and geo.bin')
const raw=resolve(source),out=resolve(output,'city')
const scene=JSON.parse(readFileSync(join(raw,'scene.json'),'utf8'))
if(scene.version!==1||scene.source.hash!=='a871a0a963ce8615')throw Error('Review model and image provenance before exporting a new source')
const binary=readFileSync(join(raw,'geo.bin'))
if(binary.byteLength!==scene.binary)throw Error('Incomplete source')
const read=(offset,count,Type=Float32Array)=>new Type(binary.buffer,binary.byteOffset+offset,count)
function geometry(q){
 if(q.geometry){
  const a=q.geometry.attributes
  const pos=a.position.array
  return {pos,nor:a.normal?.array,uv:a.uv?.array,uv1:a.uv1?.array,col:a.color?.array,index:q.geometry.index?.array??Uint32Array.from({length:pos.length/3},(_,i)=>i)}
 }
 const g=scene.geos[q.geo]
 const v=(name,n)=>g[name]&&read(g[name][0],g[name][1]*n)
 return {pos:v('pos',3),nor:v('nor',3),col:v('col',3),uv:v('uv',2),uv1:v('uv1',2),index:read(g.index[0],g.index[1],g.index[2]===2?Uint16Array:Uint32Array)}
}
const publicModel=q=>!['courtyard','residence','library'].includes(q.owner)&&!/(Bosanska A|predsoblje|privatn[aio] |kućni prag|pogled iz vrta)/i.test(q.name)
function bucket(q){
 const owner=q.owner.split('/').at(-1),n=q.name||''
 if(q.near===false)return 'proxies/'+(owner==='three.core'?'details':owner)
 if(owner==='mosque-mesh'||owner==='mosque-wing'||owner==='portico'||owner==='prayer-hall'||/Islamski centar|Džamija/.test(n))return 'landmarks/islamski-centar'
 if(owner==='council'||/Gradska uprava/i.test(n))return 'landmarks/gradska-uprava'
 if(owner==='church'||owner==='church-parts'||owner==='church-light'||/Crkva sv/.test(n))return 'landmarks/crkva'
 if(/Omega Home/i.test(n))return 'landmarks/omega-home'
 if(/Omega/i.test(n)||owner==='omega-mall')return 'landmarks/omega'
 if(/Druga osnovna/.test(n)||owner==='second-school')return 'landmarks/druga-osnovna'
 if(/Prva osnovna|Prva ·|Prve osnovne|Prvu osnovnu/.test(n))return 'landmarks/prva-osnovna'
 if(/Kapelica/.test(n)||owner==='school-chapel')return 'landmarks/kapelica'
 if(/dvorana|dvorane|dvoranu/i.test(n))return 'landmarks/sportska-dvorana'
 if(/Bingo/i.test(n)||owner==='bingo-centre')return 'landmarks/bingo'
 if(/Hotel Konjuh/i.test(n)||owner==='konjuh-hotel')return 'landmarks/hotel-konjuh'
 if(owner.startsWith('konjuh')||/Konjuh/i.test(n))return 'landmarks/konjuh'
 if(owner==='station'||owner==='station-kit'||/Željeznička stanica/.test(n))return 'landmarks/stanica'
 if(owner.startsWith('monte'))return 'landmarks/monte'
 if(owner==='homes-dress')return q.count?'housing/parts':'housing/houses'
 if(owner==='app')return 'terrain/surface'
 if(owner==='three.core')return 'streets/details'
 if(['rail','bridges','sidewalks','lighting','roadkit','roadside-kit','signals','road-infill','boundaries','rivers'].includes(owner))return 'streets/'+owner
 return 'districts/'+owner
}
const groups=new Map()
function add(q){
 if(!publicModel(q))return
 const k=q.layer||bucket(q)
 if(!/^[a-z0-9/-]+$/.test(k))throw Error('Unexpected layer '+k)
 if(!groups.has(k))groups.set(k,[])
 groups.get(k).push(q)
}
if(!filter||filter==='live'){
 const {addLive}=await import('./live.mjs')
 await addLive(scene,resolve(raw,'../..'))
}
for(const t of scene.textures){
 const png=resolve('game/art/signs',t.id+'.png')
 if(existsSync(png))t.file=png
}
for(const m of scene.meshes)add(m)
for(const q of scene.sets)if(q.count)add(q)
for(const l of scene.lines)if(l.pos[1]>=2)add({...l,line:true})
const kit=new Map(scene.kit.map(x=>[x.name,x]))
for(const f of scene.fields){
 if(!publicModel(f))continue
 for(const p of kit.get(f.name).levels[0]){
  add({...p,name:f.name,owner:f.owner,count:f.count,matrices:f.rows,local:new Matrix4().fromArray(p.m),layer:'streets/placed-props'})
 }
}
const getMaterial=createMaterials(scene,raw)
const limit=90*1024*1024
async function exportPart(layer,rows,suffix=''){
 const key=layer+suffix
 const writer=documentFor(key,getMaterial,read)
 for(const q of rows){
  const title=(q.name||layer.split('/').at(-1)).replace(/[^\p{L}0-9 ·,()._-]/gu,' ').slice(0,122)
  await writer.add(q,geometry,title)
 }
 const glb=writer.finish()
 if(glb.length>limit){
  if(rows.length<2)throw Error('Large indivisible mesh '+key)
  const mid=rows.length>>1
  await exportPart(layer,rows.slice(0,mid),suffix+'-a')
  await exportPart(layer,rows.slice(mid),suffix+'-b')
  return
 }
 mkdirSync(join(out,layer.split('/')[0]),{recursive:true})
 writeFileSync(join(out,key+'.glb'),glb)
 console.log(key,rows.length,glb.length)
}
for(const [layer,rows] of [...groups].sort()){
 if(filter==='live'&&!rows.some(q=>q.geometry))continue
 if(filter&&filter!=='live'&&!layer.includes(filter))continue
 const chunks=[[]]
 let size=0
 for(const r of rows){
  const cost=(r.count||0)*52+(r.line?r.pos[1]*12:r.geometry?r.geometry.attributes.position.count*48:scene.geos[r.geo].pos[1]*48)
  if(size&&size+cost>48*1024*1024){chunks.push([]);size=0}
  chunks.at(-1).push(r);size+=cost
 }
 for(const [i,chunk] of chunks.entries())await exportPart(layer,chunk,chunks.length>1?'-'+String(i+1).padStart(2,'0'):'')
}

// Checks the raw dump of engine/cook/bake.mjs and prints its contents as tables.
//   node engine/test-dump.mjs [folder] [--against=folder] [--top=30] [--json=file]
// --against compares two bakes piece by piece. Exit code 1 when a check fails.
import {openSync,readSync,fstatSync,readFileSync,existsSync,statSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import sharp from 'sharp'
import where from './cook/where.cjs'
const flag=(k,d='')=>process.argv.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)??d
const folder=process.argv.slice(2).find(v=>!v.startsWith('--'))||where.raw
const top=+flag('top','30')
const faults=[],fault=t=>{faults.push(t)}
const sha=b=>createHash('sha256').update(b).digest('hex').slice(0,16)

function load(dir,quiet=false){
 const text=readFileSync(join(dir,'scene.json'),'utf8'),s=JSON.parse(text)
 const fd=openSync(join(dir,'geo.bin'),'r'),size=fstatSync(fd).size
 const bad=quiet?()=>{}:fault
 if(s.version!==1)bad('version is '+s.version)
 if(s.binary!==size)bad(`geo.bin has ${size} bytes, scene.json says ${s.binary}`)
 const read=(at,count,Type,what)=>{
  const bytes=count*Type.BYTES_PER_ELEMENT
  if(!Number.isInteger(at)||!Number.isInteger(count)||at%4||count<0||at<0||at+bytes>size){bad(`${what}: ${count} values at ${at} are outside geo.bin or not aligned`);return new Type(0)}
  const b=new Uint8Array(bytes);let n=0
  while(n<bytes){const k=readSync(fd,b,n,bytes-n,at+n);if(!k)break;n+=k}
  return new Type(b.buffer)
 }
 return {s,read,size,text}
}
const {s,read,size,text}=load(folder)
const finite=(a,what)=>{for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i])){fault(what+' holds a value that is not a number at '+i);return false}return true}

// ---- geometry -------------------------------------------------------------------
const geo=[],SIZE={pos:3,nor:3,uv:2,uv1:2,col:3}
let loose=0,badNormals=0,wideColor=0
s.geos.forEach((g,id)=>{
 const what='geo '+id
 if(!g.pos||!g.index){fault(what+' has no positions or no index');geo.push({n:0,tris:0,seal:'',P:new Float32Array(0),I:new Uint16Array(0)});return}
 const seal=[],n=g.pos[1];let P
 for(const [k,c] of Object.entries(SIZE)){
  if(g[k]===undefined){fault(`${what}: ${k} is missing, null expected`);continue}
  if(!g[k])continue
  if(g[k][1]!==n)fault(`${what}: ${k} has ${g[k][1]} vertices, not ${n}`)
  const a=read(g[k][0],n*c,Float32Array,what+' '+k);finite(a,what+' '+k);seal.push(sha(new Uint8Array(a.buffer)))
  if(k==='pos')P=a
  if(k==='nor')for(let i=0;i<a.length;i+=3){const l=Math.hypot(a[i],a[i+1],a[i+2]);if(l<.5||l>1.5){badNormals++;break}}
  if(k==='col')for(const v of a)if(v<0||v>4){wideColor++;break}
 }
 const [at,count,bytes]=g.index
 if(count%3||!count)fault(what+' index count '+count)
 if(bytes!==2&&bytes!==4)fault(what+' index size '+bytes)
 const I=read(at,count,bytes===2?Uint16Array:Uint32Array,what+' index')
 let max=0;for(const v of I)if(v>max)max=v
 if(max>=n)fault(`${what}: index ${max} of ${n} vertices`)
 if(max+1<n)loose++
 geo.push({n,tris:count/3,P,I,seal:seal.join()+sha(new Uint8Array(I.buffer))})
})
// Area and box of a range of a geometry under a matrix.
function measure(g,m,from=0,count=g.I.length,box){
 let area=0;const {P,I}=g,x=[0,0,0],y=[0,0,0],z=[0,0,0]
 for(let i=from;i<from+count;i+=3){
  for(let k=0;k<3;k++){
   const v=I[i+k]*3,a=P[v],b=P[v+1],c=P[v+2]
   x[k]=m[0]*a+m[4]*b+m[8]*c+m[12];y[k]=m[1]*a+m[5]*b+m[9]*c+m[13];z[k]=m[2]*a+m[6]*b+m[10]*c+m[14]
   if(x[k]<box[0])box[0]=x[k];if(x[k]>box[3])box[3]=x[k]
   if(y[k]<box[1])box[1]=y[k];if(y[k]>box[4])box[4]=y[k]
   if(z[k]<box[2])box[2]=z[k];if(z[k]>box[5])box[5]=z[k]
  }
  const ax=x[1]-x[0],ay=y[1]-y[0],az=z[1]-z[0],bx=x[2]-x[0],by=y[2]-y[0],bz=z[2]-z[0]
  area+=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2
 }
 return area
}
const newBox=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]

// ---- materials and textures ----------------------------------------------------------
const MAPS=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap','lightMap','clearcoatNormalMap']
const keys=new Set()
s.materials.forEach((m,i)=>{
 if(!m.key||!m.family)fault('material '+i+' has no key or family')
 if(keys.has(m.key))fault('material key twice: '+m.key);keys.add(m.key)
 for(const k of MAPS)if(m[k]!=null&&!s.textures[m[k]])fault(`material ${m.key}: ${k} names texture ${m[k]}`)
 if(!m.color?.every(Number.isFinite))fault('material '+m.key+' colour')
 if(!Array.isArray(m.hooks))fault('material '+m.key+' has no hooks list')
})
const usedTextures=new Set(s.materials.flatMap(m=>MAPS.map(k=>m[k])).filter(v=>v!=null))
let textureBytes=0;const textureFiles=new Set(),kinds={}
const header=b=>{
 if(b[0]===0x89)return [b.readUInt32BE(16),b.readUInt32BE(20)]
 if(b[0]===0xff)for(let i=2;i<b.length-9;){if(b[i]!==0xff){i++;continue}const t=b[i+1];if(t>=0xc0&&t<=0xcf&&t!==0xc4&&t!==0xc8&&t!==0xcc)return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+b.readUInt16BE(i+2)}
 return null
}
s.textures.forEach((t,i)=>{
 if(t.id!==i)fault('texture '+i+' has id '+t.id)
 const file=join(folder,t.file||'?')
 kinds[t.kind]=(kinds[t.kind]||0)+1
 if(!existsSync(file)){fault('texture file missing: '+t.name+' '+t.file);return}
 if(textureFiles.has(t.file))return
 textureFiles.add(t.file);textureBytes+=statSync(file).size
 const b=readFileSync(file),wh=header(b)
 if(sha(b)!==/([0-9a-f]{16})[0-9a-f]*\.\w+$/.exec(t.file)?.[1])fault('texture content does not match its name: '+t.file)
 if(wh&&(wh[0]!==t.w||wh[1]!==t.h))fault(`texture ${t.name}: file is ${wh.join('x')}, record says ${t.w}x${t.h}`)
})

// A canvas that lost its content is transparent all over. One plain colour is a flag.
const empty=[];let plainColour=0
for(const t of s.textures)if(t.kind==='canvas'&&t.w*t.h>64&&t.file&&existsSync(join(folder,t.file))){
 const {channels}=await sharp(join(folder,t.file)).stats()
 if(channels.every(c=>c.min===c.max)){if(channels[3]?.max===0)empty.push(t.id+' '+t.name);else plainColour++}
}
if(empty.length)fault(empty.length+' painted textures are empty: '+empty.slice(0,8).join(', '))

// ---- pieces -----------------------------------------------------------------------------
const owners=new Map(),families=new Map(),paths=new Set(),world=newBox(),pieces=[]
const row=(map,k)=>map.get(k)||map.set(k,{meshes:0,sets:0,copies:0,own:0,drawn:0,area:0,far:0}).get(k)
let far=0,mirrored=0,outside=0
function piece(q,kind,count){
 const g=geo[q.geo],what=kind+' '+q.owner+' '+q.name+' '+q.path
 if(!g){fault(what+': geo '+q.geo);return null}
 if((q.mat===undefined)===(q.groups===undefined))fault(what+' needs either mat or groups')
 const parts=q.groups||[[0,g.I.length,q.mat]];let covered=0
 for(const [a,n,m] of parts){covered+=n;if(!s.materials[m])fault(what+': material '+m);if(a<0||a+n>g.I.length||n%3)fault(what+': group '+[a,n])}
 if(covered!==g.I.length)fault(`${what}: groups cover ${covered} of ${g.I.length}`)
 if(kind!=='kit'){if(paths.has(kind+q.path))fault('path twice: '+what);paths.add(kind+q.path)}
 return {g,parts,what}
}
function add(q,kind,matrices){
 const p=piece(q,kind,matrices.length/16);if(!p)return
 const {g,parts,what}=p,n=matrices.length/16,isFar=q.near===false
 finite(matrices,what)
 const box=newBox()
 for(const [from,count,mat] of parts){
  let area=0
  for(let i=0;i<n;i++){
   const m=matrices.subarray(i*16,i*16+16),det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5])
   if(Math.abs(det)<1e-12)fault(what+' instance '+i+' has no size')
   if(det<0)mirrored++
   area+=measure(g,m,from,count,box)
  }
  for(const [map,k] of [[owners,q.owner],[families,s.materials[mat]?.family]]){
   const r=row(map,k);if(from===parts[0][0]||map===families){r[kind==='set'?'sets':'meshes']++;r.copies+=n}
   if(isFar)r.far+=count/3*n;else{r.own+=count/3;r.drawn+=count/3*n;r.area+=area}
  }
 }
 if(isFar)far++
 for(let k=0;k<3;k++){world[k]=Math.min(world[k],box[k]);world[k+3]=Math.max(world[k+3],box[k+3])}
 // The outer ground reaches 14.4 km, the hills around the valley 966 m.
 if(box[0]<-14500||box[3]>14500||box[2]<-14500||box[5]>14500||box[1]<-150||box[4]>1100){outside++;fault(what+' lies outside the town: '+box.map(v=>v.toFixed(0)).join(' '))}
 pieces.push([kind,q.owner,q.path,g.seal,parts.map(([a,c,m])=>[a,c,s.materials[m]?.key]).join(),isFar?'far':''].join('|')+'|'+sha(new Uint8Array(matrices.buffer,matrices.byteOffset,matrices.byteLength)))
}
for(const q of s.meshes)add(q,'mesh',Float32Array.from(q.m))
for(const q of s.sets){
 const m=read(q.matrices,q.count*16,Float32Array,'set '+q.path)
 if(q.colors!==null)finite(read(q.colors,q.count*3,Float32Array,'set colours '+q.path),'set colours '+q.path)
 add(q,'set',m)
}
const models=new Map(s.kit.map(k=>[k.name,k]))
for(const k of s.kit){
 if(!k.levels.length)fault('kit '+k.name+' has no level')
 for(const l of k.levels)for(const p of l)piece({...p,owner:'kit',name:k.name,path:''},'kit')
}
for(const f of s.fields){
 const rows=read(f.rows,f.count*16,Float32Array,'field '+f.name);finite(rows,'field '+f.name)
 const k=models.get(f.name)
 if(!k){fault('field of unknown kit model '+f.name);continue}
 for(const p of k.levels[0]){
  const g=geo[p.geo],M=new Float32Array(16)
  let area=0
  for(let i=0;i<f.count;i++){
   const a=rows.subarray(i*16,i*16+16),b=p.m
   for(let c=0;c<4;c++)for(let r=0;r<4;r++)M[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]
   area+=measure(g,M,0,g.I.length,world)
  }
  const parts=p.groups||[[0,g.I.length,p.mat]],o=row(owners,'kit field');o.own+=g.tris;o.drawn+=g.tris*f.count;o.area+=area
  for(const [,c,m] of parts){const r=row(families,s.materials[m].family);r.own+=c/3;r.drawn+=c/3*f.count;r.area+=area*c/g.I.length}
 }
 const o=row(owners,'kit field');o.sets++;o.copies+=f.count
 pieces.push('field|'+f.name+'|'+f.owner+'|'+sha(new Uint8Array(rows.buffer)))
}
for(const l of s.lines||[])finite(read(l.pos[0],l.pos[1]*3,Float32Array,'line '+l.path),'line '+l.path)
let treeCount=0;const treeModels=new Map(),width=s.treeRow?.length||9
for(const t of s.trees){const a=read(t.rows,t.count*width,Float32Array,'trees '+t.model);finite(a,'trees '+t.model);treeCount+=t.count;treeModels.set(t.model,(treeModels.get(t.model)||0)+t.count);pieces.push('tree|'+t.model+'|'+t.src+'|'+sha(new Uint8Array(a.buffer)))}

// ---- plain data and private things ----------------------------------------------------------
for(const k of ['blocks','circles','openSites','places','lamps','fixtures','cars','benches'])if(!Array.isArray(s.logic[k])||!s.logic[k].length)fault('logic.'+k+' is empty')
for(const word of ['Kućni prag','Pogled iz vrta','Predsoblje','Radionica'])if(text.includes(word))fault('private place in the dump: '+word)
const livePaths=new Set(s.live);for(const q of [...s.meshes,...s.sets])if(livePaths.has(q.path))fault('live and exported: '+q.path)
if(s.live.length!==s.liveWhy.length)fault('live list without reasons')
if(badNormals)fault(badNormals+' geometries have normals that are not of unit length')

// ---- tables ---------------------------------------------------------------------------------------
const num=v=>v>=1e6?(v/1e6).toFixed(2)+' M':v>=1e4?(v/1e3).toFixed(0)+' k':String(Math.round(v))
function table(title,head,rows){
 console.log('\n'+title)
 const w=head.map((h,i)=>Math.max(h.length,...rows.map(r=>String(r[i]).length)))
 const line=r=>r.map((v,i)=>i?String(v).padStart(w[i]):String(v).padEnd(w[i])).join('  ')
 console.log(line(head));console.log(w.map(n=>'-'.repeat(n)).join('  '));for(const r of rows)console.log(line(r))
}
const list=map=>[...map].sort((a,b)=>b[1].drawn-a[1].drawn)
const total=[...owners.values()].reduce((t,r)=>{for(const k in t)t[k]+=r[k];return t},{meshes:0,sets:0,copies:0,own:0,drawn:0,area:0,far:0})
const show=(map,n)=>{
 const all=list(map),rows=all.slice(0,n).map(([k,r])=>[k,r.meshes,r.sets,num(r.copies),num(r.own),num(r.drawn),num(r.area),num(r.far)])
 const rest=all.slice(n);if(rest.length){const t=rest.reduce((t,[,r])=>{for(const k in t)t[k]+=r[k];return t},{meshes:0,sets:0,copies:0,own:0,drawn:0,area:0,far:0});rows.push(['('+rest.length+' more)',t.meshes,t.sets,num(t.copies),num(t.own),num(t.drawn),num(t.area),num(t.far)])}
 return rows
}
const head=['','meshes','sets','copies','own tris','drawn tris','area m2','far tris']
console.log('Dump '+folder+'\nsource '+JSON.stringify(s.source))
console.log(`${(size/1048576).toFixed(1)} MB geometry, ${(text.length/1048576).toFixed(1)} MB scene.json, ${textureFiles.size} texture files ${(textureBytes/1048576).toFixed(1)} MB (${Object.entries(kinds).map(a=>a.join(' ')).join(', ')})`)
console.log(`${s.geos.length} geometries, ${s.materials.length} materials in ${families.size} families, ${s.textures.length} textures, ${s.meshes.length} meshes, ${s.sets.length} sets, ${s.fields.length} fields, ${s.kit.length} kit models, ${(s.lines||[]).length} line objects`)
console.log(`${num(total.own)} own triangles, ${num(total.drawn)} drawn at full detail, ${far} far proxies (${num(total.far)} triangles), ${mirrored} mirrored copies`)
console.log('box x '+world[0].toFixed(1)+' to '+world[3].toFixed(1)+', y '+world[1].toFixed(1)+' to '+world[4].toFixed(1)+', z '+world[2].toFixed(1)+' to '+world[5].toFixed(1))
table('By owner module',head,show(owners,top))
table('By material family',head,show(families,top))
table('Trees: '+treeCount,['model','placements'],[...treeModels].sort((a,b)=>b[1]-a[1]).slice(0,top).map(([k,n])=>[k,n]))
const why=new Map();for(const [,o,,w] of s.liveWhy){const k=w+'|'+o;why.set(k,(why.get(k)||0)+1)}
table('Live objects: '+s.live.length,['reason','module','objects'],[...why].sort((a,b)=>b[1]-a[1]).slice(0,top*2).map(([k,n])=>[...k.split('|'),n]))
const left=new Map();for(const [,o,,w] of s.skipped){const k=w+'|'+o;left.set(k,(left.get(k)||0)+1)}
table('Left out: '+s.skipped.length,['reason','module','objects'],[...left].sort((a,b)=>b[1]-a[1]).slice(0,top).map(([k,n])=>[...k.split('|'),n]))
console.log('\nPlain data: '+Object.entries(s.logic).map(([k,v])=>k+' '+(v?.length??(v?Object.keys(v).length:0))).join(', '))
console.log(`Notes: ${loose} geometries with unused vertices, ${wideColor} with colours above 4, ${s.textures.length-usedTextures.size} textures without a material, ${plainColour} painted textures of one colour`)

// ---- two bakes ---------------------------------------------------------------------------------------
const seal=sha([...pieces].sort().join('\n')+sha(JSON.stringify(s.logic))+s.live.join())
console.log('\nContent seal '+seal)
const result={seal,bytes:size,total,far,trees:treeCount,live:s.live.length,skipped:s.skipped.length,geos:s.geos.length,materials:s.materials.length,textures:s.textures.length,owners:Object.fromEntries(owners),families:Object.fromEntries(families),box:world}
const other=flag('against')
if(other){
 const b=load(other,true),o=b.s,diff=[]
 for(const k of ['geos','materials','textures','meshes','sets','fields','kit','trees','live','skipped','lines'])if(o[k].length!==s[k].length)diff.push(`${k}: ${s[k].length} and ${o[k].length}`)
 if(b.size!==size)diff.push(`geo.bin: ${size} and ${b.size} bytes`)
 const mats=new Set(o.materials.map(m=>m.key));const lost=s.materials.filter(m=>!mats.has(m.key));if(lost.length)diff.push(lost.length+' materials differ, first '+lost.slice(0,5).map(m=>m.key).join(', '))
 const named=q=>q.owner+' '+q.name+' '+q.path,theirs=new Map([...o.meshes,...o.sets].map(q=>[named(q),q]));let missing=0,first=[]
 for(const q of [...s.meshes,...s.sets]){const p=theirs.get(named(q));if(!p||p.count!==q.count||(p.m&&p.m.some((v,i)=>v!==q.m[i]))){missing++;if(first.length<8)first.push(named(q)+(p?` (${q.count} and ${p.count})`:' (missing)'))}}
 if(missing)diff.push(missing+' pieces differ, first: '+first.join(' ; '))
 if(JSON.stringify(o.logic)!==JSON.stringify(s.logic))diff.push('plain data differs: '+Object.keys(s.logic).filter(k=>JSON.stringify(o.logic[k])!==JSON.stringify(s.logic[k])).join(', '))
 const ha=createHash('sha256'),hb=createHash('sha256');if(b.size===size)for(let at=0;at<size;at+=1<<24){const n=Math.min(1<<24,size-at)&~3;ha.update(new Uint8Array(read(at,n/4,Uint32Array,'').buffer));hb.update(new Uint8Array(b.read(at,n/4,Uint32Array,'').buffer))}
 const equal=b.size===size&&ha.digest('hex')===hb.digest('hex')
 console.log(`\nAgainst ${other}: `+(diff.length?'DIFFERENT\n  '+diff.join('\n  '):'same totals and pieces')+', geo.bin '+(equal?'identical':'not identical'))
 if(diff.length)fault('the two bakes differ')
}
if(flag('json'))writeFileSync(flag('json'),JSON.stringify(result,null,1))
if(faults.length){
 const kindsOf=new Map();for(const f of faults){const k=f.replace(/\d+/g,'#').slice(0,70);kindsOf.set(k,[...(kindsOf.get(k)||[]),f])}
 console.log('\nFAILED: '+faults.length+' faults');for(const [,v] of [...kindsOf].slice(0,40))console.log('  '+v.length+' x '+v[0])
 process.exit(1)
}
console.log('\nPASSED')

// Checks the cooked town against the raw dump (acceptance list of ENGINE.md).
//   node engine/test-tiles.mjs                  ../Assets/Cooked/raw against ../Assets/Cooked/city
//   node engine/test-tiles.mjs --twice          also cooks a second time and compares all hashes
//   node engine/test-tiles.mjs --synth          small invented town in .venv/tiles/synth, cooked twice
//   node engine/test-tiles.mjs --synth --base   the same plus the 1.1 M triangles of ../Assets/mesh.bin
// Reads the dump on its own, nothing here is shared with tiles.rs except the format.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {decodeTile,octDecode,rowMatrix,tintDecode,tintEncode} from './format.js'
import where from './cook/where.cjs'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const has=k=>process.argv.includes('--'+k),take=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d
const synth=has('synth'),raw=take('raw',synth?'.venv/tiles/synth/raw':where.raw),out=take('out',synth?'.venv/tiles/synth/city':where.city),rules=take('materials',synth?'':where.rulesOf(out))
const cook=to=>{const r=spawnSync(process.execPath,['engine/cook/pack-tiles.mjs','--raw='+raw,'--out='+to,'--materials='+rules],{stdio:'inherit'});assert.equal(r.status,0,'cook failed')}
if(synth){invent(raw,has('base'));cook(out)}
const city=JSON.parse(readFileSync(out+'/city.json','utf8'))
if(synth||has('twice')){
 const other=out+'-second';cook(other);const b=JSON.parse(readFileSync(other+'/city.json','utf8'))
 assert.equal(city.hash,b.hash,'two cooks differ');assert.deepEqual(city,b);rmSync(other,{recursive:true,force:true});console.log('two cooks: identical, hash',city.hash)
}
const scene=JSON.parse(readFileSync(raw+'/scene.json','utf8')),bin=readFileSync(raw+'/geo.bin'),bytes=bin.byteOffset||bin.length!==bin.buffer.byteLength?bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length):bin.buffer
const map=rules&&existsSync(rules)?JSON.parse(readFileSync(rules,'utf8')):{}
const family=scene.materials.map(m=>m.family),idOf=scene.materials.map((_,k)=>map[k]?.id??k),known=new Set(idOf),byId=new Map();idOf.forEach((id,k)=>{if(!byId.has(id))byId.set(id,new Set());byId.get(id).add(family[k])})

// ---- area of the dump by family ----
const mul=(a,b)=>{const o=new Float64Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
const gone=m=>[0,4,8].every(c=>Math.hypot(m[c],m[c+1],m[c+2])<1e-6)||m[13]<-4000||[...m].some(v=>!Number.isFinite(v))
const cache=new Map()
const geometry=g=>{let r=cache.get(g);if(!r){const q=scene.geos[g],[o,n]=q.pos;r={p:new Float32Array(bytes,o,n*3),n,i:q.index?new({1:Uint8Array,2:Uint16Array,4:Uint32Array}[q.index[2]])(bytes,q.index[0],q.index[1]):null};r.c=r.i?r.i.length:n;cache.set(g,r)}return r}
const pieces=j=>j.groups?.length?j.groups.map(([s,c,m])=>[s,Math.min(c,geometry(j.geo).c),m]):[[0,geometry(j.geo).c,j.mat]]
// skyward: the part of the last size() whose front faces up. A mirrored matrix turns the front.
let skyward=0
// onGrid: how much the same triangles gain or lose when their corners go to the lattice of
// the tiles. Seams of a tin roof are 8 mm wide, the lattice has 3.9 mm: that alone is 2 percent.
let onGrid=0
const det=m=>m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5])
function size(p,i,n,s,c,m,world){
 let sum=0;skyward=onGrid=0;const g=new Float64Array(9);const side=Math.sign(det(m));const e=Math.min(s+c,i?i.length:n);const w=new Float64Array(9)
 for(let k=s;k+3<=e;k+=3){
  let ok=true;for(let q=0;q<3;q++){const v=i?i[k+q]:k+q;if(v>=n){ok=false;break}const x=p[v*3],y=p[v*3+1],z=p[v*3+2];for(let r=0;r<3;r++)w[q*3+r]=m[r]*x+m[4+r]*y+m[8+r]*z}
  if(!ok)continue
  const ax=w[3]-w[0],ay=w[4]-w[1],az=w[5]-w[2],bx=w[6]-w[0],by=w[7]-w[1],bz=w[8]-w[2],a=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2;if(a===a){sum+=a;if((az*bx-ax*bz)*side>1.44*a)skyward+=a
   if(world){for(let q=0;q<9;q++){const t=q%3===1?1024:256;g[q]=Math.round((w[q]+m[12+q%3])*t)/t}const a1=g[3]-g[0],a2=g[4]-g[1],a3=g[5]-g[2],b1=g[6]-g[0],b2=g[7]-g[1],b3=g[8]-g[2];onGrid+=Math.hypot(a2*b3-a3*b2,a3*b1-a1*b3,a1*b2-a2*b1)/2-a}}
 }
 return sum
}
const want={},lit={},snap={},add=(m,a)=>{want[family[m]]=(want[family[m]]||0)+a};let copies=0
const read=(at,k)=>new Float32Array(bytes,at+k*64,16)
for(const j of scene.meshes){if(j.near===false||gone(j.m))continue;for(const [s,c,m] of pieces(j)){const g=geometry(j.geo);add(m,size(g.p,g.i,g.n,s,c,j.m,true));snap[family[m]]=(snap[family[m]]||0)+onGrid;lit[family[m]]=(lit[family[m]]||0)+skyward}}
const rigid=m=>{const l=[0,4,8].map(c=>Math.hypot(m[c],m[c+1],m[c+2]));return Math.abs(l[0]-l[1])<1e-4*l[0]&&Math.abs(l[0]-l[2])<1e-4*l[0]?l[0]:0}
for(const j of scene.sets)if(j.near!==false)for(const [s,c,m] of pieces(j)){
 const g=geometry(j.geo);let unit
 for(let k=0;k<j.count;k++){const t=read(j.matrices,k);if(gone(t))continue;copies++;const l=rigid(t);add(m,l?(unit??=size(g.p,g.i,g.n,s,c,[1,0,0,0,0,1,0,0,0,0,1,0]))*l*l:size(g.p,g.i,g.n,s,c,t))}
}
for(const f of scene.fields||[]){
 const model=scene.kit.find(k=>k.name===f.name);if(!model)continue
 for(const part of model.levels[0])for(const [s,c,m] of pieces(part)){const g=geometry(part.geo)
  for(let k=0;k<f.count;k++){
   let t;if((f.stride||16)===16)t=read(f.rows,k);else{const r=new Float32Array(bytes,f.rows+k*f.stride*4,f.stride),q=r[4]??1,a=Math.cos(r[3])*q,b=Math.sin(r[3])*q;t=[a,0,-b,0,0,q,0,0,b,0,a,0,r[0],r[1],r[2],1]}
   if(gone(t))continue;copies++;add(m,size(g.p,g.i,g.n,s,c,mul(t,part.m)))}}
}

// ---- every file ----
const got={},tops={},put=(id,a)=>{got[id]=(got[id]||0)+a},open=f=>{const b=gunzipSync(readFileSync(out+'/'+f));return decodeTile(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}
const heights=[] // near-horizontal triangles of the middle of town, for the order of layers
const spot=[-128,-768,128,-448]
const table={};let draws=[]
const measure=(d,frame,each)=>{const u=new Uint16Array(d.vertex),x=d.wide?new Uint32Array(d.index):new Uint16Array(d.index);
 for(let k=0;k<x.length;k+=3){const v=[0,1,2].map(q=>{const o=x[k+q]*12;return [frame.base[0]+u[o]*frame.step,frame.base[1]+u[o+1]*(frame.stepY||frame.step),frame.base[2]+u[o+2]*frame.step]});each(v,u[x[k]*12+3],k,x)}}
const cross=v=>{const a=[0,1,2].map(i=>v[1][i]-v[0][i]),b=[0,1,2].map(i=>v[2][i]-v[0][i]);return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
const pd=open(city.protos.file),protos=pd.head.protos,protoArea=[]
assert.equal(protos.length,city.protos.list.length)
for(const p of protos){
 const areas={};const l=p.levels[0];const u=new Uint16Array(pd.vertex),x=pd.wide?new Uint32Array(pd.index):new Uint16Array(pd.index)
 for(const q of p.levels){for(const r of q.parts){assert(r.i0>=q.i0&&r.i0+r.ni<=q.i0+q.ni);for(let k=r.i0;k<r.i0+r.ni;k++)assert(x[k]>=r.v0&&x[k]<r.v0+r.nv);assert(known.has(u[x[r.i0]*12+3]))}}
 assert.equal(p.levels.length-1,p.near.length,p.name+': one distance per coarser level')
 const list=[];for(let k=l.i0;k<l.i0+l.ni;k+=3){const v=[0,1,2].map(q=>{const o=x[k+q]*12;return [0,1,2].map(c=>l.base[c]+u[o+c]*l.step)});list.push([u[x[k]*12+3],v])}
 protoArea.push(list)
}
let rows=0,shade=[0,0,0]
const near=new Set(city.tiles.filter(t=>t.level<2).map(t=>Math.floor(t.i/4)+','+Math.floor(t.j/4)))
for(const t of city.tiles){
 const file=readFileSync(out+'/'+t.file);assert.equal(file.length,t.bytes,t.file);const d=open(t.file),h=d.head,n=h.verts
 assert.equal(h.level,t.level);assert.equal(h.i,t.i);assert.equal(h.j,t.j);assert.equal(h.tris,t.tris);assert.equal(n,t.verts)
 const T=t.level===2?512:128,s=table[t.level]??={tiles:0,bytes:0,raw:0,tris:0,verts:0,parts:0,most:0};s.tiles++;s.bytes+=t.bytes;s.raw+=t.raw;s.tris+=t.tris;s.verts+=n;s.parts+=h.parts.length;s.most=Math.max(s.most,h.parts.length)
 const u=new Uint16Array(d.vertex),c=new Uint8Array(d.vertex),q16=new Int16Array(d.vertex),uv=new Float32Array(d.vertex),x=d.wide?new Uint32Array(d.index):new Uint16Array(d.index)
 let at=0,va=0,order=-1
 for(const p of h.parts){
  assert.equal(p.i0,at);at+=p.ni;assert.equal(p.v0,va);va+=p.nv;const key=p.cls*256+p.cell;assert(key>=order,t.file+': parts out of order');order=key;assert(p.cls>=0&&p.cls<5&&p.cell<16)
  for(let k=p.i0;k<p.i0+p.ni;k++)if(x[k]<p.v0||x[k]>=p.v0+p.nv)assert.fail(t.file+': index outside its part')
  const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let v=p.v0;v<p.v0+p.nv;v++)for(let a=0;a<3;a++){const w=h.base[a]+u[v*12+a]*(a===1&&h.stepY||h.step);if(w<b[a])b[a]=w;if(w>b[a+3])b[a+3]=w}
  for(let a=0;a<6;a++){const wide=a<3?b[a]-p.box[a]:p.box[a]-b[a];assert(t.level===2?wide>-1e-6&&wide<.1001:Math.abs(wide)<1e-6,t.file+': part box');assert(a<3?b[a]>=t.box[a]-.002:b[a]<=t.box[a]+.002,t.file+': tile box')}
  // Empty country comes in blocks of 4 x 4 level 2 tiles, listed under one of them.
  const wide=t.level===2&&!near.has(t.i+','+t.j)?4:1,i=Math.floor(t.i/wide)*wide,j=Math.floor(t.j/wide)*wide
  assert(b[0]>=i*T-T/2-.01&&b[3]<=(i+wide)*T+T/2+.01&&b[2]>=j*T-T/2-.01&&b[5]<=(j+wide)*T+T/2+.01,t.file+': hangs over too far')
 }
 assert.equal(at,x.length);assert.equal(va,n)
 for(let v=0;v<n;v++){if(!known.has(u[v*12+3]))assert.fail(t.file+': unknown material '+u[v*12+3]);if(!(Number.isFinite(uv[v*6+3])&&Number.isFinite(uv[v*6+4])))assert.fail(t.file+': uv')}
 if(t.level)continue
 for(let v=0;v<n;v++)if(octDecode(q16[v*12+4],q16[v*12+5])[1]>.9){shade[0]++;shade[1]+=c[v*24+23];if(c[v*24+23]<20)shade[2]++}
 const centre=t.box[3]>spot[0]&&t.box[0]<spot[2]&&t.box[5]>spot[1]&&t.box[2]<spot[3]
 measure(d,h,(v,id)=>{const a=cross(v),l=Math.hypot(...a);put(id,l/2);if(a[1]>.7*l)tops[id]=(tops[id]||0)+l/2;if(centre&&Math.abs(a[1])>.9*Math.hypot(...a)&&Math.abs(a[1])>.02)heights.push([id,v])})
 const m=new Float64Array(16);let kinds=0
 for(const set of h.sets){
  assert(protos[set.proto]);kinds+=protos[set.proto].levels[0].parts.length;rows+=set.count
  for(let k=0;k<set.count;k++){const tone=rowMatrix(d.rows,set,k,m);assert.equal(tone.length,4)
   assert(m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5])>0,'mirrored row')
   const l=rigid(m);if(l){const a=protos[set.proto].areas??=(()=>{const o={};for(const [id,v] of protoArea[set.proto])o[id]=(o[id]||0)+Math.hypot(...cross(v))/2;return o})();for(const id in a)put(+id,a[id]*l*l)}
   else for(const [id,v] of protoArea[set.proto])put(id,Math.hypot(...cross(v.map(p=>[0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]))))/2)}
 }
 draws.push([kinds+h.parts.length,t.file])
}
assert.equal(rows,city.stats.rows)

// ---- area, family by family ----
// Several families can share one table id. They are then compared as one group.
const group=new Map();const find=f=>{while(group.has(f)&&group.get(f)!==f)f=group.get(f);return f}
for(const set of byId.values()){const [a,...rest]=[...set];for(const b of rest)if(find(a)!==find(b))group.set(find(b),find(a))}
const A={};const row=f=>A[find(f)]??={want:0,got:0,out:0,grid:0}
for(const f in want)row(f).want+=want[f];for(const f in snap)row(f).grid+=snap[f];for(const id in got)row([...byId.get(+id)][0]).got+=got[id]
for(const [f,v] of Object.entries(city.stats.families))row(f).out+=v.collapsed+v.duplicate+v.far
let total=[0,0,0],worst=[];for(const [f,v] of Object.entries(A)){total[0]+=v.want;total[1]+=v.got;total[2]+=v.out;const e=Math.abs(v.want+v.grid-v.got-v.out);if(v.want>1)worst.push([e/v.want,e,f,v])}
worst.sort((a,b)=>b[0]-a[0])
console.log(`area: dump ${total[0].toFixed(0)} m2, tiles ${total[1].toFixed(0)} m2, left out on purpose ${total[2].toFixed(0)} m2 (doubles, collapsed, far country without near levels), ${Object.keys(A).length} families`)
for(const [r,e,f,v] of worst.slice(0,5))console.log(`  ${(r*100).toFixed(4)} %  ${e.toFixed(3)} m2  ${f||'(none)'}  dump ${v.want.toFixed(2)} tiles ${v.got.toFixed(2)} dropped ${v.out.toFixed(2)} lattice ${v.grid.toFixed(2)}`)
// Prototypes lose slivers in every copy, so a small family may miss a little more than the rule allows.
const bad=worst.filter(w=>w[0]>.001&&w[1]>.5);assert(!bad.length,bad.length+' families differ by more than 0.1 percent: '+bad.slice(0,8).map(b=>b[2]+' '+(b[0]*100).toFixed(2)+' %').join(', '))
assert(Math.abs(total[0]-total[1]-total[2])<total[0]*.001)

// ---- what faces up in the dump still does ----
{
 const B={};for(const f in lit)(B[find(f)]??=[0,0])[0]+=lit[f];for(const id in tops)(B[find([...byId.get(+id)][0])]??=[0,0])[1]+=tops[id]
 const lost=Object.entries(B).map(([f,[a,b]])=>[a-b-(A[f]?.out||0),f,a]).filter(q=>q[0]>1&&q[0]>q[2]*.002)
 assert(!lost.length,'faces turned away from the sky: '+lost.slice(0,6).map(q=>q[1]+' '+q[0].toFixed(0)+' m2').join(', '))
 console.log(`facing: ${Object.values(lit).reduce((a,b)=>a+b,0).toFixed(0)} m2 of meshes face up in the dump, none turned away`)
}

// ---- the live hills around the town have their place to themselves (fields.js) ----
if((scene.liveWhy||[]).some(l=>/outer terrain/.test(l[2]))){
 const soil=new Set(scene.materials.flatMap((m,k)=>/^(grass|forest|field|meadow|soil_field|grass_lawn|earth|park)$/.test(m.family.split('|')[0])?[idOf[k]]:[]));let seen=0
 for(const t of city.tiles){if(Math.max(-t.box[0],t.box[3])<4540&&Math.max(-t.box[2],t.box[5])<3540)continue
  const d=open(t.file),h=d.head,u=new Uint16Array(d.vertex),x=d.wide?new Uint32Array(d.index):new Uint16Array(d.index);seen++
  // Level 1 and 2 move corners, up to one triangle over the line.
  for(let k=0;k<x.length;k+=3)if(soil.has(u[x[k]*12+3]))for(const [a,edge] of [[0,4540],[2,3540]]){const c=Math.abs(h.base[a]+(u[x[k]*12+a]+u[x[k+1]*12+a]+u[x[k+2]*12+a])/3*h.step);assert(c<edge+[.1,130,300][t.level],`soil at ${c.toFixed(0)} m under the live hills in ${t.file}`)}}
 console.log(`hills: no soil under the live hills, ${seen} tiles at the edge`)
}

// ---- pictures by copy and walls built inside out ----
if(synth){
 const pick=f=>new Set(scene.materials.flatMap((m,k)=>m.family===f?[idOf[k]]:[])),cells=pick('cells'),shell=pick('shell');let faces=0,walls=0
 const inside=(n,q,c)=>{const [x,y]=Math.abs(n[2])>.9||Math.abs(n[1])>.9&&c[1]<=.1&&c[0]>=1.9?c:[0,3];for(const [u,v] of q)assert(u*4>=x+.024&&u*4<=x+.976&&v*4>=y+.024&&v*4<=y+.976,`uv ${u} ${v} outside cell ${c}`)}
 const look=(d,from,to,each)=>{const u=new Uint16Array(d.vertex),n=new Int16Array(d.vertex),f=new Float32Array(d.vertex),x=d.wide?new Uint32Array(d.index):new Uint16Array(d.index);for(let k=from;k<to;k+=3){const v=[x[k],x[k+1],x[k+2]];each(u[v[0]*12+3],octDecode(n[v[0]*12+4],n[v[0]*12+5]),v.map(i=>[f[i*6+3],f[i*6+4]]),v.map(i=>[0,1,2].map(a=>u[i*12+a])))}}
 // Copies in rows: one prototype for each cell.
 const wants=new Map(protos.map((p,k)=>{let c=null;look(pd,p.levels[0].i0,p.levels[0].i0+p.levels[0].ni,(id,n,q)=>{if(!cells.has(id))return;if(Math.abs(n[2])>.9){const m=q.flat().filter((_,i)=>i%2===0).reduce((a,b)=>a+b)/3*4,w=q.flat().filter((_,i)=>i%2).reduce((a,b)=>a+b)/3*4;c=[Math.floor(m),Math.floor(w)]}});return [k,c]}).filter(e=>e[1]))
 assert.deepEqual([...wants.values()].map(String).sort(),['1,1','2,0'],'one prototype for each picture')
 for(const [k,c] of wants){const l=protos[k].levels[0];look(pd,l.i0,l.i0+l.ni,(id,n,q)=>{inside(n,q,c);faces++})}
 for(const t of city.tiles)if(t.level===0){const d=open(t.file),h=d.head,m=new Float64Array(16)
  for(const s of h.sets)if(wants.has(s.proto))for(let k=0;k<s.count;k++){rowMatrix(d.rows,s,k,m);assert.equal(String(wants.get(s.proto)),m[13]>40?'2,0':'1,1','a copy shows the picture of another one')}
  look(d,0,h.tris*3,(id,n,q,p)=>{if(cells.has(id)){inside(n,q,[3,2]);faces++}
   if(shell.has(id)&&Math.abs(n[1])<.1){const x=h.base[0]+(p[0][0]+p[1][0]+p[2][0])/3*h.step,z=h.base[2]+(p[0][2]+p[1][2]+p[2][2])/3*h.step,cx=-820,cz=Math.round(z/40)*40;assert((x-cx)*n[0]+(z-cz)*n[2]>0,'a wall looks into its house');walls++}})}
 assert(faces>60&&walls>=40);console.log(`pictures by copy: ${faces} faces show their own cell; ${walls} faces of walls built inside out look out`)
}

// ---- thin layers keep their order ----
{
 const flat=[];const T=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 for(const j of scene.meshes){if(j.near===false||gone(j.m))continue;const g=geometry(j.geo),m=j.m||T
  for(const [s,c,mat] of pieces(j))for(let k=s;k+3<=Math.min(s+c,g.c);k+=3){const v=[0,1,2].map(q=>{const o=(g.i?g.i[k+q]:k+q)*3,x=g.p[o],y=g.p[o+1],z=g.p[o+2];return [0,1,2].map(r=>m[r]*x+m[4+r]*y+m[8+r]*z+m[12+r])})
   if(Math.max(v[0][0],v[1][0],v[2][0])<spot[0]||Math.min(v[0][0],v[1][0],v[2][0])>spot[2]||Math.max(v[0][2],v[1][2],v[2][2])<spot[1]||Math.min(v[0][2],v[1][2],v[2][2])>spot[3])continue
   const a=cross(v);if(Math.abs(a[1])>.9*Math.hypot(...a)&&Math.abs(a[1])>.02)flat.push([idOf[mat],v])}}
 const grid=list=>{const cells=new Map();for(const e of list){const v=e[1];const lo=[0,2].map(a=>Math.floor(Math.max(Math.min(v[0][a],v[1][a],v[2][a]),spot[a?1:0])/4)),hi=[0,2].map(a=>Math.floor(Math.min(Math.max(v[0][a],v[1][a],v[2][a]),spot[a?3:2])/4))
  for(let z=lo[1];z<=hi[1];z++)for(let x=lo[0];x<=hi[0];x++){const k=x*4096+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e)}}return cells}
 // A point on the edge of a triangle says nothing: the tiles cut large triangles.
 const edge=new Set(),level=(cells,x,z)=>{const o=new Map();for(const [id,v] of cells.get(Math.floor(x/4)*4096+Math.floor(z/4))||[]){const [a,b,c]=v,d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(!d)continue;const s=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,t=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;if(s<-.01||t<-.01||s+t>1.01)continue;if(s<.01||t<.01||s+t>.99){edge.add(id);continue}const y=s*a[1]+t*b[1]+(1-s-t)*c[1];if(!o.has(id)||o.get(id)<y)o.set(id,y)}return o}
 const a=grid(flat),b=grid(heights);let seed=11;const r=()=>(seed=seed*16807%2147483647)/2147483647;let pairs=0,turned=0,near=0,drift=0
 for(let k=0;k<300000;k++){const x=spot[0]+r()*(spot[2]-spot[0]),z=spot[1]+r()*(spot[3]-spot[1]),p=(edge.clear(),level(a,x,z)),q=level(b,x,z);if(p.size<2)continue
  const l=[...p].filter(e=>q.has(e[0])&&!edge.has(e[0])).sort((m,n)=>m[1]-n[1]);for(let i=1;i<l.length;i++){const gap=l[i][1]-l[i-1][1];if(gap<.0035||gap>.03)continue;pairs++;if(gap<.0145)near++;const now=q.get(l[i][0])-q.get(l[i-1][0]);drift=Math.max(drift,gap-now);if(now<=0)turned++}}
 console.log(`layers: ${pairs} pairs 3.5 to 30 mm apart sampled in the middle of town (${near} under 14.5 mm), ${turned} turned over, largest loss of distance ${(drift*1000).toFixed(2)} mm`)
 assert.equal(turned,0,'stacked layers changed their order')
}
for(let k=0;k<=255;k++)assert.equal(tintEncode(tintDecode(k)),k)
draws.sort((a,b)=>b[0]-a[0])
console.log(`openness: ${shade[0]} corners that face up, mean ${(shade[1]/shade[0]/2.55).toFixed(1)} percent, ${(shade[2]/shade[0]*100).toFixed(1)} percent in the dark`)
console.log(`ranges per level 0 tile with all cells and prototypes: most ${draws[0]?.join(' in ')}, median ${draws[draws.length>>1]?.[0]}; ${rows} rows, ${copies} copies in the dump`)
for(const [l,s] of Object.entries(table))console.log(`level ${l}: ${s.tiles} tiles, ${(s.bytes/1e6).toFixed(2)} MB packed, ${(s.verts*24/1e6+s.tris*12/1e6).toFixed(0)} MB on the card, ${(s.tris/1e6).toFixed(3)} M triangles, ${(s.verts/1e6).toFixed(3)} M vertices, ${s.parts} parts (most ${s.most})`)
const l0=table[0],l1=table[1],l2=table[2];if(l2&&!synth)assert(l2.bytes<5e6,'far town is larger than 5 MB: '+l2.bytes)
console.log('all checks passed'+(l1?`; level 1 has ${(l1.tris/l0.tris*100).toFixed(1)} percent of the triangles of level 0`:''))

// ---- an invented town --------------------------------------------------------
function invent(dir,base){
 mkdirSync(dir,{recursive:true})
 const parts=[];let at=0;const store=a=>{const o=at,b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);parts.push(b);at+=b.length;const p=(4-at%4)%4;if(p){parts.push(Buffer.alloc(p));at+=p}return o}
 const geos=[],geo=(pos,{nor,uv,col,index}={})=>{const n=pos.length/3,g={pos:[store(new Float32Array(pos)),n],nor:nor?[store(new Float32Array(nor)),n]:null,uv:uv?[store(new Float32Array(uv)),n]:null,uv1:null,col:col?[store(new Float32Array(col)),n]:null,index:null}
  if(index)g.index=[store(n<65536?new Uint16Array(index):new Uint32Array(index)),index.length,n<65536?2:4];geos.push(g);return geos.length-1}
 const materials=[],mat=(family,o={})=>{materials.push({key:family,family,name:family,type:'MeshStandardMaterial',color:[.5,.5,.5],map:null,normalMap:null,roughnessMap:null,aoMap:null,emissiveMap:null,repeat:[1,1],offset:[0,0],roughness:.9,metalness:0,normalScale:1,opacity:1,transparent:false,alphaTest:0,side:0,emissive:[0,0,0],emissiveIntensity:0,vertexColors:false,poly:null,order:0,hooks:[],...o,side:({1:'back',2:'double'})[o.side]||o.side||'front'});return materials.length-1}
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],meshes=[],sets=[];let path=0
 const mesh=(g,m,o={})=>meshes.push({geo:g,...(Array.isArray(m)?{groups:m}:{mat:m}),m:I,cast:true,recv:true,order:0,owner:'synth',name:'',path:String(path++),seed:0,near:true,...o})
 const set=(g,m,list,colors,where,o={})=>sets.push({geo:g,mat:m,count:list.length,matrices:store(new Float32Array(list.flat())),colors:colors?store(new Float32Array(colors.flat())):null,cast:true,recv:true,owner:'synth',name:'set'+m,path:where??String(path++),...o})
 let seed=5;const r=()=>(seed=seed*16807%2147483647)/2147483647
 const hill=(x,z)=>6*Math.sin(x/170)*Math.cos(z/140)
 const grass=mat('grass',{map:0,vertexColors:true,side:2}),road=mat('road',{map:1,side:2}),stripe=mat('stripe',{side:2}),wall=mat('ivory',{map:2,repeat:[2,2],offset:[.25,0]}),roof=mat('tile',{map:3}),glass=mat('glass',{transparent:true,opacity:.4,type:'MeshPhysicalMaterial'}),leaf=mat('leaves',{alphaTest:.5,map:4,side:2}),metal=mat('metal_painted|{"color":"#c33"}'),copper=mat('copper'),inner=mat('white',{side:'back'}),sign=mat('signs',{map:5,transparent:true}),panel=mat('panels')
 // Ground in three layers 4, 10 and 14 mm apart on a slope, with different triangle sizes.
 const sheet=(x0,z0,x1,z1,n,m,lift,col)=>{const p=[],uv=[],c=[],x=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=x0+(x1-x0)*i/n,b=z0+(z1-z0)*j/n;p.push(a,hill(a,b)+lift,b);uv.push(a/4,b/4);c.push(.8,.9,.7)}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;x.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}return geo(p,{uv,col:col?c:null,index:x})}
 mesh(sheet(-900,-900,900,900,120,120,0,true),grass,{cast:false})
 // The layers use the same slope as the ground below: both are flat inside one ground quad.
 {const q=(k,d)=>-900+15*k+d;const lay=(i,j,w,l,m)=>{const a=[0,0],h=(x,z)=>{const y00=hill(q(i,0),q(j,0)),y10=hill(q(i+1,0),q(j,0)),y01=hill(q(i,0),q(j+1,0));return y00+(y10-y00)*x/15+(y01-y00)*z/15};const s=w/2;const pts=[[.2,.3],[s,.3],[.2,s]];
   mesh(geo(pts.flatMap(([x,z])=>[q(i,x),h(x,z)+l,q(j,z)]).slice(0,9),{uv:[0,0,1,0,0,1],index:[0,2,1]}),m,{cast:false})}
  for(let i=45;i<75;i++)for(let j=5;j<35;j++){lay(i,j,13,.004,road);lay(i,j,11,.014,stripe);lay(i,j,6,.018,sign)}}
 // Coarse soil where the live hills stand: it must not reach any tile.
 mesh(sheet(4700,-300,5300,300,6,6,0,true),grass,{cast:false})
 // One triangle of a kilometre, one far below for the slope.
 mesh(geo([-2000,-30,-2000,2000,-30,-2000,-2000,-30,2000],{index:[0,2,1]}),grass,{cast:false})
 const box=(w,h,d)=>{const p=[],n=[],uv=[],x=[];for(const [a,b,c] of [[0,1,2],[1,2,0],[2,0,1]])for(const s of [-1,1]){const k=p.length/3;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,0,0];q[a]=s;q[b]=u;q[c]=v;p.push(q[0]*w/2,q[1]*h/2,q[2]*d/2);const m=[0,0,0];m[a]=s;n.push(...m);uv.push(u+1,v+1)}x.push(...(s>0?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2]))}return {p,n,uv,x}}
 const solid=(w,h,d)=>{const b=box(w,h,d);return geo(b.p,{nor:b.n,uv:b.uv,index:b.x})}
 const move=(x,y,z,yaw=0,sx=1,sy=sx,sz=sx)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1]}
 const unit=solid(1,1,1)
 for(let k=0;k<260;k++){const x=(r()-.5)*1500,z=(r()-.5)*1500,h=5+r()*14,w=8+r()*12,d=8+r()*10,yaw=r()*6,y=hill(x,z);mesh(unit,k%3?wall:[[0,18,wall],[18,18,roof]],{m:move(x,y+h/2-1,z,yaw,w,h,d)});if(k%4===0)mesh(unit,glass,{m:move(x,y+2,z,yaw,w*1.02,2,d*1.02)});if(k%9===0)mesh(unit,inner,{m:move(x,y+h/2,z,yaw,w-.5,h-.5,d-.5)})}
 const dome=(ra,a,b)=>{const p=[],n=[],uv=[],x=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const t=i/a*Math.PI*2,f=j/b*Math.PI/2,q=[Math.cos(t)*Math.cos(f),Math.sin(f),Math.sin(t)*Math.cos(f)];n.push(...q);p.push(...q.map(v=>v*ra));uv.push(i/a*4,j/b)}for(let j=0;j<b;j++)for(let i=0;i<a;i++){const k=j*(a+1)+i;x.push(k,k+a+1,k+1,k+1,k+a+1,k+a+2)}return geo(p,{nor:n,uv,index:x})}
 const big=dome(9,96,40);for(let k=0;k<6;k++)mesh(big,copper,{m:move(-600+k*230,12,200-k*150)})
 mesh(big,copper,{m:move(40,14,-620,.3,-1,1,1)})
 // Copies: boxes with uneven scale and colours, mirrored lamps, two parts with common placements, retired rows.
 set(unit,panel,Array.from({length:9000},(_,k)=>move(-80+(k%150)*.42,3+Math.floor(k/150)*.42,-560,0,.4,.4,.03)),Array.from({length:9000},()=>[r(),r(),r()]))
 // One picture with 16 cells, the copy says which one (surfaceTile, south.js). High up, away from the rest.
 const tiled=mat('cells',{map:6}),cube=(b=>geo(b.p,{nor:b.n,uv:b.uv.map(v=>v/2),index:b.x}))(box(1,1,1)),picture=l=>({extra:{surfaceTile:[store(new Float32Array(l.flat())),l.length,2]}})
 set(cube,tiled,Array.from({length:8000},(_,k)=>move(300+(k%100)*.6,k%2?30+(k/200|0)*.2:45+(k/200|0)*.2,-300,0,.5,.18,.1)),null,undefined,picture(Array.from({length:8000},(_,k)=>k%2?[1,1]:[2,0])))
 set(cube,tiled,Array.from({length:30},(_,k)=>move(300+k,60,-300,0,.5,.5,.1)),null,undefined,picture(Array.from({length:30},()=>[3,2])))
 // Houses of two sided faces whose front looks inside, and without normals, like the old houses of the town.
 {const b=box(12,8,10),two=mat('shell',{side:2}),g=geo(b.p,{index:b.x.flatMap((_,k)=>k%3?[]:[b.x[k],b.x[k+2],b.x[k+1]])});for(let k=-3;k<3;k++)mesh(g,two,{m:move(-820,hill(-820,k*40)+3,k*40)})}
 const lamp=dome(.4,24,12),post=solid(.12,5,.12),spots=Array.from({length:700},(_,k)=>{const x=(r()-.5)*1400,z=(r()-.5)*1400;return k%50===0?new Array(16).fill(0):move(x,hill(x,z)+5,z,r()*6,k%7===0?-1:1,1,1)})
 set(lamp,metal,spots,null,'9/9/0');const down=move(0,-2.5,0),mul4=(a,b)=>Array.from({length:16},(_,i)=>{const c=i>>2,q=i&3;return a[q]*b[c*4]+a[4+q]*b[c*4+1]+a[8+q]*b[c*4+2]+a[12+q]*b[c*4+3]});set(post,copper,spots.map(m=>mul4(m,down)),null,'9/9/1')
 set(geo([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],{uv:[0,0,1,0,1,1,0,1],index:[0,1,2,0,2,3]}),leaf,Array.from({length:4000},()=>{const x=(r()-.5)*300,z=-600+(r()-.5)*200;return move(x,hill(x,z),z,r()*6,.8)}))
 const kit=[{name:'prop_ball',levels:[[{geo:dome(.6,48,24),mat:metal,m:move(0,0,0)},{geo:unit,mat:wall,m:move(0,-.2,0,0,1.4,.2,1.4)}],[{geo:dome(.6,16,8),mat:metal,m:move(0,0,0)}],[{geo:dome(.6,8,4),mat:metal,m:move(0,0,0)}]]}]
 const places=Array.from({length:900},()=>{const x=(r()-.5)*500,z=-600+(r()-.5)*400;return move(x,hill(x,z)+.3,z,r()*6,.7+r()*.6)})
 const fields=[{name:'prop_ball',near:[55,150],far:520,shadowFar:170,rows:store(new Float32Array(places.flat())),count:places.length}]
 if(base){
  const w=JSON.parse(readFileSync('../Assets/world.json','utf8')),b=readFileSync('../Assets/mesh.bin'),i32=new Int32Array(b.buffer,b.byteOffset,b.length/4),i16=new Int16Array(b.buffer,b.byteOffset,b.length/2),ids={};let s=0
  for(const [key,n,type] of w.parts){if(!type){const p=new Float32Array(n*3),uv=new Float32Array(n*2);for(let k=0;k<n;k++){const j=(k+s)*4;for(let c=0;c<3;c++)p[k*3+c]=i32[j+c]*.001;p[k*3+1]+=100;uv[k*2]=i16[j*2+6]/256;uv[k*2+1]=i16[j*2+7]/256}mesh(geo(p,{uv}),ids[key]??=mat(key,{map:9,side:2}))}s+=n}
 }
 writeFileSync(dir+'/geo.bin',Buffer.concat(parts));writeFileSync(dir+'/scene.json',JSON.stringify({version:1,source:{hash:'synthetic',commit:''},geos,materials,textures:[],meshes,sets,fields,kit,trees:[],logic:{},live:[],liveWhy:[['9/9/9','synth','x | outer terrain','own shader']]}))
}

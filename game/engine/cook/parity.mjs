// Are the patches of the first cook made right by the modules themselves?
//   node engine/cook/parity.mjs [--fresh] [--json=.venv/replace/parity.json]
//   node engine/cook/parity.mjs --dump     only what lay there in the first cook, without the game
// Every patch of engine/old-cook.js takes something out of the finished tiles at a certain place.
// First the dump of that cook tells which object of which module lay there. Then the open working
// copy (look-host.mjs, near) is asked what the modules build at the same place now. A patch is
// settled when the old object is no longer there: then the next cook needs no patch.
// The table with the judgement by eye is COOK-PARITY.md.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {ask} from './owners.mjs'
import {districtEdits} from '../district-edits.js'
import {createRequire} from 'node:module'
const where=createRequire(import.meta.url)('./where.cjs')
const flag=(n,d='')=>{const a=process.argv.find(v=>v.startsWith('--'+n+'='));return a?a.slice(n.length+3):process.argv.includes('--'+n)?'1':d}
const raw=where.rawOf('city'),city=where.cityOf('city')
const scene=JSON.parse(readFileSync(raw+'scene.json','utf8')),map=JSON.parse(readFileSync('engine/cook/material-map.json','utf8')),bin=readFileSync(raw+'geo.bin')
if(scene.source.hash!==districtEdits.cook)throw Error('the dump is not the one the patches were made for')
const protos=JSON.parse(readFileSync(city+'city.json','utf8')).protos.list
const mats=new Map();for(const [i,r] of Object.entries(map)){if(!mats.has(r.id))mats.set(r.id,new Set());mats.get(r.id).add(+i)}
// One box: twelve numbers that take the inside to -1..1. Its middle and reach in x and z.
const inside=(m,x,y,z)=>Math.abs(m[0]*x+m[1]*y+m[2]*z+m[3])<=1&&Math.abs(m[4]*x+m[5]*y+m[6]*z+m[7])<=1&&Math.abs(m[8]*x+m[9]*y+m[10]*z+m[11])<=1
function middle(m){ // solve M p = -d
 const [a,b,c,p,d,e,f,q,g,h,i,r]=m,det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g),s=[-p,-q,-r]
 const x=(s[0]*(e*i-f*h)-b*(s[1]*i-f*s[2])+c*(s[1]*h-e*s[2]))/det,y=(a*(s[1]*i-f*s[2])-s[0]*(d*i-f*g)+c*(d*s[2]-s[1]*g))/det,z=(a*(e*s[2]-s[1]*h)-b*(d*s[2]-s[1]*g)+s[0]*(d*h-e*g))/det
 return [x,y,z]}
const list=[...districtEdits.tris.map(([m,...b])=>({kind:'kutija',mat:m,box:b})),...districtEdits.move.map(([m,...b])=>({kind:'pomjereno',mat:m,box:b.slice(0,12)})),
 ...districtEdits.balls.map(([m,x,y,z,r])=>({kind:'kugla',mat:m,box:[1/r,0,0,-x/r,0,1/r,0,-y/r,0,0,1/r,-z/r]}))]
for(const p of list){p.at=middle(p.box);p.reach=2*Math.max(...[0,4,8].map(k=>1/Math.hypot(p.box[k],p.box[k+1],p.box[k+2])));p.old=new Map()}
// ---- what lay there in the dump
const f32=(at,n)=>new Float32Array(bin.buffer.slice(bin.byteOffset+at,bin.byteOffset+at+n*4)),at32=k=>bin.readFloatLE(k)
const geos=new Map(),geo=g=>{if(!geos.has(g)){const e=scene.geos[g],p=f32(e.pos[0],e.pos[1]*3),[o,n,w]=e.index;geos.set(g,[p,Array.from({length:n},(_,i)=>w===2?bin.readUInt16LE(o+i*2):bin.readUInt32LE(o+i*4))])}return geos.get(g)}
const count=(p,o,e,groups)=>{
 const [pos,ix]=geo(o.geo);let n=0;const v=[0,0,0]
 for(const [start,num,mat] of groups){if(!mats.get(p.mat)?.has(mat))continue
  for(let i=start;i<start+num;i+=3){v.fill(0);for(let k=0;k<3;k++){const q=ix[i+k]*3;for(let j=0;j<3;j++)v[j]+=(e[j]*pos[q]+e[4+j]*pos[q+1]+e[8+j]*pos[q+2]+e[12+j])/3}if(inside(p.box,...v))n++}}
 return n}
const spheres=new Map(),ball=g=>{if(!spheres.has(g)){const [p]=geo(g);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){const k=i%3;if(p[i]<lo[k])lo[k]=p[i];if(p[i]>hi[k])hi[k]=p[i]}spheres.set(g,[lo.map((a,k)=>(a+hi[k])/2),Math.hypot(...hi.map((a,k)=>a-lo[k]))/2])}return spheres.get(g)}
const wanted=new Set(list.flatMap(p=>[...(mats.get(p.mat)||[])]))
const lay=(o,e,label)=>{const groups=(o.groups||[[0,scene.geos[o.geo].index[1],o.mat]]).filter(g=>wanted.has(g[2]));if(!groups.length)return
 const [c,r]=ball(o.geo),x=e[0]*c[0]+e[4]*c[1]+e[8]*c[2]+e[12],z=e[2]*c[0]+e[6]*c[1]+e[10]*c[2]+e[14],R=r*Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[8],e[9],e[10]),Math.hypot(e[4],e[5],e[6]))
 for(const p of list)if(groups.some(g=>mats.get(p.mat)?.has(g[2]))&&Math.hypot(x-p.at[0],z-p.at[2])<R+p.reach){const n=count(p,o,e,groups);if(n)p.old.set(label,(p.old.get(label)||0)+n)}}
const times=(a,b)=>{const m=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)m[c*4+r]+=a[k*4+r]*b[c*4+k];return m}
for(const o of scene.meshes)lay(o,o.m,o.owner+'.js | '+o.name)
for(const o of scene.sets){if(!(o.groups||[[0,0,o.mat]]).some(g=>wanted.has(g[2])))continue;const M=f32(o.matrices,o.count*16);for(let i=0;i<o.count;i++)lay(o,M.subarray(i*16,i*16+16),o.owner+'.js | '+o.name)}
const kit=new Map(scene.kit.map(k=>[k.name,k.levels[0]]))
for(const f of scene.fields){const parts=(kit.get(f.name)||[]).filter(p=>(p.groups||[[0,0,p.mat]]).some(g=>wanted.has(g[2])));if(!parts.length)continue;const M=f32(f.rows,f.count*16);for(let i=0;i<f.count;i++)for(const p of parts)lay(p,times(M.subarray(i*16,i*16+16),p.m),f.owner+'.js | field:'+f.name)}
if(flag('dump')){for(const p of list)console.log(p.kind,'mat',p.mat,`(${p.at.map(v=>v.toFixed(1)).join(', ')})`,[...p.old].map(([a,b])=>a+' '+b).join('; ')||'nista');process.exit(0)}
// ---- what stands there now
const ask1=list.map(p=>({box:p.box,at:p.at,reach:p.reach,names:[...p.old.keys()].map(k=>k.split(' | ')[1])}))
const rows=districtEdits.rows.map(([i,x,y,z])=>({name:protos[i].name.split(' < ')[0],x,z}))
const now=await ask(`(()=>{
 const {scene,T}=zv,P=${JSON.stringify(ask1)},R=${JSON.stringify(rows)},s=new T.Sphere(),v=new T.Vector3(),m4=new T.Matrix4(),kit=zv.city.kit
 const inside=(m,x,y,z)=>Math.abs(m[0]*x+m[1]*y+m[2]*z+m[3])<=1&&Math.abs(m[4]*x+m[5]*y+m[6]*z+m[7])<=1&&Math.abs(m[8]*x+m[9]*y+m[10]*z+m[11])<=1
 const out=P.map(()=>({same:0,now:{}}));scene.updateMatrixWorld(true)
 const look=(o,world,label)=>{
  const g=o.geometry,p=g.attributes.position,ix=g.index,n=Math.min(g.drawRange.count,ix?ix.count:p.count)
  if(!g.boundingSphere)g.computeBoundingSphere();s.copy(g.boundingSphere).applyMatrix4(world)
  P.forEach((q,k)=>{if(Math.hypot(s.center.x-q.at[0],s.center.z-q.at[2])>s.radius+q.reach)return
   let c=0;const a=[0,0,0]
   for(let i=0;i<n;i+=3){a.fill(0);for(let j=0;j<3;j++){v.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(world);a[0]+=v.x/3;a[1]+=v.y/3;a[2]+=v.z/3}if(inside(q.box,...a))c++}
   if(c){if(q.names.includes(label))out[k].same+=c;out[k].now[label]=(out[k].now[label]||0)+c}})}
 scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes?.position)return
  const names=[];let off=false;for(let p=o;p&&p!==scene;p=p.parent){if(p.name)names.push(p.name);off||=!!(p.userData.retired||p.userData.replaced)}
  if(off)return;const label=names.join(' < ')
  if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);look(o,m4.premultiply(o.matrixWorld),label)}}else look(o,o.matrixWorld,label)})
 const left=R.map(()=>0)
 const parts=name=>{const l=[];kit.models?.get?.(name);try{const g=kit.get(name);g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)l.push(o)})}catch{}return l},had=new Map()
 for(const f of kit.fields){f.group.updateWorldMatrix(true,false);for(const c of f.cells.values())for(const m of c.matrices){m4.multiplyMatrices(f.group.matrixWorld,m);const e=m4.elements;if(Math.abs(e[0]*e[10]-e[2]*e[8])<1e-9)continue;if(P.some(q=>q.names.includes('field:'+f.name)&&Math.hypot(e[12]-q.at[0],e[14]-q.at[2])<q.reach+3)){if(!had.has(f.name))had.set(f.name,parts(f.name));const w=m4.clone();for(const o of had.get(f.name))look(o,w.clone().multiply(o.matrixWorld),'field:'+f.name)}R.forEach((r,k)=>{if((f.name===r.name||r.name.startsWith(f.name))&&Math.hypot(e[12]-r.x,e[14]-r.z)<.12)left[k]++})}}
 return {out,left}
})()`,{mode:'near',fresh:!!flag('fresh'),port:+flag('port','8771')})
let bad=0;const report=[]
list.forEach((p,k)=>{const {same,now:n}=now.out[k],was=[...p.old].map(([a,b])=>a+' '+b).join('; ');if(same)bad++
 report.push({kind:p.kind,mat:p.mat,at:p.at.map(v=>+v.toFixed(1)),was,same,now:n})
 console.log(same?'JOS TU  ':'rijeseno',p.kind,'mat',p.mat,`(${p.at.map(v=>v.toFixed(1)).join(', ')})`,'bilo:',was.slice(0,130)||'nista','| sada isto ime:',same,'| tu je:',Object.entries(n).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([a,b])=>a.slice(0,60)+' '+b).join('; ')||'nista')})
const by=new Map();rows.forEach((r,k)=>{const q=by.get(r.name)||[0,0];q[0]++;q[1]+=now.left[k]?1:0;by.set(r.name,q)})
for(const [n,[a,b]] of by){console.log(b?'JOS TU  ':'rijeseno','red',n,`${a} mjesta, jos zauzeto ${b}`);if(b)bad++;report.push({kind:'red',name:n,places:a,same:b})}
const file=flag('json','.venv/replace/parity.json');mkdirSync('.venv/replace',{recursive:true});writeFileSync(file,JSON.stringify(report,null,1));console.log(bad+' krpa jos treba pogledati, svi redovi: '+file)

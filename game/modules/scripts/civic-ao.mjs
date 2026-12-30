// Sky visibility of the first district, cast in plain JavaScript.
//   node civic-ao.mjs
// Replaces the ray casting of civic-blender.py: every value is stored under a
// hash of the geometry it was cast for, so a moved wall loses its old shading
// instead of wearing it in the wrong place. The small trims that Blender
// placed (civicBake.parts) are carried over unchanged.
import {readFileSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {prepareSchools} from './schools.js'
import {culture,civicHash} from './culture.js'
import {civicBake} from './civic-bake.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return (1-b)*at(j)+b*at(j+1)
}
const ctx=new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
prepareSchools(D)
const X=-167.55,Z=-683.49,A=.585,base=ground(X,Z)
const level=(u,v)=>ground(X+u*Math.cos(A)-v*Math.sin(A),Z+u*Math.sin(A)+v*Math.cos(A))-base
let scene
culture({D,T,scene:new T.Scene(),chunks:[],ground,tex:{},mats:{},captureCivic(s){scene=s}})

// ---- triangles
const tri=[]
const put=(a,b,c)=>tri.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2])
for(const {key,batch:b} of scene.solids){
 if(key==='pane'||key==='wear')continue
 const at=i=>[b.p[i*3],b.p[i*3+1],b.p[i*3+2]]
 for(let i=0;i<b.i.length;i+=3)put(at(b.i[i]),at(b.i[i+1]),at(b.i[i+2]))
}
for(const p of scene.panels.values()){
 const at=i=>[p.verts[i*3],p.verts[i*3+1],p.verts[i*3+2]]
 if(p.indices)for(let i=0;i<p.indices.length;i+=3)put(at(p.indices[i]),at(p.indices[i+1]),at(p.indices[i+2]))
 else for(let i=0;i<p.verts.length/3;i+=3)put(at(i),at(i+1),at(i+2))
}
const cube=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]
for(const b of scene.batches.values()){
 if(b.k===11)continue
 for(const [m] of b.data){
  const e=m.elements,c=[]
  for(let i=0;i<8;i++){const x=(i&4?.5:-.5),y=(i&2?.5:-.5),z=(i&1?.5:-.5);c.push([0,1,2].map(r=>e[r]*x+e[4+r]*y+e[8+r]*z+e[12+r]))}
  // sticks and wires cast nothing a wall could show
  if(Math.hypot(e[0],e[1],e[2])*Math.hypot(e[4],e[5],e[6])*Math.hypot(e[8],e[9],e[10])<2e-5)continue
  for(const [p,q,r,s] of cube){put(c[p],c[q],c[r]);put(c[p],c[r],c[s])}
 }
}
// Terrain, 4 m cells around the site.
for(let u=-64;u<128;u+=4)for(let v=-116;v<44;v+=4){
 const p=(a,b)=>[a,level(a,b)+.02,b]
 put(p(u,v),p(u,v+4),p(u+4,v+4));put(p(u,v),p(u+4,v+4),p(u+4,v))
}
const F=new Float32Array(tri),n=F.length/9
// ---- bounding volume hierarchy, median split
const order=new Uint32Array(n),mid=new Float32Array(n*3)
for(let i=0;i<n;i++){order[i]=i;for(let k=0;k<3;k++)mid[i*3+k]=(F[i*9+k]+F[i*9+3+k]+F[i*9+6+k])/3}
const box=[],kids=[]
function build(a,b){
 const id=kids.length/2;kids.push(0,0)
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 for(let i=a;i<b;i++){const t=order[i]*9;for(let j=0;j<9;j++){const k=j%3,v=F[t+j];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}}
 box.push(...lo,...hi)
 if(b-a<=5){kids[id*2]=-(a+1);kids[id*2+1]=b;return id}
 let s=[1e9,1e9,1e9],e=[-1e9,-1e9,-1e9]
 for(let i=a;i<b;i++)for(let k=0;k<3;k++){const v=mid[order[i]*3+k];if(v<s[k])s[k]=v;if(v>e[k])e[k]=v}
 const w=[0,1,2].sort((p,q)=>(e[q]-s[q])-(e[p]-s[p]))[0]
 const part=order.subarray(a,b);part.sort((p,q)=>mid[p*3+w]-mid[q*3+w])
 const m=(a+b)>>1
 const l=build(a,m),r=build(m,b);kids[id*2]=l;kids[id*2+1]=r
 return id
}
build(0,n)
const B=new Float32Array(box),K=new Int32Array(kids),stack=new Int32Array(96)
let rays=0
// Nearest hit up to "far", or -1.
function cast(ox,oy,oz,dx,dy,dz,far){
 rays++
 const ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9)
 let top=0,best=far,hit=false;stack[top++]=0
 while(top){
  const id=stack[--top],q=id*6
  let a=(B[q]-ox)*ix,b=(B[q+3]-ox)*ix,t0=Math.min(a,b),t1=Math.max(a,b)
  a=(B[q+1]-oy)*iy;b=(B[q+4]-oy)*iy;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))
  a=(B[q+2]-oz)*iz;b=(B[q+5]-oz)*iz;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))
  if(t1<Math.max(t0,0)||t0>best)continue
  const l=K[id*2]
  if(l>=0){stack[top++]=l;stack[top++]=K[id*2+1];continue}
  for(let i=-l-1;i<K[id*2+1];i++){
   const t=order[i]*9
   const e1x=F[t+3]-F[t],e1y=F[t+4]-F[t+1],e1z=F[t+5]-F[t+2],e2x=F[t+6]-F[t],e2y=F[t+7]-F[t+1],e2z=F[t+8]-F[t+2]
   const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz
   if(det>-1e-10&&det<1e-10)continue
   const inv=1/det,sx=ox-F[t],sy=oy-F[t+1],sz=oz-F[t+2],u=(sx*px+sy*py+sz*pz)*inv
   if(u<0||u>1)continue
   const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dy*qy+dz*qz)*inv
   if(v<0||u+v>1)continue
   const d=(e2x*qx+e2y*qy+e2z*qz)*inv
   if(d>1e-5&&d<best){best=d;hit=true}
  }
 }
 return hit?best:-1
}
const fan=m=>Array.from({length:m},(_,i)=>{const r=Math.sqrt((i+.5)/m),a=i*2.399963;return [Math.sqrt(1-r*r),r*Math.cos(a),r*Math.sin(a)]})
const f36=fan(36),f48=fan(48),f18=fan(18)
function occlusion(p,nx,ny,nz,off,dirs,far,power){
 let tx,ty,tz
 if(Math.abs(ny)<.9){const l=Math.hypot(nx,nz);tx=nz/l;ty=0;tz=-nx/l}else{const l=Math.hypot(ny,nz);tx=0;ty=nz/l;tz=-ny/l}
 const bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx
 let s=0
 for(const [a,b,c] of dirs){
  const d=cast(p[0]+nx*off,p[1]+ny*off,p[2]+nz*off,nx*a+tx*b+bx*c,ny*a+ty*b+by*c,nz*a+tz*b+bz*c,far)
  if(d>=0)s+=(1-d/far)**power
 }
 return s/dirs.length
}
const b64=a=>Buffer.from(a).toString('base64'),clamp=v=>Math.max(0,Math.min(255,Math.round(v)))
// ---- solid parts of the kit
const solids={}
for(const {id,key,batch:b} of scene.solids){
 if(key==='pane'||key==='wear'||key==='light'||key==='room')continue
 const m=b.p.length/3,out=new Uint8Array(m),seen=new Map()
 // A vertex on a buried edge would only see the inside of its neighbour.
 // Pull the sample towards the middle of the faces it belongs to.
 const cx=new Float32Array(m*3),cn=new Float32Array(m)
 for(let i=0;i<b.i.length;i+=3)for(let k=0;k<3;k++){const v=b.i[i+k];cn[v]++;for(let a=0;a<3;a++)cx[v*3+a]+=(b.p[b.i[i]*3+a]+b.p[b.i[i+1]*3+a]+b.p[b.i[i+2]*3+a])/3}
 for(let i=0;i<m;i++){
  const p=[b.p[i*3],b.p[i*3+1],b.p[i*3+2]],q=[b.n[i*3],b.n[i*3+1],b.n[i*3+2]]
  const name=p.map(v=>v.toFixed(3)).join()+q.map(v=>v.toFixed(2)).join()
  if(seen.has(name)){out[i]=seen.get(name);continue}
  const d=cn[i]?[0,1,2].map(a=>cx[i*3+a]/cn[i]-p[a]):[0,0,0],l=Math.hypot(...d)||1,s=Math.min(.06,l*.3)/l
  const o=occlusion(p.map((v,a)=>v+d[a]*s),...q,.014,f48,3.6,2)
  out[i]=clamp(255*(1-.66*o));seen.set(name,out[i])
 }
 solids[id]=b64(out)
}
// ---- instances: one value for the exposed side of each part
const ao={}
for(const [id,b] of scene.batches){
 const out=new Uint8Array(b.data.length)
 b.data.forEach(([m],i)=>{
  const e=m.elements
  if(!(e[12]>-51&&e[12]<131&&e[14]>-107&&e[14]<28)||b.k===3||b.k===5){out[i]=255;return}
  const len=[0,4,8].map(k=>Math.hypot(e[k],e[k+1],e[k+2])),ax=len.indexOf(Math.min(...len)),nn=[0,1,2].map(r=>e[ax*4+r]/(len[ax]||1))
  const s=[-1,1].map(g=>occlusion([e[12]+nn[0]*g*len[ax]/2,e[13]+nn[1]*g*len[ax]/2,e[14]+nn[2]*g*len[ax]/2],nn[0]*g,nn[1]*g,nn[2]*g,.023,f18,5.5,2))
  out[i]=clamp(255*(1-.37*Math.min(...s)-.065*Math.max(...s)))
 })
 ao[id+':'+civicHash(b)]=b64(out)
}
// ---- plain panels, including the amphitheatre
const panels={}
for(const p of scene.panels.values()){
 const m=p.verts.length/3,out=new Uint8Array(m),cache=new Map(),at=i=>[p.verts[i*3],p.verts[i*3+1],p.verts[i*3+2]]
 const see=(q,nx,ny,nz,oriented)=>{
  if(!oriented&&ny<0){nx=-nx;ny=-ny;nz=-nz}
  if(!oriented&&Math.abs(ny)<.01&&(Math.abs(nx)>.5?nx:nz)<0){nx=-nx;ny=-ny;nz=-nz}
  const key=oriented+q.map(v=>v.toFixed(4)).join()+[nx,ny,nz].map(v=>v.toFixed(2)).join()
  if(cache.has(key))return cache.get(key)
  const s=(oriented||ny>.65?[1]:[1,-1]).map(g=>occlusion(q,nx*g,ny*g,nz*g,.012,f36,2.1,2))
  const r=clamp(255*(1-.48*Math.min(...s)-.045*Math.max(...s)));cache.set(key,r);return r
 }
 const normal=(a,b,c)=>{const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),l=Math.hypot(x,y,z);return l<1e-8?null:[x/l,y/l,z/l]}
 out.fill(255)
 const idx=p.indices||Array.from({length:m},(_,i)=>i)
 for(let i=0;i<idx.length;i+=3){
  const q=[idx[i],idx[i+1],idx[i+2]],w=q.map(at),nn=normal(...w)
  if(nn)for(let k=0;k<3;k++)out[q[k]]=see(w[k],...nn,!!p.indices)
 }
 panels[p.signature]=b64(out)
}
// ---- ground receivers for the park paving
const site={u:-56,v:-111,nx:414,nz:528,density:3},sky=new Uint8Array(site.nx*site.nz)
for(let j=0;j<site.nz;j++)for(let i=0;i<site.nx;i++){
 const edge=Math.min(i,j,site.nx-1-i,site.nz-1-j),u=site.u+(i+.5)/site.density,v=site.v+(j+.5)/site.density
 if(!edge){sky[j*site.nx+i]=255;continue}
 const o=occlusion([u,level(u,v)+.17,v],0,1,0,.079,f36,4.75,1.6)
 sky[j*site.nx+i]=clamp(255-205*Math.min(1,edge/8)*o)
}
const packed=[]
for(let i=0;i<sky.length;){
 let j=i+1
 while(j<sky.length&&sky[j]===sky[i]&&j-i<255)j++
 if(j-i>2||sky[i]===255)packed.push(255,j-i,sky[i])
 else for(let k=i;k<j;k++)packed.push(sky[k])
 i=j
}
site.data=b64(Uint8Array.from(packed))
// The hall entrance (u below 20) has a new soffit, lamps and pillars. Its old
// slats hung in the porch without a ceiling above them.
const parts=civicBake.parts.filter(p=>p[0]>20)
const text='// Generated by civic-ao.mjs from the reconstructed shapes.\nexport const civicBake='+JSON.stringify({parts,ao,panels,solids,site})+'\n'
writeFileSync('civic-bake.js',text)
console.log('Triangles',n,'rays',rays,'solid batches',Object.keys(solids).length,'instance groups',Object.keys(ao).length,'panels',Object.keys(panels).length,'file kB',Math.round(text.length/1024))

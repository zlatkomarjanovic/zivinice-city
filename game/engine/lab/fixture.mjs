// Writes a synthetic town for the streaming lab: size x size tiles of 128 m, three
// levels, all four classes, small parts, two sided parts, five prototypes.
//   node engine/lab/fixture.mjs [out=.venv/lab/city] [--size=40] [--detail=1]
// The ground is the same surface in every level, corners on the 1/256 m lattice, so
// any background pixel below the horizon is a real hole.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {availableParallelism} from 'node:os'
import {fileURLToPath} from 'node:url'
import {encodeTile,octEncode} from '../format.js'
const TILE=128
const rng=seed=>{let s=(seed*2654435761>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
// Corner heights of the 32 m grid, multiples of 1/32 m.
const height=(a,b)=>Math.round((1.4*Math.sin(a*.31)+1.1*Math.cos(b*.27+a*.09))*32)/32
// Same diagonal in every level.
function ground(x,z){
 const a=Math.floor(x/32),b=Math.floor(z/32),u=x/32-a,v=z/32-b,h00=height(a,b),h10=height(a+1,b),h01=height(a,b+1),h11=height(a+1,b+1)
 return u>=v?h00+(h10-h00)*u+(h11-h10)*v:h00+(h01-h00)*v+(h11-h01)*u
}
// Material ids: 0 grass 1 asphalt 2 plaster 3 roof 4 metal 5 glass 6 leaf 7 paint 8.. facades
class Mesh{
 constructor(){this.t=[]} // [cls,cell,two,small,mat,tint,open,corners(3 x [x,y,z,u,v]),normal]
 tri(o,a,b,c,n){this.t.push({...o,p:[a,b,c],n})}
 quad(o,a,b,c,d,n){this.tri(o,a,b,c,n);this.tri(o,a,c,d,n)}
 // Axis aligned box turned by yaw, without its underside.
 box(o,x,y,z,w,h,d,yaw=0,bottom=false){
  const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v,q)=>[x+u*c+q*s,y+v,z-u*s+q*c],N=(u,v,q)=>[u*c+q*s,v,-u*s+q*c],W=w/2,D=d/2
  this.quad(o,P(-W,0,D),P(W,0,D),P(W,h,D),P(-W,h,D),N(0,0,1));this.quad(o,P(W,0,-D),P(-W,0,-D),P(-W,h,-D),P(W,h,-D),N(0,0,-1))
  this.quad(o,P(W,0,D),P(W,0,-D),P(W,h,-D),P(W,h,D),N(1,0,0));this.quad(o,P(-W,0,-D),P(-W,0,D),P(-W,h,D),P(-W,h,-D),N(-1,0,0))
  this.quad(o,P(-W,h,D),P(W,h,D),P(W,h,-D),P(-W,h,-D),N(0,1,0));if(bottom)this.quad(o,P(-W,0,-D),P(W,0,-D),P(W,0,D),P(-W,0,D),N(0,-1,0))
 }
}
const base=(cls,mat,more={})=>({cls,mat,two:0,small:0,cast:1,tint:[128,128,128],...more})
// The cook's layout: sorted by class, cell, sides, size; parts share no vertices.
function pack(mesh,i,j,level,origin,step,size,cells,extra={}){
 const cellOf=t=>{if(cells===1)return 0;const x=(t.p[0][0]+t.p[1][0]+t.p[2][0])/3-i*size,z=(t.p[0][2]+t.p[1][2]+t.p[2][2])/3-j*size,q=v=>Math.max(0,Math.min(3,Math.floor(v/size*4)));return q(z)*4+q(x)}
 for(const t of mesh.t)t.cell=t.key??cellOf(t)
 const key=t=>t.cls<<16|t.cell<<8|t.two<<4|(t.cast?0:2)|t.small
 const list=mesh.t.map((t,k)=>[key(t),k,t]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const pos=[],mat=[],nor=[],uv=[],col=[],idx=[],parts=[],all=[1e9,1e9,1e9,-1e9,-1e9,-1e9];let part=null,last=-1,seen=null
 for(const [k,,t] of list){
  if(k!==last){last=k;seen=new Map();part={cls:t.cls,cell:t.cell,i0:idx.length,ni:0,v0:mat.length,nv:0,two:t.two,cast:t.cast,small:t.small,box:[1e9,1e9,1e9,-1e9,-1e9,-1e9]};parts.push(part)}
  const n=octEncode(...t.n)
  for(const p of t.p){
   const q=[0,1,2].map(c=>Math.round((p[c]-origin[c])/step)),u=[p[3]??p[0]+p[2]*.37,p[4]??p[1]+p[2]*.21]
   const id=q.join()+n.join()+u.map(v=>v.toFixed(3)).join()+t.mat+t.tint
   let v=seen.get(id)
   if(v===undefined){
    if(q.some(c=>c<0||c>65535))throw Error('outside tile '+q)
    v=mat.length;seen.set(id,v);pos.push(...q);mat.push(t.mat);nor.push(...n);uv.push(...u);col.push(...t.tint,Math.round(150+Math.min(100,Math.max(0,p[1])*12)))
   }
   idx.push(v)
   for(let c=0;c<3;c++){const w=origin[c]+q[c]*step;for(const b of [part.box,all]){b[c]=Math.min(b[c],w);b[c+3]=Math.max(b[c+3],w)}}
  }
  part.ni=idx.length-part.i0;part.nv=mat.length-part.v0
 }
 const tile=encodeTile({i,j,level,base:origin,step,parts,pos:Uint16Array.from(pos),mat:Uint16Array.from(mat),nor:Int16Array.from(nor),uv:Float32Array.from(uv),col:Uint8Array.from(col),idx:Uint32Array.from(idx),...extra})
 return {data:gzipSync(tile,{level:5}),raw:tile.length,verts:mat.length,tris:idx.length/3,box:all}
}
// The same triangles in every level, as the cook guarantees by locking the seams:
// a vertex on a tile border that only one level has would let the background
// sparkle through. Level 0 gets its extra triangles inside, never on an edge.
const lines=[0,8,32,64,96,128]
function groundMesh(m,x0,z0,size,fine){
 const N=(p,q,r)=>{const e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],f=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n);return n.map(c=>c/l)}
 const split=(o,a,b,c,n,deep)=>{
  if(!deep)return m.tri(o,a,b,c,n)
  const p=[0,1,2].map(k=>(a[k]+b[k]+2*c[k])/4);split(o,a,b,p,n,deep-1);split(o,b,c,p,n,deep-1);split(o,c,a,p,n,deep-1)
 }
 for(let X=x0;X<x0+size;X+=128)for(let Z=z0;Z<z0+size;Z+=128)for(let u=0;u<5;u++)for(let v=0;v<5;v++){
  const P=(p,q)=>{const x=X+lines[p],z=Z+lines[q];return [x,Math.round(ground(x,z)*16)/16,z]},A=P(u,v),B=P(u+1,v),C=P(u+1,v+1),D=P(u,v+1),o=base(0,u===0||v===0?1:0)
  split(o,A,C,B,N(A,C,B),fine);split(o,A,D,C,N(A,D,C),fine)
 }
}
function houses(i,j,detail){
 const r=rng((i+500)*7919+(j+500)*104729),centre=Math.max(0,1-Math.hypot(i,j)/11),n=Math.round(5+r()*4+centre*9),out=[]
 for(let k=0;k<n;k++){
  const gx=k%4,gz=Math.floor(k/4),w=9+r()*9,d=8+r()*8,floors=1+Math.floor(r()*2+centre*(2+r()*8)),x=i*TILE+24+gx*28+r()*4,z=j*TILE+22+(gz%4)*28+r()*4,h=floors*3+.6
  out.push({x,z,w,d,h,floors,y:Math.min(ground(x-w/2,z-d/2),ground(x+w/2,z+d/2),ground(x-w/2,z+d/2),ground(x+w/2,z-d/2))-.4,mat:8+Math.floor(r()*16),tint:[110+r()*36|0,110+r()*36|0,110+r()*36|0],rich:detail*(.35+centre)})
 }
 return out
}
const protoList=[
 {name:'lamp',far:0,near:[30],shadowFar:120,build:l=>{const m=new Mesh();m.box(base(0,4),0,0,0,l?.16:.12,7,l?.16:.12);m.box(base(0,4),.7,6.9,0,1.5,.12,.2);if(!l)for(let k=0;k<12;k++)m.box(base(0,4),0,k*.18,0,.3-k*.015,.05,.3-k*.015,k*.4);return m}},
 {name:'bench',far:90,near:[18],shadowFar:60,build:l=>{const m=new Mesh();if(l){m.box(base(0,3),0,.35,0,1.8,.12,.5);return m}for(let k=0;k<9;k++)m.box(base(0,3),0,.42,-.24+k*.06,1.8,.03,.05,0,true);for(let k=0;k<9;k++)m.box(base(0,3),0,.5+k*.05,.28,1.8,.04,.03,0,true);for(const s of [-.8,.8])m.box(base(0,4),s,0,0,.06,.42,.5);return m}},
 {name:'planter',far:70,near:[15,40],shadowFar:50,build:l=>{const m=new Mesh(),n=[28,10,4][l];for(let k=0;k<n;k++){const a=k/n*6.283,b=(k+1)/n*6.283,P=(t,q,y)=>[Math.cos(t)*q,y,Math.sin(t)*q],N=[Math.cos((a+b)/2),0,Math.sin((a+b)/2)];m.quad(base(0,2),P(b,.5,0),P(a,.5,0),P(a,.6,.7),P(b,.6,.7),N);m.tri(base(0,0),P(a,.6,.7),[0,.75,0],P(b,.6,.7),[0,1,0]);if(l<2)for(let q=0;q<3;q++)m.quad(base(1,6,{two:1}),[...P(a+q,.1,.7),0,0],[...P(b+q,.4,.7),1,0],[...P(b+q,.5,1.3),1,1],[...P(a+q,.2,1.3),0,1],N)}return m}},
 {name:'sign',far:110,near:[25],shadowFar:60,build:l=>{const m=new Mesh();m.box(base(0,4),0,0,0,.07,2.6,.07);m.quad(base(0,7,{two:1}),[-.3,2,.05],[.3,2,.05],[.3,2.6,.05],[-.3,2.6,.05],[0,0,1]);if(!l)m.box(base(0,4),0,2,-.01,.64,.64,.02);return m}},
 {name:'kiosk glass',far:0,near:[45],shadowFar:120,build:l=>{const m=new Mesh();m.box(base(0,4),0,2.4,0,3,.2,2,0,true);m.box(base(2,5,{cast:0}),0,.1,0,2.8,2.3,1.8);if(!l)for(const s of [-1.4,1.4])for(const q of [-.9,.9])m.box(base(0,4),s,0,q,.08,2.4,.08);return m}}
]
function place(i,j){
 const r=rng((i+700)*15485863+(j+700)*32452843),centre=Math.max(0,1-Math.hypot(i,j)/9),rows=protoList.map(()=>[])
 for(let k=0;k<8;k++){rows[0].push([i*TILE+9,0,j*TILE+k*16+8,Math.PI/2,1]);rows[0].push([i*TILE+k*16+8,0,j*TILE+9,0,1])}
 for(let k=0,n=6+centre*70;k<n;k++)rows[1].push([i*TILE+10.5+r(),0,j*TILE+10+r()*110,r()*6.28,.95+r()*.1])
 for(let k=0,n=4+centre*90;k<n;k++)rows[2].push([i*TILE+10+r()*110,0,j*TILE+12+r()*2,r()*6.28,.8+r()*.5])
 for(let k=0,n=2+centre*20;k<n;k++)rows[3].push([i*TILE+10+r()*110,0,j*TILE+10+r()*110,r()*6.28,1])
 if(r()<.3+centre)rows[4].push([i*TILE+14,0,j*TILE+60,Math.PI/2,1])
 for(const l of rows)for(const p of l)p[1]=ground(p[0],p[2])
 return rows
}
function sets(i,j){
 const out=[],bytes=[];let off=0
 place(i,j).forEach((rows,proto)=>{
  if(!rows.length)return
  // Signs come as full matrices, a little tilted and stretched.
  const full=proto===3?1:0,stride=full?52:24,dv=new DataView(new ArrayBuffer(rows.length*stride)),b=[1e9,1e9,1e9,-1e9,-1e9,-1e9]
  rows.forEach(([x,y,z,yaw,s],k)=>{
   const o=k*stride,c=Math.cos(yaw),n=Math.sin(yaw)
   if(full)[c*s,.04,n*s,x, 0,s*1.1,0,y, -n*s,0,c*s,z].forEach((v,q)=>dv.setFloat32(o+q*4,v,true))
   else[x,y,z,yaw,s].forEach((v,q)=>dv.setFloat32(o+q*4,v,true))
   const t=o+stride-4;dv.setUint8(t,118+k%5*5);dv.setUint8(t+1,124);dv.setUint8(t+2,128);dv.setUint8(t+3,255)
   for(const [q,v] of [x,y,z].entries()){b[q]=Math.min(b[q],v-3);b[q+3]=Math.max(b[q+3],v+(q===1?8:3))}
  })
  out.push({proto,count:rows.length,off,full,cast:proto===4?0:1,box:b});bytes.push(new Uint8Array(dv.buffer));off+=dv.byteLength
 })
 const rows=new Uint8Array(off);let o=0;for(const b of bytes){rows.set(b,o);o+=b.length}
 return {sets:out,rows,count:out.reduce((s,q)=>s+q.count,0)}
}
function level0(i,j,detail){
 const m=new Mesh();groundMesh(m,i*TILE,j*TILE,TILE,2)
 for(let k=0;k<16;k++){const x=i*TILE+3.9,z=j*TILE+k*8+2,y=q=>ground(x,q)+.02;m.quad(base(3,7,{cast:0}),[x-.07,y(z+3),z+3],[x+.07,y(z+3),z+3],[x+.07,y(z),z],[x-.07,y(z),z],[0,1,0])}
 for(let k=0;k<12;k++){const x=i*TILE+20+k*6,z=j*TILE+12.5;m.quad(base(1,6,{two:1}),[x,ground(x,z),z,0,0],[x+6,ground(x+6,z),z,6,0],[x+6,ground(x+6,z)+1.1,z,6,1.1],[x,ground(x,z)+1.1,z,0,1.1],[0,0,1])}
 for(const b of houses(i,j,detail)){
  m.box(base(0,b.mat,{tint:b.tint}),b.x,b.y,b.z,b.w,b.h,b.d);m.box(base(0,3),b.x,b.y+b.h,b.z,b.w+.6,.25,b.d+.6)
  const rows=b.floors
  for(const [nx,nz,len,off] of [[0,1,b.w,b.d/2],[0,-1,b.w,b.d/2],[1,0,b.d,b.w/2],[-1,0,b.d,b.w/2]]){
   const cols=Math.max(1,Math.floor(len/2.4*Math.min(1,b.rich+.3)))
   for(let c=0;c<cols;c++)for(let f=0;f<rows;f++){
    const s=(c+.5)/cols*len-len/2,x=b.x+nx*off+(nz?s:0),z=b.z+nz*off+(nx?s:0),y=b.y+f*3+1.3,yaw=nz===1?0:nz===-1?Math.PI:nx===1?Math.PI/2:-Math.PI/2,X=(u,d)=>x+Math.cos(yaw)*u+Math.sin(yaw)*d,Z=(u,d)=>z-Math.sin(yaw)*u+Math.cos(yaw)*d
    m.quad(base(2,5,{cast:0}),[X(-.6,.03),y,Z(-.6,.03)],[X(.6,.03),y,Z(.6,.03)],[X(.6,.03),y+1.4,Z(.6,.03)],[X(-.6,.03),y+1.4,Z(-.6,.03)],[nx,0,nz])
    for(const [u,v,w,h] of [[-.65,0,.1,1.4],[.65,0,.1,1.4],[0,0,.06,1.4],[0,1.4,1.4,.1],[0,-.1,1.5,.1]])m.box(base(0,4,{small:w<.09?1:0}),X(u,.05),y+v,Z(u,.05),w,h,.1,yaw,true)
    if(b.rich>.8&&(c+f)%3===0)m.box(base(0,4,{small:1}),X(1,.2),y,Z(1,.2),.3,.25,.3,yaw,true)
   }
  }
 }
 return m
}
function level1(i,j){
 const m=new Mesh();groundMesh(m,i*TILE,j*TILE,TILE,0)
 for(const b of houses(i,j,1)){m.box(base(0,b.mat,{tint:b.tint}),b.x,b.y,b.z,b.w,b.h,b.d);m.box(base(0,3),b.x,b.y+b.h,b.z,b.w+.6,.25,b.d+.6)
  for(let f=0;f<b.floors;f++)for(const s of [1,-1])m.quad(base(0,5),[b.x-s*b.w*.4,b.y+f*3+1.3,b.z+s*(b.d/2+.03)],[b.x+s*b.w*.4,b.y+f*3+1.3,b.z+s*(b.d/2+.03)],[b.x+s*b.w*.4,b.y+f*3+2.7,b.z+s*(b.d/2+.03)],[b.x-s*b.w*.4,b.y+f*3+2.7,b.z+s*(b.d/2+.03)],[0,0,s])}
 for(const p of place(i,j)[0])m.box(base(0,4),p[0],p[1],p[2],.16,7,.16)
 return m
}
function level2(i,j){
 const m=new Mesh();groundMesh(m,i*512,j*512,512,0)
 for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(const h of houses(i*4+a,j*4+b,1))if(h.h>4)m.box(base(0,h.mat,{tint:h.tint}),h.x,h.y,h.z,h.w,h.h,h.d)
 return m
}
function make(job,detail){
 const {level,i,j}=job,lift=-32
 if(level===2)return pack(level2(i,j),i,j,2,[i*512-256,lift,j*512-256],1/64,512,16)
 const o=[i*TILE-64,lift,j*TILE-64]
 if(level===1)return pack(level1(i,j),i,j,1,o,1/256,TILE,1)
 const s=sets(i,j),r=pack(level0(i,j,detail),i,j,0,o,1/256,TILE,16,{sets:s.sets,rows:s.rows});r.rows=s.count
 return r
}
function prototypes(){
 const m=new Mesh(),head=[];let base0=null
 // All prototypes and levels in one container. Every level has its own origin.
 const all=[]
 protoList.forEach((p,n)=>p.near.concat(0).forEach((_,l)=>{const q=p.build(l);for(const t of q.t){t.key=0;t.proto=[n,l]}all.push([n,l,q])}))
 const parts=[],pos=[],mat=[],nor=[],uv=[],col=[],idx=[]
 for(const [n,l,q] of all){
  const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const t of q.t)for(const p of t.p)for(let c=0;c<3;c++){b[c]=Math.min(b[c],p[c]);b[c+3]=Math.max(b[c+3],p[c])}
  const step=1/4096,origin=[0,1,2].map(c=>Math.round((b[c]-.01)*4096)/4096),i0=idx.length,v0=mat.length,own=[]
  if(!l)head.push({name:protoList[n].name,box:b.map(v=>+v.toFixed(3)),near:protoList[n].near,far:protoList[n].far,shadowFar:protoList[n].shadowFar,levels:[],count:0})
  for(const cls of [0,1,2,3])for(const two of [0,1]){
   const list=q.t.filter(t=>t.cls===cls&&t.two===two);if(!list.length)continue
   const s=idx.length
   for(const t of list){const o=octEncode(...t.n);for(const p of t.p){pos.push(...[0,1,2].map(c=>Math.round((p[c]-origin[c])/step)));mat.push(t.mat);nor.push(...o);uv.push(p[3]??p[0],p[4]??p[1]);col.push(...t.tint,230);idx.push(mat.length-1)}}
   own.push({cls,two,cell:0,i0:s,ni:idx.length-s,v0,nv:mat.length-v0})
  }
  head[n].levels.push({base:origin,step,v0,nv:mat.length-v0,i0,ni:idx.length-i0,tris:(idx.length-i0)/3,parts:own})
 }
 const tile=encodeTile({i:0,j:0,level:-1,base:[0,0,0],step:1,parts,pos:Uint16Array.from(pos),mat:Uint16Array.from(mat),nor:Int16Array.from(nor),uv:Float32Array.from(uv),col:Uint8Array.from(col),idx:Uint32Array.from(idx),extra:{protos:head}})
 return {data:gzipSync(tile),raw:tile.length,head}
}
if(!isMainThread){
 const {jobs,out,detail}=workerData
 for(const job of jobs){const r=make(job,detail),file=job.level+'/'+job.i+'_'+job.j+'.zt';writeFileSync(out+'/'+file,r.data);parentPort.postMessage({level:job.level,i:job.i,j:job.j,file,bytes:r.data.length,raw:r.raw,tris:r.tris,verts:r.verts,rows:r.rows||0,box:r.box.map(v=>+v.toFixed(3)),hash:createHash('sha256').update(r.data).digest('hex').slice(0,16)})}
}else{
 const args=process.argv.slice(2),flag=(k,d)=>+(args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]??d),out=args.find(a=>!a.startsWith('--'))||'.venv/lab/city',size=flag('size',40),detail=flag('detail',1),t0=Date.now()
 rmSync(out,{recursive:true,force:true});for(const l of [0,1,2])mkdirSync(out+'/'+l,{recursive:true})
 const jobs=[],h=size/2
 for(let i=-h;i<h;i++)for(let j=-h;j<h;j++)for(const level of [0,1])jobs.push({level,i,j})
 for(let i=-h/4;i<h/4;i++)for(let j=-h/4;j<h/4;j++)jobs.push({level:2,i,j})
 // Heavy centre tiles first, dealt out to all threads.
 jobs.sort((a,b)=>a.level-b.level||Math.hypot(a.i,a.j)-Math.hypot(b.i,b.j))
 const n=Math.min(12,availableParallelism()),tiles=[]
 await Promise.all(Array.from({length:n},(_,k)=>new Promise((ok,no)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:{jobs:jobs.filter((_,q)=>q%n===k),out,detail}});w.on('message',m=>tiles.push(m));w.on('error',no);w.on('exit',ok)})))
 tiles.sort((a,b)=>a.level-b.level||a.i-b.i||a.j-b.j)
 const p=prototypes();writeFileSync(out+'/protos.zt',p.data)
 const sum=(l,k)=>tiles.filter(t=>t.level===l).reduce((s,t)=>s+t[k],0),stats=[0,1,2].map(l=>({level:l,files:tiles.filter(t=>t.level===l).length,bytes:sum(l,'bytes'),raw:sum(l,'raw'),tris:sum(l,'tris'),largest:Math.max(...tiles.filter(t=>t.level===l).map(t=>t.raw))}))
 const city={version:1,step:1/256,tile:TILE,bounds:[-h*TILE,-6,-h*TILE,h*TILE,60,h*TILE],materials:null,levels:[{level:0,size:128,cell:32},{level:1,size:128,cell:128},{level:2,size:512,cell:128}],tiles,
  protos:{file:'protos.zt',bytes:p.data.length,raw:p.raw,list:p.head.map(q=>({name:q.name,near:q.near,far:q.far,shadowFar:q.shadowFar,box:q.box,tris:q.levels.map(l=>l.tris)}))},stats}
 city.hash=createHash('sha256').update(JSON.stringify(tiles)).digest('hex').slice(0,16)
 writeFileSync(out+'/city.json',JSON.stringify(city))
 console.log('synthetic town in '+((Date.now()-t0)/1e3).toFixed(1)+' s');for(const s of stats)console.log(' level '+s.level+': '+s.files+' files, '+(s.bytes/1e6).toFixed(1)+' MB gzip, '+(s.raw/1e6).toFixed(1)+' MB raw, '+(s.tris/1e6).toFixed(2)+' M triangles, largest '+(s.largest/1e6).toFixed(2)+' MB')
}

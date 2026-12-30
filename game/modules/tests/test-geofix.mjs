// Old shells, hand-placed objects, buildings in the cuts and the M-18 bank.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {point} from './alije-data.js'
import {bayRuns} from './alije-roads.js'
import {inside,edgeDistance} from './street-building-geo.js'
import {reaches,retire,own} from './geo-shell.js'
import {seats} from './geo-seat.js'
import {footings} from './geo-bank.js'
import {m18Ways} from './sidewalks.js'
import {streetCut} from './highway.js'
import {oskova} from './mobility.js'
import {prepareFuel} from './fuel.js'
import {prepareMarkanova,markanova} from './markanova.js'
import {building} from './street-building.js'
const load=()=>JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url)))
const D=load(),{hypot,min,max}=Math

// ---- nothing placed by hand along Alije stands on a carriageway or in a house ------------------
const segment=(x,z,[a,b],[c,d])=>{const dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return hypot(a+dx*t-x,b+dz*t-z)}
const road=(x,z)=>{let d=1e9;for(const [k,w,p] of D.roads)if(k==='road')for(let j=1;j<p.length;j++)d=min(d,segment(x,z,p[j-1],p[j])-w/2);return d}
const files=await Promise.all([1,2,3,4,5].map(n=>import('./alije-'+n+'-data.js')))
const rect=(a,b,near,far)=>[[a,near],[b,near],[b,far],[a,far]].map(q=>{const p=point(...q);return [p.x,p.z]})
const built=[]
for(const b of files[3].buildings)if(b.id===undefined)built.push([b.name,rect(b.rect.from,b.rect.to,b.rect.near,b.rect.far)])
const L=files[4].leantos
for(const n of ['leanto1','leanto2','leanto3'])built.push([n,rect(...L[n],L.near,L.far)])
const mid=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]
for(const b of files[1].buildings)if(Array.isArray(b.footprint))built.push([b.id??b.name,b.footprint])
const near=D.blocks.filter(([p])=>{const c=mid(p);return c[0]>-150&&c[0]<450&&c[1]>-520&&c[1]<540})
const solids=[...built,...near.filter(([p,id])=>!built.some(([o,q])=>o===id||inside(q,...mid(p))||inside(p,...mid(q)))).map(([p,id])=>[id,p])]
let placed=0
for(const [n,data] of files.entries())for(const list of ['trees','props'])for(const t of data[list]||[]){
 if(t.pit||t.ref)continue
 const m=t.m??t.metres,o=t.off??t.offset
 if(typeof m!=='number'||typeof o!=='number')continue
 const p=point(m,o),label=`stretch ${n+1} ${t.kind||t.asset||t.type} at ${m}/${o}`
 assert(road(p.x,p.z)>.25,label+' stands on a road, '+road(p.x,p.z).toFixed(2))
 for(const [id,q] of solids)assert(!inside(q,p.x,p.z),label+' stands in '+id)
 placed++
}
// the explicit houses of stretch 4 leave the side streets open
for(const [name,q] of built)if(typeof name==='string')for(let i=0;i<4;i++)for(let k=0;k<=10;k++){
 const a=q[i],b=q[(i+1)%4],x=a[0]+(b[0]-a[0])*k/10,z=a[1]+(b[1]-a[1])*k/10
 assert(road(x,z)>.5,name+' reaches the carriageway, '+road(x,z).toFixed(2))
}
// and so do the marked parking bays
for(const r of bayRuns())for(let m=r.from;m<=r.to+.01;m+=.5)for(const o of [5.5,7,9]){
 const p=point(m,r.side*o)
 assert(road(p.x,p.z)>.25,`a marked bay at ${m} m lies on a carriageway, `+road(p.x,p.z).toFixed(2))
}

// ---- the solid and the walls of a former house go together ---------------------------------------
{
 const box=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]]
 assert(reaches(box(0,0,12,10),box(0,0,8,10))&&!reaches(box(0,0,8,10),box(0,0,8.2,10)))
 const d={blocks:[[box(0,0,12,10),7],[box(1,2,4,4),8],[box(40,0,5,5),9],[box(60,0,5,5),0],[box(70,0,5,5),0]],openSites:[],trees:[[4,5,6],[20,5,6]]}
 const wall=([a,b],[c,e])=>[a,0,b,c,0,e,c,6,e,a,0,b,c,6,e,a,6,b]
 const shell=p=>p.flatMap((a,i)=>wall(a,p[(i+1)%p.length]))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(d.blocks.flatMap(([p])=>shell(p))),3));g.computeBoundingSphere()
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial()),city={T,D:d,scene:new T.Scene(),ground:()=>0,mats:{},chunks:[[mesh,g.boundingSphere,false]],batchStreets:true,tex:{},pbr:{get:()=>new T.MeshStandardMaterial(),has:()=>true,maps:()=>null}}
 building(city,{id:7,name:'smaller',footprint:box(0,0,8,10),faces:[4,-20]})
 const left=(x0,x1)=>{const p=g.attributes.position;let n=0;for(let i=0;i<p.count;i+=3)if(p.getY(i)!==p.getY(i+1)||p.getY(i)!==p.getY(i+2)){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3;if(x>=x0&&x<=x1)n++}return n}
 assert.equal(left(-1,13),0,'old walls stand outside the new outline')
 assert.equal(left(39,46),8,'a neighbour lost walls')
 assert(d.openSites.includes(8)&&d.retired.has(8)&&!d.openSites.includes(7))
 assert.deepEqual(d.trees,[[20,5,6]],'a base tree stands inside the new house')
 own(d,8);assert(!d.openSites.includes(8)&&!d.retired.has(8)&&!retire(d,8))
 assert(!retire(d,0)&&!retire(d,'fuel-1'),'shared or unknown ids cannot be retired')
}

// ---- Markanova: no shell of the four former houses --------------------------------------------------
{
 const M=load(),W=load(),bin=readFileSync(new URL('../Assets/Street/mesh.bin',import.meta.url)),I=new Int32Array(bin.buffer,bin.byteOffset,bin.byteLength/4)
 prepareMarkanova(M,{links:[],doors:[],omit:[]},{facades:[],bg:[],highway:[],industrial:[]})
 const chunks=[],mats={};let s=0
 for(const [key,n,type] of M.parts){
  mats[key]??=Object.assign(new T.MeshStandardMaterial(),{name:key})
  if(!type){const p=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[3*i+k]=I[(i+s)*4+k]*.001
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.computeBoundingSphere();chunks.push([new T.Mesh(g,mats[key]),g.boundingSphere])}
  s+=n
 }
 const old=W.blocks.find(b=>b[1]===238691710)[0],count=()=>{let n=0;for(const [m] of chunks){if(!['ivory','apricot','blue','pink','cream','white','tile','rust','flat'].includes(m.material.name))continue;const p=m.geometry.attributes.position,end=m.geometry.drawRange.count===Infinity?p.count:min(p.count,m.geometry.drawRange.count);for(let i=0;i<end;i+=3){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;if((p.getX(i)!==p.getX(i+1)||p.getZ(i)!==p.getZ(i+1)||p.getY(i)!==p.getY(i+2))&&(inside(old,x,z)||edgeDistance(old,x,z)<.3))n++}}return n}
 assert(count()>20)
 const G=M.grid,ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j;return (G[j][i]*(1-a)+G[j][i+1]*a)*(1-b)+(G[j+1][i]*(1-a)+G[j+1][i+1]*a)*b}
 globalThis.document??={createElement:()=>({style:{},getContext:()=>new Proxy({measureText:()=>({width:10})},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:()=>true})})}
 markanova({T,D:M,scene:new T.Scene(),ground,mats,tex:{},chunks,exportParts:chunks.map(c=>c[0])})
 assert.equal(count(),0,'the shell of house 238691710 still stands')
}

// ---- buildings in the cuts move as one body -----------------------------------------------------------
{
 const G=D.grid,ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j;return oskova(x,z)+streetCut(x,z)+(G[j][i]*(1-a)+G[j][i+1]*a)*(1-b)+(G[j+1][i]*(1-a)+G[j+1][i+1]*a)*b}
 const cut=(x,z)=>oskova(x,z)+streetCut(x,z),seat=seats(D,ground);let n=0
 for(const id of [944848383,944848388,238964239,944706691]){
  const i=D.blocks.findIndex(b=>b[1]===id),p=D.blocks[i][0],sum=p.reduce((s,q,k)=>{const r=p[(k+1)%p.length];return s+q[0]*r[1]-r[0]*q[1]},0),ring=sum>0?[...p].reverse():p
  const c=mid([...new Map(p.map(q=>[q.join(),q])).values()]),base=ground(...c)-cut(...c),low=min(...p.map(q=>ground(...q)-cut(...q)))-.55
  // outward walls: the plinth, then the storey above it
  const wall=(a,b,y,h)=>[a[0],y,a[1],b[0],y,b[1],b[0],h,b[1],a[0],y,a[1],b[0],h,b[1],a[0],h,a[1]]
  const face=(y,h)=>new Float32Array(ring.flatMap((a,k)=>{const b=ring[(k+1)%ring.length],w=wall(a,b,y,h),nx=(w[4]-w[1])*(w[8]-w[2])-(w[5]-w[2])*(w[7]-w[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,nz=(w[3]-w[0])*(w[7]-w[1])-(w[4]-w[1])*(w[6]-w[0]),l=hypot(nx,nz)||1;return inside(p,mx-nx/l*.2,mz-nz/l*.2)?w:wall(b,a,y,h)}))
  const upper=face(base+.14,base+5),plinth=face(low,base+.14)
  seat.place(upper,'white');seat.place(plinth,'flat')
  const floors=[];for(let k=1;k<upper.length;k+=3)floors.push(upper[k])
  const tops=[...new Set(floors.map(v=>v.toFixed(2)))];assert.equal(tops.length,2,id+' is still tilted: '+tops)
  assert(Math.abs(min(...floors)-(base+.14+cut(...c)))<.01&&Math.abs(seat.shift(i)-cut(...c))<1e-9)
  for(const q of p){let foot=1e9;for(let k=0;k<plinth.length;k+=3)if(hypot(plinth[k]-q[0],plinth[k+2]-q[1])<.02)foot=min(foot,plinth[k+1]);assert(foot<ground(...q)-.25,id+' hangs over the ground')}
  n++
 }
 // a porch post 1.4 m in front of a wall keeps its shape and its foot stays in the ground
 {
  const p=D.blocks.find(b=>b[1]===944704834)[0],[a,b]=[p[0],p[1]],c=mid(p),l=hypot(b[0]-a[0],b[1]-a[1]);let nx=(b[1]-a[1])/l,nz=(a[0]-b[0])/l
  const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if((mx-c[0])*nx+(mz-c[1])*nz<0){nx=-nx;nz=-nz}
  const x=mx+nx*1.4,z=mz+nz*1.4,raw=ground(x,z)-cut(x,z),post=new T.BoxGeometry(.2,3,.2).toNonIndexed().translate(x,raw+1.2,z).attributes.position.array
  const before=post.slice();seat.place(post,'bark')
  const up=[];let foot=-1e9;for(let k=1;k<post.length;k+=3)if(before[k]>raw)up.push(post[k]-before[k]);else foot=max(foot,post[k]-ground(post[k-1],post[k+1]))
  assert(max(...up)-min(...up)<.001&&Math.abs(up[0]-cut(...c))<.05,'a porch post is torn');assert(foot<-.2,'a porch post floats')
 }
 const rows={links:[[D.blocks.findIndex(b=>b[1]===238965721),0,0,0,0,0,0,0,7]],doors:[]};seat.rows(rows,{facades:[]});assert(rows.links[0][8]<4.5)
 assert.equal(n,4)
}

// ---- the M-18 bank stops in front of walls ----------------------------------------------------------------
{
 const path=m18Ways(D).flatMap((w,i)=>w[2].slice(i?1:0)),room=footings(D,path)
 for(const id of [-177754,239022523,238965726,966828262]){const p=D.blocks.find(b=>b[1]===id)[0];for(const q of p)assert(room(q[0],q[1],5)<1e-6,id+' stands in the bank')}
 for(let j=0;j<path.length;j+=3)assert.equal(room(...path[j],0)>.99,true,'the shoulder sinks')
}

// ---- fuel stations keep every row of D.blocks -------------------------------------------------------------
{
 const F=load(),ids=F.blocks.map(b=>b[1]);prepareFuel(F);prepareFuel(F)
 // the level yards of m18-strip.js are added behind them, so the old row numbers hold
 assert.deepEqual(F.blocks.slice(0,ids.length).map(b=>b[1]),ids)
 for(const id of [885024105,885025216,966830326,123452436,222765620,238964241])assert(F.openSites.includes(id)&&F.retired.has(id))
 // OptiMax: its outline carried a dressed house until 23 December, the shop has its own solid
 assert.equal(F.openSites.length,new Set(F.openSites).size)
}
console.log('PASS',placed,'street objects clear of roads and houses, old shells gone with their solids, 4 buildings level in the cuts, bank stops at walls, block rows stable')

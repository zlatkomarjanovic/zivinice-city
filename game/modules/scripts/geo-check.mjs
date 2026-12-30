// Geographic validator. Rules, limits and usage: geo-check.md.
//   node geo-check.mjs                 full town after every module, about 25 s
//   node geo-check.mjs --base          data only, before a build, about 5 s
//   --accept                           write the current numbers as the new baseline
//   --ratchet                          lower the baseline where things improved, never raise it
//   --roads=file.json | --roads=off    try road overrides in memory
//   --seeds                            rewrite forest-bad-seeds.json
//   --with-seeds                       count as if forest.js used that file already
//   --out=dir  --quiet
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {availableParallelism} from 'node:os'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {roadArea} from './road-marks.js'
import {ring,area,box,apart,centroid,inside,edge,segmentRing,clip,width,Grid,parallel,strip,meet,pointSegment,lengthOf} from './geo-math.mjs'
const {abs,min,max,hypot,floor,ceil,round,cos,sin,PI}=Math

// Town rectangle of the audit: x east, z south.
export const TOWN=[-1060,-1460,920,1140]
const inTown=(x,z)=>x>=TOWN[0]&&x<=TOWN[2]&&z>=TOWN[1]&&z<=TOWN[3]
// check: [what the value measures, unit, limit, weight in the list of the worst]
export const RULES={
 R1:['centreline inside a building','m',.05,9],
 R2:['building inside a carriageway, depth','m',.25,6],
 R3:['free carriageway missing to 3.0 m','m',0,5],
 L1:['lane or drive line closer than 0.95 m to a building, by','m',0,4],
 R4:['asphalt, path or sidewalk under a building','m2',.5,3],
 R5:['sidewalk on a carriageway','m2',2,1],
 B1:['two buildings overlap','m2',.05,4],
 S1:['old wall left without collision','m2',4,7],
 S2:['collision without visible geometry','m2',9,5],
 T1:['tree, lamp or prop inside a building or on a carriageway, depth','m',0,4],
 T2:['woodland tree inside a building or on a road, depth','m',0,2],
 N1:['network fault','m',0,5],
 E1:['home walk or door through another building','m2',.05,3],
 H1:['floor below the terrain','m',1.1,4],
 H2:['wall base above the terrain','m',.02,6],
 H3:['floor line tilted','m',.15,5],
 H4:['dressed skin apart from its shell','m',.2,4],
 D1:['identity','rows',0,8],
 M1:['painted edge line on the carriageway of another road, depth','m',.05,1],
 O1:['window behind a door, or its frame through a dressed wall','m2',.02,5]
}
const WARN={gap:.48,bury:.4,plinth:.9}

// ---- worker: visible area inside each solid -------------------------------------------------------
if(!isMainThread&&workerData?.census)census()
function census(){
 const {jobs,pos,idx,mats,polys,starts,n,grid,cut0}=workerData
 const P=new Float32Array(pos),I=new Uint32Array(idx),M=new Float64Array(mats),Q=new Float64Array(polys),S=new Uint32Array(starts),G=new Float32Array(grid)
 const {x0,z0,step,nx,nz}=cut0,size=16,bins=new Map(),rings=[]
 for(let i=0;i<n;i++){
  const p=[];for(let k=S[i];k<S[i+1];k+=2)p.push([Q[k],Q[k+1]])
  rings.push(p);const b=box(p,.4)
  for(let u=floor(b[0]/size);u<=floor(b[2]/size);u++)for(let v=floor(b[1]/size);v<=floor(b[3]/size);v++){const k=u*8192+v,l=bins.get(k);if(l)l.push(i);else bins.set(k,[i])}
 }
 const out=new Float64Array(n)
 const land=(x,z)=>{const u=max(0,min(nx-1.001,(x-x0)/step)),v=max(0,min(nz-1.001,(z-z0)/step)),i=u|0,j=v|0,a=u-i,b=v-j;return (G[j*nx+i]*(1-a)+G[j*nx+i+1]*a)*(1-b)+(G[j*nx+nx+i]*(1-a)+G[j*nx+nx+i+1]*a)*b}
 for(const [p0,i0,count,m0,inst] of jobs)for(let q=0;q<inst;q++){
  const m=m0+q*16
  // Skip an instance whose origin is far from every footprint.
  if(inst>1&&!bins.has(floor(M[m+12]/size)*8192+floor(M[m+14]/size)))continue
  for(let i=0;i+2<count;i+=3){
   const a=p0+3*I[i0+i],b=p0+3*I[i0+i+1],c=p0+3*I[i0+i+2]
   const X=(P[a]+P[b]+P[c])/3,Y=(P[a+1]+P[b+1]+P[c+1])/3,Z=(P[a+2]+P[b+2]+P[c+2])/3
   const x=M[m]*X+M[m+4]*Y+M[m+8]*Z+M[m+12],z=M[m+2]*X+M[m+6]*Y+M[m+10]*Z+M[m+14],list=bins.get(floor(x/size)*8192+floor(z/size))
   if(!list)continue
   const y=M[m+1]*X+M[m+5]*Y+M[m+9]*Z+M[m+13],h=land(x,z)
   if(y<h+.45||y>h+60)continue
   let ar=-1
   for(const s of list){
    if(out[s]>40||!(inside(rings[s],x,z)||edge(rings[s],x,z)<.4))continue
    if(ar<0){
     const e=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],f=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]]
     const ux=M[m]*e[0]+M[m+4]*e[1]+M[m+8]*e[2],uy=M[m+1]*e[0]+M[m+5]*e[1]+M[m+9]*e[2],uz=M[m+2]*e[0]+M[m+6]*e[1]+M[m+10]*e[2]
     const vx=M[m]*f[0]+M[m+4]*f[1]+M[m+8]*f[2],vy=M[m+1]*f[0]+M[m+5]*f[1]+M[m+9]*f[2],vz=M[m+2]*f[0]+M[m+6]*f[1]+M[m+10]*f[2]
     ar=.5*hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)
    }
    out[s]+=ar
   }
  }
 }
 parentPort.postMessage(out)
}
export async function visible(state,solids,baseTris,threads){
 const {T,scene,chunks,ground}=state,base=new Set(chunks.map(c=>c[0])),geos=new Map(),jobs=[],mats=[]
 let np=0,ni=0
 const register=g=>{
  let r=geos.get(g);if(r)return r
  const p=g.attributes.position;r={g,p:np,i:ni,n:g.index?g.index.count:p.count};np+=p.count*3;ni+=r.n;geos.set(g,r);return r
 }
 const im=new T.Matrix4(),M=new T.Matrix4()
 scene.traverse(o=>{
  if(!o.isMesh||base.has(o)||/tree|Drve|Trav|grass|embank|sidewalk|trotoar/i.test(o.name))return
  const p=o.geometry?.attributes?.position;if(!p?.count)return
  const r=register(o.geometry),many=o.isInstancedMesh?o.count:1
  if(r.n*many>6e6)return
  jobs.push([r.p,r.i,r.n,mats.length,many])
  if(!o.isInstancedMesh)mats.push(...o.matrixWorld.elements)
  else for(let q=0;q<many;q++){o.getMatrixAt(q,im);mats.push(...M.multiplyMatrices(o.matrixWorld,im).elements)}
 })
 const bp=np;np+=baseTris.length
 const nb=baseTris.length/3,bi=ni;ni+=nb
 const pos=new SharedArrayBuffer(np*4),idx=new SharedArrayBuffer(ni*4),P=new Float32Array(pos),I=new Uint32Array(idx)
 for(const r of geos.values()){
  const p=r.g.attributes.position
  if(p.isInterleavedBufferAttribute||p.itemSize!==3||!(p.array instanceof Float32Array))for(let i=0;i<p.count;i++){P[r.p+3*i]=p.getX(i);P[r.p+3*i+1]=p.getY(i);P[r.p+3*i+2]=p.getZ(i)}
  else P.set(p.array.subarray(0,p.count*3),r.p)
  if(r.g.index)I.set(r.g.index.array.subarray(0,r.n),r.i);else for(let i=0;i<r.n;i++)I[r.i+i]=i
 }
 P.set(baseTris,bp);for(let i=0;i<nb;i++)I[bi+i]=i
 const unit=mats.length;mats.push(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)
 for(let i=0;i<nb;i+=60000)jobs.push([bp,bi+i,min(60000,nb-i),unit,1])
 const mb=new SharedArrayBuffer(mats.length*8);new Float64Array(mb).set(mats)
 const flat=solids.flatMap(s=>s.p.flat()),pb=new SharedArrayBuffer(flat.length*8);new Float64Array(pb).set(flat)
 const sb=new SharedArrayBuffer((solids.length+1)*4),SS=new Uint32Array(sb);solids.forEach((s,i)=>{SS[i+1]=SS[i]+s.p.length*2})
 const cut0={x0:-4000,z0:-3000,step:10,nx:801,nz:601},gb=new SharedArrayBuffer(cut0.nx*cut0.nz*4),G=new Float32Array(gb)
 for(let j=0;j<cut0.nz;j++)for(let i=0;i<cut0.nx;i++)G[j*cut0.nx+i]=ground(cut0.x0+i*10,cut0.z0+j*10)
 // Largest jobs first, always to the emptiest thread.
 const parts=Array.from({length:threads},()=>({jobs:[],n:0}))
 for(const j of jobs.sort((a,b)=>b[2]*b[4]-a[2]*a[4])){const t=parts.reduce((a,b)=>b.n<a.n?b:a);t.jobs.push(j);t.n+=j[2]*j[4]}
 const res=await Promise.all(parts.map(t=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{census:true,jobs:t.jobs,pos,idx,mats:mb,polys:pb,starts:sb,n:solids.length,grid:gb,cut0}});w.once('message',ok);w.once('error',no)})))
 return solids.map((_,i)=>res.reduce((s,r)=>s+r[i],0))
}

// ---- footprints -------------------------------------------------------------------------------------
export function solidsOf(state,{prepared=false}={}){
 const {T,D,raw,origin,shape}=state,open=new Set(D.openSites),first=new Map(raw.map(([id,p])=>[id,p]))
 const tris=p=>{const c=p.map(q=>new T.Vector2(q[0],q[1]));return T.ShapeUtils.triangulateShape(c,[]).map(t=>t.map(i=>p[i]))}
 return D.blocks.map((b,i)=>{
  const p=ring(b[0]),mapped=origin.get(b)==='map',[x,z]=p.length>2?centroid(p):p[0]||[0,0],o=mapped?first.get(b[1]):null
  let t
  return {i,id:b[1],p,mapped,x,z,box:box(p),area:abs(area(p)),open:open.has(b[1])||p.length<3,file:origin.get(b),shape:shape.get(b)||null,
   // A map footprint that some module rewrote no longer describes the old walls.
   changed:!!o&&(ring(o).length!==p.length||ring(o).some((q,k)=>hypot(q[0]-p[k][0],q[1]-p[k][1])>.05)),
   // Two rows can carry one id (the split passage), so a module or repeated row is named by place.
   name:mapped?String(b[1]):`${origin.get(b)}@${round(x)},${round(z)}`,
   get tris(){return t??=tris(p)}}
 })
}
export function waysOf(D){return D.roads.map(([kind,w,path,name,bridge],i)=>({i,kind,w,path,name,bridge,box:box(path,w/2)}))}
function overlap(a,b,points){let s=0;for(const t of a)for(const u of b){const c=clip(t,u);if(c.length>2){const k=abs(area(c));if(k>1e-6){s+=k;points?.push(...c)}}}return s}

// ---- checks -------------------------------------------------------------------------------------------
export function roadChecks(state,solids,ways,out){
 const live=solids.filter(s=>!s.open),grid=new Grid(24);live.forEach(s=>grid.add(s.box,s))
 const pairs=[]
 for(const r of ways){
  if(r.kind!=='road'||r.bridge)continue
  const quads=strip(r.path,r.w),near=new Set();r.path.forEach((p,i)=>{if(i)for(const s of grid.near(box([p,r.path[i-1]],r.w/2+1)))near.add(s)})
  const rule=state.network.rules[r.i]
  // traffic.js: two lanes at 0.218 of the width, one line on narrow one-way streets.
  const offsets=r.w<4.8||rule?.dir&&r.w<6.2?[0]:[-r.w*.218,r.w*.218],lines=offsets.map(o=>o?parallel(r.path,o):r.path)
  let worst=null
  for(const s of near){
   if(apart(s.box,[r.box[0]-1,r.box[1]-1,r.box[2]+1,r.box[3]+1]))continue
   let d=1e9,at,long=0,mid
   for(let i=1;i<r.path.length;i++){const q=segmentRing(r.path[i-1],r.path[i],s.p);if(q.length&&(!mid||q.length>mid.length))mid=q;long+=q.length;if(q.d<d){d=q.d;at=q.at}}
   const depth=r.w/2-d
   if(long>RULES.R1[2])out('R1',{ids:[s.name],road:r.i,x:mid.at[0],z:mid.at[1],value:long,town:s.x,name:r.name})
   if(depth>0){
    const pts=[];let a=0;for(const q of quads)a+=overlap([q],s.tris,pts)
    const c=pts.length?[pts.reduce((t,q)=>t+q[0],0)/pts.length,pts.reduce((t,q)=>t+q[1],0)/pts.length]:at
    if(a>.001)pairs.push({s,r,depth,area:a,centre:long,x:c[0],z:c[1]})
    if(depth>RULES.R2[2]&&a>.5)out('R2',{ids:[s.name],road:r.i,x:c[0],z:c[1],value:depth,area:a,name:r.name})
   }else if(-depth<WARN.gap)out('R2',{ids:[s.name],road:r.i,x:at[0],z:at[1],value:-depth,name:r.name,warn:true,note:'gap under the player margin'})
   let lane=1e9,lat,through=0
   for(const l of lines)for(let i=1;i<l.length;i++){const q=segmentRing(l[i-1],l[i],s.p);through+=q.length;if(q.d<lane||q.length){lane=q.d;lat=q.at}}
   if(lane<.95)out('L1',{ids:[s.name],road:r.i,x:lat[0],z:lat[1],value:.95-lane,area:through,name:r.name,note:through?'line runs through the building':r.w<4.8?'drive line':'lane'})
  }
  // Free width between the walls on both sides, measured across the road every metre.
  if(near.size&&inTown(r.path[0][0],r.path[0][1])){
   const side=[...near]
   for(let i=1;i<r.path.length;i++){
    const a=r.path[i-1],b=r.path[i],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)continue
    const nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L,seg=side.filter(s=>!apart(s.box,box([a,b],r.w/2)))
    if(seg.length)for(let k=.5;k<L;k++){
     const x=a[0]+(b[0]-a[0])*k/L,z=a[1]+(b[1]-a[1])*k/L
     let left=r.w/2,right=r.w/2,who=new Set(),blocked=false
     for(const s of seg){
      if(inside(s.p,x,z)){blocked=true;who.add(s.name);continue}
      for(let e=0,f=s.p.length-1;e<s.p.length;f=e++){
       const u=meet([x,z],[x+nx*r.w/2,z+nz*r.w/2],s.p[f],s.p[e]),v=meet([x,z],[x-nx*r.w/2,z-nz*r.w/2],s.p[f],s.p[e])
       if(u!==null&&u*r.w/2<right){right=u*r.w/2;who.add(s.name)}
       if(v!==null&&v*r.w/2<left){left=v*r.w/2;who.add(s.name)}
      }
     }
     const free=blocked?0:left+right
     if(who.size&&free<(worst?.free??min(3,r.w-.01)))worst={free,x,z,who:[...who]}
    }
   }
   if(worst)out('R3',{ids:worst.who.slice(0,2),road:r.i,x:worst.x,z:worst.z,value:3-worst.free,name:r.name,note:'free '+worst.free.toFixed(2)+' m of '+r.w})
  }
 }
 return pairs
}
function buildings(solids,out){
 const live=solids.filter(s=>!s.open&&s.area>=9),grid=new Grid(24);live.forEach(s=>grid.add(s.box,s))
 for(const a of live)for(const b of grid.near(a.box)){
  if(b.i<=a.i||apart(a.box,b.box))continue
  const pts=[],s=overlap(a.tris,b.tris,pts);if(s<.05)continue
  const d=width(pts),own=!a.mapped||!b.mapped||a.changed||b.changed,c=[pts.reduce((t,q)=>t+q[0],0)/pts.length,pts.reduce((t,q)=>t+q[1],0)/pts.length]
  out('B1',{ids:[a.name,b.name],x:c[0],z:c[1],value:s,area:d,files:[a.file,b.file,a.shape,b.shape],warn:!own&&!(s>1&&d>.3),note:own?'module building':'map only'})
 }
}
// Points: [x,z,name]. `rows` go into solids and carriageways.
function pointCheck(solids,ways,{paths=false}={}){
 const sg=new Grid(16),rg=new Grid(16)
 for(const s of solids)if(!s.open)sg.add(s.box,s)
 for(const r of ways)if(!r.bridge&&(r.kind==='road'||paths))for(let i=1;i<r.path.length;i++)rg.add(box([r.path[i-1],r.path[i]],r.w/2+1),[r,r.path[i-1],r.path[i]])
 return (x,z,wall=0,kerb=0)=>{
  let best=null
  for(const s of sg.at(x,z)){
   if(x<s.box[0]-wall||x>s.box[2]+wall||z<s.box[1]-wall||z>s.box[3]+wall)continue
   const e=edge(s.p,x,z),d=inside(s.p,x,z)?e+wall:wall-e
   if(d>0&&d>(best?.d||0))best={d,s}
  }
  for(const [r,a,b] of rg.at(x,z)){
   const d=r.w/2+(r.kind==='road'?kerb:min(kerb,.5))-pointSegment(x,z,a,b)
   if(d>0&&d>(best?.d||0)&&!best?.s)best={d,r}
  }
  return best
 }
}
const hs=n=>{n=sin(n*127.1+311.7)*43758.5453;return n-floor(n)}
// Second copy of every wood tree, as forest.js places it. +1 is the original offset, -1 mirrored.
export const jitter=(w,sign=1)=>{const s=w[0]*1.3+w[1]*.7+17.1;return [w[0]+sign*(hs(s)-.5)*15,w[1]+sign*(hs(s+1)-.5)*15]}
export function badSeeds(state,solids,ways){
 // Roads count both where the map has them and where an override moves them.
 const hit=pointCheck(solids,[...ways,...waysOf({roads:state.rawRoads})],{paths:true}),mirror=[],skip=[],clear=(x,z)=>!hit(x,z,1.5,1)
 state.woods.forEach((w,i)=>{
  if(clear(...jitter(w)))return
  if(clear(...jitter(w,-1)))mirror.push(i);else skip.push(i)
 })
 return {mirror,skip}
}
async function plants(state,solids,ways,out,full,tried){
 const hit=pointCheck(solids,ways),{locate}=await import('./alije-data.js')
 const say=(check,kind,x,z,h,extra={})=>out(check,{ids:[h.s?h.s.name:'road '+h.r.i,kind],road:h.r?.i,x,z,value:h.d,name:h.r?.name,note:kind+(h.s?' in a building':' on a carriageway'),...extra})
 // forest.js does not draw the generic trees near the surveyed street.
 for(const [x,z] of state.D.trees){const h=hit(x,z);if(h&&locate(x,z).distance>=18)say('T1','tree',x,z,h)}
 for(const [x,z] of state.D.props){const h=hit(x,z);if(h)say('T1','street lamp point',x,z,h)}
 const forest=readFileSync(new URL('./forest.js',import.meta.url),'utf8'),used=tried||/forest-bad-seeds/.test(forest)
 const file=join(state.assets,'Street','forest-bad-seeds.json'),known=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{mirror:[],skip:[]}
 const mir=new Set(known.mirror),skip=new Set(known.skip)
 state.woods.forEach((w,i)=>{
  const near=locate(w[0],w[1]).distance<18;if(near)return
  const a=hit(w[0],w[1]);if(a)say('T2','wood tree',w[0],w[1],a)
  if(used&&skip.has(i))return
  const q=jitter(w,used&&mir.has(i)?-1:1),b=hit(...q)
  if(b)say('T2','wood copy',q[0],q[1],b)
 })
 if(!full)return
 // Everything a module put down by hand under a kit name.
 const v=new state.T.Vector3(),flush=/drain_grate|manhole|barrier|guardrail|light_cobra|sign_|signal_|pole_banners|bus_shelter/
 const test=(name,x,z)=>{
  if(!/^(tree_|prop_|retail_lamp_post|fuel_bin|plant_)/.test(name))return
  const h=hit(x,z);if(!h||h.r&&flush.test(name)||h.d<.02)return
  say('T1',name,x,z,h)
 }
 state.scene.traverse(o=>{
  const rows=o.userData.placements
  if(rows)for(const [x,y,z] of rows){v.set(x,y,z).applyMatrix4(o.matrixWorld);test(o.name.slice(6),v.x,v.z)}
  else if(!o.isMesh&&state.kit.has(o.name)&&!state.kit.has(o.parent?.name)){v.setFromMatrixPosition(o.matrixWorld);if(o.visible)test(o.name,v.x,v.z)}
 })
}
function networkChecks(ways,out){
 const list=ways.filter(r=>r.kind==='road'||r.kind==='path'),key=p=>round(p[0]*20)*400000+round(p[1]*20),node=new Map(),parent=new Map(list.map(r=>[r.i,r.i]))
 const find=a=>{while(parent.get(a)!==a){parent.set(a,parent.get(parent.get(a)));a=parent.get(a)}return a}
 const degree=new Map()
 for(const r of list){
  const ringed=key(r.path[0])===key(r.path.at(-1))
  r.path.forEach((p,j)=>{const k=key(p);if(!node.has(k))node.set(k,new Set());node.get(k).add(r.i);degree.set(k,(degree.get(k)||0)+(!ringed&&(j===0||j===r.path.length-1)?1:2))})
 }
 for(const s of node.values()){const [a,...rest]=s;for(const b of rest)parent.set(find(b),find(a))}
 const grid=new Grid(24);for(const r of list)for(let i=1;i<r.path.length;i++)grid.add(box([r.path[i-1],r.path[i]],3),[r,r.path[i-1],r.path[i]])
 const size=new Map();for(const r of list)size.set(find(r.i),(size.get(find(r.i))||0)+lengthOf(r.path))
 const main=[...size].reduce((a,b)=>b[1]>a[1]?b:a)[0],edgeOf=p=>abs(p[0])>3950||abs(p[1])>2950
 const reach=(p,skip,group)=>{let best={d:1e9};for(const [o,a,b] of grid.near(box([p],8))){if(o.i===skip||group!==undefined&&find(o.i)===group)continue;const d=pointSegment(p[0],p[1],a,b);if(d<best.d)best={d,o}}return best}
 const seen=new Set()
 for(const r of list){
  const g=find(r.i);if(g===main||seen.has(g))continue
  const parts=list.filter(o=>find(o.i)===g);if(!parts.some(o=>o.path.some(p=>inTown(...p))))continue
  seen.add(g)
  let best={d:1e9},at=parts[0].path[0];for(const o of parts)for(const p of [o.path[0],o.path.at(-1)]){const q=reach(p,-1,g);if(q.d<best.d){best=q;at=p}}
  out('N1',{ids:['component '+min(...parts.map(o=>o.i))],road:parts[0].i,x:at[0],z:at[1],value:best.d<1e9?best.d:99,note:`${parts.length} way(s) apart from the network, nearest way ${best.o?.i??'none'}`})
 }
 for(const r of list)for(const p of [r.path[0],r.path.at(-1)]){
  if(degree.get(key(p))!==1||edgeOf(p))continue
  const q=reach(p,r.i);if(q.d<3&&find(r.i)===main)out('N1',{ids:['end '+r.i,'way '+q.o.i],road:r.i,x:p[0],z:p[1],value:q.d,note:'dead end just short of another way'})
 }
 for(const r of list)for(let i=1;i<r.path.length;i++)for(const [o,a,b] of grid.near(box([r.path[i-1],r.path[i]]))){
  if(o.i<=r.i||r.bridge||o.bridge)continue
  const t=meet(r.path[i-1],r.path[i],a,b);if(t===null)continue
  const x=r.path[i-1][0]+(r.path[i][0]-r.path[i-1][0])*t,z=r.path[i-1][1]+(r.path[i][1]-r.path[i-1][1])*t,shared=w=>w.path.some(p=>hypot(p[0]-x,p[1]-z)<=.1)
  if(!shared(r)||!shared(o))out('N1',{ids:['way '+r.i,'way '+o.i],road:r.i,x,z,value:1,note:'crossing without a shared vertex'})
 }
}
function identity(state,out){
 const {D,raw}=state,count=new Map();for(const [id] of raw)count.set(id,0)
 for(const [,id] of D.blocks)if(count.has(id))count.set(id,count.get(id)+1)
 for(const [id,n] of count)if(n>1){const p=D.blocks.find(b=>b[1]===id)[0];out('D1',{ids:[String(id)],x:p[0][0],z:p[0][1],value:n-1,note:'id used '+n+' times'})}
 let moved=0,first=-1;raw.forEach(([id],i)=>{if(D.blocks[i]?.[1]!==id){moved++;if(first<0)first=i}})
 if(moved)out('D1',{ids:['index'],x:raw[first][1][0][0],z:raw[first][1][0][1],value:moved,note:`rows no longer at their map index, first ${first}`})
}
export function surfaces(state,solids,ways,out){
 const grid=new Grid(16);for(const s of solids)if(!s.open)grid.add(s.box,s)
 const under=new Map(),add=(kind,t)=>{
  const b=box(t);if(abs(area(t))<1e-5)return
  for(const s of grid.near(b)){if(apart(s.box,b))continue;const a=overlap([t],s.tris);if(a>0){const k=kind+'|'+s.i,o=under.get(k)||{s,kind,a:0};o.a+=a;under.set(k,o)}}
 }
 for(const [m] of state.chunks){
  const kind=m.material?.name;if(kind!=='road'&&kind!=='path')continue
  let p=m.geometry.attributes.position.array;const ix=m.geometry.index
  // an edited chunk drops triangles from its index and keeps the vertices
  if(ix){const q=new Float32Array(ix.count*3);for(let i=0;i<ix.count;i++)for(let k=0;k<3;k++)q[3*i+k]=p[3*ix.array[i]+k];p=q}
  for(let i=0;i<p.length;i+=9)add(kind==='road'?'asphalt':'path',[[p[i],p[i+2]],[p[i+3],p[i+5]],[p[i+6],p[i+8]]])
 }
 const {points,tri}=state.walkData,at=i=>[points[3*i]/100,points[3*i+1]/100]
 const roads=new Grid(16),on=new Map()
 for(const r of ways)if(r.kind==='road'&&!r.bridge)for(const q of strip(r.path,r.w))roads.add(box(q),[r,q,box(q)])
 for(let i=0;i<tri.length;i+=3){
  const t=[at(tri[i]),at(tri[i+1]),at(tri[i+2])];add('sidewalk',t)
  const b=box(t);for(const [r,q,c] of roads.near(b)){if(apart(b,c))continue;const g=clip(t,q);if(g.length<3)continue;const a=abs(area(g));if(a>1e-5){const o=on.get(r.i)||{r,a:0,big:0};o.a+=a;if(a>o.big){o.big=a;[o.x,o.z]=g[0]}on.set(r.i,o)}}
 }
 for(const {s,kind,a} of under.values())if(a>RULES.R4[2])out('R4',{ids:[s.name,kind],x:s.x,z:s.z,value:a,note:kind})
 for(const {r,a,x,z} of on.values())if(a>RULES.R5[2])out('R5',{ids:[],road:r.i,x,z,value:a,name:r.name})
}
function entrances(state,solids,out){
 const {housingData,raw}=state,grid=new Grid(16),own=new Map();for(const s of solids){if(!s.open)grid.add(s.box,s);if(s.mapped)own.set(s.id,s)}
 for(const [i,x,z,a,step,rx,rz,w] of housingData.links){
  const id=raw[i]?.[0],s=own.get(id);if(!s||s.open||s.changed)continue
  const ex=x+cos(a)*step,ez=z+sin(a)*step
  if(hypot(rx-ex,rz-ez)<.05)continue
  for(const q of strip([[ex,ez],[rx,rz]],w))for(const o of grid.near(box(q))){
   if(o.id===id||apart(o.box,box(q)))continue
   const k=overlap(o.tris,[q]);if(k>RULES.E1[2])out('E1',{ids:[String(id),o.name],x:ex,z:ez,value:k,note:'home walk'})
  }
 }
}
// ---- the transformed mesh -----------------------------------------------------------------------------
export function walls(state){
 const flat=new Set(state.flat),pos=[],kinds=[]
 for(const [m] of state.chunks){
  const k=m.material?.name;if(!k||flat.has(k)||m.visible===false)continue
  const p=m.geometry.attributes.position.array,ix=m.geometry.index?.array,n=ix?ix.length:p.length/3
  const range=m.geometry.drawRange.count
  for(let i=0;i+2<min(n,range);i+=3){
   const a=3*(ix?ix[i]:i),b=3*(ix?ix[i+1]:i+1),c=3*(ix?ix[i+2]:i+2)
   if(p[a]===p[b]&&p[a+2]===p[b+2]&&p[b]===p[c]&&p[b+2]===p[c+2]&&(p[a+1]===p[b+1]||p[b+1]===p[c+1]))continue
   pos.push(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[c],p[c+1],p[c+2]);kinds.push(k)
  }
 }
 return {pos:Float32Array.from(pos),kinds}
}
export function leftovers(state,solids,base,out){
 const now=new Map();for(const s of solids)if(s.mapped)now.set(s.id,now.has(s.id)?{...s,twice:true}:s)
 const cover=new Grid(16);for(const s of solids)if(!s.open)cover.add([s.box[0]-.6,s.box[1]-.6,s.box[2]+.6,s.box[3]+.6],s)
 const watch=new Grid(16),list=[]
 for(const [id,p0] of state.raw){
  const s=now.get(id);if(s&&!s.open&&!s.changed||s?.twice)continue
  const p=ring(p0),r={id,p,t:[],gone:!s,open:!!s?.open};list.push(r);watch.add(box(p,.3),r)
 }
 const {pos}=base
 for(let i=0;i<pos.length;i+=9){
  const x=(pos[i]+pos[i+3]+pos[i+6])/3,z=(pos[i+2]+pos[i+5]+pos[i+8])/3,near=watch.at(x,z);if(!near.length)continue
  const e=[pos[i+3]-pos[i],pos[i+4]-pos[i+1],pos[i+5]-pos[i+2]],f=[pos[i+6]-pos[i],pos[i+7]-pos[i+1],pos[i+8]-pos[i+2]]
  const nx=e[1]*f[2]-e[2]*f[1],ny=e[2]*f[0]-e[0]*f[2],nz=e[0]*f[1]-e[1]*f[0],a=hypot(nx,ny,nz)/2
  if(a<1e-5||abs(ny)/(2*a)>=.2)continue
  for(const r of near)if(inside(r.p,x,z)||edge(r.p,x,z)<=.3)r.t.push([min(pos[i+1],pos[i+4],pos[i+7]),max(pos[i+1],pos[i+4],pos[i+7]),x,z,a])
 }
 for(const r of list){
  if(!r.t.length)continue
  const low=r.t.map(t=>t[0]).sort((a,b)=>a-b)[floor(r.t.length*.05)]
  let free=0,big=0,at
  for(const [y0,y1,x,z,a] of r.t){
   if(y0>=low+2.2||y1<=low+1)continue
   if(cover.at(x,z).some(s=>inside(s.p,x,z)||edge(s.p,x,z)<=.55))continue
   free+=a;if(a>big){big=a;at=[x,z]}
  }
  if(free>RULES.S1[2])out('S1',{ids:[String(r.id)],x:at[0],z:at[1],value:free,note:r.gone?'footprint removed':r.open?'open site':'footprint rewritten'})
 }
}
export function heights(state,solids,out){
 const {ground,land,D,T}=state,g=D.grid,clamp=T.MathUtils.clamp
 const plain=(x,z)=>{const u=clamp(x/20+210,0,419.999),v=clamp(z/20+210,0,419.999),i=u|0,j=v|0,a=u-i,b=v-j;return (g[j][i]*(1-a)+g[j][i+1]*a)*(1-b)+(g[j+1][i]*(1-a)+g[j+1][i+1]*a)*b}
 const own=new Map();for(const s of solids)if(s.mapped)own.set(s.id,s)
 const corners=new Map(),list=[],key=(a,b)=>a*400000+b
 for(const [id,p0] of state.raw){
  const s=own.get(id);if(!s||s.open||s.changed)continue
  // city.py: floor at the mean of the corners + 0.14, base 0.55 below the lowest corner.
  const p=ring(p0),cx=p0.reduce((t,q)=>t+q[0]/p0.length,0),cz=p0.reduce((t,q)=>t+q[1]/p0.length,0),floor0=plain(cx,cz)+.14,mid=ground(cx,cz)-plain(cx,cz)
  const h={id,p,cx,cz,s,rows:p.map(([x,z])=>({x,z,a:floor0+ground(x,z)-plain(x,z),b:floor0+mid,top:null,off:1e9,low:1e9}))};list.push(h)
  for(const r of h.rows){const i=round(r.x*20),j=round(r.z*20);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=key(i+a,j+b),l=corners.get(k);if(l)l.push(r);else corners.set(k,[r])}}
 }
 for(const [m] of state.chunks){
  if(m.material?.name!=='flat')continue
  let p=m.geometry.attributes.position.array;const ix=m.geometry.index
  // an edited chunk drops triangles from its index and keeps the vertices
  if(ix){const q=new Float32Array(ix.count*3);for(let i=0;i<ix.count;i++)for(let k=0;k<3;k++)q[3*i+k]=p[3*ix.array[i]+k];p=q}
  for(let i=0;i<p.length;i+=3){
   const l=corners.get(key(round(p[i]*20),round(p[i+2]*20)));if(!l)continue
   for(const r of l){const y=p[i+1],d=min(abs(y-r.a),abs(y-r.b));if(d<r.off){r.off=d;r.top=y}if(y<r.low&&y>min(r.a,r.b)-9)r.low=y}
  }
 }
 const dress=readFileSync(new URL('./homes-dress.js',import.meta.url),'utf8'),skinRule=/const base=ground\(cx,cz\)/.test(dress)
 const exclude=new Set((/const exclude=new Set\(\[([^\]]*)\]/.exec(dress)?.[1]||'').split(',').map(Number)),kind=state.kinds
 let measured=0,missing=0
 for(const h of list){
  const ok=h.rows.filter(r=>r.off<.3);if(ok.length<h.rows.length*.7||ok.length<3){missing++;continue}
  measured++
  const top=h.rows.map(r=>r.off<.3?r.top:null),tilt=max(...ok.map(r=>r.top))-min(...ok.map(r=>r.top)),name=[String(h.id)]
  if(tilt>RULES.H3[2])out('H3',{ids:name,x:h.cx,z:h.cz,value:tilt})
  let bury=-9,at,show=-9,st,gap=-9,gt
  for(let k=0;k<h.p.length;k++){
   const q=(k+1)%h.p.length;if(top[k]===null||top[q]===null)continue
   const a=h.p[k],b=h.p[q],n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])))
   for(let t=0;t<n;t++){
    const f=t/n,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,l=land(x,z),y=top[k]+(top[q]-top[k])*f,low=h.rows[k].low+(h.rows[q].low-h.rows[k].low)*f
    if(l-y>bury){bury=l-y;at=[x,z]}
    if(y-l>show){show=y-l;st=[x,z]}
    if(low-l>gap){gap=low-l;gt=[x,z]}
   }
  }
  if(!at)continue
  if(bury>WARN.bury)out('H1',{ids:name,x:at[0],z:at[1],value:bury,warn:bury<=RULES.H1[2]})
  if(gap>RULES.H2[2])out('H2',{ids:name,x:gt[0],z:gt[1],value:gap,note:'air under the wall'})
  else if(show>WARN.plinth)out('H2',{ids:name,x:st[0],z:st[1],value:show,warn:true,note:'plinth exposed'})
  if(skinRule&&kind.get(h.id)==='house'&&!exclude.has(h.id)){
   const skin=land(h.cx,h.cz)+.14,d=max(...ok.map(r=>abs(r.top-skin)))
   if(d>RULES.H4[2])out('H4',{ids:name,x:h.cx,z:h.cz,value:d})
  }
 }
 return {measured,missing,skinRule}
}

// ---- painted lines -------------------------------------------------------------------------------------------
// Edge lines of the base mesh that lie in the carriageway of a second road: a line across the mouth
// of a side street or through a junction. A face counts as an edge line when it runs along the edge
// of a road, so bays, crossings and centre lines are left out. One row per place.
export function strayLines(state){
 const roads=roadArea(state.D.roads),found=[]
 for(const [m] of state.chunks){
  if(m.material?.name!=='stripe')continue
  const g=m.geometry,p=g.attributes.position.array,ix=g.index?.array,n=ix?ix.length:p.length/3
  for(let i=0;i<n;i+=3){
   const t=[0,1,2].map(j=>{const k=3*(ix?ix[i+j]:i+j);return [p[k],p[k+2]]}),x=(t[0][0]+t[1][0]+t[2][0])/3,z=(t[0][1]+t[1][1]+t[2][1])/3
   let ux=0,uz=0,l=0;for(const [a,b] of [[0,1],[1,2],[2,0]]){const d=hypot(t[b][0]-t[a][0],t[b][1]-t[a][1]);if(d>l)l=d,ux=(t[b][0]-t[a][0])/d,uz=(t[b][1]-t[a][1])/d}
   if(l<.05)continue
   // The road whose edge this is. Where two edges fall together the line belongs to both.
   const own=new Set()
   for(const s of roads.near(x,z)){const u=(x-s.x)*s.dx+(z-s.z)*s.dz,v=abs((z-s.z)*s.dx-(x-s.x)*s.dz);if(s.r.w>=5&&abs(v-s.r.h)<.12&&u>-s.e0-.2&&u<s.L+s.e1+.2&&(abs(ux*s.dx+uz*s.dz)>.97||l<.3))own.add(s.r)}
   if(!own.size)continue
   const deep=[...own].map(r=>[max(...[...t,[x,z]].map(q=>roads.depth(q[0],q[1],r))),r]).sort((a,b)=>a[0]-b[0])[0]
   if(deep[0]<=RULES.M1[2])continue
   const same=found.find(f=>f.road===deep[1].i&&hypot(f.x-x,f.z-z)<9)
   if(!same)found.push({road:deep[1].i,x,z,value:deep[0]});else if(deep[0]>same.value)Object.assign(same,{x,z,value:deep[0]})
  }
 }
 return found
}

// ---- allow list and baseline ------------------------------------------------------------------------------
export function allowed(row,list){
 return list.find(a=>a.check.split(' ').includes(row.check)&&(!a.max||row.value<=a.max)
  &&(!a.ids||a.ids.every(id=>row.ids.some(r=>r===String(id)||r.startsWith(String(id)+'@')||r==='road '+id||row.road===id)))
  &&(!a.files||row.files&&[0,1].every(k=>a.files.includes(row.files[k])||a.files.includes(row.files[k+2])))
  &&(!a.near||hypot(row.x-a.near[0],row.z-a.near[1])<=a.near[2]))
}
const place=r=>r.ids.some(s=>s.includes('@'))||r.check[0]==='T'
const same=(a,b)=>{
 if(a.check!==b.check||(a.road??-1)!==(b.road??-1)&&!place(a))return false
 const x=a.ids.map(s=>s.replace(/@.*/,'')).sort().join('|'),y=b.ids.map(s=>s.replace(/@.*/,'')).sort().join('|')
 return x===y&&(!place(a)||hypot(a.x-b.x,a.z-b.z)<6)
}
export function compare(rows,baseline){
 const left=new Map();for(const b of baseline){const l=left.get(b.check);if(l)l.push(b);else left.set(b.check,[b])}
 const bad=[]
 for(const r of rows){
  if(r.warn||r.allow)continue
  const l=left.get(r.check)||[],k=l.findIndex(b=>same(r,b)),limit=RULES[r.check][2]
  if(k<0){r.state='new';bad.push(r);continue}
  const b=l.splice(k,1)[0]
  // Ten percent, and never less than the rounding of the input coordinates.
  r.was=b.value;r.state=r.value>b.value+max(.1*b.value,.02)?'worse':r.value<b.value*.98?'better':'same'
  if(r.state==='worse')bad.push(r)
 }
 return {bad,fixed:[...left.values()].flat()}
}

// ---- run ----------------------------------------------------------------------------------------------------
export async function check({baseOnly=false,roads,overrides=false,seeds=false,threads=min(8,max(2,availableParallelism()-2)),log=()=>{}}={}){
 const t0=performance.now(),times={},mark=n=>{times[n]=round(performance.now()-t0);log(`${(times[n]/1000).toFixed(1)} s ${n}`)}
 const G=await import('./geo-state.mjs'),state=await(baseOnly?G.base:G.full)({roads,overrides})
 state.assets=G.ASSETS
 state.kinds=new Map(JSON.parse(readFileSync(join(G.ASSETS,'recipe.json'),'utf8')).buildings.map(b=>[b[0],b[5]]))
 mark('replay')
 const rows=[],out=(check,r)=>{
  for(const k of ['x','z'])r[k]=round(r[k]*100)/100
  r.value=round(r.value*1000)/1000
  if(r.area!==undefined)r.area=round(r.area*100)/100
  rows.push({check,...r})
 }
 const solids=solidsOf(state),ways=waysOf(state.D)
 roadChecks(state,solids,ways,out);mark('roads')
 buildings(solids,out);networkChecks(ways,out);identity(state,out);entrances(state,solids,out);mark('buildings and network')
 await plants(state,solids,ways,out,!baseOnly,seeds);mark('plants')
 let heightInfo=null
 if(!baseOnly){
  const base=walls(state);mark('walls')
  const seen=visible(state,solids,base.pos,threads)
  surfaces(state,solids,ways,out);mark('surfaces')
  for(const f of strayLines(state))out('M1',{ids:['line'],...f})
  // Doors and windows of one wall, house-openings.js. A frame that comes out through a skin counts whole.
  {const {openingFaults}=await import('./house-openings.js'),{homeHooks}=await import('./homes-hooks.js'),r=openingFaults({...state,dress:homeHooks.dress}),id=h=>['b'+(state.D.blocks[h]?.[1]??h)]
   for(const f of r.faults)out('O1',{ids:id(f.house),x:f.x,z:f.z,value:f.area});for(const f of r.poking)out('O1',{ids:id(f.house),x:f.x,z:f.z,value:1,note:'frame through the dressing'})}
  leftovers(state,solids,base,out);heightInfo=heights(state,solids,out);mark('heights')
  const a=await seen
  // Landmark models are drawn from the kit, which is a stand-in here.
  const drawn=new Set();for(const f of ['landmark-kit.js','landmark-gallery.js','landmark-sites.js'])if(existsSync(join(G.SOURCE,f)))for(const m of readFileSync(join(G.SOURCE,f),'utf8').matchAll(/\b\d{8,10}\b/g))drawn.add(+m[0])
  solids.forEach((s,i)=>{if(!s.open&&s.area>=9&&a[i]<4)out('S2',{ids:[s.name],x:s.x,z:s.z,value:s.area,warn:drawn.has(s.id),note:'visible '+a[i].toFixed(1)+' m2'+(drawn.has(s.id)?', landmark model':'')})})
  mark('visible geometry')
 }
 for(const r of rows){const [,,limit,weight]=RULES[r.check];r.town=inTown(r.x,r.z);r.score=round((r.warn?.1:1)*(r.town?1:.6)*weight*min(12,r.value/max(limit,.25))*10)/10}
 rows.sort((a,b)=>b.score-a.score)
 return {rows,state,solids,ways,times,heightInfo}
}
export const summary=rows=>Object.keys(RULES).map(c=>{const l=rows.filter(r=>r.check===c&&!r.allow),f=l.filter(r=>!r.warn);return {check:c,fail:f.length,town:f.filter(r=>r.town).length,warn:l.length-f.length,allowed:rows.filter(r=>r.check===c&&r.allow).length,worst:f.reduce((m,r)=>max(m,r.value),0),sum:round(f.reduce((s,r)=>s+r.value,0)*10)/10}})

async function main(){
 const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3),flag=n=>process.argv.includes('--'+n)
 const file=n=>join(fileURLToPath(new URL('.',import.meta.url)),n),baseOnly=flag('base'),outDir=arg('out')||file('../Deliverables')
 const pick=arg('roads'),result=await check({baseOnly,seeds:flag('with-seeds'),overrides:!!pick&&pick!=='off',roads:pick==='off'?null:pick?JSON.parse(readFileSync(pick,'utf8')).roads:undefined,log:flag('quiet')?()=>{}:m=>console.log(m)})
 const {rows,state,solids,ways,times,heightInfo}=result
 if(flag('seeds')){
  const s=badSeeds(state,solids,ways),f=join(state.assets,'Street','forest-bad-seeds.json')
  writeFileSync(f,JSON.stringify({note:'Indices into landscape.json woods whose second copy (forest.js) lands in a building +1.5 m, on a road +1 m, a path +0.5 m, water or rail. mirror: use the negated offset. skip: draw no copy. Written by geo-check.mjs --seeds.',count:state.woods.length,...s})+'\n')
  console.log('forest-bad-seeds.json: mirror',s.mirror.length,'skip',s.skip.length)
 }
 const allow=JSON.parse(readFileSync(file('geo-allow.json'),'utf8')).rows;let used=new Set()
 for(const r of rows){const a=allowed(r,allow);if(a){r.allow=a.reason;used.add(a)}}
 const bf=file('geo-baseline.json'),all=existsSync(bf)?JSON.parse(readFileSync(bf,'utf8')):{},mode=baseOnly?'base':'full',slim=r=>({check:r.check,ids:r.ids,...(r.road===undefined?{}:{road:r.road}),x:r.x,z:r.z,value:r.value})
 const {bad,fixed}=compare(rows,all[mode]?.rows||[])
 const table=summary(rows),failed=state.log.filter(l=>l.error)
 if(!flag('quiet'))console.table(Object.fromEntries(table.map(({check,...r})=>[check+' '+RULES[check][0],r])))
 console.log('40 worst'+(baseOnly?' (data only)':''))
 rows.filter(r=>!r.allow&&!r.warn).slice(0,40).forEach((r,i)=>console.log(String(i+1).padStart(2),r.check,r.value+' '+RULES[r.check][1],r.ids.join(' / ')+(r.road===undefined?'':' road '+r.road),`at ${r.x}, ${r.z}`,r.area===undefined?'':'('+r.area+')',r.note||'',r.state&&r.state!=='same'?'['+r.state+']':''))
 for(const l of failed)console.log('MODULE FAILED IN THE REPLAY',l.name,l.error)
 for(const c of (state.complaints||[]).slice(0,8))console.log('module message:',c)
 for(const a of allow)if(!used.has(a)&&!baseOnly)console.log('allow row no longer needed:',JSON.stringify(a.ids||a.files),a.reason)
 if(heightInfo&&!heightInfo.skinRule)console.log('H4 skipped: homes-dress.js no longer sets the skin with ground(cx,cz)')
 if(!flag('no-files')){
  mkdirSync(outDir,{recursive:true})
  const stem=join(outDir,baseOnly?'geo-check-base':'geo-check')
  writeFileSync(stem+'.json',JSON.stringify({made:new Date().toISOString(),mode,roadOverrides:state.hooked?'app.js':state.fitted?'in memory':'none',times,heights:heightInfo,summary:table,modules:state.log,new:bad.length,fixed,rows},null,1))
  const cell=v=>{v=String(v??'');return /[;"\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v}
  writeFileSync(stem+'.csv','\ufeff'+[['check','level','state','ids','road','street','x','z','town','value','unit','baseline','area','score','note'],...rows.map(r=>[r.check,r.allow?'allowed':r.warn?'warn':'fail',r.state||'',r.ids.join(' '),r.road,r.name,r.x,r.z,r.town?1:0,r.value,RULES[r.check][1],r.was,r.area,r.score,r.allow||r.note])].map(l=>l.map(cell).join(';')).join('\r\n')+'\r\n')
 }
 const live=rows.filter(r=>!r.warn&&!r.allow)
 if(flag('accept')||flag('ratchet')){
  const keep=flag('accept')?live.map(slim):live.filter(r=>r.state&&r.state!=='new').map(r=>({...slim(r),value:r.state==='better'?r.value:r.was}))
  all[mode]={made:new Date().toISOString().slice(0,10),rows:keep}
  writeFileSync(bf,'{\n'+Object.entries(all).map(([k,v])=>`"${k}":{"made":"${v.made}","rows":[\n${v.rows.map(r=>JSON.stringify(r)).join(',\n')}\n]}`).join(',\n')+'\n}\n')
  console.log('baseline',mode,keep.length,'rows')
 }
 console.log(`${live.length} faults (${live.filter(r=>r.town).length} in town), ${bad.length} new or worse, ${fixed.length} gone since the baseline, ${round(performance.now()/100)/10} s`)
 for(const r of bad.slice(0,30))console.log(' ',r.state,r.check,r.value,r.was===undefined?'':'was '+r.was,r.ids.join(' / '),r.road===undefined?'':'road '+r.road,`at ${r.x}, ${r.z}`,r.note||'')
 process.exitCode=(bad.length||failed.length)&&!flag('accept')?1:0
}
if(isMainThread&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()

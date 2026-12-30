// Five detail levels for every street car, cooked from the Blender car assets
// into ../Assets/Kit/car_fleet.glb (read by fleet.js).
//   node prepare-cars.mjs [model ...] [--sheet=folder] [--into] [--out=file]
// Without a name everything is cooked. --into cooks the named models only and
// takes the others from the present car_fleet.glb. --far cooks levels 2 to 4
// of open models only (with --lite also level 1), --cache=folder keeps the measured skin between such runs.
// Levels hold about 25000, 6000, 1500, 450 and 130 triangles with wheels.
// Cars from openly licensed models (blender/car_open.py, node WHEEL) hold
// about 38000, 9000, 2200, 500 and 130 and keep the wheel of their own source.
// 0 and 1: the authored mesh without the triangles nobody can see from the
//   street, then a quadric edge collapse that keeps the material borders.
// 2 to 4: one closed skin measured by rays from outside the car. Loose panels
//   cannot be collapsed that far without holes, a closed skin can.
// Every vertex carries its material kind, so a level is a single draw.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
const KIT='../Assets/Kit/'
export const MODELS=['golf2','passat','golf6','golf7','x1','q5','x6','tiguan','golf4','octavia','merc','clio','astra','van','truck','bus','italia','huracan','q8',
 'a3','bmw4','e34','e46','q7','duster','tucson','superb','felicia','zastava','punto','fiat126','jetta','scania']
const PAINT=0,GLASS=1,TRIM=2,METAL=3,HEAD=4,TAIL=5,RUBBER=6,PLATE=7
// Only on the first level: upholstery, polished plastic, brake disc, the clear
// lens of a head lamp and the red one of a rear lamp. The last figure of the
// number stays the family that dents and wrecks know.
const CLOTH=8,GLOSS=12,LENS=14,RED=15,clear=k=>k===GLASS||k>=LENS
const STOCK=[24600,5900,1500,450,130],OPEN=[38000,9000,3000,500,130]
const {abs,min,max,hypot,floor,round,sqrt,PI,sin,cos}=Math

const files=new Map()
async function load(name){
 if(!files.has(name)){
  const b=readFileSync(KIT+name+'.glb')
  files.set(name,(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')).scene)
 }
 return files.get(name)
}
function kindOf(name,near){
 const [base,tint]=name.split('|')
 if(near&&tint==='#1c1d1f')return CLOTH
 if(near&&tint==='#08090a')return GLOSS
 if(base==='car_paint')return PAINT
 if(base==='glass_car')return GLASS
 if(base==='car_head')return HEAD
 if(base==='car_tail')return TAIL
 if(base==='chrome'||base==='steel'||base==='aluminium')return METAL
 if(base==='rubber')return RUBBER
 if(tint==='#ecebe2')return PLATE
 return TRIM
}
// A triangle soup: nine coordinates, nine normals, a kind, a colour and the
// baked occlusion of the three corners per triangle.
const isOpen=async name=>!!(await load(name)).getObjectByName('WHEEL')
async function soup(name,lod){
 const scene=await load(name),root=scene.getObjectByName(lod==='WHEEL'?lod:'LOD'+lod)||scene.getObjectByName('LOD0')
 root.updateMatrixWorld(true)
 const inv=new T.Matrix4().copy(root.matrixWorld).invert(),M=new T.Matrix4(),N=new T.Matrix3(),v=new T.Vector3(),c=new T.Color()
 const out=[],near=lod===0&&await isOpen(name)
 root.traverse(o=>{
  if(!o.isMesh)return
  const mat=o.material.name,base=mat.split('|')[0]
  // The clear lens cover would hide the lamp behind a second glass.
  if(base==='glass')return
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,a=g.attributes.color,ix=g.index
  M.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(M)
  const kind=kindOf(mat,near),tint=mat.split('|')[1]
  if(tint)c.set(tint);else c.copy(o.material.color)
  if(base==='car_reverse')c.setRGB(.82,.84,.86)
  if(kind===RUBBER)c.setRGB(.022,.023,.025)
  for(let i=0,m=ix?ix.count:p.count;i<m;i+=3){
   const t={p:[],n:[],o:[],k:kind,c:[c.r,c.g,c.b],plate:kind===PLATE||tint==='#1d3f8f'}
   if(near){if(tint==='#c4580f')t.amber=true;if(base==='car_reverse')t.white=true}
   for(let j=0;j<3;j++){
    const q=ix?ix.getX(i+j):i+j
    v.fromBufferAttribute(p,q).applyMatrix4(M);t.p.push(v.x,v.y,v.z)
    v.fromBufferAttribute(n,q).applyMatrix3(N).normalize();t.n.push(v.x,v.y,v.z)
    t.o.push(a?a.getX(q):1)
   }
   // The source cars have the blue field of the plate at the same side in front
   // and behind, so one of them is on the wrong end. The shader draws its own.
   if(tint==='#1d3f8f'&&t.p[2]<0&&t.p.every((q,i)=>i%3||q>-.27&&q<-.19))t.c=[.74,.74,.7]
   out.push(t)
  }
 })
 return out
}
async function markers(name){
 const out=[]
 ;(await load(name)).getObjectByName('LOD0').traverse(o=>{if(/^wheel_[FR][LR]$/.test(o.name))out.push(o.position.toArray())})
 return out
}
const area=t=>{
 const p=t.p,ax=p[3]-p[0],ay=p[4]-p[1],az=p[5]-p[2],bx=p[6]-p[0],by=p[7]-p[1],bz=p[8]-p[2]
 return hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2
}
function faceNormal(p){
 const ax=p[3]-p[0],ay=p[4]-p[1],az=p[5]-p[2],bx=p[6]-p[0],by=p[7]-p[1],bz=p[8]-p[2]
 const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=hypot(x,y,z)||1
 return [x/l,y/l,z/l]
}
// Orthographic depth buffer from many street and drone directions. Counts the
// pixels each triangle owns on its front and on its back.
export function raster(tris,views,{size=420,skip,cull}={}){
 const front=new Uint32Array(tris.length),back=new Uint32Array(tris.length)
 let far=0
 for(const t of tris)for(let j=0;j<9;j+=3)far=max(far,hypot(t.p[j],t.p[j+1]-.7,t.p[j+2]))
 const k=size/(2*far),depth=new Float32Array(size*size),id=new Int32Array(size*size)
 let last
 const drawn=[],flat=new Float64Array(tris.length*9)
 for(let i=0;i<tris.length;i++)if(!(skip&&skip(tris[i]))){flat.set(tris[i].p,drawn.length*9);drawn.push(i)}
 const X=new Float64Array(3),Y=new Float64Array(3),Z=new Float64Array(3)
 for(const [az,el] of views){
  depth.fill(-1e9);id.fill(-1)
  // r right, u up, f towards the eye
  const f=[sin(az)*cos(el),sin(el),cos(az)*cos(el)],r=[cos(az),0,-sin(az)]
  const u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]]
  for(let e=0;e<drawn.length;e++){
   const i=drawn[e]
   for(let j=0;j<3;j++){
    const x=flat[9*e+3*j],y=flat[9*e+3*j+1]-.7,z=flat[9*e+3*j+2]
    X[j]=(x*r[0]+z*r[2])*k+size/2;Y[j]=size/2-(x*u[0]+y*u[1]+z*u[2])*k
    Z[j]=x*f[0]+y*f[1]+z*f[2]
   }
   const det=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
   if(abs(det)<1e-9||cull&&det>0)continue
   const x0=max(0,Math.ceil(min(X[0],X[1],X[2])-.5)),x1=min(size-1,floor(max(X[0],X[1],X[2])-.5)),y0=max(0,Math.ceil(min(Y[0],Y[1],Y[2])-.5)),y1=min(size-1,floor(max(Y[0],Y[1],Y[2])-.5))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x+.5-X[0],py=y+.5-Y[0]
    const b=(px*(Y[2]-Y[0])-(X[2]-X[0])*py)/det,c=((X[1]-X[0])*py-px*(Y[1]-Y[0]))/det
    if(b<0||c<0||b+c>1)continue
    const z=Z[0]+b*(Z[1]-Z[0])+c*(Z[2]-Z[0]),q=y*size+x
    if(z>depth[q]){depth[q]=z;id[q]=i}
   }
  }
  for(let q=0;q<id.length;q++)if(id[q]>=0){
   const n=tris[id[q]].f||(tris[id[q]].f=faceNormal(tris[id[q]].p))
   if(n[0]*f[0]+n[1]*f[1]+n[2]*f[2]>=0)front[id[q]]++;else back[id[q]]++
  }
  last={id,depth,f,r,u,k}
 }
 return {front,back,last,size}
}
const ring=(n,els)=>els.flatMap(e=>Array.from({length:n},(_,i)=>[(i+.5*(e>.2))*2*PI/n,e]))
const VIEWS=[...ring(20,[-.05,.12]),...ring(14,[.42]),...ring(9,[.85]),[0,1.5]]
// Remove what never shows and turn single sheets that show their back.
function visible(tris,through,fine){
 const s=raster(tris,VIEWS,{size:fine?860:420,skip:through&&(t=>clear(t.k))}),out=[]
 if(fine){
  // A triangle smaller than a pixel may miss every view. It stays when it
  // touches one that was seen, or a dense surface would get pin holes.
  const at=(t,j)=>round(t.p[j]*4e3)+','+round(t.p[j+1]*4e3)+','+round(t.p[j+2]*4e3),front=new Set(),back=new Set()
  tris.forEach((t,i)=>{for(let j=0;j<9;j+=3){if(s.front[i]>2)front.add(at(t,j));if(s.back[i]>2)back.add(at(t,j))}})
  tris.forEach((t,i)=>{
   if(s.front[i]+s.back[i]>=2)return
   if([0,3,6].some(j=>front.has(at(t,j))))s.front[i]=2
   else if([0,3,6].some(j=>back.has(at(t,j))))s.back[i]=4
  })
 }
 for(let i=0;i<tris.length;i++){
  const t=tris[i]
  if(through&&clear(t.k)){t.seen=50;out.push(t);continue}
  const a=s.front[i],b=s.back[i]
  if(a+b<2)continue
  t.seen=a+b
  // Behind clear glass the material draws both sides, the inner one dark.
  // A downloaded skin that is wound the wrong way shows its back outside
  // and only a glimpse of its front through the windows: that one is turned.
  if(through&&a&&!(fine&&b>a)){out.push(t);continue}
  if(a>=b*.06&&!(fine&&through&&b>a))out.push(t)
  if(b>a*.06&&b>3)out.push({...t,p:[...t.p.slice(0,3),...t.p.slice(6,9),...t.p.slice(3,6)],n:[...t.n.slice(0,3),...t.n.slice(6,9),...t.n.slice(3,6)].map(v=>-v),o:[t.o[0],t.o[2],t.o[1]],f:null,seen:b})
 }
 return out
}

// Quadric edge collapse (Garland and Heckbert) on welded positions. Borders
// between materials and open edges get planes of their own, so windows, lamps
// and panel outlines keep their shape while flat areas disappear first.
export function simplify(tris,target,{half=false,border=6,open=border,weld=2e3}={}){
 const ids=new Map(),P=[],F=[],K=[],mats=[]
 const put=(x,y,z)=>{
  const key=round(x*weld)+','+round(y*weld)+','+round(z*weld)
  let i=ids.get(key)
  if(i===undefined){i=P.length;ids.set(key,i);P.push([x,y,z])}
  return i
 }
 for(const t of tris){
  const p=t.p,a=put(p[0],p[1],p[2]),b=put(p[3],p[4],p[5]),c=put(p[6],p[7],p[8])
  if(a===b||b===c||a===c)continue
  F.push([a,b,c]);K.push(t.k*100+(t.side||0));mats.push(t)
 }
 const n=P.length,Q=Array.from({length:n},()=>new Float64Array(10)),of=Array.from({length:n},()=>[]),stamp=new Uint32Array(n),dead=new Uint8Array(n),gone=new Uint8Array(F.length)
 const plane=(q,a,b,c,d,w)=>{q[0]+=w*a*a;q[1]+=w*a*b;q[2]+=w*a*c;q[3]+=w*a*d;q[4]+=w*b*b;q[5]+=w*b*c;q[6]+=w*b*d;q[7]+=w*c*c;q[8]+=w*c*d;q[9]+=w*d*d}
 const flat=f=>[...P[f[0]],...P[f[1]],...P[f[2]]]
 const edges=new Map()
 F.forEach((f,i)=>{
  const t=flat(f),nn=faceNormal(t),w=max(1e-9,area({p:t})),d=-(nn[0]*t[0]+nn[1]*t[1]+nn[2]*t[2])
  for(const v of f){plane(Q[v],...nn,d,w);of[v].push(i)}
  for(let j=0;j<3;j++){
   const a=f[j],b=f[(j+1)%3],key=a<b?a*n+b:b*n+a
   if(!edges.has(key))edges.set(key,[])
   edges.get(key).push(i)
  }
 })
 const middle=v=>half&&abs(P[v][0])<1e-4
 for(const [key,fs] of edges){
  const a=floor(key/n),b=key%n
  if(fs.length===2&&K[fs[0]]===K[fs[1]])continue
  if(half&&middle(a)&&middle(b))continue
  const e=[P[b][0]-P[a][0],P[b][1]-P[a][1],P[b][2]-P[a][2]],l2=e[0]**2+e[1]**2+e[2]**2
  for(const i of fs){
   const nn=faceNormal(flat(F[i])),x=e[1]*nn[2]-e[2]*nn[1],y=e[2]*nn[0]-e[0]*nn[2],z=e[0]*nn[1]-e[1]*nn[0],l=hypot(x,y,z)||1
   const d=-(x*P[a][0]+y*P[a][1]+z*P[a][2])/l
   for(const v of [a,b])plane(Q[v],x/l,y/l,z/l,d,l2*(fs.length===1?open:border))
  }
 }
 const err=(q,p)=>{const [x,y,z]=p;return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9]}
 const heap=[]
 const less=(i,j)=>heap[i].c<heap[j].c
 function push(e){
  heap.push(e);let i=heap.length-1
  while(i){const p=(i-1)>>1;if(!less(i,p))break;[heap[i],heap[p]]=[heap[p],heap[i]];i=p}
 }
 function pop(){
  const top=heap[0],e=heap.pop()
  if(heap.length){
   heap[0]=e;let i=0
   for(;;){let m=i,l=2*i+1,r=l+1;if(l<heap.length&&less(l,m))m=l;if(r<heap.length&&less(r,m))m=r;if(m===i)break;[heap[i],heap[m]]=[heap[m],heap[i]];i=m}
  }
  return top
 }
 const q=new Float64Array(10)
 function candidate(a,b){
  for(let i=0;i<10;i++)q[i]=Q[a][i]+Q[b][i]
  const A=P[a],B=P[b],list=[A,B,A.map((v,i)=>(v+B[i])/2)]
  // Solve for the point of least error, kept close to the edge.
  const m=q[0]*(q[4]*q[7]-q[5]*q[5])-q[1]*(q[1]*q[7]-q[5]*q[2])+q[2]*(q[1]*q[5]-q[4]*q[2])
  const l=hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])
  if(abs(m)>1e-14){
   const s=[-(q[3]*(q[4]*q[7]-q[5]*q[5])-q[1]*(q[6]*q[7]-q[5]*q[8])+q[2]*(q[6]*q[5]-q[4]*q[8]))/m,
    -(q[0]*(q[6]*q[7]-q[5]*q[8])-q[3]*(q[1]*q[7]-q[5]*q[2])+q[2]*(q[1]*q[8]-q[6]*q[2]))/m,
    -(q[0]*(q[4]*q[8]-q[6]*q[5])-q[1]*(q[1]*q[8]-q[6]*q[2])+q[3]*(q[1]*q[5]-q[4]*q[2]))/m]
   if(hypot(...s.map((v,i)=>v-list[2][i]))<l)list.push(s)
  }
  const ma=middle(a),mb=middle(b)
  let best=null,cost=Infinity
  for(const p0 of list){
   const p=half&&(ma||mb)?[0,p0[1],p0[2]]:p0,c=err(q,p)
   if(c<cost){cost=c;best=p}
  }
  push({c:max(0,cost)+l*l*1e-7,a,b,p:best,sa:stamp[a],sb:stamp[b]})
 }
 for(const key of edges.keys())candidate(floor(key/n),key%n)
 let count=F.length
 while(count>target&&heap.length){
  const {a,b,p,sa,sb}=pop()
  if(dead[a]||dead[b]||stamp[a]!==sa||stamp[b]!==sb)continue
  const near=v=>{const s=new Set();for(const i of of[v])if(!gone[i])for(const w of F[i])if(w!==v)s.add(w);return s}
  const na=near(a),nb=near(b);let common=0,shared=0
  for(const v of na)if(nb.has(v))common++
  for(const i of of[b])if(!gone[i]&&F[i].includes(a))shared++
  if(common>shared||!shared)continue
  let bad=false
  for(const [v,o] of [[a,b],[b,a]])for(const i of of[v]){
   if(gone[i]||F[i].includes(o))continue
   const before=faceNormal(flat(F[i])),after=faceNormal(F[i].flatMap(w=>w===v?p:P[w]))
   if(before[0]*after[0]+before[1]*after[1]+before[2]*after[2]<.25){bad=true;break}
  }
  if(bad)continue
  P[a]=p;for(let i=0;i<10;i++)Q[a][i]+=Q[b][i]
  dead[b]=1;stamp[a]++
  for(const i of of[b]){
   if(gone[i])continue
   if(F[i].includes(a)){gone[i]=1;count--;continue}
   F[i]=F[i].map(v=>v===b?a:v);of[a].push(i)
  }
  of[a]=of[a].filter(i=>!gone[i])
  for(const v of near(a))candidate(a,v)
 }
 const out=[]
 F.forEach((f,i)=>{if(!gone[i])out.push({...mats[i],p:flat(f),f:null,n:null,o:null})})
 return out
}
// Loose parts that own too few pixels for the distance of a level.
export function parts(tris){
 const ids=new Map(),up=[]
 const find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
 const put=(x,y,z)=>{const k=round(x*1e3)+','+round(y*1e3)+','+round(z*1e3);let i=ids.get(k);if(i===undefined){i=up.length;up.push(i);ids.set(k,i)}return i}
 const first=tris.map(t=>{
  const a=put(t.p[0],t.p[1],t.p[2]),b=put(t.p[3],t.p[4],t.p[5]),c=put(t.p[6],t.p[7],t.p[8])
  up[find(a)]=find(b);up[find(b)]=find(c);return a
 })
 return {part:first.map(find)}
}
function prune(tris,floorPixels){
 const {part}=parts(tris),sum=new Map()
 tris.forEach((t,i)=>sum.set(part[i],(sum.get(part[i])||0)+(t.seen||0)))
 return tris.filter((t,i)=>sum.get(part[i])>=floorPixels)
}
// A downloaded car has grilles and vents of thousands of slivers. Collapsed
// together they would take the budget from the doors. Every loose part gets
// triangles by what one sees of it, parts that stay too heavy are left out.
function thin(tris,room,options){
 const {part}=parts(tris),all=new Map()
 // The pieces of a lamp are thinned as one, or a lamp of many small
 // facets would vanish.
 tris.forEach((t,i)=>{if(t.k===HEAD||t.k===TAIL)part[i]='lamp'+t.k+(t.p[0]>0)})
 tris.forEach((t,i)=>{const m=all.get(part[i])||{list:[],seen:0,lamp:t.k===HEAD||t.k===TAIL};m.list.push(t);m.seen+=(t.seen||0)*(t.k===HEAD||t.k===TAIL?6:1);all.set(part[i],m)})
 let list=[...all.values()]
 for(const m of list)m.w=m.seen**.6
 for(let pass=0;pass<8;pass++){
  // Parts that need less than their share leave the rest to the others.
  let left=room,open=list.slice()
  for(;;){
   const sum=open.reduce((n,m)=>n+m.w,0),full=open.filter(m=>m.list.length<=left*m.w/sum)
   if(!full.length){for(const m of open)m.goal=floor(left*m.w/sum);break}
   for(const m of full){m.goal=m.list.length;left-=m.goal}
   open=open.filter(m=>!full.includes(m))
   if(!open.length)break
  }
  const poor=list.filter(m=>m.goal<8&&m.goal<m.list.length&&!m.lamp)
  if(!poor.length)break
  list=list.filter(m=>!poor.includes(m))
 }
 for(const m of list)m.out=m.list.length>m.goal?simplify(m.list,m.goal,options):m.list
 list=list.filter(m=>m.out.length<=m.goal*2.2+4||m.seen>4e4||m.lamp&&m.out.length<room*.08).sort((a,b)=>b.seen-a.seen)
 let n=0
 return list.flatMap(m=>{if(n+m.out.length>room&&m.seen<2e5)return [];n+=m.out.length;return m.out})
}
// Shading normals, occlusion and colour come from the nearest point of the
// authored surface of the same kind: few triangles, the original highlights.
export function dress(tris,source,{crease=.5,colour=true}={}){
 const cell=.12,grid=new Map(),key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+z+512
 for(const t of source){
  const lo=[0,1,2].map(i=>floor(min(t.p[i],t.p[i+3],t.p[i+6])/cell)),hi=[0,1,2].map(i=>floor(max(t.p[i],t.p[i+3],t.p[i+6])/cell))
  for(let i=lo[0];i<=hi[0];i++)for(let j=lo[1];j<=hi[1];j++)for(let k=lo[2];k<=hi[2];k++){
   const q=key(i,j,k)
   if(!grid.has(q))grid.set(q,[])
   grid.get(q).push(t)
  }
 }
 const w=[0,0,0]
 // Weights of the nearest point of a triangle (Ericson, Real-Time Collision Detection).
 function nearest(p,t){
  const ab=[t[3]-t[0],t[4]-t[1],t[5]-t[2]],ac=[t[6]-t[0],t[7]-t[1],t[8]-t[2]],ap=[p[0]-t[0],p[1]-t[1],p[2]-t[2]]
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const d1=dot(ab,ap),d2=dot(ac,ap)
  let v=0,u=0
  if(!(d1<=0&&d2<=0)){
   const bp=[p[0]-t[3],p[1]-t[4],p[2]-t[5]],d3=dot(ab,bp),d4=dot(ac,bp)
   const cp=[p[0]-t[6],p[1]-t[7],p[2]-t[8]],d5=dot(ab,cp),d6=dot(ac,cp)
   const vc=d1*d4-d3*d2,vb=d5*d2-d1*d6,va=d3*d6-d5*d4
   if(d3>=0&&d4<=d3)v=1
   else if(d6>=0&&d5<=d6)u=1
   else if(vc<=0&&d1>=0&&d3<=0)v=d1/(d1-d3)
   else if(vb<=0&&d2>=0&&d6<=0)u=d2/(d2-d6)
   else if(va<=0&&d4-d3>=0&&d5-d6>=0){u=(d4-d3)/((d4-d3)+(d5-d6));v=1-u}
   else{const k=1/(va+vb+vc);v=vb*k;u=vc*k}
  }
  w[0]=1-v-u;w[1]=v;w[2]=u
  const x=ap[0]-v*ab[0]-u*ac[0],y=ap[1]-v*ab[1]-u*ac[1],z=ap[2]-v*ab[2]-u*ac[2]
  return x*x+y*y+z*z
 }
 for(const t of tris){
  const f=faceNormal(t.p);t.n=[];t.o=[]
  let cx=[0,0,0],cw=0
  for(let j=0;j<3;j++){
   const p=t.p.slice(3*j,3*j+3),g=p.map(v=>floor(v/cell))
   let best=null,bd=Infinity,seen=new Set()
   for(let r=1;r<=3&&!best;r++)for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++)for(let l=-r;l<=r;l++){
    const list=grid.get(key(g[0]+i,g[1]+k,g[2]+l))
    if(list)for(const s of list){
     if(s.k!==t.k||seen.has(s))continue
     seen.add(s)
     const d0=nearest(p,s.p)
     if(d0>bd)continue
     const n=[0,1,2].map(a=>s.n[a]*w[0]+s.n[a+3]*w[1]+s.n[a+6]*w[2]),m=hypot(...n)||1
     const dot=(n[0]*f[0]+n[1]*f[1]+n[2]*f[2])/m
     if(dot<crease)continue
     const d=d0+.0004*(1-dot)
     if(d<bd){bd=d;best={n:n.map(v=>v/m),o:s.o[0]*w[0]+s.o[1]*w[1]+s.o[2]*w[2],c:s.c}}
    }
   }
   t.n.push(...(best?best.n:f));t.o.push(best?best.o:.8)
   if(best){cx=cx.map((v,i)=>v+best.c[i]);cw++}
  }
  if(colour&&cw)t.c=cx.map(v=>v/cw)
 }
 return tris
}
// A tree of boxes, eight triangles per leaf. Returns the nearest hit of a ray.
export function tree(tris){
 const n=tris.length,mid=new Float64Array(n*3),order=Array.from({length:n},(_,i)=>i),nodes=[]
 tris.forEach((t,i)=>{for(let a=0;a<3;a++)mid[3*i+a]=t.p[a]+t.p[a+3]+t.p[a+6]})
 const build=(from,to)=>{
  const b=[9e9,9e9,9e9,-9e9,-9e9,-9e9],c=[9e9,9e9,9e9,-9e9,-9e9,-9e9],me=nodes.length
  for(let i=from;i<to;i++){
   const p=tris[order[i]].p
   for(let j=0;j<9;j++){const a=j%3;if(p[j]<b[a])b[a]=p[j];if(p[j]>b[a+3])b[a+3]=p[j]}
   for(let a=0;a<3;a++){const v=mid[3*order[i]+a];if(v<c[a])c[a]=v;if(v>c[a+3])c[a+3]=v}
  }
  const node={b,from,to,right:0};nodes.push(node)
  if(to-from<=8)return me
  const s=[c[3]-c[0],c[4]-c[1],c[5]-c[2]],a=s[0]>s[1]&&s[0]>s[2]?0:s[1]>s[2]?1:2
  const part=order.slice(from,to).sort((x,y)=>mid[3*x+a]-mid[3*y+a]);for(let i=0;i<part.length;i++)order[from+i]=part[i]
  const half=(from+to)>>1
  build(from,half);node.right=build(half,to)
  return me
 }
 build(0,n)
 const stack=new Int32Array(128)
 return (o,d)=>{
  const inv=[1/d[0],1/d[1],1/d[2]]
  let best=1e9,hit=null,top=0
  stack[top++]=0
  while(top){
   const at=stack[--top],{b,from,to,right}=nodes[at]
   let near=0,far=best
   for(let a=0;a<3;a++){
    let u=(b[a]-1e-6-o[a])*inv[a],v=(b[a+3]+1e-6-o[a])*inv[a];if(u>v){const w=u;u=v;v=w}
    if(u>near)near=u;if(v<far)far=v
   }
   if(near>far)continue
   if(right){stack[top++]=right;stack[top++]=at+1;continue}
   for(let i=from;i<to;i++){
    const p=tris[order[i]].p
    const e1x=p[3]-p[0],e1y=p[4]-p[1],e1z=p[5]-p[2],e2x=p[6]-p[0],e2y=p[7]-p[1],e2z=p[8]-p[2]
    const hx=d[1]*e2z-d[2]*e2y,hy=d[2]*e2x-d[0]*e2z,hz=d[0]*e2y-d[1]*e2x,a=e1x*hx+e1y*hy+e1z*hz
    if(abs(a)<1e-10)continue
    const sx=o[0]-p[0],sy=o[1]-p[1],sz=o[2]-p[2],u=(sx*hx+sy*hy+sz*hz)/a
    if(u<-1e-5||u>1.00001)continue
    const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(d[0]*qx+d[1]*qy+d[2]*qz)/a
    if(v<-1e-5||u+v>1.00001)continue
    const s=(e2x*qx+e2y*qy+e2z*qz)/a
    if(s>0&&s<best){best=s;hit=tris[order[i]]}
   }
  }
  return {best,hit}
 }
}
// Rays towards a spine inside the car give a closed half skin.
function skin(source,hubs){
 let x1=0,y0=9,y1=0,z0=9,z1=-9
 for(const t of source)for(let j=0;j<9;j+=3){x1=max(x1,t.p[j]);y0=min(y0,t.p[j+1]);y1=max(y1,t.p[j+1]);z0=min(z0,t.p[j+2]);z1=max(z1,t.p[j+2])}
 const h=y0+(y1-y0)*.45,R=max(1.2,(y1-y0)*.62),zf=z0+min(1.1,(z1-z0)*.24),zr=z1-min(1.1,(z1-z0)*.24)
 const cast=tree(source)
 const A=132,B=46,rows=[],hub=hubs.filter(p=>p[0]>0),radius=abs(hub[0][1])
 // Without its wheels the arch is a hole. Close it just inside the tyre.
 const arch=p=>hub.find(q=>hypot(p[1]-q[1],p[2]-q[2])<radius*1.22&&p[0]>.42)
 function shoot(o,d){
  const {best,hit}=cast(o,d)
  if(!hit)return null
  const p=[max(0,o[0]+d[0]*best),o[1]+d[1]*best,o[2]+d[2]*best]
  const w=arch(p)
  if(w&&(hit.k!==PAINT||p[0]<w[0]-.06)){p[0]=max(p[0],w[0]+.055);return {p,k:TRIM,c:[.006,.0065,.007],arch:true}}
  return {p,k:hit.k===HEAD||hit.k===TAIL||hit.k===GLASS||hit.k===PAINT||hit.k===METAL?hit.k:TRIM,c:hit.c}
 }
 const L=zr-zf,cap=PI/2*.9,total=L+2*cap
 function at(u,v){
  const s=total*u/A-cap,lean=s<0?s/.9:s>L?(s-L)/.9:0,z=zf+min(L,max(0,s)),a=PI*v/B
  const d=[sin(a)*cos(lean),cos(a)*cos(lean),sin(lean)]
  const r=shoot([d[0]*9,h+d[1]*9,z+d[2]*9],d.map(v=>-v))||{p:[0,h,z],k:TRIM,c:[.01,.01,.01]}
  if(v===0||v===B)r.p[0]=0
  r.u=u;r.v=v
  return r
 }
 for(let i=0;i<=A;i++)rows.push(Array.from({length:B+1},(_,j)=>at(i,j)))
 const grid=rows.map(row=>row.map(o=>({...o})))
 // Slide the nearer vertex of every pair with two materials onto the border,
 // first around the car, then along it. Window lines come out straight.
 function border(a,b,axis){
  if(a.k===b.k||a.set||b.set)return
  let p=a,q=b
  for(let n=0;n<6;n++){
   const m=axis?at(a.u,(p.v+q.v)/2):at((p.u+q.u)/2,a.v)
   if(m.k===a.k)p=m;else q=m
  }
  const t=axis?(p.v-a.v)/(b.v-a.v):(p.u-a.u)/(b.u-a.u),o=t<.5?a:b,w=t<.5?p:q
  if(axis?o.v===0||o.v===B:o.u===0||o.u===A)return
  Object.assign(o,{p:w.p,u:w.u,v:w.v,set:true})
 }
 for(let i=1;i<A;i++)for(let j=0;j<B;j++)border(rows[i][j],rows[i][j+1],1)
 for(let i=0;i<A;i++)for(let j=1;j<B;j++)border(rows[i][j],rows[i+1][j],0)
 const out=[],push=(a,b,c)=>{
  const p=[...a.p,...b.p,...c.p]
  if(area({p})<1e-8)return
  const m=a.k===b.k&&b.k===c.k?a:at((a.u+b.u+c.u)/3,(a.v+b.v+c.v)/3)
  // Thin chrome strips are lost at these distances.
  out.push({p,k:m.k===METAL?TRIM:m.k,c:m.c,arch:m.arch,n:null,o:null})
 }
 for(let i=0;i<A;i++)for(let j=0;j<B;j++){
  const a=rows[i][j],b=rows[i+1][j],c=rows[i+1][j+1],d=rows[i][j+1]
  if((i+j)%2){push(a,b,c);push(a,c,d)}else{push(a,b,d);push(b,c,d)}
 }
 out.grid=grid;grid.ends=[Math.ceil(cap/total*A),floor((cap+L)/total*A)]
 return out
}
// Far levels of the open models: a net of few chosen rows and columns of the
// measured skin. Unlike a collapse this never folds a bonnet over.
function net(grid,nu,nv,{kinds=true}={}){
 const far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 const A=grid.length-1,B=grid[0].length-1,mid=grid[A>>1]
 // A ray that slipped through a gap between two panels hit something far inside.
 if(!grid.even){
  const deep=(o,z)=>hypot(o.p[0],o.p[1]-.7,(o.p[2]-z)*.5)
  for(let pass=0;pass<3;pass++)for(let u=1;u<A;u++)for(let v=1;v<B;v++){
   const o=grid[u][v],near=[grid[u-1][v],grid[u+1][v],grid[u][v-1],grid[u][v+1]],m=[0,1,2].map(i=>near.reduce((n,q)=>n+q.p[i],0)/4)
   if(far(o.p,m)>.07&&deep(o,m[2])<deep({p:m},m[2])-.04){o.p=m;const k=near.find(q=>q.k===PAINT)||near[0];o.k=k.k;o.c=k.c}
  }
  grid.even=true
 }
 // The sill is the lowest outer corner. The floor pan never shows.
 let sill=B>>1
 for(let v=B>>1;v<B;v++)if(mid[v].p[0]-mid[v].p[1]*.8>mid[sill].p[0]-mid[sill].p[1]*.8)sill=v
 const lerp=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t)
 // Add the row that departs most from the straight line between its neighbours.
 function choose(n,last,count,get){
  const set=[0,last]
  while(set.length<n){
   let best=-1,worst=0
   for(let s=0;s+1<set.length;s++)for(let i=set[s]+1;i<set[s+1];i++){
    const t=(i-set[s])/(set[s+1]-set[s]);let e=0
    for(let j=0;j<=count;j++){
     const o=get(i,j);if(o.arch)continue
     // One deep gap in a grille must not draw all the rows to itself.
     e+=min(.012,far(o.p,lerp(get(set[s],j).p,get(set[s+1],j).p,t))**2)
     if((o.k===GLASS)!==(get(set[t<.5?s:s+1],j).k===GLASS))e+=.003
    }
    e*=min(i-set[s],set[s+1]-i)**.8
    if(e>worst){worst=e;best=i}
   }
   if(best<0)break
   set.push(best);set.sort((a,b)=>a-b)
  }
  return set
 }
 const U=choose(nu,A,sill,(i,j)=>grid[i][j]),V=choose(nv,sill,A,(i,j)=>grid[j][i]),out=[]
 // Below the bumpers the skin runs on to the middle of the car.
 V.push(B)
 const best={[HEAD]:[0],[TAIL]:[0]}
 for(let i=0;i+1<U.length;i++)for(let j=0;j+1<V.length;j++){
  if(j===V.length-2&&U[i]>=grid.ends[0]&&U[i+1]<=grid.ends[1])continue
  const vote=new Map()
  for(let u=U[i];u<=U[i+1];u++)for(let v=V[j];v<=V[j+1];v++){
   const o=grid[u][v],k=o.arch?PAINT:o.k===METAL?TRIM:o.k,e=vote.get(k)||{n:0,c:[0,0,0]}
   // Lamps are small and still the first thing one sees at dusk.
   e.n+=k===HEAD||k===TAIL?2.2:k===GLASS?1.5:1;e.m=(e.m||0)+1;for(let q=0;q<3;q++)e.c[q]+=o.c[q];vote.set(k,e)
  }
  const from=out.length,all=(U[i+1]-U[i]+1)*(V[j+1]-V[j]+1)
  const [k,e]=[...vote].sort((a,b)=>b[1].n-a[1].n)[0],c=e.c.map(q=>q/e.m)
  const q=[grid[U[i]][V[j]],grid[U[i+1]][V[j]],grid[U[i+1]][V[j+1]],grid[U[i]][V[j+1]]].map(o=>o.p)
  const across=far(q[0],q[2])<=far(q[1],q[3])
  for(const f of across?[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]:[[q[0],q[1],q[3]],[q[1],q[2],q[3]]]){
   const p=f.flat();if(area({p})<1e-7)continue
   out.push({p,k:kinds?k:TRIM,c:kinds?c:[.006,.0065,.007],n:null,o:null})
  }
  for(const l of [HEAD,TAIL]){const share=(vote.get(l)?.m||0)/all;if(share>best[l][0])best[l]=[share,from,out.length]}
 }
 // At least one facet per corner keeps its lamp for the night.
 if(kinds)for(const l of [HEAD,TAIL])if(best[l][0]&&!out.some(t=>t.k===l))for(let i=best[l][1];i<best[l][2];i++)out[i].k=l
 return out
}
// Mirrors stand off the body. The skin leaves them out, a box replaces them.
function mirrors(tris,open){
 const {part}=parts(tris),box=new Map()
 tris.forEach((t,i)=>{
  if(!box.has(part[i]))box.set(part[i],[9,9,9,-9,-9,-9])
  const b=box.get(part[i])
  for(let j=0;j<9;j++){b[j%3]=min(b[j%3],t.p[j]);b[3+j%3]=max(b[3+j%3],t.p[j])}
 })
 let wide=0
 for(const t of tris)if(t.k===PAINT&&t.p[1]<.75)wide=max(wide,t.p[0])
 const off=b=>b[1]>.7&&max(abs(b[0]),abs(b[3]))>wide*.93&&min(abs(b[0]),abs(b[3]))>wide*.68&&b[0]*b[3]>0&&b[4]-b[1]<.6&&b[5]-b[2]<.5&&b[2]<0
 const out=new Set(),all=[9,9,9,-9,-9,-9]
 // Handles and side lamps lie flat on real bodies. A mirror sticks out, the
 // rest of its housing touches the box of that piece.
 const seed=[...box.values()].filter(b=>off(b)&&max(abs(b[0]),abs(b[3]))>wide+.05)
 const near=b=>seed.some(s=>[0,1,2].every(i=>b[i]<s[i+3]+.03&&b[i+3]>s[i]-.03))
 for(const [k,b] of box)if(off(b)&&(!open||near(b))){out.add(k);if(b[0]>0)for(let j=0;j<3;j++){all[j]=min(all[j],b[j]);all[j+3]=max(all[j+3],b[j+3])}}
 const rest=tris.filter((t,i)=>!out.has(part[i])),made=[]
 if(all[3]>0){
  const q=(i,j,k)=>[all[i?3:0],all[j?4:1],all[k?5:2]]
  const quad=(a,b,c,d,n,k)=>{for(const f of [[a,b,c],[a,c,d]])made.push({p:f.flat(),n:[...n,...n,...n],o:[1,1,1],k,c:[.03,.03,.03]})}
  quad(q(1,0,0),q(1,1,0),q(1,1,1),q(1,0,1),[1,0,0],PAINT);quad(q(0,1,0),q(0,1,1),q(1,1,1),q(1,1,0),[0,1,0],PAINT)
  quad(q(0,0,0),q(0,1,0),q(1,1,0),q(1,0,0),[0,0,-1],PAINT);quad(q(0,0,1),q(1,0,1),q(1,1,1),q(0,1,1),[0,0,1],GLASS)
 }
 return {rest,made}
}
// Regions smaller than a level can show take the kind of their neighbour.
function calm(tris,least){
 const edge=new Map(),key=(p,j)=>p.slice(3*j,3*j+3).map(v=>round(v*2e3)).join()
 tris.forEach((t,i)=>{for(let j=0;j<3;j++){const a=key(t.p,j),b=key(t.p,(j+1)%3),k=a<b?a+'|'+b:b+'|'+a;if(!edge.has(k))edge.set(k,[]);edge.get(k).push(i)}})
 const next=tris.map(()=>[])
 for(const l of edge.values())if(l.length===2){next[l[0]].push(l[1]);next[l[1]].push(l[0])}
 for(let pass=0;pass<4;pass++){
  const seen=new Uint8Array(tris.length);let changed=0
  for(let i=0;i<tris.length;i++){
   if(seen[i])continue
   const list=[i],vote=new Map();seen[i]=1;let sum=0
   for(let q=0;q<list.length;q++){
    const t=tris[list[q]];sum+=area(t)
    for(const j of next[list[q]]){
     if(tris[j].k===t.k){if(!seen[j]){seen[j]=1;list.push(j)}}
     else vote.set(tris[j].k,(vote.get(tris[j].k)||0)+1)
    }
   }
   const lamp=tris[i].k===HEAD||tris[i].k===TAIL
   if(sum>(lamp?least*.25:least)||!vote.size)continue
   const [k]=[...vote].sort((a,b)=>b[1]-a[1])[0]
   for(const j of list)tris[j].k=k
   changed++
  }
  if(!changed)break
 }
 return tris
}
const mirrored=tris=>tris.map(t=>({...t,f:null,p:[-t.p[0],t.p[1],t.p[2],-t.p[6],t.p[7],t.p[8],-t.p[3],t.p[4],t.p[5]],n:t.n&&[-t.n[0],t.n[1],t.n[2],-t.n[6],t.n[7],t.n[8],-t.n[3],t.n[4],t.n[5]],o:t.o&&[t.o[0],t.o[2],t.o[1]],...(t.uv3?{uv3:[...t.uv3.slice(0,3),...t.uv3.slice(6,9),...t.uv3.slice(3,6)]}:{})}))

// The wheel of the asset faces +x at radius 0.31 m around its own centre.
async function wheels(own){
 let full,lite
 if(own){
  // The own wheel of the model, brought to the radius of the shared one.
  full=await soup(own,'WHEEL')
  let r=0
  for(const t of full)for(let j=0;j<9;j+=3)r=max(r,hypot(t.p[j+1],t.p[j+2]))
  for(const t of full)t.p=t.p.map(v=>v*.31/r)
  lite=full
 }else{full=await soup('car_wheel_std',0);lite=await soup('car_wheel_std',1)}
 const outside=(tris,least)=>{
  const views=[-.9,-.5,0,.5,.9].flatMap(a=>[-.1,.3,.7].map(e=>[PI/2+a,e]))
  const moved=tris.map(t=>({...t,p:t.p.map((v,i)=>i%3===1?v+.7:v)})),s=raster(moved,views)
  tris.forEach((t,i)=>{t.seen=s.front[i]+s.back[i]})
  return tris.filter(t=>t.seen>least)
 }
 const a=outside(full,1),b=outside(lite,1)
 const rimOnly=own?a.filter(t=>t.k!==RUBBER):a
 const out=[dress(simplify(rimOnly,own?1900:1180),rimOnly),dress(simplify(b,own?480:360),b)]
 if(own)out[0].push(...(await import('./car-parts.mjs')).tyre(a.filter(t=>t.k===RUBBER),rimOnly))
 const tyre=[.022,.023,.025]
 if(own){
  // Tread blocks do not survive a collapse. The second level keeps the rim of
  // the model and gets a plain turned tyre around it.
  const face=b.filter(t=>t.k!==RUBBER),rubber=a.filter(t=>t.k===RUBBER)
  let x0=9,x1=-9,inner=0
  for(const t of rubber)for(let j=0;j<9;j+=3){x0=min(x0,t.p[j]);x1=max(x1,t.p[j])}
  const radii=face.filter(t=>t.p[0]>0).flatMap(t=>[0,3,6].map(j=>hypot(t.p[j+1],t.p[j+2]))).sort((p,q)=>p-q)
  inner=min(.27,max(.17,radii[floor(radii.length*.99)]||.2))
  const N=20,ring=[[x1-.012,inner],[x1,(inner+.31)/2],[x1-.022,.31],[x0+.02,.31]],turned=[]
  const at=([x,r],i)=>[x,r*cos(i*2*PI/N),r*sin(i*2*PI/N)],bend=[[1,-.1],[.95,.3],[.35,.94],[-.2,.98]]
  for(let i=0;i<N;i++)for(let q=0;q<3;q++){
   const P=[at(ring[q],i),at(ring[q],i+1),at(ring[q+1],i+1),at(ring[q+1],i)],n=(j,o)=>{const c=(i+o)*2*PI/N;return [bend[j][0],bend[j][1]*cos(c),bend[j][1]*sin(c)]}
   const M=[n(q,0),n(q,1),n(q+1,1),n(q+1,0)]
   for(const [d,e,f] of [[0,2,1],[0,3,2]]){
    const up=faceNormal([...P[d],...P[e],...P[f]]),out=up[0]*M[d][0]+up[1]*M[d][1]+up[2]*M[d][2]>0,[g,h]=out?[e,f]:[f,e]
    turned.push({p:[...P[d],...P[g],...P[h]],n:[...M[d],...M[g],...M[h]],k:RUBBER,c:tyre,o:[.9,.9,.9]})
   }
  }
  out[1]=[...dress(thin(face,400),b),...turned]
 }
 let metal=[.42,.43,.45],rim=METAL,x=.098
 if(own){
  // From far the rim is a disc of the mean colour of its face.
  const sum=[0,0,0];let w=0,shiny=0
  for(const t of a){
   const g=area(t)*max(0,faceNormal(t.p)[0])
   if(t.k===RUBBER||max(t.p[0],t.p[3],t.p[6])<.02)continue
   w+=g;if(t.k===METAL)shiny+=g
   for(let j=0;j<3;j++)sum[j]+=g*t.c[j]
  }
  // The gaps between the spokes count as dark, so that the disc is not
  // brighter than the wheel it replaces.
  if(w){const cover=min(1,w/(PI*.205*.205));metal=sum.map(v=>v/w*.8*cover+.03*(1-cover));rim=shiny>w/2&&cover>.6?METAL:TRIM}
  x=0;for(const t of a)if(t.k===RUBBER)for(let j=0;j<9;j+=3)x=max(x,t.p[j])
  x=min(.14,x||.098)
 }
 for(const [n,tread] of [[10,true],[8,false],[6,false]]){
  const tris=[],r0=.31,r1=.205,at=(i,r)=>[r*cos(i*2*PI/n),r*sin(i*2*PI/n)]
  const tri=(k,c,list,nn)=>tris.push({p:list.flat(),k,c,n:[...nn[0],...nn[1],...nn[2]],o:[.9,.9,.9]})
  const X=[1,0,0]
  if(n===6)for(let i=1;i<5;i++)tri(RUBBER,tyre,[0,i,i+1].map(j=>[x,...at(j,r0)]),[X,X,X])
  else for(let i=0;i<n;i++){
   const [ay,az]=at(i,r0),[by,bz]=at(i+1,r0),[cy,cz]=at(i,r1),[dy,dz]=at(i+1,r1),e=[.5,ay*2.8,az*2.8],f=[.5,by*2.8,bz*2.8]
   tri(RUBBER,tyre,[[x,ay,az],[x,by,bz],[x,dy,dz]],[e,f,X]);tri(RUBBER,tyre,[[x,ay,az],[x,dy,dz],[x,cy,cz]],[e,X,X])
   if(tread){const u=[0,ay/r0,az/r0],v=[0,by/r0,bz/r0]
    tri(RUBBER,tyre,[[x,ay,az],[-x,ay,az],[-x,by,bz]],[u,u,v]);tri(RUBBER,tyre,[[x,ay,az],[-x,by,bz],[x,by,bz]],[u,v,v])}
  }
  const m=n===6?4:n
  for(let i=1;i<m-1;i++)tri(rim,metal,[0,i,i+1].map(j=>[x+.004,r1*cos(j*2*PI/m),r1*sin(j*2*PI/m)]),[X,X,X])
  out.push(tris)
 }
 return out
}
function mount(wheel,hubs){
 const out=[]
 for(const q of hubs){
  const s=q[0]<0?-1:1,k=abs(q[1])/.31
  for(const t of s<0?mirrored(wheel):wheel)out.push({...t,f:null,p:t.p.map((v,i)=>v*k+q[i%3]),hub:q.map(v=>round(v*1000))})
 }
 return out
}
// Plate corners keep the reading direction in the colour: u and v in 0..1.
function plates(tris){
 for(const side of [-1,1]){
  const list=tris.filter(t=>t.k===PLATE&&(t.p[2]>0?1:-1)===side)
  if(!list.length)continue
  let x0=9,x1=-9,y0=9,y1=-9
  for(const t of list)for(let j=0;j<9;j+=3){x0=min(x0,t.p[j]);x1=max(x1,t.p[j]);y0=min(y0,t.p[j+1]);y1=max(y1,t.p[j+1])}
  for(const t of list)t.uv=[0,1,2].flatMap(j=>{const u=(t.p[3*j]-x0)/(x1-x0),v=(t.p[3*j+1]-y0)/(y1-y0);return [side>0?u:1-u,v]})
 }
 return tris
}
// Polished paint needs fine normals, or the sky bends in steps. Everything
// else is rounded harder so equal corners merge.
function pack(tris,level){
 // Transparent windows of the first level are a separate index range.
 const order=[...tris.filter(t=>!clear(t.k)),...tris.filter(t=>t.k===GLASS),...tris.filter(t=>t.k>=LENS)]
 const seen=new Map(),hubs=new Map(),P=[],N=[],C=[],I=[]
 const snap=v=>round(v*4096)/4096,b8=v=>max(0,min(255,round(v*255)))
 for(const t of order)for(let j=0;j<3;j++){
  const p=[0,1,2].map(i=>snap(t.p[3*j+i])),l=hypot(t.n[3*j],t.n[3*j+1],t.n[3*j+2])||1,fine=level<2&&(t.k===PAINT||clear(t.k)||t.part&&(t.k===HEAD||t.k===TAIL))?4095:62,n=[0,1,2].map(i=>round(round(t.n[3*j+i]/l*fine)/fine*(level<2?32767:127)))
  // Colours are stored with a square root for more steps in the darks.
  const c=t.uv3?t.uv3.slice(3*j,3*j+3).map(b8):t.uv?[b8(t.uv[2*j]),b8(t.uv[2*j+1]),0]:t.c.map(v=>b8(sqrt(max(0,min(1,v)))))
  c.push(min(255,round(b8(t.o[j])/8)*8))
  // The wheel a corner turns with and its kind share one number.
  let q=0
  if(t.hub){const id=t.hub.join();if(!hubs.has(id))hubs.set(id,t.hub);q=[...hubs.keys()].indexOf(id)+1}
  const w=q*16+t.k,key=[...p,...n,...c,w].join()
  let i=seen.get(key)
  if(i===undefined){
   i=seen.size;seen.set(key,i);P.push(...p.map(v=>round(v*4096)),w);C.push(...c)
   // Octahedral normal: two numbers, exact to a hundredth of a degree.
   const s=abs(n[0])+abs(n[1])+abs(n[2])||1;let x=n[0]/s,y=n[1]/s
   if(n[2]<0)[x,y]=[(1-abs(y))*(x<0?-1:1),(1-abs(x))*(y<0?-1:1)]
   N.push(round(x*32767),round(y*32767))
  }
  I.push(i)
 }
 return {P:new Int16Array(P),N:new Int16Array(N),C:new Uint8Array(C),hubs:[...hubs.values()],I:seen.size>65535?new Uint32Array(I):new Uint16Array(I),n:seen.size,glass:3*tris.filter(t=>!clear(t.k)).length}
}
function glb(levels,file){
 const bin=[],views=[],accessors=[],meshes=[],nodes=[];let at=0
 const add=(array,type,componentType,count,extra={})=>{
  const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength),pad=(4-b.length%4)%4
  views.push({buffer:0,byteOffset:at,byteLength:b.length});bin.push(b,Buffer.alloc(pad));at+=b.length+pad
  accessors.push({bufferView:views.length-1,componentType,count,type,...extra});return accessors.length-1
 }
 for(const {name,g} of levels){
  // Sixteen bytes a corner, unpacked by fleetGeometry() in fleet.js.
  const attributes={_AT:add(g.P,'VEC4',5122,g.n),_OCT:add(g.N,'VEC2',5122,g.n),_TONE:add(g.C,'VEC4',5121,g.n,{normalized:true})}
  meshes.push({name,primitives:[{attributes,indices:add(g.I,'SCALAR',g.I instanceof Uint32Array?5125:5123,g.I.length)}]})
  nodes.push({name,mesh:meshes.length-1,extras:{glass:g.glass,hubs:g.hubs.flat()}})
 }
 const json={asset:{version:'2.0',generator:'prepare-cars.mjs'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i),extras:{title:'Street fleet',group:'Vozila',status:'estimated'}}],nodes,meshes,accessors,bufferViews:views,buffers:[{byteLength:at}]}
 let text=Buffer.from(JSON.stringify(json));text=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)])
 const head=Buffer.alloc(20),mid=Buffer.alloc(8)
 head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+at,8);head.writeUInt32LE(text.length,12);head.writeUInt32LE(0x4e4f534a,16)
 mid.writeUInt32LE(at,0);mid.writeUInt32LE(0x4e4942,4)
 writeFileSync(file,Buffer.concat([head,text,mid,...bin]))
}
// The models of a cooked fleet as they were packed, to be written again.
function unpack(file){
 const b=readFileSync(file),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),bin=28+b.readUInt32LE(12),out=new Map()
 const read=i=>{
  const a=j.accessors[i],v=j.bufferViews[a.bufferView],K={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  const at=b.byteOffset+bin+v.byteOffset;return new K(b.buffer.slice(at,at+v.byteLength))
 }
 for(const node of j.nodes){
  const q=j.meshes[node.mesh].primitives[0],a=q.attributes,I=read(q.indices),glass=node.extras.glass
  if(a._AT!==undefined){
   const P=read(a._AT),flat=node.extras.hubs||[]
   out.set(node.name,{P,N:read(a._OCT),C:read(a._TONE),I,n:P.length/4,glass,hubs:Array.from({length:flat.length/3},(_,i)=>flat.slice(3*i,3*i+3))})
   continue
  }
  // Fleets cooked before 24 December 2026.
  const p=read(a.POSITION),nn=read(a._N),h=read(a._HUB),n=p.length/3,P=new Int16Array(n*4),N=new Int16Array(n*2),hubs=new Map()
  for(let i=0;i<n;i++){
   let q=0
   if(h[4*i+1]>10){const id=[h[4*i],h[4*i+1],h[4*i+2]].join();if(!hubs.has(id))hubs.set(id,id.split(',').map(Number));q=[...hubs.keys()].indexOf(id)+1}
   for(let k=0;k<3;k++)P[4*i+k]=round(p[3*i+k]*4096)
   P[4*i+3]=q*16+h[4*i+3]
   const s=abs(nn[4*i])+abs(nn[4*i+1])+abs(nn[4*i+2])||1;let x=nn[4*i]/s,y=nn[4*i+1]/s
   if(nn[4*i+2]<0)[x,y]=[(1-abs(y))*(x<0?-1:1),(1-abs(x))*(y<0?-1:1)]
   N[2*i]=round(x*32767);N[2*i+1]=round(y*32767)
  }
  out.set(node.name,{P,N,C:read(a._TONE),I,n,glass,hubs:[...hubs.values()]})
 }
 return out
}
const RGB=[[.46,.05,.05],[.05,.08,.1],null,[.7,.72,.75],[.9,.93,.8],[.8,.02,.02],[.03,.03,.03],[.9,.9,.85]]
async function sheet(levels,file){
 const sharp=(await import('sharp')).default,size=420,views=[[2.5,.22],[PI/2,.02],[.6,.35]],W=size*levels.length,H=size*views.length,img=Buffer.alloc(W*H*3,150)
 levels.forEach((tris,l)=>views.forEach((view,v)=>{
  const {last}=raster(tris,[view],{size,cull:l>0})
  for(let q=0;q<size*size;q++){
   const i=last.id[q];if(i<0)continue
   const t=tris[i],n=[0,1,2].map(a=>t.n[a]+t.n[a+3]+t.n[a+6]),d=hypot(...n)||1,e=.35+.65*max(0,(n[0]*last.f[0]*.6+n[1]*.7+n[2]*last.f[2]*.6)/d),c=RGB[t.k]||t.c.map(x=>x+.05)
   const o=((v*size+floor(q/size))*W+l*size+q%size)*3
   for(let a=0;a<3;a++)img[o+a]=min(255,255*sqrt(c[a]*e))
  }
 }))
 await sharp(img,{raw:{width:W,height:H,channels:3}}).jpeg({quality:88}).toFile(file)
}
const LOOSE=new Set(['truck'])
const FAR=process.argv.includes('--far'),LITE=process.argv.includes('--lite'),CACHE=process.argv.find(a=>a.startsWith('--cache='))?.slice(8)
// Real bodies keep their own panels one level longer. A smooth core in the
// same colours lies behind them and closes the gaps between collapsed panels.
function middle(grid,rest,closed,wheel,hubs){
 const keep=t=>t.k===PLATE||t.fine,w=mount(wheel[2],hubs)
 const core=dress(net(grid,15,6).map(t=>({...t,k:t.k===GLASS?GLASS:t.k===PAINT?PAINT:TRIM,p:t.p.map((v,i)=>i%3===0?v*.975:i%3===1?.7+(v-.7)*.97:v*.985)})),rest,{crease:.2,colour:false})
 const both=[...core,...mirrored(core)],plate=closed.filter(keep),body=prune(closed.filter(t=>!keep(t)),260)
 return [...plate,...both,...dress(thin(body,OPEN[2]-w.length-both.length-plate.length,{weld:400,border:3,open:2}),body),...w]
}
// Levels 3 and 4 of an open model.
function distant(grid,rest,made,wheel,hubs){
 return [[17,7],[8,4]].map(([nu,nv],i)=>{
  const half=dress(net(grid,nu,nv),rest,{crease:.2,colour:false})
  if(!i)half.push(...made)
  return [...half,...mirrored(half),...mount(wheel[3+i],hubs)]
 })
}
// Real lamps lie behind a lens. Close by that is clear glass over a head lamp
// and red glass over a rear lamp. Further away every lens is the lamp.
function covers(tris,far){
 const panes=tris.filter(t=>t.k===GLASS),{part}=parts(panes),box=new Map(),mid=t=>[0,1,2].map(i=>(t.p[i]+t.p[i+3]+t.p[i+6])/3)
 panes.forEach((t,i)=>{
  let b=box.get(part[i]);if(!b)box.set(part[i],b={lo:[9,9,9],hi:[-9,-9,-9],list:[]})
  b.list.push(t);for(let j=0;j<9;j++){b.lo[j%3]=min(b.lo[j%3],t.p[j]);b.hi[j%3]=max(b.hi[j%3],t.p[j])}
 })
 const lamps=tris.filter(t=>t.k===HEAD||t.k===TAIL).map(t=>[mid(t),t])
 let end=0;for(const t of tris)end=max(end,t.p[2])
 for(const {lo,hi,list} of box.values()){
  if(hi[0]-lo[0]>.75||hi[1]-lo[1]>.6||hi[1]>1.3||abs(lo[2]+hi[2])/2<1.2||hi[0]*lo[0]<0)continue
  // The lamp most often found next to the lens names it.
  const vote=new Map()
  for(const t of list){
   const m=mid(t);let best=.09,lamp=null
   for(const [q,l] of lamps){const d=hypot(q[0]-m[0],q[1]-m[1],q[2]-m[2]);if(d<best){best=d;lamp=l}}
   if(lamp){const e=vote.get(lamp.k)||{n:0,lamp};e.n+=area(t);vote.set(lamp.k,e)}
  }
  const e=[...vote.values()].sort((a,b)=>b.n-a.n)[0]||hi[2]>end*.78&&hi[2]+lo[2]>end*1.4&&hi[1]+lo[1]<2.3&&{lamp:{k:TAIL,c:[.13,.004,.005]}}
  if(!e)continue
  for(const t of list)if(!far){const head=e.lamp.k===HEAD;t.k=head?LENS:RED;t.c=head?[.9,.95,1]:[.3,.004,.006]}else{t.k=e.lamp.k;t.c=e.lamp.c}
 }
}
async function cook(name,wheel){
 const hubs=await markers('car_'+name),open=await isOpen('car_'+name),TARGET=open?OPEN:STOCK
 if(open)wheel=await wheels('car_'+name)
 const kept=open&&CACHE&&!LOOSE.has(name)&&CACHE+'/'+name+'.json'
 if(FAR&&kept&&existsSync(kept)){const {grid,ends,rest,made,closed}=JSON.parse(readFileSync(kept));grid.ends=ends;return [[],[],middle(grid,rest,closed,wheel,hubs),...distant(grid,rest,made,wheel,hubs)]}
 const full=plates(await soup('car_'+name,0)),lite=plates(await soup('car_'+name,1))
 // Seen between the spokes a wheel house is dark, not painted.
 if(open)for(const t of [...full,...lite])if(t.k===PAINT){
  const [x,y,z]=[0,1,2].map(i=>(t.p[i]+t.p[i+3]+t.p[i+6])/3)
  if(hubs.some(q=>q[0]*x>0&&abs(x)<abs(q[0])-.03&&hypot(y-q[1],z-q[2])<q[1]*1.12)){t.k=TRIM;t.c=[.012,.012,.013]}
 }
 // A floor pan is black underseal, whatever colour the source gave it.
 if(open)for(const t of [...full,...lite])if(t.k===PAINT&&max(t.p[1],t.p[4],t.p[7])<.42&&faceNormal(t.p)[1]<-.72){t.k=TRIM;t.c=[.012,.012,.013]}
 if(open){covers(full,false);covers(lite,true)}
 const more=open?(await import('./car-parts.mjs')).carParts(name,full,hubs,wheel[0],{parts}):null
 if(more){const keep=full.filter(t=>!more.drop.has(t));full.length=0;for(const t of keep)full.push(t);console.log(' ',more.notes.join(', '))}
 const T0=Date.now(),lap=n=>process.argv.includes('--time')&&console.log(' ',n,Date.now()-T0)
 const seen=visible(full,true,open),closed=prune(visible(lite,false,open),60)
 const detail=open?[...more.add,...more.lenses.flatMap(l=>dress(l.tris.length>170?simplify(l.tris,150):l.tris.map(t=>({...t})),l.tris).map(t=>({...t,fine:true,seen:99,part:true})))]:await finish(name)
 seen.push(...detail)
 const keep=t=>t.k===PLATE||t.fine
 const near=prune(seen.filter(t=>!keep(t)&&!(name==='golf2'&&!open&&t.k===HEAD)),12)
 // What lies behind a lens keeps its own share, or the doors would eat it.
 const inside=open?near.filter(t=>t.k===HEAD||t.k===TAIL):[],shell0=open?near.filter(t=>t.k!==HEAD&&t.k!==TAIL):near
 const lampRoom=min(inside.length,3400)
 lap('seen')
 const w0=mount(wheel[0],hubs),w1=mount(wheel[1],hubs)
 const l0=FAR?[]:[...seen.filter(keep),...dress(simplify(shell0,TARGET[0]-w0.length-(open?lampRoom:detail.length)-20),shell0,{colour:false}),...(inside.length?dress(inside.length>lampRoom?simplify(inside,lampRoom):inside.map(t=>({...t})),inside,{colour:false}):[]),...w0]
 lap('level 0')
 const bare=closed.filter(t=>!keep(t))
 const l1=FAR&&!LITE?[]:[...closed.filter(keep),...dress((open?thin:simplify)(bare,TARGET[1]-w1.length-20),bare,{colour:false}),...w1]
 lap('level 1')
 const {rest:all,made}=mirrors(closed.map(t=>t.plate?{...t,k:TRIM,c:[.72,.72,.66]}:t),open)
 // Chrome strips and badges would fray the borders of the skin.
 const rest=open?all.map(t=>t.k===METAL?{...t,k:PAINT}:t):all
 const hull=skin(rest,hubs),shell=calm(hull,.004)
 shell.grid=hull.grid;lap('skin')
 if(kept){mkdirSync(CACHE,{recursive:true});writeFileSync(kept,JSON.stringify({grid:hull.grid,ends:hull.grid.ends,rest,made,closed}))}
 if(FAR&&open&&!LOOSE.has(name))return [[],l1,middle(hull.grid,rest,closed,wheel,hubs),...distant(hull.grid,rest,made,wheel,hubs)]
 const out=[l0,l1]
 if(open&&LOOSE.has(name)){
  // A cab in front of a box is not one rounded skin. Its flat panels collapse
  // well by themselves, at every distance.
  const body=closed.map(t=>t.plate?{...t,k:TRIM,c:[.72,.72,.66]}:t)
  for(const [l,least,goal] of [[2,260,1960],[3,2500,440],[4,1e5,56]]){
   const list=prune(body,least)
   out.push([...dress(thin(list,goal,{weld:l===4?60:200,border:l===4?1:2,open:1.2}),list),...mount(wheel[l],hubs)])
  }
  return out
 }
 for(let l=2;l<5;l++){
  const w=mount(wheel[l],hubs)
  if(open&&l===2){
   out.push(middle(shell.grid,rest,closed,wheel,hubs))
   continue
  }
  if(open){
   out.push(...distant(shell.grid,rest,made,wheel,hubs));break
  }
  const base=calm(shell.map(t=>l===4&&t.arch?{...t,k:PAINT}:{...t}),[0,0,.012,.03,.07][l]),side=l<4?made:[]
  // The floor pan never shows from the street or from the air.
  const low=abs(hubs[0][1])*.95,top=base.filter(t=>!(faceNormal(t.p)[1]<-.6&&!t.arch&&max(t.p[1],t.p[4],t.p[7])<low))
  const half=dress(simplify(top,floor((TARGET[l]-w.length)/2)-side.length,{half:true,border:[0,0,3,1.5,.5][l],open:8}),rest,{crease:.2})
  half.push(...side)
  out.push([...half,...mirrored(half),...w])
 }
 return out
}
// Badges and grille bars drawn by car-finishes.js on the first level.
async function finish(name){
 const {carFinishes}=await import('./car-finishes.js')
 const buckets=Array.from({length:6},()=>({p:[],n:[],c:[],i:[]}))
 const full=await soup('car_'+name,0)
 const add=t=>{const b=buckets[t.k===PLATE||t.k===RUBBER?2:t.k],s=b.p.length/3;b.p.push(...t.p);b.n.push(...t.n);for(let j=0;j<3;j++)b.c.push(...t.c);b.i.push(s,s+1,s+2)}
 full.forEach(add)
 const start=buckets.map(b=>b.i.length)
 carFinishes(name,buckets,{plates:false})
 const out=[]
 buckets.forEach((b,k)=>{
  // Golf II replaces its rectangular lenses by round reflectors.
  const from=b.i.length<start[k]||k===HEAD&&name==='golf2'?0:start[k]
  for(let i=from;i<b.i.length;i+=3){
   const at=[b.i[i],b.i[i+1],b.i[i+2]]
   out.push({p:at.flatMap(j=>b.p.slice(3*j,3*j+3)),n:at.flatMap(j=>b.n.slice(3*j,3*j+3)),o:[1,1,1],k,c:b.c.slice(3*at[0],3*at[0]+3),fine:true,seen:99})
  }
 })
 return out
}
if(process.argv[1]?.endsWith('prepare-cars.mjs')){
 const names=process.argv.slice(2).filter(a=>!a.startsWith('--')),folder=process.argv.find(a=>a.startsWith('--sheet='))?.slice(8)
 const wheel=await wheels(),levels=[]
 console.log('wheel',wheel.map(w=>w.length).join(' '))
 if(folder)mkdirSync(folder,{recursive:true})
 for(const name of names.length?names:MODELS){
  const t0=Date.now(),set=await cook(name,wheel)
  set.forEach((tris,l)=>tris.length&&levels.push({name:name+'_'+l,g:pack(tris,l)}))
  console.log(name,set.map(s=>s.length).join(' '),'vertices',levels.slice(-5).map(l=>l.g.n).join(' '),Date.now()-t0+' ms')
  if(folder)await sheet(set,folder+'/'+name+'.jpg')
 }
 const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||KIT+'car_fleet.glb'
 if(process.argv.includes('--into')){
  const old=unpack(existsSync(out)?out:KIT+'car_fleet.glb')
  for(const {name,g} of levels)old.set(name,g)
  glb(MODELS.flatMap(m=>[0,1,2,3,4].map(l=>({name:m+'_'+l,g:old.get(m+'_'+l)}))).filter(l=>l.g),out)
 }else if(!names.length)glb(levels,out)
}

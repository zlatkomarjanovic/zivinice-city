// Reads a raw dump of the town (engine/cook/export.js: scene.json + geo.bin) for world-audit.mjs.
// Positions and indices go into shared memory, everything that is drawn becomes a row
// (part, matrix, box) in typed arrays, and every part gets a class. Nothing is written.
import {openSync,readSync,closeSync,readFileSync,fstatSync} from 'node:fs'
import {join} from 'node:path'
const {floor,min,max,abs,hypot}=Math

// ---- classes ------------------------------------------------------------------------------------
export const C={SKIP:0,GRASS:1,ASPH:2,PAVE:3,GRAVEL:4,SOIL:5,HARD:6,KERB:7,MARK:8,PITCH:9,WATER:10,OTHER:11,
 BUILD:20,ROOF:21,FENCE:22,GATE:23,POLE:24,SIGN:25,BENCH:26,BIN:27,KIOSK:28,TREE:29,PLANT:30,TABLE:31,STAIRS:32,DOOR:33,CAR:34,YARD:35,RAIL:36,FLAT:37,HOUSE:38}
export const NAME=Object.fromEntries(Object.entries(C).map(([k,v])=>[v,k]))
// What a surface of this material is when it lies on the ground.
export function groundClass(m,tex,name,owner){
 const own=owner==='app'?m.family:''
 if(own){
  const k={grass:C.GRASS,forest:C.GRASS,field:C.GRASS,park:C.GRASS,pitch:C.PITCH,road:C.ASPH,path:C.PAVE,plaza:C.PAVE,square:C.PAVE,yard:C.PAVE,gravel:C.GRAVEL,stripe:C.MARK,rail:C.GRAVEL,sand:C.SOIL,water:C.WATER,dust:C.HARD,cement:C.HARD}[own]
  if(k)return k
 }
 const first=name.split(' < ')[0].toLowerCase(),t=(m.family+' '+m.name+' '+(tex||'')).toLowerCase()
 for(const s of [first,t]){
  if(/stripe|asphaltmark|(^|[^a-z])mark([^a-z]|$)|smjerovi|parkirna linija|markings/.test(s)&&!/markanova/.test(s))return C.MARK
  if(/kerb|curb|ivičnj|rubnj|rubnik|žuti rubn|graničn/.test(s))return C.KERB
  if(/grass|travn|(^|[^a-z])trava|lawn|meadow/.test(s))return C.GRASS
  if(/asph|(^|[^a-z])road|kolovoz|bitumen|asfalt/.test(s))return C.ASPH
  if(/pav|pločni|popločan|opločn|zvslabs|behaton|(^|[^a-z])slab|cobble|court-(flag|brick|sett)|(^|[^a-z])(path|plaza|square)([^a-z]|$)|terrace|gazišt|residential access/.test(s))return C.PAVE
  if(/gravel|(^|[^a-z])grav([^a-z]|$)|stones|ballast|tucanik/.test(s))return C.GRAVEL
  if(/soil|earth|(^|[^a-z])dirt|gredic|leaf_litter/.test(s))return C.SOIL
  if(/water|voda/.test(s))return C.WATER
 }
 if(/concrete|cement|masonry|stone|granit|porcelain|tile/.test(t))return C.HARD
 return C.OTHER
}
const HOUSE=/house_(win|gutter|ridge|shutter|meterbox|dish|ac_unit|chimney|lamp|canopy|downpipe|balcony)/
const NAMES=[
 [C.SKIP,/^(house part )?house_(win|gutter|ridge|shutter|meterbox|dish|ac_unit|chimney|lamp|canopy|downpipe|balcony)|yard_vine|surface gaussians|loose ballast|rail fastenings|crossing cable|glow|poster|print|natpis|window surrounds|shop_int_|retail_(gondola|fridge|counter|coffee|shelf)/],
 [C.FLAT,/drain_grate|manhole|kolovoz: patch/],
 [C.RAIL,/sleepers|rail profiles/],
 [C.STAIRS,/house_stairs|stepen|stepeni|gazišt|čela step/],
 [C.DOOR,/house_(door|bdoor|entry)|shop_bay_door|house doorways|(^|[^a-z])vrata/],
 [C.GATE,/(^|[^a-z])gate|kapija|ramp_barrier/],
 [C.FENCE,/fence|ograd|guardrail|zaštitne mreže|žičan|railing|handrail/],
 [C.BENCH,/bench|klup/],
 [C.BIN,/(^|[^a-z])bin([^a-z]|$)|_bin|bins|container|recycling|letterbox|cabinet|hydrant|bollard|bike_rack|trolley|planter|žardinjer|icecream|clothes_rail/],
 [C.SIGN,/prop_sign|adboard|notice_board|menu_board|sign-plan/],
 [C.POLE,/prop_pole|lamp_post|light_cobra|road lamps|fenjer|dalekovod|stubovi|lantern|flagpole|jarbol/],
 [C.KIOSK,/kiosk|bus_shelter|market_stall/],
 [C.PLANT,/hedge|shrub|plant_|živica|cvije|bilje|leaf|petunij|pelargon|šimšir|bukva|ruže|tulip/],
 [C.TABLE,/cafe_|table|chair|parasol/],
 [C.YARD,/yard_/]
]
// What the object is above the ground.
export function thingClass(m,name,owner,fieldName=''){
 const n=(fieldName||name).toLowerCase(),first=n.split(' < ')[0].replace(/^kit:/,'')
 for(const [c,r] of NAMES)if(r.test(first))return c
 if(!fieldName&&!first)return C.BUILD
 return C.BUILD
}

// ---- reading ---------------------------------------------------------------------------------------
const share=(T,n)=>new T(new SharedArrayBuffer(max(1,n)*T.BYTES_PER_ELEMENT))
export function openDump(dir){
 const s=JSON.parse(readFileSync(join(dir,'scene.json'),'utf8')),fd=openSync(join(dir,'geo.bin'),'r'),size=fstatSync(fd).size
 if(s.version!==1)throw Error('world-audit: unknown dump version '+s.version)
 if(s.binary!==size)throw Error(`world-audit: geo.bin has ${size} bytes, scene.json says ${s.binary}. The dump is not complete.`)
 const into=(b,at)=>{let n=0;while(n<b.length){const k=readSync(fd,b,n,min(b.length-n,1<<28),at+n);if(!k)throw Error('world-audit: short read');n+=k}}
 const read=(at,count,T)=>{const b=new Uint8Array(count*T.BYTES_PER_ELEMENT);into(b,at);return new T(b.buffer)}
 return {s,read,into,close:()=>closeSync(fd)}
}
const det3=(m,o)=>m[o]*(m[o+5]*m[o+10]-m[o+6]*m[o+9])-m[o+4]*(m[o+1]*m[o+10]-m[o+2]*m[o+9])+m[o+8]*(m[o+1]*m[o+6]-m[o+2]*m[o+5])

// town: [x0,z0,x1,z1], things outside are dropped.
export function loadDump(dir,{area=[-2600,-2600,2600,2600],say=()=>{}}={}){
 const {s,read,into,close}=openDump(dir),I16=1
 // ---- objects and parts
 const objects=[],objectOf=new Map(),parts=[],mats=[]
 const object=(owner,path,name,far=false)=>{
  const k=owner+'|'+path;let i=objectOf.get(k)
  if(i===undefined){i=objects.length;objectOf.set(k,i);objects.push({owner,path,name})}
  return i
 }
 // Material rows of one mesh belong together: "4201/39" and "4201/40" are the object 4201.
 const root=p=>/^homes\/part/.test(p)?p.replace(/\/\d+$/,''):/^(homes|gardens)\//.test(p)?p:p.split('/').slice(0,2).join('/')
 const texture=m=>{const t=m.map==null?null:s.textures[m.map];return t?t.name:''}
 const gClass=new Map(),partOf=(geo,from,count,mat,obj,name,owner,field='')=>{
  const m=s.materials[mat],t=thingClass(m,name,owner,field)
  let g=groundClass(m,texture(m),field||name,owner)
  if(t===C.SKIP)return -1
  // Clear panes and effects have no ground.
  const glass=m.transparent&&m.opacity<.9||/glass|vitrine|pane|film/i.test(m.family+m.name)
  if(glass)g=C.OTHER
  parts.push({geo,from,count,mat,obj,cls:t,ground:g,poly:m.poly?m.poly[1]:0,order:m.order||0,side:m.side,glass})
  return parts.length-1
 }
 const rows=[],count={n:0}
 const queue=[]
 const small=(list,mk)=>{for(const q of list)mk(q)}
 let total=0
 // meshes
 for(const q of s.meshes){
  if(q.near===false)continue
  const obj=object(q.owner,root(q.path),q.name),ids=(q.groups||[[0,s.geos[q.geo].index[1],q.mat]]).map(([a,n,m])=>partOf(q.geo,a,n,m,obj,q.name,q.owner)).filter(i=>i>=0)
  for(const p of ids)queue.push([p,q.m,1])
  total+=ids.length
 }
 for(const q of s.sets){
  if(q.near===false)continue
  const obj=object(q.owner,root(q.path),q.name),ids=(q.groups||[[0,s.geos[q.geo].index[1],q.mat]]).map(([a,n,m])=>partOf(q.geo,a,n,m,obj,q.name,q.owner)).filter(i=>i>=0)
  if(!ids.length)continue
  const M=read(q.matrices,q.count*16,Float32Array)
  for(const p of ids)queue.push([p,M,q.count])
  total+=ids.length*q.count
 }
 const kit=new Map(s.kit.map(k=>[k.name,k]))
 const things=[]
 for(const f of s.fields){
  const k=kit.get(f.name);if(!k)continue
  const M=read(f.rows,f.count*16,Float32Array),obj=object(f.owner,'field/'+f.name,f.name)
  for(const l of k.levels[0]||[]){
   const ids=(l.groups||[[0,s.geos[l.geo].index[1],l.mat]]).map(([a,n,m])=>partOf(l.geo,a,n,m,obj,f.name,f.owner,f.name)).filter(i=>i>=0)
   if(!ids.length)continue
   const N=new Float32Array(M.length)
   for(let i=0;i<f.count;i++)mul(M,i*16,l.m,N,i*16)
   for(const p of ids)queue.push([p,N,f.count])
   total+=ids.length*f.count
  }
  things.push({name:f.name,owner:f.owner,M,count:f.count,obj})
 }
 // ---- geometry that is used
 const used=new Map();for(const p of parts)if(!used.has(p.geo))used.set(p.geo,used.size)
 const list=[...used.keys()].sort((a,b)=>s.geos[a].pos[0]-s.geos[b].pos[0]);list.forEach((g,i)=>used.set(g,i))
 let np=0,ni=0;const gp=share(Int32Array,list.length+1),gi=share(Int32Array,list.length+1)
 list.forEach((g,i)=>{gp[i]=np;gi[i]=ni;np+=s.geos[g].pos[1];ni+=s.geos[g].index[1]});gp[list.length]=np;gi[list.length]=ni
 const pos=share(Float32Array,np*3),idx=share(Uint32Array,ni),box=share(Float32Array,list.length*6)
 const bytes=new Uint8Array(pos.buffer)
 list.forEach((g,i)=>{
  const e=s.geos[g];into(bytes.subarray(gp[i]*12,gp[i]*12+e.pos[1]*12),e.pos[0])
  idx.set(read(e.index[0],e.index[1],e.index[2]===2?Uint16Array:Uint32Array),gi[i])
  let a=1e9,b=1e9,c=1e9,d=-1e9,f=-1e9,h=-1e9
  for(let k=gp[i]*3,n=k+e.pos[1]*3;k<n;k+=3){const x=pos[k],y=pos[k+1],z=pos[k+2];if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>f)f=y;if(z<c)c=z;if(z>h)h=z}
  box.set([a,b,c,d,f,h],i*6)
 })
 // ---- part table
 const P={geo:share(Int32Array,parts.length),from:share(Int32Array,parts.length),count:share(Int32Array,parts.length),obj:share(Int32Array,parts.length),mat:share(Int32Array,parts.length),cls:share(Uint8Array,parts.length),ground:share(Uint8Array,parts.length),poly:share(Float32Array,parts.length),order:share(Float32Array,parts.length),front:share(Uint8Array,parts.length),glass:share(Uint8Array,parts.length)}
 parts.forEach((p,i)=>{P.geo[i]=used.get(p.geo);P.from[i]=p.from;P.count[i]=p.count;P.obj[i]=p.obj;P.mat[i]=p.mat;P.cls[i]=p.cls;P.ground[i]=p.ground;P.poly[i]=p.poly;P.order[i]=p.order;P.front[i]=p.side==='front'?1:p.side==='back'?2:0;P.glass[i]=p.glass?1:0})
 // ---- everything drawn: part, matrix, world box
 const R={part:share(Int32Array,total),m:share(Float32Array,total*16),box:share(Float32Array,total*6),inst:share(Int32Array,total)}
 let n=0
 for(const [p,M,cnt] of queue){
  const b=P.geo[p]*6,x0=box[b],y0=box[b+1],z0=box[b+2],x1=box[b+3],y1=box[b+4],z1=box[b+5]
  for(let i=0;i<cnt;i++){
   const o=i*16,cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2,hx=(x1-x0)/2,hy=(y1-y0)/2,hz=(z1-z0)/2
   const X=M[o]*cx+M[o+4]*cy+M[o+8]*cz+M[o+12],Z=M[o+2]*cx+M[o+6]*cy+M[o+10]*cz+M[o+14]
   const ex=abs(M[o])*hx+abs(M[o+4])*hy+abs(M[o+8])*hz,ez=abs(M[o+2])*hx+abs(M[o+6])*hy+abs(M[o+10])*hz
   if(X+ex<area[0]||X-ex>area[2]||Z+ez<area[1]||Z-ez>area[3])continue
   const Y=M[o+1]*cx+M[o+5]*cy+M[o+9]*cz+M[o+13],ey=abs(M[o+1])*hx+abs(M[o+5])*hy+abs(M[o+9])*hz
   R.part[n]=p;R.inst[n]=i;for(let k=0;k<16;k++)R.m[n*16+k]=M[o+k]
   R.box[n*6]=X-ex;R.box[n*6+1]=Y-ey;R.box[n*6+2]=Z-ez;R.box[n*6+3]=X+ex;R.box[n*6+4]=Y+ey;R.box[n*6+5]=Z+ez;n++
  }
 }
 R.n=n
 // ---- trees, cars, plain data
 const trees=[]
 for(const t of s.trees){
  const a=read(t.rows,t.count*9,Float32Array)
  for(let i=0;i<a.length;i+=9)if(a[i]>area[0]&&a[i]<area[2]&&a[i+2]>area[1]&&a[i+2]<area[3])trees.push([a[i],a[i+1],a[i+2],a[i+4],t.model,t.wood?'forest wood':t.src])
 }
 close()
 return {dir,source:s.source,objects,P,parts:parts.length,R,gp,gi,pos,idx,geoBox:box,trees,logic:s.logic,materials:s.materials.map(m=>({family:m.family,name:m.name})),things}
}
function mul(A,a,B,O,o){
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)O[o+c*4+r]=A[a+r]*B[c*4]+A[a+4+r]*B[c*4+1]+A[a+8+r]*B[c*4+2]+A[a+12+r]*B[c*4+3]
}
// CSR index: tile -> rows.
export function tileIndex(R,[x0,z0,x1,z1],size,margin){
 const nx=Math.ceil((x1-x0)/size),nz=Math.ceil((z1-z0)/size),count=new Int32Array(nx*nz+1)
 const span=i=>{
  const b=i*6;return [max(0,floor((R.box[b]-margin-x0)/size)),min(nx-1,floor((R.box[b+3]+margin-x0)/size)),max(0,floor((R.box[b+2]-margin-z0)/size)),min(nz-1,floor((R.box[b+5]+margin-z0)/size))]
 }
 for(let i=0;i<R.n;i++){const [a,b,c,d]=span(i);for(let u=a;u<=b;u++)for(let v=c;v<=d;v++)count[v*nx+u+1]++}
 for(let i=0;i<nx*nz;i++)count[i+1]+=count[i]
 const at=share(Int32Array,nx*nz+1);at.set(count);const list=share(Int32Array,count[nx*nz]),fill=count.slice()
 for(let i=0;i<R.n;i++){const [a,b,c,d]=span(i);for(let u=a;u<=b;u++)for(let v=c;v<=d;v++)list[fill[v*nx+u]++]=i}
 return {nx,nz,x0,z0,size,at,list}
}

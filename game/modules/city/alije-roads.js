// Ulica Alije Izetbegovica: the roads workstream's reading of the stretch survey data.
// Every stretch file (alije-N-data.js) may export `ground`, `crossings` and `lamps`
// (format in ALIJE.md). This module merges what exists. Stretch 3 (408 to 630 m) has no
// data file yet, so a fallback taken from survey-3.md fills it; a stretch file that does
// export its own data replaces the fallback for that range.
// Positions are metres along the street and offset (positive = west), see alije-data.js.
// ---- SHARED HELPERS FOR THE STRETCH MODULES -------------------------------------------------------------------
//   import {surface, bays} from './alije-roads.js'
//   surface(city, polygon, {type, kerb})   lay a ground surface over a polygon of [x,z] points
//       type: 'asphalt' | 'concrete' | 'pavers_terracotta' | 'pavers_redgrey' | 'cobble' | 'gravel' | 'earth'
//       kerb: true adds a raised kerb on the polygon edges (default flush). Follows the terrain (vertices sampled on a
//       1.5 m grid), sits 4 cm above the road level with a polygon offset, so it does not flicker at any distance.
//       Many calls merge: one mesh per material, rebuilt once per frame batch. The default sidewalk and kerb under the
//       polygon are dropped when the call happens before sidewalks.js is built (stretch modules run later, so ALSO list
//       the strip in `aprons` of your data file, which sidewalks.js reads at build time). Lawn blades and railings of the
//       stretch modules are theirs to skip with the same polygon: use inSurface(x,z) as the test.
//   bays(city, {from, to, side:'east'|'west', offset, depth, width, angle, color})
//       parking bay lines in street metres. offset = distance of the kerb side of the bays from the axis (default 4.25),
//       depth default 5, width 2.5, angle 90 nose-in (45 or 60 diagonal), color 'white' | 'yellow'.
//   Example (asphalt apron with nose-in bays replacing lawn, east, 650 to 700 m):
//       surface(city,strip(650,700,-3.6,-9.2),{type:'asphalt'}); bays(city,{from:650,to:700,side:'east',color:'yellow'})
//   strip(from,to,inner,outer) builds the polygon from street metres and offsets (see alije-data.js point()).
import {locate,point as _pt} from './alije-data.js'
import {pattern} from './alije-paving.js'
import * as s1 from './alije-1-data.js'
import * as s2 from './alije-2-data.js'
import * as s3 from './alije-3-data.js'
import * as s4 from './alije-4-data.js'
import * as s5 from './alije-5-data.js'

const mods=[s1,s2,s3,s4,s5]
const pick=k=>mods.flatMap(m=>Array.isArray(m[k])?m[k]:[])

// survey-3.md: east sidewalk paver on the kiosk row, west a 1 m paver band then asphalt-coloured
// concrete 5 to 6 m wide; no parking bays; curved steel lamps with blue banners every 25 m on the east kerb.
const fallbackGround=[
 {from:408,to:630,side:'E',sidewalk:{width:5.5,material:'paver_red_grey'},parking:{type:'none'},kerb:'yellow_grey',status:'estimated'},
 {from:408,to:630,side:'W',sidewalk:{width:5.5,material:'asphalt_grey'},parking:{type:'none'},kerb:'yellow_grey',status:'estimated'}
]
const fallbackCrossings=[{metres:468,type:'zebra'},{metres:630,type:'zebra'}]
const fallbackLamps=[]
for(let m=432;m<=620;m+=25)fallbackLamps.push({metres:m,side:'E',type:'banner'})

const have=(list,from,to)=>list.some(g=>g.from<to&&g.to>from)
export const ground=[...pick('ground')]
if(!have(ground,430,600))ground.push(...fallbackGround)

// Zebras: surveyed data wins, then the ALIJE.md junction list fills gaps (within 25 m of a surveyed one: skip).
const crossingList=[...pick('crossings')]
if(!crossingList.some(c=>c.metres>420&&c.metres<620))crossingList.push(...fallbackCrossings)
for(const m of [0,169,247,408,630,755,924,1042])if(!crossingList.some(c=>Math.abs(c.metres-m)<25))crossingList.push({metres:m,type:'zebra',status:'estimated'})
export const crossings=crossingList.sort((a,b)=>a.metres-b.metres).filter((c,i,a)=>i===0||c.metres-a[i-1].metres>=12)

const lampList=[...pick('lamps')]
if(!lampList.some(l=>l.metres>420&&l.metres<620))lampList.push(...fallbackLamps)
export const lamps=lampList.sort((a,b)=>a.metres-b.metres)

// Sidewalk material per side and stretch: 1 red and grey pavers, 2 muted terracotta pavers, 0 other.
export function paverAt(x,z){
 const L=locate(x,z)
 if(L.distance>30)return 0
 const side=L.offset>0?'W':'E'
 for(const g of ground){
  if(g.side!==side||L.metres<g.from||L.metres>=g.to)continue
  // red and grey blocks with yellow kerb stones in the first 247 m; muted terracotta further south (survey-2 and later, stop 16)
  return /paver_red/.test(g.sidewalk?.material||'')?(L.metres<247?1:2):0
 }
 return 0
}

// Perpendicular and angled bays with painted lines. A numeric `bays` count is centred in its range
// at 2.5 m per bay; a text description (stretch 4) uses the whole range. Yellow where the survey says
// painted yellow, none on gravel aprons (no paint on gravel).
export function bayRuns(){
 const runs=[]
 for(const g of ground){
  const p=g.parking
  if(!p||p.type!=='perpendicular')continue
  if(/gravel/.test(g.sidewalk?.material||'')||/gravel/.test(g.verge?.type||''))continue
  const yellow=/yellow/.test(typeof p.bays==='string'?p.bays:'')||/yellow/.test(g.note||'')
  let from=g.from,to=g.to
  if(typeof p.bays==='number'){const len=p.bays*2.5,mid=(from+to)/2;from=Math.max(from,mid-len/2);to=from+len}
  else{const m=String(p.bays||'').match(/(\d{3})\s*-\s*(\d{3})/);if(m){from=+m[1];to=+m[2]}}
  runs.push({from,to,side:g.side==='W'?1:-1,yellow})
 }
 return runs
}

// ---- hard aprons: surfaces that run flush from the carriageway edge to the facade or fence line ------------------
// Merged from alije-4 `aprons` ({from,to,inner,outer,surface}), alije-3 `aprons` ([from,to,inner,outer]) and the
// non-grass hard entries of alije-5 `surfaces`, plus the east plaza of stretch 2 (270 to 300 m, about 11 m wide).
const sideOf=o=>o>0?1:-1
// ---- list of everything that replaces the generic pavement
const list=[]
for(const a of (s4.aprons||[]))list.push({from:a.from,to:a.to,inner:a.inner,outer:a.outer,surface:a.surface||'asphalt'})
for(const a of (s3.aprons||[]))if(Array.isArray(a))list.push({from:a[0],to:a[1],inner:a[2],outer:a[3],surface:'terracotta'})
for(const a of (s5.surfaces||[])){
 if(a.grass||!/^(gravel|asphalt|grey concrete|paved forecourt)/.test(a.surface||''))continue
 const t=/^gravel/.test(a.surface)?'gravel':/^asphalt/.test(a.surface)?'asphalt':'concrete'
 list.push({from:a.from,to:a.to,inner:a.off[0],outer:a.off[1],surface:t})
}
// ---- raised pavements of the street, 6 to 628 m ------------------------------------------------------------------
// Film of 28 September 2024: a raised pavement with kerb stones on both sides, laid from the kerb to the fronts, mid
// grey. Grey hexagonal blocks up to 408 m, large grey slabs with brick-coloured stripes from there to 628 m, a
// brick-coloured band one metre behind the kerb. The flat aprons drawn before lay in the carriageway (they began at
// 3.6 m, the edge itself, and crossed side streets) and had no pattern. alije-ground.js draws these; the generic
// pavement, kerb and lawn under them are dropped through apronAt(). Offsets are measured in the film (estimated to .5 m).
export const walks=[
 {from:6,to:31,inner:3.75,outer:6.6,type:'hex'},{from:46,to:62,inner:3.75,outer:8,type:'hex'},{from:62,to:142,inner:3.75,outer:7.2,type:'hex'},
 {from:6,to:34,inner:-3.75,outer:-9.6,type:'hex',yellow:true},{from:46,to:111,inner:-3.75,outer:-9.6,type:'hex',yellow:true},
 {from:142,to:236,inner:3.75,outer:7.4,type:'hex'},{from:264,to:300,inner:3.75,outer:9.4,type:'hex'},{from:300,to:354,inner:3.75,outer:9.4,type:'hex'},{from:354,to:406,inner:3.75,outer:10.4,type:'hex'},
 {from:410,to:457,inner:3.75,outer:11.4,type:'slab',yellow:true},{from:457,to:477,inner:3.75,outer:25.8,type:'slab',yellow:true},{from:477,to:511,inner:3.75,outer:13.6,type:'slab',yellow:true},{from:511,to:556,inner:3.75,outer:12.6,type:'slab',yellow:true},{from:556,to:628,inner:3.75,outer:9.4,type:'slab',yellow:true},
 {from:264,to:300,inner:-3.75,outer:-17,type:'hex',yellow:true},{from:300,to:343,inner:-3.75,outer:-19,type:'hex',yellow:true},{from:343,to:361,inner:-3.75,outer:-13.6,type:'hex',yellow:true},{from:361,to:382,inner:-3.75,outer:-10.8,type:'hex',yellow:true},{from:386.6,to:408,inner:-3.75,outer:-10.8,type:'hex',yellow:true},
 {from:411,to:472,inner:-3.75,outer:-11.1,type:'slab',yellow:true},{from:472,to:512,inner:-3.75,outer:-10,type:'slab',yellow:true},{from:512,to:552,inner:-3.75,outer:-12.7,type:'slab',yellow:true},{from:552,to:628,inner:-3.75,outer:-12.7,type:'slab',yellow:true}
]
// walk-start.js lays a light slab .303 m up (509 to 626 m) and civic-walk.js red blocks up to 330 m: this pavement lies just over both.
export const WALK_LIFT=.312,OWN_KERB=[557,627]
// Drive to the yard of the post office, between its south wall and the Bezistan (Street View: barrier at 385 m).
list.push({from:382,to:386.6,inner:-3.7,outer:-11.2,surface:'road'})
const level=list.slice()
for(const w of walks)list.push({from:w.from,to:w.to,inner:w.inner,outer:w.outer,surface:w.type})
// Flush hard ground of the southern part (cars stand on it), drawn with a scan by alije-ground.js.
export const forecourts=level
// roadkit.js draws what is listed here as flat colour without a pattern: nothing is left for it.
export const aprons=[]
export const apronTone={asphalt:[.36,.36,.35],concrete:[.44,.43,.41],cobble:[.40,.38,.34],gravel:[.44,.41,.35],terracotta:[.50,.37,.31]}
// True where the position lies on one of the aprons (the default sidewalk, kerb and lawn are dropped there).
export function apronAt(x,z){
 const L=locate(x,z)
 if(L.distance>24)return false
 const o=L.offset
 for(const a of list){
  if(L.metres<a.from||L.metres>a.to||sideOf(o)!==sideOf(a.inner))continue
  const lo=Math.min(Math.abs(a.inner),Math.abs(a.outer))-.7,hi=Math.max(Math.abs(a.inner),Math.abs(a.outer))+.2
  if(Math.abs(o)>=lo&&Math.abs(o)<=hi)return true
 }
 return false
}

// Metres where the survey records no painted centre line (stretch 4: 630 to 840 m). Dashes lie within 0.4 m of the axis.
export const noCentre=[[630,840]]
export function noCentreLine(x,z){
 const L=locate(x,z)
 if(L.distance>.6)return false
 return noCentre.some(([a,b])=>L.metres>=a&&L.metres<=b)
}

// ---- implementation of the shared helpers ----------------------------------------------------------------------
export const surfaceTones={asphalt:[.36,.36,.35],concrete:[.44,.43,.41],pavers_terracotta:[.50,.37,.31],pavers_redgrey:[.48,.38,.35],cobble:[.40,.38,.34],gravel:[.44,.41,.35],earth:[.36,.30,.24]}
// type: [scan, colour of the surface in sunlight, size of the scan against its own size]
const surfaceScans={asphalt:['asphalt_worn','#8b8a87',1],concrete:['concrete_weathered','#a19f97',1],road:['asphalt_worn','#77736f',1],pavers_terracotta:['paver_grey','#7d706a',1],pavers_redgrey:['paver_grey','#957d74',1],
 cobble:['paver_grey','#7b776f',.7],gravel:['gravel','#a39d92',1],earth:['earth','#8b7660',1]}
const registered=[]
const inPoly=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[u,v]=P[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
// The polygons by cells of 16 m, with those that came since the last question.
const areas=new Map();let sorted=0
function sortAreas(){
 for(;sorted<registered.length;sorted++){
  const P=registered[sorted];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
  for(const [a,b] of P){x0=Math.min(x0,a);x1=Math.max(x1,a);z0=Math.min(z0,b);z1=Math.max(z1,b)}
  for(let i=Math.floor(x0/16);i<=Math.floor(x1/16);i++)for(let j=Math.floor(z0/16);j<=Math.floor(z1/16);j++){
   const k=i*65536+j,l=areas.get(k);if(l)l.push(P);else areas.set(k,[P])
  }
 }
}
export function inSurface(x,z){
 if(sorted!==registered.length)sortAreas()
 const l=areas.get(Math.floor(x/16)*65536+Math.floor(z/16));if(!l)return false
 for(let i=0;i<l.length;i++)if(inPoly(x,z,l[i]))return true
 return false
}
export const cover=polygon=>{registered.push(polygon)}
export const strip=(from,to,inner,outer,step=4)=>{
 const A=[],B=[];for(let m=from;m<=to+.01;m+=step){const mm=Math.min(m,to);A.push(_pt(mm,inner));B.push(_pt(mm,outer))}
 return [...A,...B.reverse()].map(q=>[q.x,q.z])
}
const batches=new WeakMap()
// Meshes are built one task after the last call. The cook cannot wait for a
// timer it does not see, so it calls flush(city), which runs what is pending.
const pending=new Map()
function later(b,city,build){
 b.queued=true
 const run=()=>{if(!b.queued)return;b.queued=false;pending.delete(b);build()}
 pending.set(b,{city,run})
 setTimeout(run,0)
}
export function flush(city){
 let n=0
 for(const job of [...pending.values()])if(!city||job.city===city){job.run();n++}
 return n
}
export function surface(city,polygon,{type='concrete',kerb=false}={}){
 const {T,scene,ground}=city
 registered.push(polygon)
 let b=batches.get(city);if(!b)batches.set(city,b={types:new Map(),queued:false})
 let t=b.types.get(type);if(!t)b.types.set(type,t={p:[],c:[],i:[],mesh:null,kerb:[]})
 const pts=polygon.map(([x,z])=>new T.Vector2(x,z)),tris=T.ShapeUtils.triangulateShape(pts,[])
 // refine the triangles on a grid so the surface follows the ground
 const add=(A,B,C,depth)=>{
  // face up: a triangle seen from behind is lit from below and took the green of the lawns
  if((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0)[B,C]=[C,B]
  const long=Math.max(Math.hypot(A[0]-B[0],A[1]-B[1]),Math.hypot(B[0]-C[0],B[1]-C[1]),Math.hypot(C[0]-A[0],C[1]-A[1]))
  if(long>3&&depth<4){
   const m=(P,Q)=>[(P[0]+Q[0])/2,(P[1]+Q[1]/1)/2]
   const mid=(P,Q)=>[(P[0]+Q[0])/2,(P[1]+Q[1])/2]
   const ab=mid(A,B),bc=mid(B,C),ca=mid(C,A)
   add(A,ab,ca,depth+1);add(ab,B,bc,depth+1);add(ca,bc,C,depth+1);add(ab,bc,ca,depth+1);return
  }
  const base=t.p.length/3
  for(const q of [A,B,C]){
   const j=.9+.2*(Math.sin(q[0]*1.3)*Math.cos(q[1]*1.1)*.5+.5)
   t.p.push(q[0],ground(q[0],q[1])+.139,q[1]);t.c.push(j,j,j)
  }
  t.i.push(base,base+1,base+2)
 }
 for(const [a,b2,c] of tris)add(polygon[a],polygon[b2],polygon[c],0)
 if(kerb)for(let i=0;i<polygon.length;i++){
  const P=polygon[i],Q=polygon[(i+1)%polygon.length];t.kerb.push([P,Q])
 }
 if(!b.queued){
  later(b,city,()=>{
   for(const [name,t] of b.types){
    if(t.mesh){scene.remove(t.mesh);t.mesh.geometry.dispose()}
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(t.p,3));g.setAttribute('color',new T.Float32BufferAttribute(t.c,3))
    g.setIndex(t.i);g.computeVertexNormals()
    const n=g.attributes.normal.array;for(let k=1;k<n.length;k+=3)n[k]=Math.abs(n[k])
    g.computeBoundingSphere()
    // 'road' is the carriageway itself: its own material and the same places in its pictures.
    if(name==='road'&&city.mats?.road){
     const c=g.attributes.color.array,u=[],w=[]
     for(let k=0;k<t.p.length;k+=3){const x=t.p[k],z=t.p[k+2],l=.79+.21*(.5+.25*Math.sin(.14*x+.23*z)+.25*Math.cos(.301*x-.07*z));c[k]=c[k+1]=l;c[k+2]=.07+.93*l;u.push(x/4,-z/4);w.push((1344+1.45*x)/2048,1-(1640+1.45*z)/2048)}
     g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('uv1',new T.Float32BufferAttribute(w,2))
     t.mesh=new T.Mesh(g,city.mats.road);t.mesh.receiveShadow=true;t.mesh.name='Ploha: kolovoz';scene.add(t.mesh);continue
    }
    if(!t.mat){
     // The scan carries the pattern in metres, the vertex colour only the slow drift of the tone.
     const [scan,color,scale]=surfaceScans[name]||surfaceScans.concrete,real=city.pbr?.has?.(scan)
     // hard ground gets a drawn neutral pattern: the scans turned olive in the light reflected by the lawns
     const map=/^(asphalt|concrete|gravel|cobble)$/.test(name)&&typeof document!=='undefined'?pattern(T,name):null
     if(map)map.repeat.set(1/2.4,1/2.4)
     t.mat=map?new T.MeshStandardMaterial({map,roughness:.94,envMapIntensity:.35}):real?city.pbr.get(scan,{color,scale:scale*1.0003}):new T.MeshStandardMaterial({color,roughness:name==='gravel'||name==='earth'?.98:.9})
     Object.assign(t.mat,{vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide})
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(t.p.flatMap((v,k)=>k%3===0?[v,t.p[k+2]]:[]),2))
    t.mesh=new T.Mesh(g,t.mat);t.mesh.receiveShadow=true;t.mesh.name='Ploha: '+name;scene.add(t.mesh)
   }
  })
 }
}
const bayBatches=new WeakMap()
export function bays(city,{from,to,side='east',offset=4.25,depth=5,width=2.5,angle=90,color='white'}={}){
 const {T,scene,ground}=city
 let b=bayBatches.get(city);if(!b)bayBatches.set(city,b={cols:new Map(),queued:false})
 let m=b.cols.get(color);if(!m)b.cols.set(color,m={p:[],i:[],mesh:null})
 const sg=side==='west'?1:-1,tone=color==='yellow'
 const line=(P,Q)=>{
  const dx=Q.x-P.x,dz=Q.z-P.z,l=Math.hypot(dx,dz);if(l<.05)return
  const nx=-dz/l*.05,nz=dx/l*.05,base=m.p.length/3
  for(const [x,z] of [[P.x-nx,P.z-nz],[Q.x-nx,Q.z-nz],[Q.x+nx,Q.z+nz],[P.x+nx,P.z+nz]])m.p.push(x,ground(x,z)+.153,z)
  m.i.push(base,base+2,base+1,base,base+3,base+2)
 }
 const slant=angle>=89?0:depth/Math.tan(angle*Math.PI/180),n=Math.max(1,Math.round((to-from)/(width/Math.sin(angle*Math.PI/180))))
 const step=(to-from)/n
 for(let k=0;k<=n;k++){
  const mm=from+k*step
  line(_pt(mm,sg*offset),_pt(mm+slant,sg*(offset+depth)))
 }
 for(let k=0;k<n;k++)line(_pt(from+k*step+slant,sg*(offset+depth)),_pt(from+(k+1)*step+slant,sg*(offset+depth)))
 if(!b.queued){
  later(b,city,()=>{
   for(const [name,m] of b.cols){
    if(m.mesh){scene.remove(m.mesh);m.mesh.geometry.dispose()}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.p,3));g.setIndex(m.i);g.computeVertexNormals()
    const n=g.attributes.normal.array;for(let k=1;k<n.length;k+=3)n[k]=Math.abs(n[k])
    g.computeBoundingSphere()
    if(!m.mat)m.mat=new T.MeshStandardMaterial({color:name==='yellow'?0xe8b91c:0xe4e2da,roughness:.8,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:T.DoubleSide})
    m.mesh=new T.Mesh(g,m.mat);m.mesh.name='Parking: '+name;scene.add(m.mesh)
   }
  })
 }
}

// Last straight on the west approach to Alije. Positive metres follow the traffic.
// Set back from the junction so walkers land beyond the curved kerbs.
export function westCrossing(m=0,o=0){
 const length=Math.hypot(46.24,-16.46),dx=46.24/length,dz=-16.46/length
 return {x:20.27+(m-11.6)*dx-o*dz,z:-238.54+(m-11.6)*dz+o*dx,dx,dz}
}

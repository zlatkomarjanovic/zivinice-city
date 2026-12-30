import planFile from './engine/footway-plan.json' with {type:'json'}
import {hash} from './engine/cook/ledger.js'
import {oldMemorialPath} from './park-paths.js'
import {inTurns} from './engine/in-turns.js'
import {flatCells} from './flat-cells.js'
import {ties} from './walk-ties.js'
import {boulevardStone,stoneUV} from './paving.js'
import {locate} from './alije-data.js'
import {paverAt,apronAt,noCentreLine} from './alije-roads.js'
import {behaton} from './brick-paving.js'
import {zone,rowsAt,brickUV,brickTone} from './monte-walk.js'
import {kerbStone} from './soft-box.js'
// Review 35. Follow only the eight connected M-18 ways. The other 8 m
// roads include both regional approaches at the Bingo junction.
export function m18Ways(D){
 const nodes=[
  [994.41347,3000],[913.54,2616.46],[331.87,-343.21],[320.36,-360.23],
  [-137.58,-825.21],[-150.23,-833],[-1642.06,-2284.5],[-1674.34,-2319.87],[-2390.289,-3000]
 ]
 const same=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1])<.05
 const ways=[]
 for(let i=1;i<nodes.length;i++){
  const way=D?.roads?.find(([k,w,p])=>k==='road'&&w===8&&same(nodes[i-1],p[0])&&same(nodes[i],p.at(-1)))
  if(!way)return []
  ways.push(way)
 }
 return ways
}

// Cut the inferred 1.67 m strips before generating visuals, kerbs, walk
// heights or pedestrian spawn points. Side streets end at a closed riser.
// Independent paths and streets underneath the decks remain on their level.
export function trimShoulders(D,data){
 const ways=m18Ways(D)
 if(!ways.length)return data
 const {max,min,floor,hypot}=Math
 const bins=new Map(),cell=x=>floor(x/48),key=(a,b)=>a*8192+b
 for(const [kind,width,path,,bridge] of ways){
  if(bridge)continue
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],length=hypot(u-x,v-z)
   if(length<.001)continue
   const seg={x,z,dx:(u-x)/length,dz:(v-z)/length,length,
    start:i===1,end:i===path.length-1,limit:width*.5+1.8}
   for(let a=cell(min(x,u)-10);a<=cell(max(x,u)+10);a++)
   for(let b=cell(min(z,v)-10);b<=cell(max(z,v)+10);b++){
    const id=key(a,b)
    if(!bins.has(id))bins.set(id,[])
    bins.get(id).push(seg)
   }
  }
 }
 const points=data.points.slice(),tri=[],edge=[],dist=[]
 for(let i=0;i<points.length;i+=3){
  const x=points[i]*.01,z=points[i+1]*.01
  let d=Infinity
  for(const s of bins.get(key(cell(x),cell(z)))||[]){
   const a=x-s.x,b=z-s.z,t=a*s.dx+b*s.dz
   const outside=max(0,-t,t-s.length),side=a*s.dz-b*s.dx
   // Flat terminal cuts leave the street beneath each bridge intact.
   const gap=max(s.start?-t:-Infinity,s.end?t-s.length:-Infinity,hypot(side,outside)-s.limit)
   d=min(d,gap)
  }
  dist.push(Math.abs(d)<.001?0:d)
 }
 const cuts=new Map()
 function cut(i,j){
  if(i>j)return cut(j,i)
  if(dist[i]===0)return i
  if(dist[j]===0)return j
  const id=i*dist.length+j
  if(!cuts.has(id)){
   cuts.set(id,points.length/3)
   const t=dist[i]/(dist[i]-dist[j])
   for(let k=0;k<3;k++)points.push(points[3*i+k]*(1-t)+points[3*j+k]*t)
  }
  return cuts.get(id)
 }
 for(let i=0;i<data.tri.length;i+=3){
  const a=data.tri[i],b=data.tri[i+1],c=data.tri[i+2]
  if(dist[a]>=0&&dist[b]>=0&&dist[c]>=0){tri.push(a,b,c);continue}
  if(dist[a]<0&&dist[b]<0&&dist[c]<0)continue
  let prev=c,enter,exit
  const face=[]
  for(const id of [a,b,c]){
   if(dist[prev]<0&&dist[id]>=0)face.push(enter=cut(prev,id))
   if(dist[prev]>=0&&dist[id]<0)face.push(exit=cut(prev,id))
   if(dist[id]>=0)face.push(id)
   prev=id
  }
  for(let j=2;j<face.length;j++){
   const u=face[0],v=face[j-1],w=face[j]
   if(u!==v&&v!==w&&u!==w)tri.push(u,v,w)
  }
  if(enter!==exit)edge.push(exit,enter)
 }
 for(let i=0;i<data.edge.length;i+=2){
  const a=data.edge[i],raw=data.edge[i+1],b=raw<0?-raw-1:raw
  if(dist[a]<0&&dist[b]<0)continue
  const u=dist[a]<0?cut(a,b):a,v=dist[b]<0?cut(a,b):b
  if(u!==v)edge.push(u,raw<0?-v-1:v)
 }
 return {...data,points,tri,edge}
}

// Take a raised pavement out where a drive or a garage ramp crosses it. A mouth is a convex
// polygon in town metres. The hole keeps a riser on its sides, the asphalt over it belongs to
// the plot. Everything built later (kerbstones, heights, people) follows the cut plan.
export function openMouths(data,mouths=[]){
 if(!mouths.length)return data
 const points=data.points.slice();let {tri,edge}=data
 for(const raw of mouths){
  const area=raw.reduce((q,[x,z],i)=>{const [a,b]=raw[(i+1)%raw.length];return q+x*b-a*z},0),quad=(area<0?[...raw].reverse():raw).map(([x,z])=>[x*100,z*100])
  const xs=quad.map(p=>p[0]),zs=quad.map(p=>p[1]),lo=Math.min(...xs),hi=Math.max(...xs),top=Math.min(...zs),bot=Math.max(...zs)
  const outside=i=> (points[i*3]<lo?1:points[i*3]>hi?2:0)|(points[i*3+1]<top?4:points[i*3+1]>bot?8:0)
  const side=quad.map(([x,z],i)=>{const [a,b]=quad[(i+1)%quad.length],l=Math.hypot(a-x,b-z);return p=>((a-x)*(p[1]-z)-(b-z)*(p[0]-x))/l})
  const at=i=>[points[3*i],points[3*i+1],points[3*i+2],i],idx=p=>{if(p[3]===undefined){p[3]=points.length/3;points.push(p[0],p[1],p[2])}return p[3]}
  const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]
  const far=(...list)=>side.some(f=>list.every(p=>f(p)<=.01))
  // Part of a line inside all sides but one, as two shares of its length.
  const within=(p,q,but=-1)=>{let a=0,b=1;side.forEach((f,k)=>{if(k===but)return;const u=f(p),v=f(q);if(u<0&&v<0){a=1;b=0;return}if(u<0)a=Math.max(a,u/(u-v));if(v<0)b=Math.min(b,u/(u-v))});return [a,b]}
  const T=[],E=[]
  for(let i=0;i<tri.length;i+=3){
   if(outside(tri[i])&outside(tri[i+1])&outside(tri[i+2])){T.push(tri[i],tri[i+1],tri[i+2]);continue}
   let face=[at(tri[i]),at(tri[i+1]),at(tri[i+2])]
   if(far(...face)){T.push(tri[i],tri[i+1],tri[i+2]);continue}
   for(let k=0;k<side.length&&face.length>2;k++){
    const f=side[k],out=[],keep=[],rim=[]
    face.forEach((p,j)=>{
     const q=face[(j+1)%face.length],u=f(p),v=f(q)
     ;(u>=0?keep:out).push(p)
     if(u>=0!==v>=0){const c=lerp(p,q,u/(u-v));keep.push(c);out.push(c);rim.push(c)}
    })
    for(let j=2;j<out.length;j++)T.push(idx(out[0]),idx(out[j-1]),idx(out[j]))
    if(rim.length===2){const [a,b]=within(...rim,k);if(b-a>.001)E.push(idx(lerp(...rim,a)),idx(lerp(...rim,b)))}
    face=keep
   }
  }
  for(let i=0;i<edge.length;i+=2){
   const raw=edge[i+1],other=raw<0?-raw-1:raw
   if(outside(edge[i])&outside(other)){E.push(edge[i],raw);continue}
   const p=at(edge[i]),q=at(other),[a,b]=far(p,q)?[1,0]:within(p,q)
   if(b-a<.001){E.push(edge[i],raw);continue}
   const put=(m,n)=>E.push(idx(m),raw<0?-idx(n)-1:idx(n))
   if(a>.001)put(p,lerp(p,q,a))
   if(b<.999)put(lerp(p,q,b),q)
  }
  tri=T;edge=E
 }
 return {...data,points,tri,edge}
}

// Streets use metres. Compact pavement vertices in the offline plan are centimetres.
// Existing independent footpaths use a different surface height than Blender's
// generic 1.44 m roadside strips, so the latter can be suppressed independently.
// Where a hard apron replaces the footway only whole triangles can go: those on its rim are cut small
// first, else long splinters of paving and lawn stayed beside it.
const {hypot,max,round}=Math
function alongAprons(data){
 const points=data.points.slice(),tri=[],mids=new Map()
 const mid=(a,b)=>{const k=a<b?a+','+b:b+','+a;let i=mids.get(k);if(i===undefined){i=points.length/3;for(let c=0;c<3;c++)points.push((points[a*3+c]+points[b*3+c])/2);mids.set(k,i)}return i}
 const at=i=>apronAt(points[i*3]*.01,points[i*3+1]*.01),len=(a,b)=>hypot(points[a*3]-points[b*3],points[a*3+1]-points[b*3+1])
 const cut=(a,b,c,deep)=>{
  const l=[len(a,b),len(b,c),len(c,a)],most=max(...l)
  if(deep>11||most<45){tri.push(a,b,c);return}
  let same=true;const first=at(a)
  for(const [i,j] of [[a,b],[b,c],[c,a]]){const n=max(1,round(len(i,j)/70));for(let k=0;k<n&&same;k++){const t=k/n;same=apronAt((points[i*3]*(1-t)+points[j*3]*t)*.01,(points[i*3+1]*(1-t)+points[j*3+1]*t)*.01)===first}}
  if(same){tri.push(a,b,c);return}
  const k=l.indexOf(most),[p,q,r]=k===0?[a,b,c]:k===1?[b,c,a]:[c,a,b],m=mid(p,q)
  cut(p,m,r,deep+1);cut(m,q,r,deep+1)
 }
 for(let i=0;i<data.tri.length;i+=3){
  const [a,b,c]=[data.tri[i],data.tri[i+1],data.tri[i+2]]
  if(locate((points[a*3]+points[b*3]+points[c*3])/300,(points[a*3+1]+points[b*3+1]+points[c*3+1])/300).distance>45)tri.push(a,b,c);else cut(a,b,c,0)
 }
 return {...data,points,tri}
}
export function cutFootways(D,data){return alongAprons(openMouths(trimShoulders(D,data),D.walkMouths))}
// The packed plan contains only cuts, changed face ranges and tile identities.
// A different road survey, opening or cook takes the original geometry path.
export function footwayStamp(D,data){
 let h=2166136261
 for(const a of [data.points,data.tri,data.edge]){
  h=Math.imul(h^a.length,16777619)
  for(let i=0;i<a.length;i++)h=Math.imul(h^a[i],16777619)
 }
 return hash(JSON.stringify([m18Ways(D),D.walkMouths]),h)
}
function copyRuns(input,runs){
 let n=0
 for(const part of runs)n+=part[0]<0?part.length-1:part[1]
 const out=new Int32Array(n)
 let at=0
 for(const part of runs){
  if(part[0]<0){for(let i=1;i<part.length;i++)out[at++]=part[i]}
  else for(let i=part[0],end=i+part[1];i<end;i++)out[at++]=input[i]
 }
 return out
}
export function restoreFootways(data,bake){
 return {points:data.points.concat(bake.points),tri:copyRuns(data.tri,bake.tri),edge:copyRuns(data.edge,bake.edge)}
}
function bakedFootways(city,data){
 if(!city.tileFacades||!city.drawnRows||!planFile.source||city.facts?.source!==planFile.source||
    !city.facts.whole?.includes('windows')||!city.facts.whole?.includes('house-openings')||
    footwayStamp(city.D,data)!==planFile.stamp)return null
 if(!city.drawnRows('sidewalks',[...Object.values(planFile.tiles),...planFile.stones]))return null
 const kinds=new Int8Array(planFile.triangles)
 for(const [start,end,kind] of planFile.kinds)kinds.fill(kind,start,end)
 return {...restoreFootways(data,planFile),tiles:planFile.tiles,kinds}
}
export function sidewalks(city,span,plan,data,opts){
 return inTurns(city,sidewalkSteps(city,span,plan,data,opts,bakedFootways(city,data)))
}
function* sidewalkSteps({T,scene,D,ground,tex,mats,chunks},span,plan,data,{
 hideTown=true,hideOuter=true,record=null
}={},bake){
 const {abs,min,max,hypot,floor,round}=Math
 const {points:v,tri,edge}=bake||cutFootways(D,data)
 if(record)record.kinds=new Int8Array(tri.length/3)
 const grid=flatCells(9),key=(i,j)=>i*4096+j,cell=n=>floor(n/5)
 const tiles=new Map(),culls=[]
 const tile=(x,z,kind=0)=>{
  const id=key(floor(x/190),floor(z/190))*4+kind
  if(bake?.tiles[id])return null
  let b=tiles.get(id)
  if(!b)tiles.set(id,b={id,kind,p:[],uv:[],c:[],curbs:[],worn:hypot((floor(x/190)+.5)*190-130,(floor(z/190)+.5)*190+330)>330})
  return b
 }
 // Coefficients for fast barycentric sampling. No raycasts per blade of grass.
 function register(x,z,u,w,a,b,h,h1=h,h2=h){
  const dx=u-x,dz=w-z,sx=a-x,sz=b-z,area=dx*sz-dz*sx
  if(abs(area)<.00001)return
  const e=grid.row([x,z,sz/area,-sx/area,-dz/area,dx/area,h,h1-h,h2-h])
  const endX=cell(max(x,u,a)),endZ=cell(max(z,w,b))
  for(let X=cell(min(x,u,a));X<=endX;X++)for(let Z=cell(min(z,w,b));Z<=endZ;Z++){
   grid.add(key(X,Z),e)
  }
 }
 let lastX=NaN,lastZ=NaN,lastHeight=0
 function height(x,z){
  if(x===lastX&&z===lastZ)return lastHeight
  lastX=x;lastZ=z
  return lastHeight=sampleHeight(x,z)
 }
 function sampleHeight(x,z){
  const at=grid.find(key(cell(x),cell(z)))
  if(at<0)return 0
  const {data:e,list,from}=grid
  let h=0
  for(let i=from[at],end=from[at+1];i<end;i++){
   const k=list[i]*9,dx=x-e[k],dz=z-e[k+1],a=dx*e[k+2]+dz*e[k+3]
   if(a<-.0001||a>1.0001)continue
   const b=dx*e[k+4]+dz*e[k+5]
   if(b<-.0001||a+b>1.0001)continue
   h=max(h,e[k+6]+a*e[k+7]+b*e[k+8])
   if(h>=.28)return .28
  }
  return h
 }
 // Preserve pre-existing bridge index filters. Render terrain where an old
 // unverified strip has been removed, keeping height lookups in sync.
 let hidden=0
 yield
 for(const [mesh] of chunks){
  const isWalk=mesh.material===mats.path
  const isStripe=!!mats.stripe&&mesh.material===mats.stripe
  if(!isWalk&&!isStripe&&mesh.material!==mats.road)continue
  const g=mesh.geometry,p=g.attributes.position.array,index=g.index?.array
  const count=index?index.length:p.length/3
  const keep=isWalk||isStripe?[]:null
  let altered=false
  for(let j=0;j<count;j+=3){
   const i=index?index[j]*3:j*3,k=index?index[j+1]*3:i+3,l=index?index[j+2]*3:i+6
   const x=p[i],z=p[i+2],a=p[k],b=p[k+2],u=p[l],w=p[l+2]
   if(isStripe){
    // no centre line where the survey says none (alije-roads.js noCentreLine)
    const X=(x+a+u)/3,Z=(z+b+w)/3
    if(abs(X-130)<420&&abs(Z)<620&&noCentreLine(X,Z)){altered=true;continue}
    keep.push(i/3,k/3,l/3);continue
   }
   if(isWalk){
    if(oldMemorialPath((x+a+u)/3,(z+b+w)/3)){altered=true;hidden++;continue}
    const h=p[i+1]-ground(x,z)
    if(abs(h-.127)<.005){
     const X=(x+a+u)/3,Z=(z+b+w)/3
     const town=X>=-1060&&X<=920&&Z>=-1460&&Z<=1140
     if(town?hideTown:hideOuter){altered=true;hidden++;continue}
    }
    keep.push(i/3,k/3,l/3)
    register(x,z,a,b,u,w,h>.21?.16:h)
   }else register(x,z,a,b,u,w,.135)
  }
  if(altered)g.setIndex(keep)
 }
 for(const sheet of [plan.tile,plan.edge,plan.brick||[]])for(let j=0;j<sheet.length;j+=3){
  const [x,z,h=.28]=sheet[j],[a,b,h1=.28]=sheet[j+1],[u,w,h2=.28]=sheet[j+2]
  register(x,z,a,b,u,w,h,h1,h2)
 }
 const n=v.length/3,xs=new Float32Array(n),zs=new Float32Array(n),ys=new Float32Array(n)
 ys.fill(NaN)
 for(let j=0;j<n;j++){
  xs[j]=v[3*j]*.01
  zs[j]=v[3*j+1]*.01
 }
 // A tile that was already baked still needs its collision offsets, never its absolute heights.
 const elevation=i=>{
  if(Number.isNaN(ys[i]))ys[i]=ground(v[3*i]*.01,v[3*i+1]*.01)+v[3*i+2]*.01
  return ys[i]
 }
 // Street-level geometry uses baked light, the same PBR maps as the
 // promenade, and a consistent metre-scale tile pattern across all batches.
 const paving=new T.MeshStandardMaterial({
  ...boulevardStone(T,mats),color:0xb2b3b0,vertexColors:true,side:T.DoubleSide
 })
 paving.userData.cityFinish='paved'
 // Outside the pedestrian centre: older grey concrete, dirtier and rougher
 const wornPaving=new T.MeshStandardMaterial({...boulevardStone(T,mats),color:0xa4a5a2,roughness:.97,vertexColors:true,side:T.DoubleSide})
 wornPaving.userData.cityFinish='paved'
 const makePaverTex=(redShare,tone)=>{
  if(typeof document==='undefined')return tex?.concrete_pavers_02||null
  // One metre square: 5 by 10 concrete blocks of 0.2 by 0.1 m, muted brick red-brown and mid grey, thin dark joints.
  const N=512,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d')
  g.fillStyle='#4a4846';g.fillRect(0,0,N,N)
  let s=7;const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t))
  const reds=tone==='terra'?[[140,104,88],[134,98,84],[146,110,94],[130,96,82]]:[[132,92,80],[124,86,76],[138,98,86],[118,84,74]],greys=[[134,134,131],[122,123,121],[142,142,138],[128,127,124]]
  const bw=N/5,bh=N/10
  for(let row=0;row<10;row++)for(let col=0;col<5;col++){
   const x=col*bw+(row%2?bw/2:0),y=row*bh,red=r()<redShare
   const set=red?reds:greys,base=set[Math.floor(r()*set.length)],k=.92+r()*.14
   // slight dusty fade towards one edge of each block
   const rgb=mix(base.map(v=>v*k),[150,146,138],.12+r()*.1)
   for(const ox of [0,-N]){
    g.fillStyle='rgb('+rgb.join(',')+')';g.fillRect(x+ox+1.6,y+1.6,bw-3.2,bh-3.2)
   }
  }
  // fine dust and grime speckle
  if(typeof g.getImageData!=='function')return new T.CanvasTexture(c)
  const img=g.getImageData(0,0,N,N)
  if(!img?.data)return new T.CanvasTexture(c)
  const d=img.data
  for(let i=0;i<d.length;i+=4){const n=(r()-.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n}
  g.putImageData(img,0,0)
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
 }
 const paverTex=makePaverTex(.42,'mix'),terraTex=makePaverTex(.9,'terra')
 const terraMat=new T.MeshStandardMaterial({map:terraTex,roughness:.93,vertexColors:true,side:T.DoubleSide})
 terraMat.userData.cityFinish='paved'
 const paverMat=new T.MeshStandardMaterial({map:paverTex,roughness:.9,vertexColors:true,side:T.DoubleSide})
 paverMat.userData.cityFinish='paved'
 const corners=new Uint8Array(n)
 for(let i=1;i<edge.length;i+=2)if(edge[i]<0)corners[edge[i-1]]=corners[-edge[i]-1]=1
 for(let j=0;j<tri.length;j+=3){
  if(j%1500===0)yield
  const a=tri[j],b=tri[j+1],c=tri[j+2]
  const cx=(xs[a]+xs[b]+xs[c])/3,cz=(zs[a]+zs[b]+zs[c])/3
  // Ulica Alije Izetbegovića in the centre (per side and stretch from the survey data, see alije-roads.js): red and grey interlocking pavers
  // hard aprons (alije-roads.js) replace the raised sidewalk: the surface is drawn flush by roadkit.js
  let kind=bake?.kinds[j/3]
  if(kind===undefined){
   const L=locate(cx,cz)
   kind=L.distance<24&&apronAt(cx,cz)?-1:zone(cx,cz)?3:L.distance<13?paverAt(cx,cz):0
   if(record)record.kinds[j/3]=kind
  }
  if(kind<0)continue
  register(xs[a],zs[a],xs[b],zs[b],xs[c],zs[c],v[a*3+2]*.01,v[b*3+2]*.01,v[c*3+2]*.01)
  const t=tile(xs[a],zs[a],kind)
  if(!t)continue
  const brick=kind===3,rows=brick&&rowsAt(cx,cz)
  // Orient top faces upwards, independent of triangulator winding.
  const ccw=(xs[b]-xs[a])*(zs[c]-zs[a])>(zs[b]-zs[a])*(xs[c]-xs[a])
  for(const i of (ccw?[a,c,b]:[a,b,c])){
   const X=xs[i],Z=zs[i],wear=.9+.1*Math.sin(X*1.7+Math.sin(Z*.9)*2)*Math.cos(Z*1.3),tone=(corners[i]?.81:.91)*(v[3*i+2]<25?.87:1)*(t.worn?.8+.35*(wear-.9):1)*wear*(.94+.06*((Math.floor(X*.8)*7+Math.floor(Z*.8)*13)&3)/3)
   t.p.push(X,elevation(i),Z)
   if(brick){t.uv.push(...brickUV(X,Z,rows));t.c.push(...brickTone(T,X,Z));continue}
   if(t.kind)t.uv.push(X*1.0,Z*1.0);else t.uv.push(...stoneUV(X,Z))
   t.c.push(tone,tone,tone)
  }
 }
 for(const t of tiles.values())t.topCount=t.p.length/3
 // Cast apron and roadside riser. The ramp profile continues through
 // kerbstones which are distributed along each edge with a 9 mm joint.
 for(let j=0;j<edge.length;j+=2){
  if(j%1000===0)yield
  const a=edge[j],b=edge[j+1]<0?-edge[j+1]-1:edge[j+1]
  const x=xs[a],z=zs[a],dx=xs[b]-x,dz=zs[b]-z,l=hypot(dx,dz)
  if(l<.009)continue
  if(bake?.tiles[key(floor(x/190),floor(z/190))*4]||apronAt(x+dx/2,z+dz/2))continue
  const t=tile(x,z),ya=elevation(a),yb=elevation(b)
  const ha=ya-v[3*a+2]*.01-.07,hb=yb-v[3*b+2]*.01-.07
  t.p.push(x,ya,z,x+dx,yb,z+dz,x,ha,z,x,ha,z,x+dx,yb,z+dz,x+dx,hb,z+dz)
  t.uv.push(0,.25,l*.41,.25,0,0,0,0,l*.41,.25,l*.41,0)
  for(let i=0;i<6;i++)t.c.push(.74,.75,.76)
  if(bake||edge[j+1]>=0||l<.21)continue
  const run=max(1,round(l/.96)),yaw=Math.atan2(dz,dx),pitch=Math.atan2(yb-ya,l)
  for(let k=0;k<run;k++){
   const pos=(k+.5)/run
   // Oriented polygon exterior has its interior on the left in X,Z.
   const X=x+dx*pos-.065*dz/l,Z=z+dz*pos+.065*dx/l
   const y=ya+(yb-ya)*pos
   t.curbs.push(X,y-.04,Z,hypot(l,yb-ya)/run-.009,yaw,pitch)
  }
 }
 // Weathered concrete. In 0xcfcdc6 the kerbs read as white lines from afar.
 const curbMat=new T.MeshStandardMaterial({color:0xb3b1aa,roughness:.88,envMapIntensity:.32})
 curbMat.userData.cityFinish='masonry'
 // Three kinds of stone with worn upper edges, mixed along the street.
 const stones=bake?[]:[0,1,2].map(variant=>new T.InstancedMesh(kerbStone(T,{w:.13,h:.115,r:.018,variant}),curbMat,1500))
 const dummy=new T.Object3D(),colour=new T.Color()
 yield
 for(const stone of stones){
  stone.name='Kerbstones';stone.receiveShadow=true;stone.castShadow=true
  stone.instanceMatrix.setUsage(T.DynamicDrawUsage);stone.frustumCulled=false
  stone.count=0;scene.add(stone)
 }
 yield
 for(const t of tiles.values()){
  const geo=new T.BufferGeometry()
  for(const [name,arr,k] of [['position',t.p,3],['uv',t.uv,2],['color',t.c,3]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,k))
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const m=new T.Mesh(geo,t.kind===3?behaton(T):t.kind===2?terraMat:t.kind?paverMat:t.worn?wornPaving:paving)
  m.name='Footways';m.receiveShadow=true;m.visible=false;scene.add(m)
  if(record)record.tiles.set(t.id,m)
  culls.push([m,geo.boundingSphere,new Float32Array(t.curbs),t.topCount||0])
 }
 tiles.clear()
 // Bind the visible patch and the walk/grass mask to the same corners.
 // Batch separately so the classic sidewalk buffers keep their cooked IDs.
 if(!globalThis.__prepareWalkTies&&data.road?.count===1130){
  // All seams together are smaller than one nearby house.
  const batch={p:[],c:[],uv:[]}
  for(const q of ties){
   for(const [a,b,c] of [[0,3,6],[0,6,9]]){
    const dx=q[b]-q[a],dz=q[b+1]-q[a+1],ccw=dx*(q[c+1]-q[a+1])-dz*(q[c]-q[a])
    if(abs(ccw)<10)continue
    register(q[a]/1e3,q[a+1]/1e3,q[b]/1e3,q[b+1]/1e3,q[c]/1e3,q[c+1]/1e3,q[a+2]/1e3,q[b+2]/1e3,q[c+2]/1e3)
    for(const j of ccw>0?[a,c,b]:[a,b,c]){
     const x=q[j]/1e3,z=q[j+1]/1e3
     batch.p.push(x,ground(x,z)+q[j+2]/1e3,z)
     batch.c.push(.88,.88,.88);batch.uv.push(...stoneUV(x,z))
    }
   }
  }
  if(batch.p.length){
   const {p,uv,c}=batch
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.computeVertexNormals();g.computeBoundingSphere()
   const m=new T.Mesh(g,paving)
   m.name='Spojevi pločnika';m.userData.live=true;m.receiveShadow=true
   scene.add(m)
   culls.push([m,g.boundingSphere,[],p.length/3])
  }
 }
 grid.close()
 const palette=[0xd6d5d0,0xcbcac5,0xbdbcb7,0xdddcd7,0xc2c1bd]
 function tick(x,z,alt=0){
  for(const stone of stones)stone.count=0
  for(const [m,s,run,topCount] of culls){
   const d=hypot(x-s.center.x,z-s.center.z)-s.radius
   // The cook writes down what a mesh draws now, so there the side faces always count.
   const walls=d<150&&alt<165||!!globalThis.bakeStart
   m.visible=(topCount>0||walls)&&d<min(1150,350+alt*1.22)
   m.geometry.setDrawRange(0,walls?Infinity:topCount)
   if(d>105||alt>130)continue
   for(let i=0;i<run.length;i+=6){
    const X=run[i],Z=run[i+2]
    if((x-X)**2+(z-Z)**2>105*105)continue
    const pick=abs(round(23*X+17*Z)),stone=stones[floor(pick/palette.length)%3],count=stone.count
    if(count>=stone.instanceMatrix.count)continue
    dummy.position.set(X,run[i+1],Z)
    dummy.rotation.set(0,-run[i+4],run[i+5],'YXZ')
    dummy.scale.set(run[i+3],1,1);dummy.updateMatrix()
    stone.setMatrixAt(count,dummy.matrix)
    stone.setColorAt(count,colour.setHex(palette[pick%palette.length]))
    stone.count++
   }
  }
  for(const stone of stones){
   stone.visible=!!stone.count
   if(stone.count){stone.instanceMatrix.needsUpdate=true;stone.instanceColor.needsUpdate=true}
  }
 }
 const walks={tick,height,paved:(x,z)=>height(x,z)>0,hidden}
 if(scene?.userData)scene.userData.walks=walks
 return walks
}

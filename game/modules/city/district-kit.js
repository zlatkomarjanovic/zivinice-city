// Construction kit of the first district (BKC, hall, stage, blocks, park edge).
// Everything is written into a handful of merged batches, one per finish and
// distance group, so that a whole elevation with rebates, copings and brackets
// costs a dozen draws. Rules of the kit:
//  - metres everywhere; UVs follow the surface, one unit is one metre
//  - an edge that can be seen is chamfered, a sheet has a thickness
//  - the colour is the colour of the finished surface (sRGB hex). The scans
//    are divided by their own mean, they only add relief and variation
//  - long planes are split every 1.3 m so that the visibility bake
//    (civic-ao.mjs, stored by geometry hash) has somewhere to live
import {inTurns} from './engine/in-turns.js'
import {wearAtlas,wearRegions} from './district-wear.js'
import {openSky} from './civic-sky.js'
const {abs,hypot,max,min,ceil,cos,sin,PI,round}=Math

// Mean linear albedo of the scans in ../Assets/PBR, measured over the full map.
const mean={
 plaster_white:[.407,.366,.351],concrete_weathered:[.255,.233,.193],paver_grey:[.243,.202,.163],
 curb_concrete:[.484,.467,.337],gravel:[.415,.396,.34],asphalt_fresh:[.059,.062,.062],
 wood_painted:[.459,.384,.34],brick_red:[.155,.1,.083],tile_porcelain:[.238,.219,.179]
}
// key: scan, strength of the relief, and what makes the finish differ from it.
// "relief" keeps the normal and roughness maps only: these scans carry the
// colour of another object (a navy plate, a red sheet).
const finishes={
 render:{scan:'plaster_white',normal:.5,city:'masonry'},
 cast:{scan:'concrete_weathered',normal:.45,scale:1.4},
 slab:{scan:'paver_grey',normal:.62},
 kerb:{scan:'curb_concrete',normal:.4,scale:.8},
 gravel:{scan:'gravel',normal:1.1,scale:.8},
 bitumen:{scan:'asphalt_fresh',normal:.8},
 brick:{scan:'brick_red',normal:.8,scale:1.05},
 timber:{scan:'wood_painted',normal:.5},
 // Folded sheet is flat. The close-range bump of the library made copings
 // shimmer like water at a grazing view.
 sheet:{scan:'metal_painted',normal:.1,relief:true,rough:.62,detail:.12},
 rib:{scan:'roof_metal_seam',normal:1.1,relief:true,rough:.75},
 zinc:{preset:'steel',rough:.47,metal:.72,color:0xffffff},
 plain:{preset:'plastic',rough:.62,metal:0,color:0xffffff}
}
// Brightness of the lit lobbies against the sunlit street, by day and at night.
export const roomLevel=[.62,.3]
const shared=new WeakMap()
function materials(city){
 const owner=city.pbr||city.scene
 if(shared.has(owner))return shared.get(owner)
 const {T,pbr}=city,cache=new Map()
 function make(key){
  const f=finishes[key]
  let m
  if(key==='pane'){
   // Real rooms stand behind the panes. The city-wide office-window shader
   // must not draw a second one on them.
   // Clean glass scatters next to nothing. A pale diffuse colour turned every
   // sunlit shop window into a milky grey board.
   m=new T.MeshPhysicalMaterial({color:0x59645f,transparent:true,opacity:.2,depthWrite:false,roughness:.06,metalness:0,ior:1.5,envMapIntensity:1.4})
   m.userData.cityFinish='foyerGlass'
   m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     diffuseColor.a=mix(opacity,.86,pow(1.-facing,4.));
     outgoingLight+=.85*reflectedLight.indirectSpecular;
     #include <opaque_fragment>`)
   }
   m.customProgramCacheKey=()=> 'foyerGlass-v1'
   m.name='district-pane'
   return m
  }
  if(key==='wear'){
   m=new T.MeshStandardMaterial({color:0xffffff,transparent:true,depthWrite:false,roughness:.95,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
   m.map=wearAtlas(T);m.vertexColors=true;m.name='district-wear'
   return openSky(m)
  }
  if(key==='room'){
   // Interior behind glass: its light is in the vertex colours.
   m=new T.MeshBasicMaterial({vertexColors:true});m.color.setScalar(roomLevel[0]);m.name='district-room'
   return m
  }
  if(key==='light'){
   m=new T.MeshStandardMaterial({emissive:0xffdeb1,emissiveIntensity:.53,roughness:.4,vertexColors:true})
   m.name='district-light'
   return m
  }
  if(f.scan&&pbr?.has?.(f.scan)){
   // The odd scale keeps this copy apart from the plain material of the same
   // scan in the cache of the library: only this one reads vertex colours.
   m=pbr.get(f.scan,{scale:(f.scale||1)*1.0007,normalScale:f.normal,metalness:0,roughness:f.rough??1,detail:f.detail})
   if(f.relief)m.map=null
   const k=mean[f.scan]
   if(k&&m.map)m.color.setRGB(1/k[0],1/k[1],1/k[2])
  }else if(f.preset&&pbr?.get){
   m=pbr.get(f.preset,{color:f.color,roughness:f.rough,metalness:f.metal+.0007})
  }else m=new T.MeshStandardMaterial({roughness:f.rough??.85,metalness:f.metal||0})
  m.vertexColors=true
  m.userData.district=key
  return openSky(m)
 }
 const get=key=>{
  if(!cache.has(key))cache.set(key,make(key))
  return cache.get(key)
 }
 shared.set(owner,get)
 return get
}

// The district frame of culture.js, for the few parts that need the terrain.
const DX=-167.55,DZ=-683.49,DC=Math.cos(.585),DS=Math.sin(.585)
export function districtKit(city,name,covered=null){
 // Skip geometry at the primitive boundary. Mixed assemblies can still emit
 // adjacent signs, animated fixtures and interior lighting.
 const tiled=(key,near)=>covered&&Object.hasOwn(covered,key+(near?':near':''))
 // Terrain under a point of the frame, relative to the origin of the group.
 const land=(u,v)=>city.ground?city.ground(DX+DC*u-DS*v,DZ+DS*u+DC*v)-city.ground(DX,DZ):-1e9
 const {T}=city,batches=new Map(),tint=new Map(),material=materials(city)
 const rgb=hex=>{
  let c=tint.get(hex)
  if(!c){const k=new T.Color(hex);tint.set(hex,c=[k.r,k.g,k.b])}
  return c
 }
 function batch(key,near){
  const id=key+(near?':near':'')
  let b=batches.get(id)
  if(!b)batches.set(id,b={key,near,p:[],n:[],c:[],uv:[],i:[]})
  return b
 }
 const normalOf=(a,b,c)=>{
  const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1])
  const y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
  const z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  const l=hypot(x,y,z)||1
  return [x/l,y/l,z/l]
 }
 // Texture axes: horizontal tangent and steepest line of the plane, both in
 // metres and from one common origin, so neighbours continue the same scan.
 function uvOf(p,n){
  const h=hypot(n[0],n[2])
  if(h<.05)return [p[0],p[2]]
  const tx=n[2]/h,tz=-n[0]/h
  return [tx*p[0]+tz*p[2],-n[1]*n[0]/h*p[0]+h*p[1]-n[1]*n[2]/h*p[2]]
 }
 function vertex(b,p,n,c,uv){
  b.p.push(p[0],p[1],p[2]);b.n.push(n[0],n[1],n[2]);b.c.push(c[0],c[1],c[2])
  const t=uv||uvOf(p,n);b.uv.push(t[0],t[1])
  return b.p.length/3-1
 }
 const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
 // Counter-clockwise seen from the front. grid: longest allowed cell.
 function quad(key,hex,a,b,c,d,o={}){
  if(tiled(key,o.near))return
  const g=batch(key,o.near),n=o.n||normalOf(a,b,c[0]===b[0]&&c[1]===b[1]&&c[2]===b[2]?d:c),col=rgb(hex)
  const s=o.grid||0
  const nx=s?max(1,ceil(max(hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2]))/s)):1
  const ny=s?max(1,ceil(max(hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]),hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2]))/s)):1
  const first=g.p.length/3
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny
   const p=lerp(lerp(a,b,u),lerp(d,c,u),v)
   let t=null
   if(o.uv)t=[(o.uv[0][0]*(1-u)+o.uv[1][0]*u)*(1-v)+(o.uv[3][0]*(1-u)+o.uv[2][0]*u)*v,(o.uv[0][1]*(1-u)+o.uv[1][1]*u)*(1-v)+(o.uv[3][1]*(1-u)+o.uv[2][1]*u)*v]
   vertex(g,p,n,o.shade?o.shade(col,u,v):col,t)
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const q=first+i+j*(nx+1)
   g.i.push(q,q+1,q+nx+2,q,q+nx+2,q+nx+1)
  }
 }
 // Planar outline, concave allowed. up: a direction the face looks towards.
 function poly(key,hex,pts,o={}){
  if(tiled(key,o.near))return
  let n=[0,0,0]
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length]
   n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])
  }
  const l=hypot(...n)
  if(l<1e-9)return
  n=n.map(v=>v/l)
  let list=pts
  const t=o.up
  if(t&&n[0]*t[0]+n[1]*t[1]+n[2]*t[2]<0){n=n.map(v=>-v);list=pts.slice().reverse()}
  const ax=abs(n[0]),ay=abs(n[1]),az=abs(n[2])
  const flat=list.map(p=>ay>=ax&&ay>=az?new T.Vector2(p[2],p[0]):ax>=az?new T.Vector2(p[1],p[2]):new T.Vector2(p[0],p[1]))
  const sign=ay>=ax&&ay>=az?n[1]:ax>=az?n[0]:n[2]
  const g=batch(key,o.near),col=rgb(hex),first=g.p.length/3
  for(const p of list)vertex(g,p,n,col)
  const tris=T.ShapeUtils.triangulateShape(sign<0?flat.slice().reverse():flat,[])
  for(const [a,b,c] of tris){
   const m=list.length-1
   if(sign<0)g.i.push(first+m-a,first+m-c,first+m-b)
   else g.i.push(first+a,first+b,first+c)
   // triangulateShape keeps the winding of the outline; check once
   const k=g.i.length-3,P=q=>[g.p[q*3],g.p[q*3+1],g.p[q*3+2]]
   const m2=normalOf(P(g.i[k]),P(g.i[k+1]),P(g.i[k+2]))
   if(m2[0]*n[0]+m2[1]*n[1]+m2[2]*n[2]<0){const s=g.i[k+1];g.i[k+1]=g.i[k+2];g.i[k+2]=s}
  }
 }
 const X=[1,0,0],O=[0,0,0]
 function frame(pt){
  const P=p=>pt(p[0],p[1],p[2])
  // Box by centre and size, all twelve edges chamfered. open: faces that
  // are buried in a neighbour (l r b t k f = left right bottom top back front).
  function box(key,hex,x,y,z,w,h,d,o={}){
   if(tiled(key,o.near))return
   const s=[w/2,h/2,d/2],e=o.bevel??min(.012,.2*min(w,h,d)),rot=o.rot
   const cx=rot?cos(rot[0]):1,sx=rot?sin(rot[0]):0,cy=rot?cos(rot[1]):1,sy=rot?sin(rot[1]):0,cz=rot?cos(rot[2]):1,sz=rot?sin(rot[2]):0
   const at=(a,b,c)=>{
    if(rot){
     let u=a*cz-b*sz,v=a*sz+b*cz,q=c
     const m=v*cx-q*sx;q=v*sx+q*cx;v=m
     const r=u*cy-q*sy;q=u*sy+q*cy;u=r
     a=u;b=v;c=q
    }
    return pt(x+a,y+b,z+c)
   }
   const open=o.open||'',faces=[['r',0,1],['l',0,-1],['t',1,1],['b',1,-1],['f',2,1],['k',2,-1]]
   const q={near:o.near,grid:o.grid}
   const corner=(ax,sg,a,b)=>{
    const c=[0,0,0],i=(ax+1)%3,j=(ax+2)%3
    c[ax]=sg*s[ax];c[i]=a*(s[i]-e);c[j]=b*(s[j]-e)
    return at(...c)
   }
   for(const [id,ax,sg] of faces){
    if(open.includes(id))continue
    const v=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>corner(ax,sg,a,b))
    quad(key,hex,...(sg>0?v:[v[0],v[3],v[2],v[1]]),q)
   }
   if(!(e>0))return
   const edge={near:o.near}
   for(let ax=0;ax<3;ax++){
    const i=(ax+1)%3,j=(ax+2)%3
    const idI=['lr','bt','kf'][i],idJ=['lr','bt','kf'][j]
    for(const a of [-1,1])for(const b of [-1,1]){
     if(open.includes(idI[a>0?1:0])||open.includes(idJ[b>0?1:0]))continue
     const p=(t,first)=>{
      const c=[0,0,0];c[ax]=t*(s[ax]-e)
      c[i]=a*(s[i]-(first?0:e));c[j]=b*(s[j]-(first?e:0))
      return at(...c)
     }
     const v=[p(-1,true),p(1,true),p(1,false),p(-1,false)]
     quad(key,hex,...(a*b>0?[v[0],v[3],v[2],v[1]]:v),edge)
    }
   }
   if(open)return
   for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){
    const t=[at(a*s[0],b*(s[1]-e),c*(s[2]-e)),at(a*(s[0]-e),b*s[1],c*(s[2]-e)),at(a*(s[0]-e),b*(s[1]-e),c*s[2])]
    const v=a*b*c>0?t:[t[0],t[2],t[1]]
    const g=batch(key,o.near),n=normalOf(...v),col=rgb(hex),f=g.p.length/3
    for(const p of v)vertex(g,p,n,col)
    g.i.push(f,f+1,f+2)
   }
  }
  // Wall plane facing +z with recessed openings. holes: [x0,x1,y0,y1,depth].
  // top may be a function of x; breaks are the x where it bends.
  function wall(key,hex,x0,x1,y0,y1,z,o={}){
   const holes=o.holes||[],top=typeof y1==='function'?y1:()=>y1,low=typeof y0==='function'?y0:()=>y0
   const flatTop=typeof y1!=='function',flatLow=typeof y0!=='function'
   const near=o.near,grid=o.grid??1.3
   const xs=[...new Set([x0,x1,...(o.breaks||[]),...holes.flatMap(h=>[h[0],h[1]])].map(v=>+v.toFixed(4)))].filter(v=>v>=x0-1e-3&&v<=x1+1e-3).sort((a,b)=>a-b)
   const inner=holes.flatMap(h=>[h[2],h[3]])
   const ys=[...new Set([...(flatLow?[y0]:[]),...inner,...(flatTop?[y1]:[])].map(v=>+v.toFixed(4)))].sort((a,b)=>a-b)
   const tag=o.reveal||[key,hex]
   for(let i=0;i<xs.length-1;i++){
    const a=xs[i],b=xs[i+1],m=(a+b)/2
    // Merge the free cells of one bay into the tallest possible strips.
    let from=null
    const flush=(p,q)=>{
     const ya=typeof p==='function'?p(a+1e-4):p,yb=typeof p==='function'?p(b-1e-4):p,yc=typeof q==='function'?q(b-1e-4):q,yd=typeof q==='function'?q(a+1e-4):q
     if(yc-yb<1e-4&&yd-ya<1e-4)return
     quad(key,hex,pt(a,ya,z),pt(b,yb,z),pt(b,yc,z),pt(a,yd,z),{near,grid})
    }
    const rows=[flatLow?y0:low,...ys.filter(v=>!flatLow||v>y0+1e-4).filter(v=>!flatTop||v<y1-1e-4),flatTop?y1:top]
    const blocked=(p,q)=>{
     const u=typeof p==='function'?p(m):p,v=typeof q==='function'?q(m):q,y=(u+v)/2
     return holes.some(h=>m>h[0]&&m<h[1]&&y>h[2]&&y<h[3])
    }
    for(let j=0;j<rows.length-1;j++){
     if(blocked(rows[j],rows[j+1])){if(from!==null)flush(from,rows[j]);from=null}
     else if(from===null)from=rows[j]
    }
    if(from!==null)flush(from,rows[rows.length-1])
   }
   for(const [a,b,c,d,depth=o.depth??.14] of holes){
    if(!depth)continue
    const k=z-depth,q={near,grid},[rk,rh]=tag
    quad(rk,rh,pt(a,c,z),pt(a,c,k),pt(a,d,k),pt(a,d,z),q)
    quad(rk,rh,pt(b,c,k),pt(b,c,z),pt(b,d,z),pt(b,d,k),q)
    quad(rk,rh,pt(a,d,k),pt(b,d,k),pt(b,d,z),pt(a,d,z),q)
    quad(rk,rh,pt(a,c,z),pt(b,c,z),pt(b,c,k),pt(a,c,k),q)
   }
  }
  // Constant section [z,y] along x. A closed section is capped.
  function run(key,hex,section,x0,x1,o={}){
   if(tiled(key,o.near))return
   let a=0
   for(let i=0;i<section.length;i++){
    const [p,q]=section[i],[r,s]=section[(i+1)%section.length]
    a+=p*s-r*q
   }
   const line=a>0?section:section.slice().reverse(),m=line.length,closed=!o.sheet
   for(let i=0;i<(closed?m:m-1);i++){
    const [z,y]=line[i],[w,h]=line[(i+1)%m]
    quad(key,hex,pt(x0,y,z),pt(x1,y,z),pt(x1,h,w),pt(x0,h,w),{near:o.near,grid:o.grid??1.6})
   }
   if(closed&&!o.bare){
    poly(key,hex,line.map(([z,y])=>pt(x0,y,z)),{near:o.near,up:sub(pt(-1,0,0),pt(0,0,0))})
    poly(key,hex,line.map(([z,y])=>pt(x1,y,z)),{near:o.near,up:sub(pt(1,0,0),pt(0,0,0))})
   }
  }
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
  // Section [out,y] carried along a plan path [x,z] or [x,z,dy], mitred at
  // every corner. out is measured to the right of the walking direction
  // (x right, z towards the viewer): for a clockwise plan it points outwards.
  function trim(key,hex,path,section,o={}){
   if(tiled(key,o.near))return
   const n=path.length,closed=!!o.closed,side=o.side||1
   const mitre=path.map((p,i)=>{
    const a=closed||i>0?path[(i+n-1)%n]:null,b=closed||i<n-1?path[(i+1)%n]:null
    const dir=(s,t)=>{const l=hypot(t[0]-s[0],t[1]-s[1])||1;return [(t[0]-s[0])/l,(t[1]-s[1])/l]}
    const u=a?dir(a,p):dir(p,b),v=b?dir(p,b):u
    const nx=-(u[1]+v[1])*side,nz=(u[0]+v[0])*side,l=hypot(nx,nz)||1
    const k=min(3,1/max(.3,(nx*-u[1]*side+nz*u[0]*side)/l))
    return [nx/l*k,nz/l*k]
   })
   let area=0
   for(let i=0;i<section.length;i++){const [p,q]=section[i],[r,s]=section[(i+1)%section.length];area+=p*s-r*q}
   const line=area>0?section:section.slice().reverse(),m=line.length,solid=!o.sheet
   const at=(i,[out,y])=>pt(path[i][0]+mitre[i][0]*out,y+(path[i][2]||0),path[i][1]+mitre[i][1]*out)
   for(let i=0;i<(closed?n:n-1);i++){
    const j=(i+1)%n
    for(let k=0;k<(solid?m:m-1);k++){
     const a=line[k],b=line[(k+1)%m]
     const v=[at(i,a),at(j,a),at(j,b),at(i,b)]
     quad(key,hex,...(side>0?v:[v[1],v[0],v[3],v[2]]),{near:o.near,grid:o.grid??1.6})
    }
   }
   if(solid&&!closed)for(const i of [0,n-1]){
    const k=i?i-1:1,d=[path[i][0]-path[k][0],path[i][1]-path[k][1]]
    poly(key,hex,line.map(p=>at(i,p)),{near:o.near,up:sub(pt(d[0],0,d[1]),pt(0,0,0))})
   }
  }
  // Round bar through a list of points, bent joints are mitred.
  function tube(key,hex,pts,d,o={}){
   if(tiled(key,o.near))return
   const n=o.sides||8,g=batch(key,o.near),col=rgb(hex),q=pts.map(P),r=d/2
   const rings=[]
   const dir=(a,b)=>{const v=sub(b,a),l=hypot(...v)||1;return v.map(x=>x/l)}
   const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
   let along=0,ref=null
   for(let i=0;i<q.length;i++){
    const u=i?dir(q[i-1],q[i]):dir(q[0],q[1]),v=i<q.length-1?dir(q[i],q[i+1]):u
    let t=[u[0]+v[0],u[1]+v[1],u[2]+v[2]],l=hypot(...t)||1;t=t.map(x=>x/l)
    const k=min(2.5,1/max(.4,t[0]*u[0]+t[1]*u[1]+t[2]*u[2]))
    if(!ref){ref=abs(u[1])>.9?[1,0,0]:[0,1,0]}
    let a=cross(ref,t);l=hypot(...a)||1;a=a.map(x=>x/l)
    const b=cross(t,a);ref=b
    if(i)along+=hypot(...sub(q[i],q[i-1]))
    const first=g.p.length/3
    for(let j=0;j<=n;j++){
     const w=2*PI*j/n,c=cos(w),s=sin(w),m=[a[0]*c+b[0]*s,a[1]*c+b[1]*s,a[2]*c+b[2]*s]
     vertex(g,[q[i][0]+m[0]*r*k,q[i][1]+m[1]*r*k,q[i][2]+m[2]*r*k],m,col,[j/n*PI*d,along])
    }
    rings.push(first)
   }
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
    const a=rings[i]+j,b=rings[i+1]+j
    g.i.push(a,a+1,b+1,a,b+1,b)
   }
   if(o.caps!==false)for(const [i,s] of [[0,-1],[q.length-1,1]]){
    const t=s<0?dir(q[1],q[0]):dir(q[q.length-2],q[q.length-1]),c=vertex(g,q[i],t,col,[0,0]),f=g.p.length/3
    for(let j=0;j<n;j++){const k=(rings[i]+j)*3;vertex(g,[g.p[k],g.p[k+1],g.p[k+2]],t,col,[0,0])}
    for(let j=0;j<n;j++){const a=f+j,b=f+(j+1)%n;if(s>0)g.i.push(c,a,b);else g.i.push(c,b,a)}
   }
  }
  // Turned part about a vertical axis: profile [radius,y] from the bottom up.
  function lathe(key,hex,x,y,z,profile,o={}){
   if(tiled(key,o.near))return
   const n=o.sides||16,g=batch(key,o.near),col=rgb(hex)
   for(let k=0;k<profile.length-1;k++){
    const [r0,y0]=profile[k],[r1,y1]=profile[k+1],l=hypot(r1-r0,y1-y0)
    if(l<1e-6)continue
    const nr=(y1-y0)/l,ny=(r0-r1)/l,first=g.p.length/3
    for(let j=0;j<=n;j++){
     const a=2*PI*j/n,c=cos(a),s=sin(a),o0=pt(0,0,0),m=sub(pt(c*nr,ny,s*nr),o0)
     vertex(g,pt(x+c*r0,y+y0,z+s*r0),m,col,[a*max(r0,r1),y0])
     vertex(g,pt(x+c*r1,y+y1,z+s*r1),m,col,[a*max(r0,r1),y0+l])
    }
    for(let j=0;j<n;j++){const a=first+j*2;g.i.push(a,a+1,a+3,a,a+3,a+2)}
   }
  }
  // Authored wear or print from the atlas, 4 mm in front of the surface.
  function mark(region,x0,x1,y0,y1,z,o={}){
   const r=wearRegions[region];if(!r)throw new Error('wear region '+region)
   const [a,b,c,d]=[r[0]/2048,1-(r[1]+r[3])/2048,(r[0]+r[2])/2048,1-r[1]/2048]
   const f=o.flip?[c,b,a,d]:[a,b,c,d]
   quad('wear',o.tint??0xffffff,pt(x0,y0,z+.004),pt(x1,y0,z+.004),pt(x1,y1,z+.004),pt(x0,y1,z+.004),{near:o.near,uv:[[f[0],f[1]],[f[2],f[1]],[f[2],f[3]],[f[0],f[3]]]})
  }
  // The same on an arbitrary quad (roofs, floors).
  function stain(region,a,b,c,d,o={}){
   const r=wearRegions[region],[u,v,s,t]=[r[0]/2048,1-(r[1]+r[3])/2048,(r[0]+r[2])/2048,1-r[1]/2048]
   quad('wear',o.tint??0xffffff,P(a),P(b),P(c),P(d),{near:o.near,uv:[[u,v],[s,v],[s,t],[u,t]]})
  }
  const face=(key,hex,pts,o={})=>poly(key,hex,pts.map(P),{...o,up:o.up&&sub(P(o.up),P([0,0,0]))})
  const sheet=(key,hex,a,b,c,d,o)=>quad(key,hex,P(a),P(b),P(c),P(d),o)
  // Folded curtain between x0 and x1, hanging in the plane z.
  function curtain(hex,x0,x1,y0,y1,z,o={}){
   if(tiled(o.key||'plain',o.near))return
   const n=max(2,round((x1-x0)/(o.fold||.075))),k=o.amp||.022,g=batch(o.key||'plain',o.near),col=rgb(hex)
   const first=g.p.length/3
   for(let i=0;i<=n;i++){
    const x=x0+(x1-x0)*i/n,s=i%2?1:-1,shade=(s>0?1.02:.8)*(.94+.06*sin(i*2.3+x0*7))
    const c=col.map(v=>v*shade),m=sub(pt(s*(i%4<2?.4:-.4),0,1),pt(0,0,0)),l=hypot(...m)
    for(const y of [y0,y1])vertex(g,pt(x,y,z+s*k),m.map(v=>v/l),c)
    if(i){const a=first+i*2;g.i.push(a-2,a,a+1,a-2,a+1,a-1)}
   }
  }
  // Window set back in a hole of the wall: frame, casements, glass, sill and
  // what is behind it. (x,y) is the centre of the opening, z the wall face.
  function window(x,y,w,h,z,o={}){
   const q={near:o.near},k=o.key||'sheet',c=o.frame??0xc9ccc8,t=o.width||.062,deep=o.depth??.14
   const back=z-deep,cols=o.cols||1,rows=o.rows||[],f=.055
   const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2
   for(const s of [-1,1])box(k,c,x+s*(w-t)/2,y,back+f/2,t,h,f,{...q,bevel:.006,open:'k'})
   for(const s of [-1,1])box(k,c,x,y+s*(h-t)/2,back+f/2,w-2*t,t,f,{...q,bevel:.006,open:'klr'})
   for(let i=1;i<cols;i++)box(k,c,x0+t/2+(w-t)*i/cols,y,back+f/2-.003,t*.92,h-2*t,f,{...q,bevel:.005,open:'ktb'})
   for(const r of rows)box(k,c,x,y0+h*r,back+f/2-.006,w-2*t,t*.86,f,{...q,bevel:.005,open:'klr'})
   quad('pane',0xffffff,pt(x0+t/2,y0+t/2,back+.018),pt(x1-t/2,y0+t/2,back+.018),pt(x1-t/2,y1-t/2,back+.018),pt(x0+t/2,y1-t/2,back+.018),{near:false})
   if(o.sill!==false){
    const e=o.lip??.055,s=o.sillColor??0x8b8f8d
    run(o.sillKey||'sheet',s,[[back+.02,y0+.004],[z+e,y0-.028],[z+e,y0-.052],[z+e-.012,y0-.052],[z+e-.012,y0-.036],[back+.02,y0-.016]],x0-.03,x1+.03,q)
   }
   if(o.room!==false)room(x0,x1,y0,y1,back-.02,o.room||{})
   const drape=o.drape
   if(drape)for(const [a,b,hex] of drape)curtain(hex,x0+w*a,x0+w*b,y0+.03,y1-.03,back-.09,{near:o.near})
   if(o.blind)box('plain',o.blind[1],x,y1-h*o.blind[0]/2,back-.05,w-2*t,h*o.blind[0],.012,{...q,bevel:0})
  }
  // Five sides of a small room behind an opening. Closer walls are lighter,
  // which reads as daylight falling in, and nothing outdoors shows through.
  function room(x0,x1,y0,y1,z,o={}){
   if(tiled('plain',false))return
   const d=o.depth||1.6,c=o.wall??0x6f6a60,far=o.back??0x34332f,floor=o.floor??0x3b352e,e=.12,q={near:false}
   const a=x0-e,b=x1+e,v=y1+.06,k=z-d
   let u=y0-(o.drop??.0)-.05
   // A long building stands on a slope. Its floor steps up with the ground,
   // otherwise the lawn below shows inside the shop.
   if(y0<1.2){
    let up=0
    for(let i=0;i<=4;i++)for(let j=0;j<=3;j++){const p=pt(a+(b-a)*i/4,u,z+(k-z)*j/3);up=max(up,land(p[0],p[2])+.1-p[1])}
    u=min(u+up,y0+.6)
   }
   quad('plain',far,pt(a,u,k),pt(b,u,k),pt(b,v,k),pt(a,v,k),q)
   quad('plain',c,pt(a,u,z),pt(a,u,k),pt(a,v,k),pt(a,v,z),q)
   quad('plain',c,pt(b,u,k),pt(b,u,z),pt(b,v,z),pt(b,v,k),q)
   quad('plain',floor,pt(a,u,z),pt(b,u,z),pt(b,u,k),pt(a,u,k),q)
   quad('plain',o.ceiling??0x8a867d,pt(a,v,k),pt(b,v,k),pt(b,v,z),pt(a,v,z),q)
  }
  // Rainwater pipe with sockets, brackets and a kicked shoe.
  function downpipe(x,z,y0,y1,o={}){
   const c=o.color??0x4d4643,d=o.d||.1,r=z+d*.72,k=o.key||'sheet'
   tube(k,c,[[x,y1,r],[x,y0+.24,r],[x,y0+.13,r+.05],[x,y0+.09,r+.17]],d,{near:false,sides:10})
   for(let y=y0+.6;y<y1-.3;y+=o.step||1.85){
    tube(k,c,[[x,y-.045,r],[x,y+.045,r]],d*1.24,{near:true,sides:10})
    box('zinc',0x8c8f8f,x,y+.11,z+.02+d*.36,d*1.5,.028,d*1.4,{near:true,bevel:.003})
   }
   if(o.hopper){
    box(k,c,x,y1+.13,r+.02,.32,.26,.27,{bevel:.02})
    box(k,c,x,y1+.275,r+.02,.36,.03,.31,{near:true})
   }
  }
  // Wall-hung condenser with grille, brackets, pipework and drain hose.
  function condenser(x,y,z,o={}){
   const q={near:true},w=.8,h=.56,d=.29,c=o.color??0xd5d3c9
   for(const s of [-1,1]){
    box('zinc',0x9a9c9a,x+s*.27,y-h/2-.02,z+.2,.035,.035,.4,q)
    tube('zinc',0x9a9c9a,[[x+s*.27,y-h/2-.28,z+.01],[x+s*.27,y-h/2-.03,z+.35]],.022,q)
   }
   box('plain',c,x,y,z+.09+d/2,w,h,d,{bevel:.018})
   lathe2(x-.1,y,z+.09+d)
   box('plain',0xb4b3ac,x+.31,y,z+.095+d,.13,h*.84,.012,{...q,bevel:.003})
   tube('plain',0xe0ddd2,[[x+w/2,y-.12,z+.2],[x+w/2+.09,y-.14,z+.16],[x+w/2+.1,y-.2,z+.05],[x+w/2+.1,y-.95,z+.04]],.045,q)
   function lathe2(cx,cy,cz){
    // fan guard: concentric rings and a dark opening
    const n=18,r=.225
    const disc=[];for(let i=0;i<n;i++)disc.push([cx+r*cos(2*PI*i/n),cy+r*sin(2*PI*i/n),cz+.002])
    face('plain',0x2a2c2d,disc,{near:true,up:[0,0,1]})
    for(const k of [.07,.12,.17,.225]){const ring=[];for(let i=0;i<=n;i++)ring.push([cx+k*cos(2*PI*i/n),cy+k*sin(2*PI*i/n),cz+.012]);tube('plain',0xc9c8c0,ring,.007,{near:true,sides:4,caps:false})}
    for(let i=0;i<6;i++){const a=PI*i/6;tube('plain',0xc9c8c0,[[cx-r*cos(a),cy-r*sin(a),cz+.01],[cx+r*cos(a),cy+r*sin(a),cz+.01]],.007,{near:true,sides:4,caps:false})}
   }
  }
  return {pt,box,wall,run,trim,tube,lathe,mark,stain,face,sheet,curtain,window,room,downpipe,condenser}
 }
 // One number for a batch. The visibility bake is stored under it, so a bake
 // can never be laid over geometry it was not made for.
 function signature(b){
  let h=2166136261
  for(let i=0;i<b.p.length;i++)h=Math.imul(h^round(b.p[i]*500),16777619)
  return (b.near?'n':'b')+b.key+':'+(h>>>0).toString(36)
 }
 function finish(...args){return inTurns(null,finishSteps(...args))}
 function* finishSteps(body,detail,bake){
  const out=[],missing=[]
  for(const b of batches.values()){
   if(!b.i.length)continue
   yield
   const g=new T.BufferGeometry(),count=b.p.length/3
   const c=new Float32Array(b.c),id=signature(b),packed=bake?.[id]
   if(packed&&!city.captureCivic){
    const w=atob(packed)
    if(w.length===count)for(let i=0;i<count;i++){const k=w.charCodeAt(i)/255;c[i*3]*=k;c[i*3+1]*=k;c[i*3+2]*=k}
   }else if(b.key!=='pane'&&b.key!=='wear'&&b.key!=='room')missing.push(id)
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(b.p),3))
   g.setAttribute('normal',new T.BufferAttribute(new Float32Array(b.n),3))
   g.setAttribute('uv',new T.BufferAttribute(new Float32Array(b.uv),2))
   if(b.key!=='pane')g.setAttribute('color',new T.BufferAttribute(c,3))
   g.setIndex(new T.BufferAttribute(count>65535?new Uint32Array(b.i):new Uint16Array(b.i),1))
   g.computeBoundingSphere()
   const m=new T.Mesh(g,material(b.key))
   m.name=name+' '+b.key+(b.near?' near':'')
   m.castShadow=!b.near&&b.key!=='pane'&&b.key!=='wear'&&b.key!=='room'
   m.receiveShadow=b.key!=='pane'
   if(b.key==='wear')m.renderOrder=1
   if(b.key==='pane')m.renderOrder=2
   ;(b.near?detail:body).add(m)
   out.push({id,key:b.key,near:!!b.near,mesh:m,batch:b})
   // The numbers are in the mesh now. The kit itself is held by its helpers for the whole visit.
   if(!city.captureCivic)b.p=[],b.n=[],b.c=[],b.uv=[],b.i=[]
  }
  if(missing.length&&bake&&!city.captureCivic&&typeof document!=='undefined'&&city.renderer)console.info('['+name+'] no visibility bake for '+missing.length+' batches')
  return out
 }
 // Atlas rectangle in texture coordinates: left, bottom, right, top.
 const region=name=>{const r=wearRegions[name];return [r[0]/2048,1-(r[1]+r[3])/2048,(r[0]+r[2])/2048,1-r[1]/2048]}
 return {frame,quad,poly,finish,finishSteps,batches,region,material}
}

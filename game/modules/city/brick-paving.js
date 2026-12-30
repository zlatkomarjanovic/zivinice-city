// Behaton: the red and grey interlocking pavers of the town centre, read from
// the walk film (Walk01 seconds 325 and 395 to 397, 4K frames). One stone is
// 20 cm along the street and 16.5 cm across it. Its long sides are stepped, so
// wide and narrow heads of neighbouring rows lock into each other. The stepped
// joint runs along the kerb, the straight ones point at the houses.
//
//   import {brickPaving,GREY,RED} from './brick-paving.js'
//   const walk=brickPaving(city,{
//    name:'Pločnik · ljiljan',
//    area:[[x,z],...],             outline in world metres, either direction
//    holes:[[[x,z],...]],          tree pits and beds, optional
//    height:(x,z)=>y,              world height of the finished surface
//    dir:[dx,dz],                  along the kerb, any length
//    from:[x,z],                   a point on the line where the bands are counted from
//    field:GREY,                   colour of everything that is not a band
//    bands:[[1.5,2.6,RED]],        from and to in metres to the RIGHT of dir, whole rows
//    shade:(x,z)=>1,               optional, darkens contact zones and worn ways
//    edge:{width:.1,color:EDGE,drop:.2,skip:(x,z)=>false}, concrete edging, optional
//    grates:[[x,z,yaw]],           street gullies 40 x 40 cm, optional, yaw=atan2(dz,dx)
//    covers:[[x,z,yaw]],           cast covers in a concrete frame, optional
//    parent:group                  default is the scene
//   })
//   walk.group, walk.paving (mesh), walk.triangles, walk.colorAt(x,z)
//
// All areas share one material and one picture, so a second area costs one draw
// call. Colours are those of the finished surface in sRGB. A band follows the
// stepped joint exactly, no stone is ever cut into two colours. Standard material
// and vertex colours only, so the export into tiles keeps everything.
// Bands count rows across the area. For a ring or a square use one colour each
// and lay several areas side by side.
export const GREY=0x9b9994,RED=0xa27468,DARK=0x74736f,EDGE=0xa9a59b
export const LONG=.2,ROW=.165,STEP=.0136
const PERIODS=11,ROWS=14,OFF=.0137,N=1024
export const tileU=PERIODS*LONG,tileV=ROWS*ROW
import {paintLater} from './engine/lazy-picture.js'
const {abs,min,max,floor,round,hypot,sqrt,sin,cos}=Math
// The step of a joint: 1 where the row above the line is narrow, -1 where it is
// wide, with short slopes between.
export const wave=u=>{const x=abs(((u/LONG-.5)%1+1.5)%1-.5);return max(-1,min(1,(x-.25)*16))}
export const joint=(k,u)=>k*ROW+(k%2?-1:1)*STEP*wave(u)
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
const hash=(a,b)=>{let t=Math.imul(a*374761393+b*668265263|0,1274126177);t^=t>>>13;t=Math.imul(t,1103515245);return ((t^t>>>16)>>>0)/4294967296}
let picture=null
// Mean of the finished picture, linear. The colours of the stones need it at once, the picture
// itself takes a second to paint and in the streamed town nobody looks at it.
export const MEAN=[0.6067132185491295,0.6033601228296325,0.5995682945344816]
// One repeat holds 11 x 14 stones, the layout of the scan paver_interlock in
// engine/materials, so both can be exchanged without moving a joint.
export function paint(){
 const map=new Uint8Array(N*N*4),nor=new Uint8Array(N*N*4),h=new Float32Array(N*N),mean=[0,0,0]
 const mod=(a,n)=>(a%n+n)%n
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=(i+.5)/N*tileU,v=(j+.5)/N*tileV-OFF
  // Row of this pixel and the distance to its two stepped joints.
  let r=floor(v/ROW)
  if(v<joint(r,u))r--
  else if(v>joint(r+1,u))r++
  const slope=abs(wave(u))<1?.6:1
  let d=min(v-joint(r,u),joint(r+1,u)-v)*slope
  // Straight joints on both sides of the wide head. One closes the stone, the
  // other is only pressed into its face, so it is finer.
  const x=u/LONG-(r%2?0:.5),c=round(x),f=x-c
  const a=abs(f-.3125)*LONG,b=abs(f+.3125)*LONG
  const near=min(d,a),press=b
  const stone=mod(c+(f>.3125?1:0),PERIODS),row=mod(r,ROWS)
  const tone=1+.17*(hash(stone+3,row*7+1)-.5)+.05*(hash(stone*3+(abs(f)<.3125?1:0),row)-.5)
  const warm=(hash(stone+31,row*5+2)-.5)*.03
  const grit=(hash(i,j)-.5)*.1+(hash(i+977,j)>.955?-.13:0)+(hash(i,j+577)>.965?.12:0)
  const cloud=.03*sin(u*17.1+3*sin(v*8.16))*sin(v*13.6+u*5.71)
  // Sand in the joint, a dirty chamfer, then the worn face.
  const sand=max(0,min(1,(.0031-near)/.0016)),rim=max(0,min(1,(.0085-near)/.006)),line=max(0,min(1,(.0026-press)/.0018))
  const l=(.83*tone+grit+cloud)*(1-.24*rim)*(1-.3*line)
  const k=(j*N+i)*4,px=[l*(1+warm),l,l*(1-warm)].map((q,n)=>q*(1-sand)+[.35,.33,.28][n]*(.8+grit)*sand)
  for(let n=0;n<3;n++){const q=max(0,min(1,px[n]));map[k+n]=round(q*255);mean[n]+=linear(map[k+n]/255)}
  map[k+3]=255
  h[j*N+i]=-.0042*(1-sqrt(max(0,min(1,near/.0075))))-.0014*max(0,1-press/.004)+.0004*grit
 }
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const at=(a,b)=>h[mod(b,N)*N+mod(a,N)],k=(j*N+i)*4
  const x=-(at(i+1,j)-at(i-1,j))/(2*tileU/N),y=-(at(i,j+1)-at(i,j-1))/(2*tileV/N),q=1/hypot(x,y,1)
  nor[k]=round(127.5+127.5*x*q);nor[k+1]=round(127.5+127.5*y*q);nor[k+2]=round(127.5+127.5*q);nor[k+3]=255
 }
 return {map,nor,mean:mean.map(v=>v/(N*N))}
}
function draw(T){
 if(picture)return picture
 let both=null
 const texture=(kind,srgb)=>{
  const t=paintLater(new T.DataTexture(null,N,N),()=>({data:(both??=paint())[kind],width:N,height:N}))
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true;return t
 }
 const material=new T.MeshStandardMaterial({name:'Behaton',vertexColors:true,map:texture('map',true),normalMap:texture('nor'),normalScale:new T.Vector2(.85,.85),roughness:.93,metalness:0,envMapIntensity:.6})
 material.map.name='behaton';material.normalMap.name='behaton_nor'
 material.userData.cityFinish='paved'
 return picture={material,mean:MEAN}
}
export const behaton=T=>draw(T).material
// Vertex colour for a finished surface colour, linear, without the picture's own tone.
export function behatonTint(T,hex){
 const {mean}=draw(T),c=new T.Color(hex)
 return [c.r/mean[0],c.g/mean[1],c.b/mean[2]]
}

// Keep the side of a line a*x+b*y>=c of a convex polygon.
function half(poly,a,b,c){
 const out=[]
 for(let i=0,p=poly[poly.length-1];i<poly.length;i++){
  const q=poly[i],d=a*p[0]+b*p[1]-c,e=a*q[0]+b*q[1]-c
  if((d<0)!==(e<0)){const t=d/(d-e);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}
  if(e>=0)out.push(q)
  p=q
 }
 return out
}
const size=p=>{let a=0;for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y}return a/2}
// Parallel line inside an outline, mitred. Positive d moves to the inside.
export function inset(ring,d){
 const s=Math.sign(size(ring)),n=ring.length
 return ring.map((p,i)=>{
  const a=ring[(i+n-1)%n],b=ring[(i+1)%n]
  const e=[p[0]-a[0],p[1]-a[1]],f=[b[0]-p[0],b[1]-p[1]],l=hypot(...e)||1,m=hypot(...f)||1
  const u=[-e[1]/l*s,e[0]/l*s],w=[-f[1]/m*s,f[0]/m*s],k=1+u[0]*w[0]+u[1]*w[1],t=d/max(.35,k)
  return [p[0]+(u[0]+w[0])*t,p[1]+(u[1]+w[1])*t]
 })
}
const drift=(x,z)=>1+.055*sin(.83*x+.21*z+1.3*sin(.31*z))+.045*sin(1.47*z-.52*x)+.03*cos(2.9*x+1.7*z)

export function brickPaving(city,{name='Behaton',area,holes=[],height,dir=[1,0],from=area[0],field=GREY,bands=[],shade,edge,grates=[],covers=[],parent,cell=1.5}){
 const {T}=city,group=new T.Group(),len=hypot(...dir),du=[dir[0]/len,dir[1]/len],dv=[-du[1],du[0]]
 group.name=name
 const local=([x,z])=>[(x-from[0])*du[0]+(z-from[1])*du[1],(x-from[0])*dv[0]+(z-from[1])*dv[1]]
 const world=(u,v)=>[from[0]+u*du[0]+v*dv[0],from[1]+u*du[1]+v*dv[1]]
 const wide=edge?.width||0
 const outline=wide?inset(area,wide):area,pits=wide?holes.map(h=>inset(h,-wide)):holes
 const contour=outline.map(local),cuts=pits.map(h=>h.map(local))
 // Triangles of the area, all turning the same way, with their boxes.
 const flat=[contour,...cuts].flat()
 const parts=T.ShapeUtils.triangulateShape(contour.map(p=>new T.Vector2(...p)),cuts.map(h=>h.map(p=>new T.Vector2(...p)))).map(t=>{
  const p=t.map(i=>flat[i]);if(size(p)<0)p.reverse()
  return {p,lo:min(p[0][0],p[1][0],p[2][0]),hi:max(p[0][0],p[1][0],p[2][0]),a:min(p[0][1],p[1][1],p[2][1]),b:max(p[0][1],p[1][1],p[2][1])}
 }).filter(t=>size(t.p)>1e-7)
 const pos=[],uv=[],col=[],idx=[],seen=new Map(),tints=new Map()
 const tint=c=>{if(!tints.has(c))tints.set(c,behatonTint(T,c));return tints.get(c)}
 function vertex(u,v,c){
  const key=round(u*2e3)+','+round(v*2e3)+','+c
  if(seen.has(key))return seen.get(key)
  const [x,z]=world(u,v),n=pos.length/3,k=drift(x,z)*(shade?shade(x,z):1),t=tint(c)
  pos.push(x,height(x,z),z);uv.push(u/tileU,(v+OFF)/tileV);col.push(t[0]*k,t[1]*k,t[2]*k)
  seen.set(key,n);return n
 }
 // The world is seen from above, x to the right and z down, so the fan turns.
 function face(p,c){
  if(p.length<3||abs(size(p))<1e-7)return
  const n=p.map(([u,v])=>vertex(u,v,c))
  for(let i=2;i<n.length;i++)if(n[0]!==n[i-1]&&n[i-1]!==n[i]&&n[0]!==n[i])idx.push(n[0],n[i],n[i-1])
 }
 function split(p,c,axis=0){
  if(p.length<3)return
  if(axis>1)return face(p,c)
  let lo=1e9,hi=-1e9
  for(const q of p){lo=min(lo,q[axis]);hi=max(hi,q[axis])}
  const a=floor(lo/cell+1e-6),b=Math.ceil(hi/cell-1e-6)
  for(let k=a;k<b;k++){
   let q=p
   if(k>a)q=half(q,axis?0:1,axis?1:0,k*cell)
   if(k<b-1)q=half(q,axis?0:-1,axis?-1:0,-(k+1)*cell)
   split(q,c,axis+1)
  }
 }
 // Runs of one colour between whole rows.
 const low=min(...contour.map(p=>p[1]))-1,high=max(...contour.map(p=>p[1]))+1
 const rows=bands.map(([a,b,c])=>[round(min(a,b)/ROW),round(max(a,b)/ROW),c]).filter(b=>b[1]>b[0]).sort((a,b)=>a[0]-b[0])
 const runs=[];let at=null
 for(const [a,b,c] of rows){runs.push([at,a,field]);runs.push([a,b,c]);at=b}
 runs.push([at,null,field])
 for(const [a,b,c] of runs){
  const y0=a===null?low:a*ROW+STEP,y1=b===null?high:b*ROW-STEP
  if(a!==null&&b!==null&&b<=a)continue
  for(const t of parts){
   if(t.b<y0||t.a>y1)continue
   let p=t.p
   if(t.a<y0)p=half(p,0,1,y0)
   if(p.length>2&&t.b>y1)p=half(p,0,-1,-y1)
   split(p,c)
  }
 }
 // Along a change of colour both sides follow the steps of the joint.
 for(let i=1;i<runs.length;i++){
  const k=runs[i][0],y=k*ROW,below=runs[i-1][2],above=runs[i][2],s=k%2?-1:1
  if(below===above||y+STEP<low+1||y-STEP>high-1)continue
  for(const t of parts){
   if(t.b<y-STEP||t.a>y+STEP)continue
   for(let n=floor(t.lo/LONG)-1;n<=t.hi/LONG+1;n++){
    const m=(n+.5)*LONG,o=m+LONG/2,l=.1875*LONG,w=.3125*LONG
    // At m the joint steps to the side of -s, half a stone on to the side of s.
    const lift=s>0?o:m,sink=s>0?m:o
    for(const [mid,side,c] of [[lift,1,below],[sink,-1,above]]){
     let p=side>0?[[mid-w,y-STEP],[mid+w,y-STEP],[mid+l,y+STEP],[mid-l,y+STEP]]:[[mid-l,y-STEP],[mid+l,y-STEP],[mid+w,y+STEP],[mid-w,y+STEP]]
     for(let e=0;e<3&&p.length>2;e++){const [x0,z0]=t.p[e],[x1,z1]=t.p[(e+1)%3];p=half(p,z0-z1,x1-x0,(z0-z1)*x0+(x1-x0)*z0)}
     face(p,c)
    }
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geometry.setIndex(idx);geometry.computeVertexNormals()
 const paving=new T.Mesh(geometry,draw(T).material)
 paving.name=name;paving.receiveShadow=true;group.add(paving)
 let triangles=idx.length/3
 if(edge){
  const m=edging(city,{rings:[[area,outline],...holes.map((h,i)=>[h,pits[i],true])],height,...edge})
  m.name=name+' / rubnik';group.add(m);triangles+=m.geometry.index.count/3
 }
 if(grates.length)group.add(gullies(city,grates,height))
 if(covers.length)group.add(...plates(city,covers,height))
 ;(parent||city.scene)?.add(group)
 const colorAt=(x,z)=>{const [u,v]=local([x,z]);for(const [a,b,c] of runs)if((a===null||v>=joint(a,u))&&(b===null||v<joint(b,u)))return c;return field}
 return {group,paving,triangles,colorAt,local,world}
}

// Flush concrete edging between two parallel outlines, one metre a piece, with a
// face down to the ground on the outer side.
export function edging(city,{rings,height,color=EDGE,drop=.2,raise=0,skip}){
 const {T}=city,pos=[],uv=[],idx=[]
 const quad=(p,w)=>{const n=pos.length/3;for(const [i,q] of p.entries()){pos.push(...q);uv.push(...w[i])}idx.push(n,n+1,n+2,n,n+2,n+3)}
 for(const [outer,inner,hole] of rings){
  const turn=size(outer)>0!==!!hole
  for(let i=0;i<outer.length;i++){
   const j=(i+1)%outer.length,a=outer[i],b=outer[j],c=inner[i],d=inner[j]
   const n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])))
   if(skip?.((a[0]+b[0])/2,(a[1]+b[1])/2))continue
   for(let k=0;k<n;k++){
    const mix=(p,q,t)=>{const x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;return [x,height(x,z)+raise,z]}
    // A joint of 6 mm between two pieces shows the drop below.
    const g=.003/max(.2,hypot(b[0]-a[0],b[1]-a[1])),s=k/n+g,t=(k+1)/n-g
    const A=mix(a,b,s),B=mix(a,b,t),C=mix(c,d,t),D=mix(c,d,s),w=hypot(A[0]-D[0],A[2]-D[2])
    const top=[[k,0],[k+1,0],[k+1,w],[k,w]]
    quad(turn?[A,D,C,B]:[A,B,C,D],turn?[top[0],top[3],top[2],top[1]]:top)
    if(drop){const E=[A[0],A[1]-drop,A[2]],F=[B[0],B[1]-drop,B[2]];quad(turn?[A,B,F,E]:[A,E,F,B],turn?[[k,0],[k+1,0],[k+1,-drop],[k,-drop]]:[[k,0],[k,-drop],[k+1,-drop],[k+1,0]])}
    if(raise){const E=[D[0],D[1]-raise,D[2]],F=[C[0],C[1]-raise,C[2]];quad(turn?[C,D,E,F]:[D,C,F,E],[[k,0],[k+1,0],[k+1,raise],[k,raise]])}
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,city.pbr?.get?.('curb_concrete',{color})||new T.MeshStandardMaterial({color,roughness:.92}))
 m.receiveShadow=true;return m
}

function boxes(T,list){
 const pos=[],nor=[],uv=[],idx=[]
 for(const [x,y,z,w,h,d] of list)for(const [n,a,b] of [[[0,1,0],[0,0,1],[1,0,0]],[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]]){
  const s=pos.length/3,e=[w/2,h/2,d/2]
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const p=[0,1,2].map(k=>(n[k]+a[k]*i+b[k]*j)*e[k])
   pos.push(x+p[0],y+p[1],z+p[2]);nor.push(...n);uv.push(p[0]+p[1],p[2]+p[1])
  }
  idx.push(s,s+1,s+2,s,s+2,s+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 return g
}
let iron=null,lid=null,frame=null
function rows(T,geometry,material,list,height,name){
 const o=new T.InstancedMesh(geometry,material,list.length),m=new T.Matrix4(),up=new T.Vector3(0,1,0),q=new T.Quaternion()
 for(const [i,[x,z,yaw=0]] of list.entries())o.setMatrixAt(i,m.compose(new T.Vector3(x,height(x,z),z),q.setFromAxisAngle(up,-yaw),new T.Vector3(1,1,1)))
 o.name=name;o.receiveShadow=true;o.computeBoundingSphere?.();return o
}
const cast=city=>city.pbr?.get?.('metal_painted',{color:0x4b4844,roughness:.7})||new city.T.MeshStandardMaterial({color:0x4b4844,roughness:.7})
// Cast street gully: frame, eight bars, black shaft. Lies 4 mm above the stones.
export function gullies(city,list,height){
 const {T}=city
 iron??=boxes(T,[[0,-.006,-.19,.44,.02,.06],[0,-.006,.19,.44,.02,.06],[-.19,-.006,0,.06,.02,.32],[.19,-.006,0,.06,.02,.32],
  ...Array.from({length:7},(_,i)=>[-.132+i*.044,-.007,0,.02,.018,.32])])
 return rows(T,iron,cast(city),list,height,'Slivnik')
}
// Cast cover 60 x 40 cm in a concrete frame, seconds 325 and 395.
export function plates(city,list,height){
 const {T}=city
 frame??=boxes(T,[[0,-.004,-.24,.78,.016,.08],[0,-.004,.24,.78,.016,.08],[-.35,-.004,0,.08,.016,.4],[.35,-.004,0,.08,.016,.4]])
 lid??=boxes(T,[[0,-.007,0,.616,.018,.396],[-.2,.003,0,.02,.004,.3],[-.1,.003,0,.02,.004,.3],[0,.003,0,.02,.004,.3],[.1,.003,0,.02,.004,.3],[.2,.003,0,.02,.004,.3]])
 return [rows(T,frame,city.pbr?.get?.('curb_concrete',{color:0xa39f95})||new T.MeshStandardMaterial({color:0xa39f95,roughness:.9}),list,height,'Okvir šahta'),rows(T,lid,cast(city),list,height,'Poklopac šahta')]
}
// Concrete block with a yellow painted head on the kerb: 95 cm long, 30 wide,
// 26 high, trapezoid from all sides (Walk01 seconds 383 to 399). list: [x,z,yaw],
// yaw=atan2(dz,dx) along the kerb. Returns two instanced meshes.
export function kerbBlocks(city,list,height,name='Betonski graničnici'){
 const {T}=city
 const body=(y0,y1,k0,k1)=>{
  const at=(k,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[a*(.475-k),y,b*(.15-k*.5)]),A=at(k0,y0),B=at(k1,y1)
  const pos=[],uv=[],idx=[],put=(p)=>{const n=pos.length/3;for(const q of p){pos.push(...q);uv.push(q[0]+q[2],q[1]+q[2])}idx.push(n,n+2,n+1,n,n+3,n+2)}
  for(let i=0;i<4;i++){const j=(i+1)%4;put([A[i],A[j],B[j],B[i]])}
  put(B)
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();return g
 }
 const base=rows(T,body(-.1,.13,0,.012),city.pbr?.get?.('curb_concrete',{color:0xa8a296})||new T.MeshStandardMaterial({color:0xa8a296,roughness:.93}),list,height,name)
 const head=rows(T,body(.13,.25,.012,.1),city.pbr?.get?.('curb_concrete',{color:0xe0cf1e})||new T.MeshStandardMaterial({color:0xe0cf1e,roughness:.8}),list,height,name+' / žuto')
 base.castShadow=head.castShadow=true
 return [base,head]
}

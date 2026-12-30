// The generator behind street-building.js: footprint to walls with real openings,
// shopfronts, balconies, roof and a distance level. Everything is flat-shaded
// geometry merged per material, so one building costs about ten draw calls near
// the camera and three beyond 170 m.
import {Batch,area,hull,isConvex,clip,obb,rngOf,tone,inside,measure} from './street-building-geo.js'
import {roomMesher} from './room-window.js'
import {furnish} from './street-building-rooms.js'
export {measure}
import {SignAtlas} from './street-building-sign.js'
const {abs,hypot,sqrt,atan2,sin,cos,tan,min,max,round,floor,PI}=Math
const rad=PI/180
const REVEAL=.24

const merge=(a,b)=>{
 if(!b)return a;if(!a)return b
 const o={...a}
 for(const k of Object.keys(b)){
  const v=b[k]
  o[k]=v&&typeof v==='object'&&!Array.isArray(v)&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])?merge(a[k],v):v
 }
 return o
}
const cut=(v,lo,hi)=>max(lo,min(hi,v))

// ---- colour fidelity ----------------------------------------------------------
// A spec colour must be the colour seen on the wall. The scans carry their own
// albedo, so the tint would be multiplied by it. The albedo map is divided by
// its own mean brightness: the scan only adds relief and low-contrast variation
// around 1.0, and the vertex colour (the spec colour) is the base.
function normalise(mat){
 if(mat.userData.streetNorm)return
 mat.userData.streetNorm=true
 mat.color.setRGB(1,1,1)
 if(mat.map)mat.userData.streetBase={value:1}
}
// Once the albedo map has been decoded, the material colour becomes the inverse of
// the map's mean colour, so map times colour averages 1 and the vertex colour (the
// spec colour) stays the colour of the wall. Relief and variation of the scan remain.

// ---- shared materials -----------------------------------------------------
const matCache=new WeakMap()
function materials(city){
 let m=matCache.get(city.pbr||city)
 if(m)return m
 const {T,pbr}=city
 const mk=(name,opt={})=>{
  const mat=pbr.get(name,{scale:1.0003,...opt})
  mat.vertexColors=true;mat.userData.street=true
  normalise(mat)
  return mat
 }
 const glass=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.05,metalness:.5,envMapIntensity:2.2})
 glass.userData.street=true
 const shopGlass=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.04,metalness:.35,envMapIntensity:2.4,transparent:true,opacity:.34,depthWrite:false})
 shopGlass.userData.street=true
 m={mk,glass,shopGlass,cache:new Map(),
  get(name){
   if(!m.cache.has(name))m.cache.set(name,mk(name))
   return m.cache.get(name)
  }}
 matCache.set(city.pbr||city,m)
 return m
}

// ---- outline helpers --------------------------------------------------------
export function orient(points){
 let p=points.map(q=>[q[0],q[1]])
 if(p.length>2&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p=p.slice(0,-1)
 if(area(p)>0)p.reverse()
 return p
}
// Winding of the input, so edges() can report indexes of the original outline.
export function outline(points){
 let p=points.map(q=>[q[0],q[1]])
 if(p.length>2&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p=p.slice(0,-1)
 return p
}

// Corner treatments on the raw outline: [{at:vertexIndex, type:'chamfer'|'round'|'bay', size:2, segments:5, depth:.8}]
export function applyCorners(P,corners){
 if(!corners?.length)return P
 const out=P.map(q=>q.slice())
 const list=[...corners].sort((a,b)=>b.at-a.at)
 const n=P.length
 for(const c of list){
  const i=((c.at%n)+n)%n
  const prev=P[(i-1+n)%n],v=P[i],next=P[(i+1)%n]
  const l1=hypot(prev[0]-v[0],prev[1]-v[1]),l2=hypot(next[0]-v[0],next[1]-v[1])
  const sz=min(c.size||2,l1*.45,l2*.45)
  const d1=[(prev[0]-v[0])/l1,(prev[1]-v[1])/l1],d2=[(next[0]-v[0])/l2,(next[1]-v[1])/l2]
  const A=[v[0]+d1[0]*sz,v[1]+d1[1]*sz],B=[v[0]+d2[0]*sz,v[1]+d2[1]*sz]
  let pts
  if(c.type==='round'){
   const seg=max(2,c.segments||5);pts=[A]
   for(let k=1;k<seg;k++){const t=k/seg;pts.push([(1-t)*(1-t)*A[0]+2*(1-t)*t*v[0]+t*t*B[0],(1-t)*(1-t)*A[1]+2*(1-t)*t*v[1]+t*t*B[1]])}
   pts.push(B)
  }else if(c.type==='bay'){
   let ox=-(d1[0]+d2[0]),oz=-(d1[1]+d2[1]);const ol=hypot(ox,oz)||1;ox/=ol;oz/=ol
   const dp=c.depth??.8
   pts=[A,[A[0]+ox*dp,A[1]+oz*dp],[B[0]+ox*dp,B[1]+oz*dp],B]
  }else pts=[A,B]
  out.splice(i,1,...pts)
 }
 return out
}
export function classify(P,faces,streetPoint){
 // outward normal n=(-tz,tx) for edges of a polygon with area<0 (see geo notes)
 const N=P.length,out=[]
 let cx=0,cz=0;for(const [x,z] of P){cx+=x;cz+=z};cx/=N;cz/=N
 const F=faces||streetPoint||[cx,cz+100]
 for(let i=0;i<N;i++){
  const a=P[i],b=P[(i+1)%N],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1e-9
  const t=[dx/L,dz/L],n=[-t[1],t[0]],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2
  const fx=F[0]-mx,fz=F[1]-mz,fl=hypot(fx,fz)||1
  out.push({index:i,length:L,t,n,a,b,mx,mz,face:(n[0]*fx+n[1]*fz)/fl,bearing:(atan2(n[0],-n[1])/rad+360)%360})
 }
 // street edge: the long edge that faces the street most directly
 let s=-1,best=-1
 for(const e of out){const sc=e.length*max(0,e.face)**2;if(e.face>.35&&sc>best){best=sc;s=e.index}}
 if(s<0){let m=-2;for(const e of out)if(e.face>m){m=e.face;s=e.index}}
 const S=out[s]
 // viewer on the street looks along -n of the street edge; his right is (nz,-nx)
 const vr=[S.n[1],-S.n[0]]
 for(const e of out){
  const dot=e.n[0]*S.n[0]+e.n[1]*S.n[1]
  if(e.index===s||(dot>.85&&e.face>.2))e.side='street'
  else if(dot<-.6)e.side='back'
  else e.side=(e.n[0]*vr[0]+e.n[1]*vr[1])>0?'right':'left'
 }
 return out
}

// ---- main ---------------------------------------------------------------------
export function generate(city,spec,P,ctx0={}){
 const {T,ground}=city
 const M=materials(city)
 const N=P.length
 let cx=0,cz=0;for(const [x,z] of P){cx+=x;cz+=z};cx/=N;cz/=N
 const seed=Math.abs(Math.floor(spec.id||cx*7.3+cz*3.1))
 const E=classify(P,spec.faces,ctx0.streetPoint)
 E.forEach((e,i)=>{e.party=!!ctx0.party?.[i]})
 const wallSpec=spec.wall||{},roofSpec=spec.roof||{}
 const floors=(spec.type==='canopy'||spec.open===true||spec.type==='kiosk')?1:max(1,spec.floors||2)
 const canopyMode=spec.type==='canopy'||spec.open===true
 const kioskMode=spec.type==='kiosk'
 const gh=kioskMode?(spec.height||2.5):canopyMode?(spec.height||2.6):spec.groundHeight||(spec.sides?.street?.ground?.height)||3.1
 const fh=spec.floorHeight||2.8
 const plinth=spec.plinth??((spec.type==='canopy'||spec.open===true||spec.type==='kiosk')?.06:.35)
 // terrain
 let gmin=1e9,gmax=-1e9
 const gAt=(x,z)=>ground?ground(x,z):0
 for(const [x,z] of P){const g=gAt(x,z);gmin=min(gmin,g);gmax=max(gmax,g)}
 const street=E.find(e=>e.side==='street')||E[0]
 let B=gAt(street.mx,street.mz)
 B=max(B,gmax-1.1)
 const y0=B+plinth
 const yEave=y0+gh+(floors-1)*fh
 const levelY=k=>k===0?y0:y0+gh+(k-1)*fh
 const levelTop=k=>k===0?y0+gh:y0+gh+k*fh

 // roof model ----------------------------------------------------------------
 const rtype=canopyMode||kioskMode?'flat':roofSpec.type||(floors>=3?'flat':'gable')
 const R={type:rtype,pitch:(roofSpec.pitch||(rtype==='hip'?24:rtype==='mansard'?65:rtype==='mono'?10:30))*rad}
 const overhang=roofSpec.overhang??(rtype==='flat'?0:.45)
 const parapet=roofSpec.parapet??(rtype==='flat'?.55:0)
 R.overhang=overhang;R.parapet=parapet
 const H=buildRoofModel(P,R,E,roofSpec,street)

 const info={cx,cz,P,E,B,y0,yEave,levels:[]}
 const makeLevel=(lod)=>{
  const rng=rngOf(seed*31+1)
  const batches=new Map()
  const bt=name=>{if(!batches.has(name))batches.set(name,new Batch(T,[cx,cz]));return batches.get(name)}
  const atlas=new SignAtlas(T)
  const signQuads=[]
  const ctx={T,city,M,P,E,spec,lod,rng,bt,atlas,signQuads,B,y0,yEave,gh,fh,floors,plinth,levelY,levelTop,H,R,wallSpec,roofSpec,seed,gAt,cx,cz,room:lod?null:roomMesher(),fronts:[],lamps:[],trades:[]}
  const wallMat=wallSpec.material||'plaster_painted'
  ctx.wallKey='wall:'+wallMat
  if(spec.type==='kiosk')kiosk(ctx)
  else if(canopyMode)canopy(ctx)
  else if(spec.frame===true)skeleton(ctx)
  else{for(const e of E)facade(ctx,e);roof(ctx)}
  if(ctx.fronts.length)furnish(ctx,ctx.fronts)
  return {ctx,batches,atlas,signQuads}
 }
 return {info,E,levels:city.tileFacades?[]:[makeLevel(0),makeLevel(1)],H,yEave,ridgeTop:H.top,M,wallKey:wallSpec.material||'plaster_painted',rtype,roofSpec,y0,B,floors}
}

// ---- roof model ----------------------------------------------------------------
// Pitched roofs are built per convex piece. A concave outline (an L, a T) is cut
// at its reflex corners into pieces that overlap a little, each piece gets its own
// gable or hip, and where two roofs cross the depth buffer draws the valley.
const ccw=p=>area(p)<0?p.slice().reverse():p
function decompose(P0,cuts=[],depth=0){
 const Q=ccw(P0.map(q=>q.slice()))
 const n=Q.length
 if(depth>3||n<4)return [{poly:Q,cuts}]
 let reflex=-1
 for(let i=0;i<n;i++){
  const a=Q[(i-1+n)%n],b=Q[i],c=Q[(i+1)%n]
  const k=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])
  if(k<-1e-6){reflex=i;break}
 }
 if(reflex<0)return [{poly:Q,cuts}]
 const v=Q[reflex],pr=Q[(reflex-1+n)%n],nx=Q[(reflex+1)%n]
 const ext=2.2
 let best=null
 for(const d of [[v[0]-pr[0],v[1]-pr[1]],[v[0]-nx[0],v[1]-nx[1]]]){
  const l=hypot(d[0],d[1]);if(l<1e-6)continue
  const dx=d[0]/l,dz=d[1]/l,A=-dz,B=dx,C=-(A*v[0]+B*v[1])
  const L=clip(Q,A,B,C),Rr=clip(Q,-A,-B,-C)
  if(L.length<3||Rr.length<3)continue
  const sc=min(abs(area(L)),abs(area(Rr)))
  if(sc<3)continue
  if(!best||sc>best.sc)best={sc,A,B,C}
 }
 if(!best)return [{poly:Q,cuts}]
 const {A,B,C}=best
 const left=clip(Q,A,B,C),right=clip(Q,-A,-B,-C)
 return [...decompose(left,[...cuts,[A,B,C]],depth+1),...decompose(right,[...cuts,[-A,-B,-C]],depth+1)]
}
// A piece grows across its cut lines so that neighbouring roofs overlap and cross.
function extendPiece(pc,Q,ext=2.2){
 let poly=Q
 const shifted=pc.cuts.map(([a,b,c])=>[a,b,c+ext])
 const p=pc.poly
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)
  if(L<.05)continue
  const A=-dz/L,B=dx/L,C=-(A*a[0]+B*a[1])
  const cut=pc.cuts.some(([ca,cb,cc])=>abs(ca*a[0]+cb*a[1]+cc)<.03&&abs(ca*b[0]+cb*b[1]+cc)<.03)
  poly=clip(poly,A,B,C+(cut?ext:.001))
 }
 return {poly:poly.length>=3?poly:pc.poly,cuts:shifted}
}
function pieceModel(poly,cuts,R,E,roofSpec,street){
 const box=obb(poly)
 const edgesH=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)
  if(L<.05)continue
  const A=-dz/L,Bc=dx/L,C=-(A*a[0]+Bc*a[1])
  const cut=cuts.some(([ca,cb,cc])=>abs(ca*a[0]+cb*a[1]+cc)<.03&&abs(ca*b[0]+cb*b[1]+cc)<.03)
  edgesH.push({a,b,L,ux:dx/L,uz:dz/L,A,B:Bc,C,nx:dz/L,nz:-dx/L,cut})
 }
 const open=edgesH.filter(e=>!e.cut)
 const ridgeLong=roofSpec.ridge!=='short'
 let ridgeAngle=box.angle
 if((box.w>=box.d)!==ridgeLong)ridgeAngle+=PI/2
 const rx=cos(ridgeAngle),rz=sin(ridgeAngle)
 const parallel=e=>abs(e.ux*rx+e.uz*rz)>cos(35*rad)
 let eaves
 if(R.type==='hip'||R.type==='mansard')eaves=open
 else if(R.type==='mono'){
  let best=null
  for(const e of open){
   if(!parallel(e))continue
   const sc=(e.nx*street.n[0]+e.nz*street.n[1])
   if(!best||sc>best.sc)best={e,sc}
  }
  eaves=[best?best.e:open[0]]
 }else{
  eaves=open.filter(parallel)
  if(eaves.length<2)eaves=open
 }
 if(!eaves.length)eaves=edgesH
 const o=R.overhang,rake=min(.25,o)
 let reg=[]
 {
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
  for(const [x,z] of poly){x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)}
  reg=[[x0-4,z0-4],[x1+4,z0-4],[x1+4,z1+4],[x0-4,z1+4]]
  for(const e of edgesH){
   const shift=e.cut?0:eaves.includes(e)?o:rake
   reg=clip(reg,e.A,e.B,e.C+shift)
  }
 }
 const tn=tan(R.pitch)
 let bands
 if(R.type==='mansard'){
  const dm=1.6,tn2=tan(18*rad)
  bands=[{lo:-1e9,hi:dm,base:0,slope:tn},{lo:dm,hi:1e9,base:tn*dm,slope:tn2}]
 }else bands=[{lo:-1e9,hi:1e9,base:0,slope:tn}]
 const prof=d=>{for(const b of bands)if(d<b.hi)return b.base+b.slope*(d-(b.lo<-1e8?0:b.lo));const b=bands.at(-1);return b.base+b.slope*(d-b.lo)}
 const dOf=(e,x,z)=>e.A*x+e.B*z+e.C
 const height=(x,z)=>{
  if(!inside(poly,x,z)&&edgeDist(poly,x,z)>.08)return 0
  let m=1e9
  for(const e of eaves)m=min(m,prof(dOf(e,x,z)))
  return max(0,m)
 }
 const faces=[]
 for(const e of eaves){
  for(const b of bands){
   let q=reg
   for(const f of eaves)if(f!==e)q=clip(q,f.A-e.A,f.B-e.B,f.C-e.C)
   if(b.lo>-1e8)q=clip(q,e.A,e.B,e.C-b.lo)
   if(b.hi<1e8)q=clip(q,-e.A,-e.B,-e.C+b.hi)
   if(q.length<3)continue
   faces.push({pts:q.map(([x,z])=>[x,z,b.base+b.slope*(dOf(e,x,z)-(b.lo<-1e8?0:b.lo))]),edge:e})
  }
 }
 let top=0
 for(const f of faces)for(const p of f.pts)top=max(top,p[2])
 return {poly,eaves,edgesH,reg,faces,height,top,ridge:[rx,rz],box,bands,prof,dOf,rake,area:abs(area(poly))}
}
function buildRoofModel(P,R,E,roofSpec,street){
 const out={flat:R.type==='flat',top:0,eaves:[],bands:null}
 if(out.flat)return out
 const hp=isConvex(P)?P.map(q=>q.slice()):hull(P)
 const concave=abs(area(hp))-abs(area(P))>.08*abs(area(P))
 const Qo=ccw(P.map(q=>q.slice()))
 const pieces=concave&&R.type!=='mono'?decompose(P).map(pc=>extendPiece(pc,Qo)):[{poly:ccw(hp),cuts:[]}]
 const models=pieces.map(pc=>pieceModel(pc.poly,pc.cuts,R,E,roofSpec,street))
 models.sort((a,b)=>b.area-a.area)
 const main=models[0]
 Object.assign(out,{models,main,faces:models.flatMap(m=>m.faces),eaves:models.flatMap(m=>m.eaves),
  top:Math.max(...models.map(m=>m.top)),bands:main.bands,ridge:main.ridge,box:main.box,
  height:(x,z)=>{let h=0;for(const m of models)h=max(h,m.height(x,z));return h}})
 return out
}

// ---- shop rows ---------------------------------------------------------------------
// The shops of a side are written once, as one row. A stepped street front has several walls on that
// side, and each used to get the whole row: 33 m of shop windows on a wall of 3 m, hanging over the
// pavement. The row now runs once over all walls of the side, from left to right as the street sees it.
// A wall that is long enough for the whole row keeps it, and the short steps beside it get plain windows.
const ownShops=(spec,e)=>!!spec.edges?.[e.index]?.ground
export function shopRun(ctx,e,g){
 const {spec,E}=ctx
 const units=g.units&&g.units.length?g.units:null
 if(!units)return null
 const wide=u=>u.width||4,sum=units.reduce((a,u)=>a+wide(u),0),holds=x=>sum/(x.length-.5)<1.4&&x.length>1
 const own=ownShops(spec,e)
 const walls=own?[e]:E.filter(x=>x.side===e.side&&!x.party&&!ownShops(spec,x))
 if(walls.every(holds)||(holds(e)&&(own||walls.some(holds))))return null
 const cell=(unit,a,b)=>({unit,u0:a+.14,u1:b-.14}),plain=u=>({...u,sign:undefined,name:undefined,sub:undefined,awning:undefined})
 if(walls.some(holds)){ // the row hangs on the long wall
  return e.length<1.9?[]:[cell(plain(units.find(u=>!u.closed)||units[0]),.25,e.length-.25)]
 }
 const S=walls.reduce((a,b)=>b.length>a.length?b:a),at=x=>(x.mx-S.mx)*S.t[0]+(x.mz-S.mz)*S.t[1]
 walls.sort((a,b)=>at(a)-at(b))
 const room=x=>max(0,x.length-.5),total=walls.reduce((a,x)=>a+room(x),0)
 const list=units.map(u=>({unit:u,w:wide(u)}))
 let have=sum
 for(let k=0;have<total/1.3&&k<200;k++){const u=units[k%units.length];list.push({unit:plain(u),w:wide(u)});have+=wide(u)}
 const scale=total/have,pieces=[]
 let p=0
 for(const q of list){
  let left=0
  for(const x of walls){
   const a=max(p,left),b=min(p+q.w*scale,left+room(x))
   if(b-a>=.98)pieces.push({q,x,a:a-left+.25,b:b-left+.25})
   left+=room(x)
  }
  p+=q.w*scale
 }
 // The name stands once, over the widest piece of its shop.
 for(const q of list){
  const mine=pieces.filter(c=>c.q===q),main=mine.reduce((a,c)=>!a||c.b-c.a>a.b-a.a?c:a,null)
  for(const c of mine)c.unit=c===main?q.unit:{...plain(q.unit),door:c.b-c.a<2?null:q.unit.door,awning:q.unit.awning}
 }
 return pieces.filter(c=>c.x===e).map(c=>cell(c.unit,c.a,c.b))
}
// ---- facade -----------------------------------------------------------------------
function facade(ctx,e){
 const {T,M,spec,lod,bt,rng,y0,yEave,gh,fh,floors,plinth,levelY,levelTop,H,gAt,P}=ctx
 const sideSpec=merge(spec.sides?.[e.side],spec.edges?.[e.index])
 const fs=merge({},sideSpec||{})
 const L=e.length,[tx,tz]=e.t,[nx,nz]=e.n,[ax,az]=e.a
 const PT=(u,y,w)=>[ax+tx*u+nx*w,y,az+tz*u+nz*w]
 const HN=(hu,hy,hw)=>[tx*hu+nx*hw,hy,tz*hu+nz*hw]
 const OUT=[nx,0,nz]
 const wallCol0=merge(spec.wall,fs.wall)||{}
 const wallKey='wall:'+(wallCol0.material||spec.wall?.material||'plaster_painted')
 const wb=bt(wallKey)
 e.wallMaterial=wallCol0.material||spec.wall?.material||'plaster_painted'
 const wallCol=wallCol0.color||'#d8d2c4'
 const baseCol=wallCol0.base||tone(wallCol,.72)
 const reveal=tone(wallCol,.78)
 const frame=bt('frame'),metal=bt('metal'),glass=bt('glass'),wood=bt('wood'),sglass=bt('shopGlass')
 const Q=(b,u0,y0_,u1,y1_,w,col)=>b.quad(PT(u0,y0_,w),PT(u1,y0_,w),PT(u1,y1_,w),PT(u0,y1_,w),col,OUT)
 const BOX=(b,u0,u1,ya,yb,w0,w1,col,back=false)=>{
  b.quad(PT(u0,ya,w1),PT(u1,ya,w1),PT(u1,yb,w1),PT(u0,yb,w1),col,HN(0,0,1))
  b.quad(PT(u0,ya,w0),PT(u0,ya,w1),PT(u0,yb,w1),PT(u0,yb,w0),col,HN(-1,0,0))
  b.quad(PT(u1,ya,w0),PT(u1,ya,w1),PT(u1,yb,w1),PT(u1,yb,w0),col,HN(1,0,0))
  b.quad(PT(u0,yb,w0),PT(u1,yb,w0),PT(u1,yb,w1),PT(u0,yb,w1),col,HN(0,1,0))
  b.quad(PT(u0,ya,w0),PT(u1,ya,w0),PT(u1,ya,w1),PT(u0,ya,w1),col,HN(0,-1,0))
  if(back)b.quad(PT(u0,ya,w0),PT(u1,ya,w0),PT(u1,yb,w0),PT(u0,yb,w0),col,HN(0,0,-1))
 }
 // shared wall (party wall with a neighbouring footprint)
 const party=e.party
 // ---- skirt from terrain to the first floor
 {
  const step=max(1,ceil2(L/3))
  for(let k=0;k<step;k++){
   const ua=L*k/step,ub=L*(k+1)/step
   const ga=gAt(ax+tx*ua,az+tz*ua)-.3,gb=gAt(ax+tx*ub,az+tz*ub)-.3
   wb.quad([...PT(ua,ga,0)],[...PT(ub,gb,0)],[...PT(ub,y0,0)],[...PT(ua,y0,0)],baseCol,OUT)
  }
 }
 if(L<.35)return
 // ---- layout
 const marginU=min(.75,L*.18)
 const wspec=merge({w:1.3,h:1.4,sill:.9,frame:'#f4f4f0',leaves:2,type:'casement',shutter:'none'},fs.window)
 const baysDefault=max(L<2.2?0:1,round((L-2*marginU)/(wspec.type==='ribbon'?3.6:3.1)))
 let bays=fs.bays??baysDefault
 if(party)bays=0
 const pil=fs.pilasters
 const bw=bays?(L-2*marginU)/bays:0
 const bayU=k=>marginU+(k+.5)*bw
 const blank=new Set(fs.blank||[])
 const ground=merge({type:(spec.sides?.street?.ground?.type)||'flats'},fs.ground)||{}
 const groundType=fs.ground?.type||(e.side==='street'?'flats':'flats')
 const gType=ground.type||groundType
 const ghere=ground.height||gh
 const colRoom=rng
 const tint=tone(wallCol,.8)
 // row boundaries: ground [y0, y0+gh], storeys above
 const ops=[]   // ops per storey
 const decor=[] // closures drawn after the wall
 const fp=pil?.width||.35
 const allUnits=[]
 const entrances=[].concat(fs.entrance||(e.side==='street'&&(gType==='flats'||gType==='blank')&&floors>=2&&L>5?{bay:floor(bays/2),type:'door',canopy:true,steps:2}:[]))
 const balc=(fs.balconies||[]).slice()
 const balcAt=(k,f)=>balc.find(b=>(b.floors||[]).includes(f)&&(b.bays||[]).includes(k))
 // draw one storey
 const rows=[]
 for(let s=0;s<floors;s++){
  const ya=levelY(s),yb=s===0?y0+gh:ya+fh
  const row={ya,yb,ops:[]}
  rows.push(row)
  const sw=merge(wspec,fs.storeys?.[s]?.window)
  const sbays=fs.storeys?.[s]?.bays??bays
  const sbw=sbays?(L-2*marginU)/sbays:0
  const sbu=k=>marginU+(k+.5)*sbw
  if(s===0&&gType==='shops'&&e.side==='street'||s===0&&gType==='shops'){
   shopRow(row,ground,sw)
   continue
  }
  if(s===0&&(gType==='blank'))continue
  if(s===0&&gType==='garage'){
   const n=max(1,ground.units?.length||round(L/3.2)),gw=ground.units?.[0]?.width||2.6
   for(let k=0;k<n;k++){
    const u=(k+.5)*(L/n)-0
    const w=min(gw,L/n-.5)
    row.ops.push({u0:u-w/2,u1:u+w/2,ya:ya,yb:ya+2.15,kind:'garage',col:ground.units?.[k]?.frame||'#9aa0a0'})
   }
   continue
  }
  if(sw.type==='ribbon'&&sw.span&&sbays&&!(s===0&&gType!=='flats')){
   // one band of window units per group of bays between the verticals
   const every=max(1,pil?.every||sbays)
   const cuts=[0]
   for(let k=1;k<sbays;k++)if(pil?(pil.at?pil.at.includes(k):k%every===0):false)cuts.push(k)
   cuts.push(sbays)
   const half=pil?fp/2+.1:0
   for(let g=0;g<cuts.length-1;g++){
    const ka=cuts[g],kb=cuts[g+1]
    const a=marginU+ka*sbw+(ka===0?(pil?.at||every<sbays?half:.15):half),b=marginU+kb*sbw-(kb===sbays?(pil?.at||every<sbays?half:.15):half)
    const sill=s===0?max(sw.sill,1.05):sw.sill,hh=min(sw.h,(yb-ya)-.15-sill)
    if(b-a<.6)continue
    row.ops.push({u0:a,u1:b,ya:ya+sill,yb:ya+sill+hh,kind:'ribbon',units:max(1,round((b-a)/(sw.unit||1.3))),leaves:1,frame:sw.frame,shutter:sw.shutter,k:ka,s})
   }
   continue
  }
  for(let k=0;k<sbays;k++){
   const entrance=s===0?entrances.find(q=>q.bay===k):null
   if(blank.has(k)&&!entrance)continue
   const u=sbu(k)
   const lg=!entrance&&balc.find(b=>b.type==='loggia'&&(b.floors||[]).includes(s)&&(b.bays||[]).includes(k))
   if(lg){
    if(k===min(...lg.bays)){
     const u0=marginU+min(...lg.bays)*sbw+.18,u1=marginU+(max(...lg.bays)+1)*sbw-.18
     row.ops.push({u0,u1,ya,yb:yb-.34,kind:'loggia',b:lg,k,s})
    }
    continue
   }
   if(entrance){
    const dw=entrance.type==='double'?1.8:1.25
    row.ops.push({u0:u-dw/2,u1:u+dw/2,ya,yb:ya+2.2,kind:'door',entrance,col:sw.frame})
    continue
   }
   let ww=min(sw.w,sbw-.5)
   if(sw.type==='ribbon')ww=sbw-(pil?fp+.3:.45)
   if(ww<.4)continue
   let sill=sw.sill,hh=sw.h
   if(s===0)sill=max(sill,1.05)
   const b=balcAt(k,s)
   let kind=sw.type
   if(b){
    const idx=b.bays.indexOf(k)
    if(idx===0||b.bays.length===1){kind='french';sill=.02;hh=2.15;ww=min(ww,1.05)}
   }
   if(kind==='french'&&!b){sill=.02;hh=2.15}
   if(sill+hh>(yb-ya)-.15)hh=max(.6,(yb-ya)-.15-sill)
   row.ops.push({u0:u-ww/2,u1:u+ww/2,ya:ya+sill,yb:ya+sill+hh,kind,leaves:sw.leaves,frame:sw.frame,shutter:sw.shutter,k,s})
  }
 }
// a recessed balcony: slab, side returns, ceiling, a back wall with door and window, a rail or glazing in front
 function loggia(o,row){
  const b=o.b,dep=b.depth||1.5,ya=o.ya,yb=o.yb,u0=o.u0,u1=o.u1
  const wallIn=tone(wallCol,.8),floorC=tone(wallCol,.7)
  Q(wb,u0,ya,u1,yb,-dep,wallIn)
  BOX(wb,u0-.04,u0,ya,yb,-dep,0,tone(wallCol,.88));BOX(wb,u1,u1+.04,ya,yb,-dep,0,tone(wallCol,.88))
  BOX(wb,u0,u1,ya-.17,ya+.02,-dep,.0,floorC)
  BOX(wb,u0,u1,yb-.02,yb+.34,-dep,.0,tone(wallCol,.92))
  // back wall: a door and a window per two metres
  const n=max(1,round((u1-u0)/2.3)),cw=(u1-u0)/n
  for(let i=0;i<n;i++){
   const c=u0+(i+.5)*cw
   if(i%2===0){
    Q(glass,c-.45,ya+.02,c+.45,ya+2.1,-dep+.02,'#2c353b')
    BOX(metal,c-.5,c+.5,ya+2.1,ya+2.16,-dep,-dep+.05,'#e8e8e4')
    BOX(metal,c-.5,c-.45,ya+.02,ya+2.1,-dep,-dep+.05,'#e8e8e4');BOX(metal,c+.45,c+.5,ya+.02,ya+2.1,-dep,-dep+.05,'#e8e8e4')
   }else{
    Q(glass,c-.5,ya+.95,c+.5,ya+2.0,-dep+.02,'#38444c')
    BOX(metal,c-.55,c+.55,ya+2.0,ya+2.06,-dep,-dep+.05,'#e8e8e4');BOX(metal,c-.55,c+.55,ya+.9,ya+.95,-dep,-dep+.07,'#e8e8e4')
   }
  }
  // front: glazed or railing
  const top=ya+1.0,rc=b.color||'#e8e8e4'
  if(b.glazed){
   Q(glass,u0,ya+.05,u1,yb-.02,-.05,'#7e9aa3')
   for(let i=0;i<=n;i++){const x=u0+i*cw;BOX(metal,max(u0,x-.02),min(u1,x+.02),ya,yb,-.07,-.03,'#d8dadb')}
  }else{
   BOX(metal,u0,u1,top-.04,top+.02,-.08,-.02,rc)
   BOX(metal,u0,u1,ya+.02,ya+.07,-.08,-.02,rc)
   for(let uu=u0+.05;uu<u1;uu+=.12)BOX(metal,uu,uu+.022,ya+.07,top-.04,-.07,-.04,rc)
  }
  if(b.flowers!==false&&!b.glazed&&(o.k*7+o.s)%3===0){
   const fr=bt('flora');BOX(wood,u0+.1,u0+.9,ya+.02,ya+.35,-dep+.1,-dep+.35,'#8a5a38');BOX(fr,u0+.12,u0+.88,ya+.35,ya+.62,-dep+.12,-dep+.33,'#3f7a35')
  }
 }
 function shopRow(row,g,sw){
  const plan=shopRun(ctx,e,g)
  if(plan){
   for(const p of plan)if(p.u1-p.u0>=.7)row.ops.push({kind:'shop',unit:p.unit,u0:p.u0,u1:p.u1,ya:row.ya,yb:row.yb,k:-1,g})
   return
  }
  const units=(g.units&&g.units.length?g.units:[{width:L-1.2,glazing:'full'}]).map(u=>({...u}))
  const avail=L-.5
  let sum=0;for(const u of units)sum+=u.width||4
  const scale=sum>0&&abs(sum/avail-1)<.4?avail/sum:1
  let u=sum*scale<avail?(L-sum*scale)/2:.25
  const gHeight=g.height||gh
  for(const un of units){
   const w=(un.width||4)*scale
   const u0=u+.14,u1=u+w-.14
   u+=w
   if(u1-u0<.7)continue
   row.ops.push({kind:'shop',unit:un,u0,u1,ya:row.ya,yb:row.yb,k:-1,g})
  }
 }
 // ---- wall rows -------------------------------------------------------------------
 // ground.color of a facade with flats: the ground floor has its own paint. The option was documented
 // and set by several houses, but nothing drew it.
 const rowCol=row=>row&&row===rows[0]&&gType==='flats'&&ground.color?ground.color:wallCol
 const drawRow=(row)=>{
  const ops=row.ops.filter(o=>o.kind!=='none').sort((a,b)=>a.u0-b.u0)
  if(lod||party){
   // far level: continuous wall, openings as flat quads
   Q(wb,0,row.ya,L,row.yb,0,rowCol(row))
   return
  }
  let u=0
  for(const o of ops){
   const {ya:oya,yb:oyb}=openingBox(o,row)
   if(o.u0>u+.01)Q(wb,u,row.ya,o.u0,row.yb,0,rowCol(row))
   if(oya>row.ya+.01)Q(wb,o.u0,row.ya,o.u1,oya,0,rowCol(row))
   if(oyb<row.yb-.01)Q(wb,o.u0,oyb,o.u1,row.yb,0,rowCol(row))
   u=o.u1
  }
  if(u<L-.01)Q(wb,u,row.ya,L,row.yb,0,rowCol(row))
 }
 const openingBox=(o,row)=>{
  if(o.kind==='shop'){
   const g=o.g,un=o.unit,gl=un.glazing||'full',sign=(un.signHeight??.85)
   const top=row.yb-(un.sign?sign+.14:.35)
   let low=row.ya+(gl==='window'?.85:gl==='door'?0:.12)
   return {ya:low,yb:top}
  }
  return {ya:o.ya,yb:o.yb}
 }
 for(const row of rows)drawRow(row)
 if(lod){
  // flat openings for the far level
  for(const row of rows)for(const o of row.ops){
   const k=openingBox(o,row)
   if(o.kind==='shop'||o.kind==='garage'||o.kind==='door'){
    Q(glass,o.u0,k.ya,o.u1,k.yb,.04,o.kind==='door'?'#3c3a38':'#3b4650')
    if(o.kind==='shop'&&o.unit.sign)Q(wb,o.u0-.04,row.yb-(o.unit.signHeight??.85)-.12,o.u1+.04,row.yb-.12,.06,o.unit.signColor||'#eeeeee')
   }else Q(glass,o.u0,k.ya,o.u1,k.yb,.04,'#33414b')
  }
  topWork(ctx,e,fs,PT,HN,Q,BOX,wb,wallCol)
  return
 }
 if(party){topWork(ctx,e,fs,PT,HN,Q,BOX,wb,wallCol);return}
 // ---- openings -----------------------------------------------------------------------
 for(const row of rows)for(const o of row.ops){
  if(o.kind==='shop')shopFront(o,row)
  else if(o.kind==='door')doorway(o,row)
  else if(o.kind==='garage')garageDoor(o,row)
  else if(o.kind==='loggia')loggia(o,row)
  else window(o,row)
 }
 // ---- lived-in layer: spec.wear 0 (new) .. 1 (tired); seeded, so a building always ages the same way ----
 const wear=max(0,min(1,spec.wear||0))
 if(wear>0){
  const wr=rngOf(ctx.seed*131+e.index*17+5)
  const dirt=tone(wallCol,1-.3*wear),W=.012
  // dirty plinth with splash
  Q(wb,0,y0,L,y0+.35+.25*wear,W,tone(wallCol,1-.32*wear))
  for(let u=.3;u<L-.3;u+=.5+wr()*1.4)if(wr()<wear)Q(wb,u,y0+.6,u+.4+wr()*.6,y0+.6+.15+wr()*.3*wear,W,tone(rowCol(rows[0]),.94))
  for(const row of rows)for(const o of row.ops){
   if(['door','garage','shop','loggia'].includes(o.kind))continue
   // rain streaks below the sill and the lintel corners
   if(wr()<wear*1.1){
    const n=1+floor(wr()*2.4)
    for(let i=0;i<n;i++){
     const x0=o.u0+.08+wr()*(o.u1-o.u0-.3),len=.5+wr()*(.9+wear),ww=.07+wr()*.12
     Q(wb,x0,max(row.ya+.1,o.ya-.1-len),x0+ww,o.ya-.1,W,tone(rowCol(row),.86-.1*wr()*wear))
    }
   }
   // a mismatched replacement window frame
   if(wr()<wear*.18)Q(wb,o.u0-.05,o.ya-.05,o.u0,o.yb+.05,W+.003,'#6b4a33')
   // air conditioner with its pipe
   if(o.ya>y0+1&&wr()<wear*.22){
    const ux=o.u1+.35+wr()*.2
    if(ux<L-.8){BOX(metal,ux,ux+.8,o.ya+.15,o.ya+.7,0,.28,'#e6e6e2');Q(metal,ux+.1,o.ya+.3,ux+.7,o.ya+.34,.285,'#8a8f94');Q(metal,ux+.74,y0+.4,ux+.78,o.ya+.15,.02,'#cfcfcf')}
   }
  }
  // repainted or patched areas, and a cable run
  const nPatch=round(wear*3*wr()+wear*1.2)
  for(let i=0;i<nPatch;i++){
   const pw=1+wr()*2.2,ph=.7+wr()*1.4,u=.5+wr()*max(.1,L-pw-1),y=y0+.8+wr()*max(.1,(yEave-y0)-ph-1.4)
   Q(wb,u,y,u+pw,y+ph,W+.002,tone(rowCol(y<rows[0].yb?rows[0]:null),wr()<.5?.92:1.07))
  }
  if(wear>.35&&wr()<.6){const u=.4+wr()*(L-.8);Q(metal,u,y0+2.3,u+.025,yEave-.3,.03,'#2a2c2e')}
  // streaks under the roof edge
  for(let u=.4;u<L-.4;u+=.8+wr()*2.2)if(wr()<wear*.7)Q(wb,u,yEave-.5-wr()*1.4*wear,u+.1+wr()*.2,yEave-.02,W,tone(wallCol,.88))
 }
 function window(o,row){
  const {u0,u1,ya,yb}=o,R_=REVEAL,w=-R_
  const col=o.frame||'#f4f4f0',width=u1-u0,hgt=yb-ya
  const french=o.kind==='french'
  // reveals
  wb.quad(PT(u0,ya,0),PT(u0,ya,w),PT(u0,yb,w),PT(u0,yb,0),reveal,HN(1,0,0))
  wb.quad(PT(u1,ya,0),PT(u1,ya,w),PT(u1,yb,w),PT(u1,yb,0),reveal,HN(-1,0,0))
  wb.quad(PT(u0,yb,0),PT(u1,yb,0),PT(u1,yb,w),PT(u0,yb,w),tone(reveal,.85),HN(0,-1,0))
  if(french)wb.quad(PT(u0,ya,0),PT(u1,ya,0),PT(u1,ya,w),PT(u0,ya,w),tone(reveal,.8),HN(0,1,0))
  else{
   // projecting sill
   BOX(wb,u0-.06,u1+.06,ya-.06,ya+.01,w,.07,tone(wallCol,1.12))
  }
  // glass
  const r=rng()
  const dark='#27343d'
  const gy=ya,gh_=hgt,gwf=w+.05
  if(r<.58){Q(glass,u0,gy,u1,yb-hgt*.28,gwf,dark);Q(glass,u0,yb-hgt*.28,u1,yb,gwf,'#a9bcc6')}
  else if(r<.74){Q(glass,u0,gy,u0+width*.5,yb,gwf,'#d9d0bd');Q(glass,u0+width*.5,gy,u1,yb,gwf,dark)}
  else if(r<.86){Q(glass,u0,gy,u1,yb,gwf,dark);Q(glass,u0,gy+hgt*.35,u1,yb,gwf+.004,'#c8bfae')}
  else Q(glass,u0,gy,u1,yb,gwf,'#cfc6b3')
  // frame
  const fw=.07,fx=w+.07
  Q(frame,u0,ya,u0+fw,yb,fx,col);Q(frame,u1-fw,ya,u1,yb,fx,col)
  Q(frame,u0+fw,yb-fw,u1-fw,yb,fx,col);Q(frame,u0+fw,ya,u1-fw,ya+fw,fx,col)
  if((o.leaves||2)>=2&&width>.9){
   const um=(u0+u1)/2;Q(frame,um-.04,ya+fw,um+.04,yb-fw,fx+.012,col)
  }
  // inner sash rectangles of each leaf give the frame a second line
  {
   const leaves=(o.leaves||2)>=2&&width>.9?2:1,lw=width/leaves
   for(let q=0;q<leaves;q++){
    const a=u0+q*lw+fw+.02,b=u0+(q+1)*lw-fw-.02,y1=ya+fw+.02,y2=yb-fw-.02
    if(b-a<.2)continue
    const sc=tone(col,.9),t=.028
    Q(frame,a,y1,b,y1+t,fx+.004,sc);Q(frame,a,y2-t,b,y2,fx+.004,sc)
    Q(frame,a,y1,a+t,y2,fx+.004,sc);Q(frame,b-t,y1,b,y2,fx+.004,sc)
   }
  }
  if(o.kind!=='ribbon'&&hgt>1.1&&!french){const ym=ya+hgt*.74;Q(frame,u0+fw,ym-.025,u1-fw,ym+.025,fx+.006,col)}
  if(french){const ym=ya+1.9;Q(frame,u0+fw,ym-.025,u1-fw,ym+.025,fx+.006,col)}
  if(o.kind==='ribbon'&&width>2){
   const n=o.units||round(width/1.25)
   for(let q=1;q<n;q++){const um=u0+width*q/n;Q(frame,um-.035,ya+fw,um+.035,yb-fw,fx+.01,col)}
  }
  // roller shutter box and half lowered slats
  if(o.shutter==='roller'){
   BOX(frame,u0-.03,u1+.03,yb+.02,yb+.24,0,.08,tone(col,.94))
   if(rng()<.22){
    const d=hgt*(.25+rng()*.6)
    Q(metal,u0+.02,yb-d,u1-.02,yb,w+.1,tone(col,.82))
   }
  }else if(o.shutter==='louvre'){
   const th=.02
   BOX(wood,u0-.55,u0-.02,ya-.04,yb+.04,0,th+.02,'#6c7f5c')
   BOX(wood,u1+.02,u1+.55,ya-.04,yb+.04,0,th+.02,'#6c7f5c')
  }
  // air conditioner under some windows
  if(fs.ac&&fs.ac.some(([bk,fl])=>bk===o.k&&fl===o.s)){
   const au=(u0+u1)/2+(.28)
   BOX(metal,au-.4,au+.4,ya-.75,ya-.2,0,.28,'#ececec')
   Q(metal,au-.34,ya-.62,au+.34,ya-.58,.285,'#8a8f94')
  }
 }
 function doorway(o,row){
  const {u0,u1,ya,yb}=o,R_=.2,w=-R_
  const ent=o.entrance||{}
  wb.quad(PT(u0,ya,0),PT(u0,ya,w),PT(u0,yb+.4,w),PT(u0,yb+.4,0),reveal,HN(1,0,0))
  wb.quad(PT(u1,ya,0),PT(u1,ya,w),PT(u1,yb+.4,w),PT(u1,yb+.4,0),reveal,HN(-1,0,0))
  wb.quad(PT(u0,yb+.4,0),PT(u1,yb+.4,0),PT(u1,yb+.4,w),PT(u0,yb+.4,w),tone(reveal,.85),HN(0,-1,0))
  // wall piece above the door up to the fanlight
  Q(wb,u0,yb+.4,u1,row.yb,0,rowCol(row))
  // door leaf(s)
  const dc=ent.color||'#4a4038'
  Q(frame,u0,ya,u1,yb,w+.05,dc)
  const n=ent.type==='double'?2:1,dw=(u1-u0)/n
  for(let q=0;q<n;q++){
   const a=u0+q*dw+.1,b=u0+(q+1)*dw-.1
   Q(glass,a,ya+.95,b,yb-.12,w+.07,'#2c3a43')
   Q(frame,a-.04,ya+.92,b+.04,ya+.95,w+.075,tone(dc,1.3))
  }
  Q(glass,u0+.05,yb,u1-.05,yb+.38,w+.05,'#2c3a43')
  Q(frame,u0,yb,u1,yb+.04,w+.07,dc)
  if(n===2)Q(frame,(u0+u1)/2-.03,ya,(u0+u1)/2+.03,yb,w+.09,tone(dc,1.3))
  // steps and canopy
  if(ent.steps??0){
   const h=max(.1,plinth),d=.35*(ent.steps||1)+.5
   BOX(wb,u0-.4,u1+.4,y0-h,y0,0,min(d,1.4),'#a9a69e')
  }
  if(ent.canopy)BOX(wb,u0-.45,u1+.45,yb+.55,yb+.7,0,1.05,'#bdbab2')
 }
 function garageDoor(o,row){
  const {u0,u1,ya,yb}=o,w=-.2
  wb.quad(PT(u0,ya,0),PT(u0,ya,w),PT(u0,yb,w),PT(u0,yb,0),reveal,HN(1,0,0))
  wb.quad(PT(u1,ya,0),PT(u1,ya,w),PT(u1,yb,w),PT(u1,yb,0),reveal,HN(-1,0,0))
  wb.quad(PT(u0,yb,0),PT(u1,yb,0),PT(u1,yb,w),PT(u0,yb,w),tone(reveal,.85),HN(0,-1,0))
  Q(metal,u0,ya,u1,yb,w+.06,o.col)
  for(let y=ya+.3;y<yb-.1;y+=.3)Q(metal,u0,y,u1,y+.025,w+.065,tone(o.col,.7))
  Q(wb,u0,yb,u1,row.yb,0,wallCol)
 }
 function shopFront(o,row){
  const un=o.unit,g=o.g,{u0,u1}=o
  const box=openingBox(o,row),ya=box.ya,yb=box.yb,R_=.28,w=-R_
  const gl=un.glazing||'full'
  const frameCol=un.frame||'#2f3335'
  wb.quad(PT(u0,ya,0),PT(u0,ya,w),PT(u0,yb,w),PT(u0,yb,0),reveal,HN(1,0,0))
  wb.quad(PT(u1,ya,0),PT(u1,ya,w),PT(u1,yb,w),PT(u1,yb,0),reveal,HN(-1,0,0))
  wb.quad(PT(u0,yb,0),PT(u1,yb,0),PT(u1,yb,w),PT(u0,yb,w),tone(reveal,.85),HN(0,-1,0))
  if(ya>row.ya+.02)wb.quad(PT(u0,ya,0),PT(u1,ya,0),PT(u1,ya,w),PT(u0,ya,w),tone(reveal,.9),HN(0,1,0))
  // base kick panel of a full glass front
  if(ya<row.ya+.4){Q(frame,u0,row.ya,u1,row.ya+.38,w+.04,frameCol);}
  const ya2=max(ya,row.ya+.38)
  const closed=un.closed
  if(closed){
   Q(metal,u0,ya,u1,yb,w+.05,'#8b9094')
   for(let y=ya+.12;y<yb;y+=.12)Q(metal,u0,y,u1,y+.015,w+.055,'#6d7276')
   BOX(metal,u0,u1,yb-.02,yb+.2,w,.05,'#7b8084')
  }else{
   // door
   const dpos=un.door||(gl==='window'?null:'right')
   let du0=null,du1=null
   if(dpos&&gl!=='window'||gl==='door'){
    const dwid=min(1.1,(u1-u0)*.5)
    du0=dpos==='left'||gl==='door'&&!dpos?u0+.12:dpos==='centre'?(u0+u1)/2-dwid/2:u1-dwid-.12
    du1=du0+dwid
    if(gl==='door'){du0=(u0+u1)/2-dwid/2;du1=du0+dwid}
   }
   if(ctx.room)ctx.fronts.push({e,PT,n:[nx,nz],unit:un,u0,u1,w,y:row.ya+.02,head:yb,top:row.yb,door:du0===null?null:[du0,du1]})
   const gz=w+.1
   const glassTop=yb,glassBot=ya2
   const segs=du0===null?[[u0,u1]]:[[u0,du0],[du1,u1]]
   for(const [a,b] of segs){
    if(b-a<.05)continue
    Q(sglass,a,glassBot,b,glassTop,gz,'#9fb5c2')
    // mullions about every 1.3 m
    const nn=max(1,round((b-a)/1.35))
    for(let q=0;q<=nn;q++){
     const uq=a+(b-a)*q/nn
     Q(frame,max(a,uq-.035),glassBot,min(b,uq+.035),glassTop,gz+.015,frameCol)
    }
    Q(frame,a,glassTop-.06,b,glassTop,gz+.016,frameCol)
    Q(frame,a,glassBot,b,glassBot+.06,gz+.016,frameCol)
    if(glassTop-glassBot>2.2)Q(frame,a,glassBot+2.05,b,glassBot+2.1,gz+.016,frameCol)
   }
   if(du0!==null){
    Q(frame,du0,ya,du1,glassTop,gz-.01,frameCol)
    Q(sglass,du0+.07,ya+.12,du1-.07,glassTop-.12,gz+.02,'#8da5b3')
    Q(frame,du0+.07,ya+.85,du1-.07,ya+.9,gz+.025,tone(frameCol,1.5))
    BOX(metal,du1-.2,du1-.16,ya+.95,ya+1.05,gz+.03,gz+.1,'#c9ccce')
   }
  }
  // fascia sign
  const label=un.sign
  const sh=un.signHeight??.85
  if(label){
   const yTop=row.yb-.12,yBot=yTop-sh
   const sbg=un.signColor||'#f3f1ea',stc=un.textColor||'#222222'
   const su0=u0-.1,su1=u1+.1,sw_=.2
   BOX(metal,su0,su1,yBot,yTop,0,sw_,tone(sbg,.8))
   const idx=ctx.atlas.add({text:String(un.sign),bg:sbg,fg:stc,w:su1-su0,h:sh,sub:un.sub})
   ctx.signQuads.push({idx,corners:[PT(su0,yBot,sw_+.004),PT(su1,yBot,sw_+.004),PT(su1,yTop,sw_+.004),PT(su0,yTop,sw_+.004)],hint:OUT})
  }
  // awning
  if(un.awning){
   const ay=yb+.02,depth=1.2,drop=.38,ac=un.awning
   const A=[PT(u0-.05,ay,0.04),PT(u1+.05,ay,0.04),PT(u1+.05,ay-drop,depth),PT(u0-.05,ay-drop,depth)]
   const fab=bt('fabric')
   fab.quad(A[0],A[1],A[2],A[3],ac,[nx*.5,.8,nz*.5])
   const stripes=max(2,round((u1-u0)/.4))
   for(let q=0;q<stripes;q+=2){
    const a=u0-.05+(u1-u0+.1)*q/stripes,b=u0-.05+(u1-u0+.1)*(q+1)/stripes
    fab.quad(PT(a,ay+.003,.045),PT(b,ay+.003,.045),PT(b,ay-drop+.003,depth+.002),PT(a,ay-drop+.003,depth+.002),'#f1ede0',[nx*.5,.8,nz*.5])
   }
   fab.quad(PT(u0-.05,ay-drop,depth),PT(u1+.05,ay-drop,depth),PT(u1+.05,ay-drop-.22,depth),PT(u0-.05,ay-drop-.22,depth),tone(ac,.85),OUT)
   fab.poly([PT(u0-.05,ay,.04),PT(u0-.05,ay-drop,depth),PT(u0-.05,ay-drop-.22,depth)],tone(ac,.8),HN(-1,0,0))
   fab.poly([PT(u1+.05,ay,.04),PT(u1+.05,ay-drop,depth),PT(u1+.05,ay-drop-.22,depth)],tone(ac,.8),HN(1,0,0))
  }
 }
 // ---- pilasters, bands, balconies, downpipes, extras --------------------------------
 if(pil){
  const every=max(1,pil.every||1)
  const pc=pil.color||tone(wallCol,.8),w_=pil.width||.35,dp=pil.depth??.06
  const yStart=gType==='shops'||pil.fromFirst?y0+gh:y0
  for(let k=0;k<=bays;k++){
   if(pil.at?!pil.at.includes(k):k%every)continue
   const u=marginU+k*bw
   const a=max(0,u-w_/2),b=min(L,u+w_/2)
   BOX(wb,a,b,yStart,yEave,0,dp,pc)
  }
 }
 const band=(spec.wall?.band||fs.wall?.band)
 if(band){
  const bh=band.height||.25,bc=band.color||tone(wallCol,.85),at=band.at||'floors'
  const ys=[]
  if(at==='floors'){for(let s=1;s<floors;s++)ys.push(levelY(s))}
  else if(at==='top')ys.push(yEave-bh/2)
  else if(at==='ground')ys.push(y0+gh)
  for(const y of ys)BOX(wb,0,L,y-bh/2,y+bh/2,0,.045,bc)
 }
 // balconies
 const btype=b=>b.type||'rail'
 for(const b of balc){
  const bs=b.bays||[],fl=b.floors||[]
  if(!bs.length)continue
  const d=b.depth||1.1,col=b.color||tone(wallCol,.9)
  const u0=max(0,marginU+min(...bs)*bw+.1),u1=min(L,marginU+(max(...bs)+1)*bw-.1)
  for(const f of fl){
   if(f<1||f>=floors)continue
   const yf=levelY(f)
   const t=btype(b)
   if(t==='loggia')continue
   BOX(wb,u0,u1,yf-.17,yf+.02,0,d,tone(wallCol,1.06))
   const top=yf+1.0
   if(t==='solid'||t==='wood'){
    const bb=t==='wood'?wood:wb,cc=t==='wood'?(b.color||'#7a5230'):col
    BOX(bb,u0,u1,yf+.02,top,d-.1,d,cc)
    BOX(bb,u0,u0+.1,yf+.02,top,0,d,cc)
    BOX(bb,u1-.1,u1,yf+.02,top,0,d,cc)
    BOX(wb,u0-.02,u1+.02,top,top+.05,-.0,d+.04,tone(cc,1.15))
    if(t==='wood'){for(let uu=u0+.15;uu<u1-.1;uu+=.18)BOX(wood,uu,uu+.03,yf+.02,top,d-.1,d-.07,tone(cc,.9))}
   }else if(t==='glass'){
    Q(glass,u0,yf+.05,u1,top,d-.03,'#7e9aa3')
    BOX(metal,u0,u1,top,top+.04,d-.06,d,'#9aa0a3')
    BOX(metal,u0,u0+.04,yf+.02,top,0,d,'#9aa0a3');BOX(metal,u1-.04,u1,yf+.02,top,0,d,'#9aa0a3')
   }else{
    const rc=b.color||'#2e3234'
    BOX(metal,u0,u1,top-.04,top+.02,d-.05,d,rc)
    BOX(metal,u0,u1,yf+.02,yf+.07,d-.05,d,rc)
    for(let uu=u0+.04;uu<u1;uu+=.13)BOX(metal,uu,uu+.022,yf+.07,top-.04,d-.04,d-.018,rc)
    BOX(metal,u0,u0+.03,yf+.02,top,0,d,rc);BOX(metal,u1-.03,u1,yf+.02,top,0,d,rc)
    for(let ww=.4;ww<d;ww+=.13){BOX(metal,u0,u0+.02,yf+.07,top-.04,ww,ww+.02,rc);BOX(metal,u1-.02,u1,yf+.07,top-.04,ww,ww+.02,rc)}
   }
   if(b.flowers){
    const fy=top-.22,fr=bt('flora')
    BOX(wood,u0+.05,u1-.05,fy-.04,fy+.2,d+.0,d+.24,'#8a5a38')
    for(let uu=u0+.12;uu<u1-.1;uu+=.17){
     const hh=.16+((uu*37)%1)*.14,cc=['#c8323d','#e9d34a','#d65b9a','#f0f0f0','#e07a2c'][floor(((uu*977)%1)*5)%5]
     BOX(fr,uu,uu+.12,fy+.2,fy+.2+hh,d+.04,d+.2,'#3f7a35')
     BOX(fr,uu+.02,uu+.1,fy+.2+hh,fy+.2+hh+.06,d+.06,d+.18,cc)
    }
   }
  }
 }
 // downpipes
 for(const k of fs.downpipes||[]){
  const u=marginU+k*bw+(k===0?.1:k===bays?-.1:0)
  BOX(metal,u-.045,u+.045,y0,yEave-.1,.0,.1,tone(wallCol,.65))
 }
 // extras addressed to this facade
 for(const ex of spec.extras||[]){
  if((ex.side||'street')!==e.side&&ex.edge!==e.index)continue
  if(ex.edge!==undefined&&ex.edge!==e.index)continue
  extra(ex)
 }
 function extra(ex){
  const u=ex.u??(ex.bay!==undefined?bayU(ex.bay):L/2)
  const y=ex.y??(y0+(ex.floor||0)*(fh)+1.0)
  if(ex.type==='ac'){BOX(metal,u-.4,u+.4,y,y+.55,0,.28,'#ececec');Q(metal,u-.34,y+.12,u+.34,y+.16,.285,'#8a8f94')}
  else if(ex.type==='satellite'){
   BOX(metal,u-.02,u+.02,y,y+.3,0,.35,'#888');BOX(metal,u-.28,u+.28,y+.1,y+.6,.34,.4,'#d8d8d4')
  }else if(ex.type==='sign'){
   const w_=ex.w||2.2,h_=ex.h||.6
   BOX(metal,u-w_/2,u+w_/2,y,y+h_,0,.1,tone(ex.color||'#ffffff',.8))
   if(ex.text){
    const idx=ctx.atlas.add({text:ex.text,bg:ex.color||'#ffffff',fg:ex.textColor||'#222222',w:w_,h:h_})
    ctx.signQuads.push({idx,corners:[PT(u-w_/2,y,.104),PT(u+w_/2,y,.104),PT(u+w_/2,y+h_,.104),PT(u-w_/2,y+h_,.104)],hint:OUT})
   }
  }else if(ex.type==='awning'){
   const dep=ex.depth||1.3,w_=ex.w||3,fab=bt('fabric'),ay=y
   fab.quad(PT(u-w_/2,ay,.04),PT(u+w_/2,ay,.04),PT(u+w_/2,ay-.4,dep),PT(u-w_/2,ay-.4,dep),ex.color||'#b22222',[nx*.5,.8,nz*.5])
   fab.quad(PT(u-w_/2,ay-.4,dep),PT(u+w_/2,ay-.4,dep),PT(u+w_/2,ay-.62,dep),PT(u-w_/2,ay-.62,dep),tone(ex.color||'#b22222',.85),OUT)
  }else if(ex.type==='barrel'){
   // curved (barrel) awning: a quarter-to-half cylinder from the wall, seams as stripes
   const dep=ex.depth||1.3,w_=ex.w||3,fab=bt('fabric'),c1=ex.color||'#b22222',c2=ex.color2||'#f0eadc',ay=y+.5,seg=7,stripes=max(2,round(w_/.35))
   for(let i=0;i<stripes;i++){
    const ua=u-w_/2+w_*i/stripes,ub=u-w_/2+w_*(i+1)/stripes,col=(ex.stripes===false||i%2===0)?c1:c2
    for(let k=0;k<seg;k++){
     const t0=k/seg*PI*.5,t1=(k+1)/seg*PI*.5
     const P0=[dep*sin(t0),ay-dep*.55*(1-cos(t0))*0-.55*(1-cos(t0))+.0],P1=[dep*sin(t1),ay-.55*(1-cos(t1))]
     fab.quad(PT(ua,P0[1],.04+P0[0]),PT(ub,P0[1],.04+P0[0]),PT(ub,P1[1],.04+P1[0]),PT(ua,P1[1],.04+P1[0]),col,[nx*sin((t0+t1)/2),cos((t0+t1)/2),nz*sin((t0+t1)/2)])
    }
   }
   fab.quad(PT(u-w_/2,ay-.55,.04+dep),PT(u+w_/2,ay-.55,.04+dep),PT(u+w_/2,ay-.78,.04+dep),PT(u-w_/2,ay-.78,.04+dep),tone(c1,.85),OUT)
  }else if(ex.type==='arch'){
   // glazed arch entrance with brick voussoirs
   const w_=ex.w||1.8,hh=ex.h||2.4,r=w_/2,bb=bt('wall:brick'),seg=12,bc=ex.color||'#9c5a43',sp=hh-r
   Q(glass,u-r,y0,u+r,y0+sp,.05,'#2c353b')
   for(let k=0;k<seg;k++){
    const a0_=PI*k/seg,a1_=PI*(k+1)/seg
    const pA=[u+r*cos(PI-a0_),y0+sp+r*sin(a0_)],pB=[u+r*cos(PI-a1_),y0+sp+r*sin(a1_)]
    const oA=[u+(r+.28)*cos(PI-a0_),y0+sp+(r+.28)*sin(a0_)],oB=[u+(r+.28)*cos(PI-a1_),y0+sp+(r+.28)*sin(a1_)]
    bb.quad(PT(oA[0],oA[1],.0),PT(oB[0],oB[1],.0),PT(pB[0],pB[1],.0),PT(pA[0],pA[1],.0),k%2?tone(bc,.92):tone(bc,1.06),OUT)
    glass.quad(PT(pA[0],pA[1],.05),PT(pB[0],pB[1],.05),PT(u,y0+sp,.05),PT(u,y0+sp,.05),'#2c353b',OUT)
   }
   BOX(wb,u-r-.28,u-r,y0,y0+sp,0,.12,tone(bc,.95));BOX(wb,u+r,u+r+.28,y0,y0+sp,0,.12,tone(bc,.95))
  }else if(ex.type==='bayband'){
   // a glazed band that projects slightly from the facade across a run of bays
   const u0_=ex.u0??(u-(ex.w||4)/2),u1_=ex.u1??(u+(ex.w||4)/2),yb_=ex.y??(y0+(ex.floor||1)*fh+.7),hh=ex.h||1.5,dp=ex.depth||.3
   BOX(wb,u0_,u1_,yb_-.1,yb_,0,dp,tone(wallCol,1.05));BOX(wb,u0_,u1_,yb_+hh,yb_+hh+.1,0,dp,tone(wallCol,1.05))
   Q(glass,u0_,yb_,u1_,yb_+hh,dp,'#4e6670')
   for(let uu=u0_;uu<=u1_+.01;uu+=ex.module||1.2)BOX(metal,max(u0_,uu-.03),min(u1_,uu+.03),yb_,yb_+hh,dp-.03,dp,ex.frame||'#d8dadb')
   BOX(wb,u0_,u0_+.08,yb_,yb_+hh,0,dp,tone(wallCol,.95));BOX(wb,u1_-.08,u1_,yb_,yb_+hh,0,dp,tone(wallCol,.95))
  }else if(ex.type==='canopy'){
   const dep=ex.depth||1.4,w_=ex.w||2.4
   BOX(wb,u-w_/2,u+w_/2,y,y+.14,0,dep,ex.color||'#b5b2aa')
  }else if(ex.type==='stairs'){
   const n=ex.steps||5,w_=ex.w||1.6
   for(let q=0;q<n;q++)BOX(wb,u-w_/2,u+w_/2,y0-(q+1)*.0,y0-q*(plinth/n),0,(n-q)*.3,'#a9a69e')
  }
 }
 topWork(ctx,e,fs,PT,HN,Q,BOX,wb,wallCol)
}
const ceil2=x=>Math.ceil(x)

// roof zone of a wall: gable fill or parapet
function topWork(ctx,e,fs,PT,HN,Q,BOX,wb,wallCol){
 const {H,yEave,R}=ctx,L=e.length,[tx,tz]=e.t,[nx,nz]=e.n,[ax,az]=e.a
 if(H.flat){
  const p=R.parapet
  if(p>0){
   Q(wb,0,yEave,L,yEave+p,0,wallCol)
   BOX(wb,-.03,L+.03,yEave+p,yEave+p+.07,-.2,.05,tone(wallCol,1.18))
   // inner face of the parapet
   wb.quad(PT(0,yEave,-.2),PT(L,yEave,-.2),PT(L,yEave+p,-.2),PT(0,yEave+p,-.2),tone(wallCol,.88),HN(0,0,-1))
  }
  return
 }
 // pitched: walls rise to the roof surface
 const ts=[0,1]
 const pts=[]
 const at=t=>[ax+tx*L*t,az+tz*L*t]
 const eaves=H.eaves
 // breakpoints where two eave planes meet
 for(let i=0;i<eaves.length;i++)for(let j=i+1;j<eaves.length;j++){
  const a=eaves[i],b=eaves[j]
  const [x0,z0]=at(0),[x1,z1]=at(1)
  const d0=(a.A-b.A)*x0+(a.B-b.B)*z0+(a.C-b.C),d1=(a.A-b.A)*x1+(a.B-b.B)*z1+(a.C-b.C)
  if((d0>0&&d1<0)||(d0<0&&d1>0))ts.push(d0/(d0-d1))
 }
 if(H.bands.length>1){
  for(const eg of eaves)for(const bd of H.bands){
   if(bd.hi>1e8)continue
   const [x0,z0]=at(0),[x1,z1]=at(1)
   const d0=eg.A*x0+eg.B*z0+eg.C-bd.hi,d1=eg.A*x1+eg.B*z1+eg.C-bd.hi
   if((d0>0&&d1<0)||(d0<0&&d1>0))ts.push(d0/(d0-d1))
  }
 }
 if(H.models&&H.models.length>1)for(let u=1.1;u<L;u+=1.1)ts.push(u/L)
 ts.sort((a,b)=>a-b)
 const hs=ts.map(t=>{const [x,z]=at(t);return H.height(x,z)})
 for(let k=0;k<ts.length-1;k++){
  const ha=hs[k],hb=hs[k+1]
  if(ha<.02&&hb<.02)continue
  const ua=ts[k]*L,ub=ts[k+1]*L
  wb.poly([PT(ua,yEave,0),PT(ub,yEave,0),PT(ub,yEave+hb,0),PT(ua,yEave+ha,0)].filter((p,i,arr)=>i===0||hypot(p[0]-arr[i-1][0],p[1]-arr[i-1][1],p[2]-arr[i-1][2])>1e-4),wallCol,[nx,0,nz])
 }
 // a small attic window in a tall gable
 const gs=ctx.spec.roof?.gable
 const mid=ts[1]
 const peak=Math.max(...hs)
 if(gs?.windows&&peak>1.2&&!ctx.lod){
  const u=L/2,yy=yEave+.35
  const hh=min(.9,peak*.5),w=.7
  BOX(ctx.bt('frame'),u-w/2-.04,u+w/2+.04,yy-.04,yy+hh+.04,0,.05,'#f4f4f0')
  Q(ctx.bt('glass'),u-w/2,yy,u+w/2,yy+hh,.054,'#27343d')
 }
}

// ---- roof -----------------------------------------------------------------------------
function roof(ctx){
 const {T,H,R,P,E,bt,yEave,spec,roofSpec,lod,cx,cz}=ctx
 const mat=roofSpec.material||'roof_tile_red'
 const col=roofSpec.color||(mat.includes('metal')?'#6b7076':mat.includes('aged')?'#8a5a44':'#9a4a34')
 if(H.flat){
  const rb=bt('roofFlat')
  const pts=P.map(([x,z])=>new T.Vector2(x,z))
  const tris=T.ShapeUtils.triangulateShape(pts,[])
  const flatCol=roofSpec.flatColor||'#6b6d6e'
  for(const [a,b,c] of tris)rb.poly([[P[a][0],yEave,P[a][1]],[P[b][0],yEave,P[b][1]],[P[c][0],yEave,P[c][1]]],flatCol,[0,1,0])
  if(!lod&&R.parapet>=0){
   // rooftop details: a stair head box on taller blocks
   const ar=-area(P)
   if(ctx.floors>=3&&ar>140&&roofSpec.stairHead!==false){
    const q=obb(P),ang=q.angle
    const ux=cos(ang),uz=sin(ang),vx=-uz,vz=ux
    const bx=q.cx+ux*q.w*.18,bz=q.cz+uz*q.w*.18,hw=1.6,hd=1.3,h=2.4
    const wb=bt('wall:'+(spec.wall?.material||'plaster_painted')),wc=tone(spec.wall?.color||'#d8d2c4',.95)
    const c=(a,b)=>[bx+ux*a+vx*b,bz+uz*a+vz*b]
    const k=[c(-hw,-hd),c(hw,-hd),c(hw,hd),c(-hw,hd)]
    for(let i=0;i<4;i++){
     const a=k[i],b=k[(i+1)%4],mx=(a[0]+b[0])/2-bx,mz=(a[1]+b[1])/2-bz
     wb.quad([a[0],yEave,a[1]],[b[0],yEave,b[1]],[b[0],yEave+h,b[1]],[a[0],yEave,a[1]].map((v,j)=>j===1?yEave+h:v),wc,[mx,0,mz])
    }
    rb.poly(k.map(p=>[p[0],yEave+h,p[1]]),'#7a7b7c',[0,1,0])
   }
  }
  return
 }
 const rb=bt('roof')
 const wallMat=bt('wall:'+(spec.wall?.material||'plaster_painted'))
 const pc=tone(col,.88)
 for(const f of H.faces){
  rb.poly(f.pts.map(([x,z,h])=>[x,yEave+h,z]),col,[0,1,0])
 }
 if(lod)return
 // eaves: fascia, soffit, gutter
 const o=R.overhang,tn=tan(R.pitch)
 const guttered=roofSpec.gutter!==false
 const wcol=tone(spec.wall?.color||'#d8d2c4',1.12)
 for(const e of H.eaves){
  const a=e.a,b=e.b
  const ux=e.ux,uz=e.uz,nx=e.nx,nz=e.nz   // nx,nz point inwards of the hull
  // outer line, at distance o outside the hull edge
  const ox=nx*o,oz=nz*o
  const yo=yEave-(H.bands[0].slope)*o
  const A=[a[0]+ox,a[1]+oz],Bp=[b[0]+ox,b[1]+oz]
  // trim to region ends (corners): extend slightly past the wall ends
  const ex=ux*(o*.0),ez=uz*(o*.0)
  const fa=[A[0]-ex,A[1]-ez],fb=[Bp[0]+ex,Bp[1]+ez]
  // fascia
  rb.quad([fa[0],yo-.15,fa[1]],[fb[0],yo-.15,fb[1]],[fb[0],yo,fb[1]],[fa[0],yo,fa[1]],'#eeeae0',[nx,0,nz])
  // soffit (underside)
  const ys=yo-.15
  const sa=[a[0],a[1]],sb=[b[0],b[1]]
  // The boards under the eaves are painted: roof tiles showed there from below.
  bt('wall:plaster_painted').quad([fa[0],ys,fa[1]],[fb[0],ys,fb[1]],[sb[0],ys,sb[1]],[sa[0],ys,sa[1]],tone('#d9d2c2',.92),[0,-1,0])
  if(guttered){
   const gx=nx*(o+.07),gz=nz*(o+.07)
   const ga=[a[0]+gx,a[1]+gz],gb=[b[0]+gx,b[1]+gz]
   const g=bt('metal')
   const c='#7d8387'
   g.quad([ga[0],yo-.12,ga[1]],[gb[0],yo-.12,gb[1]],[gb[0],yo-.02,gb[1]],[ga[0],yo-.02,ga[1]],c,[nx,0,nz])
   g.quad([ga[0],yo-.12,ga[1]],[gb[0],yo-.12,gb[1]],[fb[0],yo-.12,fb[1]],[fa[0],yo-.12,fa[1]],tone(c,.7),[0,-1,0])
  }
 }
 // ridge cap and chimneys
 if(H.ridge){
  const [rx,rz]=H.ridge,box=H.box
  const baseH=H.top
  const ridgeCap=bt('roof')
  const rc=tone(col,.8)
  for(const m of H.models){
   const topPts=[]
   for(const f of m.faces)for(const p of f.pts)if(abs(p[2]-m.top)<.02)topPts.push(p)
   if(topPts.length>=2&&(R.type==='gable'||R.type==='hip')){
    let a=topPts[0],b=topPts[0],best=0
    for(const p of topPts)for(const q of topPts){const d=hypot(p[0]-q[0],p[1]-q[1]);if(d>best){best=d;a=p;b=q}}
    if(best>.5){
     const dx=(b[0]-a[0])/best,dz=(b[1]-a[1])/best,w=.1,nx=-dz,nz=dx,h=.13
     const y=yEave+m.top
     const p=(t,s,hh)=>[a[0]+dx*t+nx*s,y+hh,a[1]+dz*t+nz*s]
     ridgeCap.quad(p(-.05,-w,0),p(best+.05,-w,0),p(best+.05,0,h),p(-.05,0,h),rc,[-nx,.6,-nz])
     ridgeCap.quad(p(-.05,w,0),p(best+.05,w,0),p(best+.05,0,h),p(-.05,0,h),rc,[nx,.6,nz])
    }
   }
  }
  const nch=roofSpec.chimneys||0
  for(let k=0;k<nch;k++){
   const t=(k+1)/(nch+1)
   const along=(t-.5)*(abs(rx*cos(box.angle)+rz*sin(box.angle))>.5?box.w:box.d)*.72
   const px=box.cx+rx*along,pz=box.cz+rz*along
   const hroof=H.height(px,pz)
   const h0=yEave+hroof-.2,h1=yEave+max(hroof,baseH)+1.0
   const ch=bt('wall:'+(spec.wall?.material||'plaster_painted')),cc=roofSpec.chimneyColor||'#a05a44'
   const hw=.32
   const kk=[[-hw,-hw],[hw,-hw],[hw,hw],[-hw,hw]].map(([a,b])=>[px+a,pz+b])
   for(let i=0;i<4;i++){
    const A=kk[i],B=kk[(i+1)%4]
    ch.quad([A[0],h0,A[1]],[B[0],h0,B[1]],[B[0],h1,B[1]],[A[0],h1,A[1]],cc,[(A[0]+B[0])/2-px,0,(A[1]+B[1])/2-pz])
   }
   ch.poly(kk.map(([a,b])=>[a,h1,b]),'#5d5a56',[0,1,0])
  }
 }
}

// ---- kiosk family: spec.type 'kiosk', spec.variant container | newsstand | pagoda | betting | shutter -----
function kiosk(ctx){
 const {T,P,E,bt,y0,spec,lod,rng,atlas,signQuads,cx,cz}=ctx
 const variant=spec.variant||'container',h=spec.height||(variant==='pagoda'?2.7:2.5)
 const st=E.find(e=>e.side==='street')||E[0],t=st.t,n=st.n
 let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9
 for(const [x,z] of P){const a=(x-cx)*t[0]+(z-cz)*t[1],b=(x-cx)*n[0]+(z-cz)*n[1];a0=min(a0,a);a1=max(a1,a);b0=min(b0,b);b1=max(b1,b)}
 const pt=(a,b,y)=>[cx+t[0]*a+n[0]*b,y,cz+t[1]*a+n[1]*b]
 const dir=(a,b)=>[t[0]*a+n[0]*b,0,t[1]*a+n[1]*b]
 const wear=max(0,min(1,spec.wear??.5)),kr=rngOf(ctx.seed*7+3)
 const base=spec.color||({container:'#8b9298',newsstand:'#2d5a8a',pagoda:'#7a2e2a',betting:'#1b6b3a',shutter:'#7d8489'})[variant]
 const accent=spec.accent||({betting:'#f2c200',newsstand:'#e8e8e4',pagoda:'#d9b46a'})[variant]||'#e8e8e4'
 const panel=bt('frame'),metal=bt('metal'),glass=bt('glass')
 const g0=y0-.04,yT=y0+h
 const side=(b,A,B,ylo,yhi,col,k=1)=>{ // A,B are [a,b]; the hint points away from the centre
  const m=[(A[0]+B[0])/2,(A[1]+B[1])/2]
  b.quad(pt(A[0],A[1],ylo),pt(B[0],B[1],ylo),pt(B[0],B[1],yhi),pt(A[0],A[1],yhi),col,dir(m[0],m[1]))
 }
 const W=a1-a0,D=b1-b0
 const front=(a,y,w,hh,off=0)=>[pt(a,b1+off,y),pt(a+w,b1+off,y),pt(a+w,b1+off,y+hh),pt(a,b1+off,y+hh)]
 const fq=(b,a,y,w,hh,col,off=.01)=>{const q=front(a,y,w,hh,off);b.quad(q[0],q[1],q[2],q[3],col,dir(0,1))}
 const sq=(b,bb,y,d,hh,col,off=.01,sign=1)=>{ // a quad on the side face at a=a1 (sign 1) or a0 (-1)
  const A=sign>0?a1+off:a0-off
  b.quad(pt(A,bb,y),pt(A,bb+d,y),pt(A,bb+d,y+hh),pt(A,bb,y+hh),col,dir(sign,0))
 }
 const roofB=bt('roofFlat'),rc=spec.roofColor||'#5e6266'
 const flatRoof=(ox)=>{
  const q=[[a0-ox,b0-ox],[a1+ox,b0-ox],[a1+ox,b1+ox],[a0-ox,b1+ox]]
  roofB.poly(q.map(([a,b])=>pt(a,b,yT)),rc,[0,1,0])
  if(!lod){
   roofB.poly(q.slice().reverse().map(([a,b])=>pt(a,b,yT-.12)),tone(rc,.7),[0,-1,0])
   for(let i=0;i<4;i++){const A=q[i],B=q[(i+1)%4];side(panel,A,B,yT-.12,yT,tone(accent,.9))}
  }
 }
 const sign=(text,a,y,w,hh,bg,fg)=>{
  if(lod||!text)return
  const idx=atlas.add({text,bg,fg,w,h:hh})
  signQuads.push({idx,corners:[pt(a,b1+.03,y),pt(a+w,b1+.03,y),pt(a+w,b1+.03,y+hh),pt(a,b1+.03,y+hh)],hint:dir(0,1)})
 }
 const stickers=(b,aLo,aHi,yLo,yHi,bb,sgn)=>{
  if(lod)return
  const cols=['#e84a3a','#f2c200','#ffffff','#3a78c8','#4aa36a','#e8e0c8']
  const nS=round(2+wear*6)
  for(let i=0;i<nS;i++){
   const w=.12+kr()*.22,hh=.1+kr()*.22,a=aLo+kr()*(aHi-aLo-w),y=yLo+kr()*(yHi-yLo-hh)
   const col=cols[floor(kr()*cols.length)]
   if(sgn===0)fq(b,a,y,w,hh,col,.012);else sq(b,bb,y,w,hh,col,.012,sgn)
  }
 }
 // ---- bodies ----
 if(variant==='pagoda'){
  const r=min(W,D)/2,R=r/.9238,seg=8,ctr=[(a0+a1)/2,(b0+b1)/2]
  const vs=[];for(let i=0;i<seg;i++){const ang=(i+.5)/seg*PI*2;vs.push([ctr[0]+cos(ang)*R,ctr[1]+sin(ang)*R])}
  const yBand=y0+.95,yGl=y0+2.0
  for(let i=0;i<seg;i++){
   const A=vs[i],B=vs[(i+1)%seg],m=[(A[0]+B[0])/2-ctr[0],(A[1]+B[1])/2-ctr[1]]
   const mid=(a,b,y)=>pt(a,b,y)
   panel.quad(pt(A[0],A[1],g0),pt(B[0],B[1],g0),pt(B[0],B[1],yBand),pt(A[0],A[1],yBand),base,dir(m[0],m[1]))
   if(!lod){
    glass.quad(pt(A[0],A[1],yBand),pt(B[0],B[1],yBand),pt(B[0],B[1],yGl),pt(A[0],A[1],yGl),'#2c353b',dir(m[0],m[1]))
    const q=1.002;const A2=[ctr[0]+(A[0]-ctr[0])*q,ctr[1]+(A[1]-ctr[1])*q],B2=[ctr[0]+(B[0]-ctr[0])*q,ctr[1]+(B[1]-ctr[1])*q]
    metal.quad(pt(A2[0],A2[1],yGl),pt(B2[0],B2[1],yGl),pt(B2[0],B2[1],yGl+.12),pt(A2[0],A2[1],yGl+.12),tone(accent,.9),dir(m[0],m[1]))
   }else panel.quad(pt(A[0],A[1],yBand),pt(B[0],B[1],yBand),pt(B[0],B[1],yGl+.12),pt(A[0],A[1],yGl+.12),'#2c353b',dir(m[0],m[1]))
  }
  // pagoda roof: a low pyramid with a wide eave and a finial
  const ro=bt('roof'),eave=1.22,top=[ctr[0],ctr[1]],yE=yGl+.12,yTop=yE+.85
  for(let i=0;i<seg;i++){
   const A=vs[i],B=vs[(i+1)%seg],m=[(A[0]+B[0])/2-ctr[0],(A[1]+B[1])/2-ctr[1]]
   const A2=[ctr[0]+(A[0]-ctr[0])*eave,ctr[1]+(A[1]-ctr[1])*eave],B2=[ctr[0]+(B[0]-ctr[0])*eave,ctr[1]+(B[1]-ctr[1])*eave]
   ro.poly([pt(A2[0],A2[1],yE-.18),pt(B2[0],B2[1],yE-.18),pt(top[0],top[1],yTop)],spec.roofColor||'#7a2e24',dir(m[0],m[1]).map((v,k)=>k===1?.6:v))
   if(!lod){
    ro.quad(pt(A2[0],A2[1],yE-.3),pt(B2[0],B2[1],yE-.3),pt(B2[0],B2[1],yE-.18),pt(A2[0],A2[1],yE-.18),tone(accent,.85),dir(m[0],m[1]))
    ro.poly([pt(B2[0],B2[1],yE-.3),pt(A2[0],A2[1],yE-.3),pt(A[0],A[1],yE-.3)],tone(rc,.7),[0,-1,0])
   }
  }
  if(!lod)for(const [ar,yy,hh] of [[.07,yTop,.3]]){const k=[[-ar,-ar],[ar,-ar],[ar,ar],[-ar,ar]];for(let i=0;i<4;i++){const A=k[i],B=k[(i+1)%4];metal.quad(pt(ctr[0]+A[0],ctr[1]+A[1],yy),pt(ctr[0]+B[0],ctr[1]+B[1],yy),pt(ctr[0]+B[0],ctr[1]+B[1],yy+hh),pt(ctr[0]+A[0],ctr[1]+A[1],yy+hh),accent,dir(A[0]+B[0],A[1]+B[1]))}}
  return
 }
 // box bodies
 const q4=[[a0,b0],[a1,b0],[a1,b1],[a0,b1]]
 const corr=(b,A,B,ylo,yhi,col)=>{ // corrugated sheet: alternate strips every 9 cm
  const L=hypot(B[0]-A[0],B[1]-A[1]),nn=lod?1:max(2,round(L/.09))
  for(let i=0;i<nn;i++){
   const f0=i/nn,f1=(i+1)/nn
   const p=[A[0]+(B[0]-A[0])*f0,A[1]+(B[1]-A[1])*f0],q=[A[0]+(B[0]-A[0])*f1,A[1]+(B[1]-A[1])*f1]
   side(b,p,q,ylo,yhi,i%2?tone(col,.88):col)
  }
 }
 const bodyCol=variant==='betting'||variant==='newsstand'?base:base
 if(variant==='container'||variant==='shutter'){
  for(let i=0;i<4;i++){const A=q4[i],B=q4[(i+1)%4];corr(metal,A,B,g0,yT,bodyCol)}
 }else{
  for(let i=0;i<4;i++){const A=q4[i],B=q4[(i+1)%4];side(panel,A,B,g0,yT,bodyCol)}
 }
 flatRoof(.18)
 // ---- front details ----
 const hw=min(1.6,W*.55),ha=(a0+a1)/2-hw/2
 if(variant==='container'){
  // a serving hatch with a shelf and a small canopy
  if(!lod){
   fq(glass,ha,y0+1.15,hw,.85,'#232b30')
   fq(metal,ha-.06,y0+1.09,hw+.12,.06,'#d4d6d6',.12)
   fq(metal,ha-.06,y0+2.0,hw+.12,.06,tone(base,.7),.02)
   const fab=bt('fabric');const c=spec.awning||'#b32a2a'
   fab.quad(pt(ha-.1,b1+.02,y0+2.05),pt(ha+hw+.1,b1+.02,y0+2.05),pt(ha+hw+.1,b1+.55,y0+1.85),pt(ha-.1,b1+.55,y0+1.85),c,[0,1,0])
   fab.quad(pt(ha-.1,b1+.55,y0+1.85),pt(ha+hw+.1,b1+.55,y0+1.85),pt(ha+hw+.1,b1+.55,y0+1.7),pt(ha-.1,b1+.55,y0+1.7),tone(c,.85),dir(0,1))
  }
  sign(spec.sign,a0+.1,yT-.5,W-.2,.4,spec.signColor||'#f5f5f0',spec.textColor||'#222')
 }else if(variant==='newsstand'){
  if(!lod){
   const yb=y0+.9,yt=yT-.35
   fq(glass,a0+.1,yb,W-.2,yt-yb,'#2c353b',.015)
   for(let a=a0+.1+(W-.2)/3;a<a1-.1;a+=(W-.2)/3)fq(metal,a-.02,yb,.04,yt-yb,tone(base,.8),.02)
   // serving hatch: an open flap with a counter shelf
   fq(glass,ha,yb+.1,hw,.7,'#12181b',.03)
   fq(metal,ha-.05,yb+.04,hw+.1,.06,'#d6d8d8',.2)
   const fab=bt('fabric');fab.quad(pt(ha-.05,b1+.03,yb+.95),pt(ha+hw+.05,b1+.03,yb+.95),pt(ha+hw+.05,b1+.5,yb+.8),pt(ha-.05,b1+.5,yb+.8),spec.awning||accent,[0,1,0])
   // magazines in the window, muted colours
   const mc=['#a8584f','#c9b66a','#6f8fa8','#d8d6cc','#6f9a74']
   for(let a=a0+.15;a<ha-.1;a+=.28)fq(panel,a,yb+.35+kr()*.2,.22,.3,mc[floor(kr()*mc.length)],.04)
  }
  sign(spec.sign,a0+.05,yT-.34,W-.1,.32,spec.signColor||accent,spec.textColor||base)
 }else if(variant==='betting'){
  if(!lod){
   fq(panel,a0+.08,y0+.9,W-.16,1.15,tone(accent,1),.012)
   fq(glass,ha,y0+1.1,min(1.2,W*.5),.7,'#1c2226',.02)
   fq(metal,ha-.05,y0+1.05,min(1.2,W*.5)+.1,.05,'#d4d6d6',.12)
   stickers(panel,a0+.1,a1-.1,y0+.15,y0+.85,0,0)
   // posters on the side
   const pc=['#e84a3a','#f2c200','#3a78c8','#ffffff','#2b2b2b']
   for(let i=0;i<3;i++){sq(panel,b0+.2+i*(D-.5)/3,y0+1.0,(D-.5)/3-.08,.9,pc[floor(kr()*pc.length)],.012,1)}
  }
  sign(spec.sign||'',a0,yT-.5,W,.5,spec.signColor||accent,spec.textColor||base)
 }else{ // shutter: a closed roller shutter across the whole front
  if(!lod){
   const yb=y0+.2,yt=yT-.3
   for(let y=yb;y<yt;y+=.08)fq(metal,a0+.12,y,W-.24,.05,(Math.round(y*12)%2)?tone(base,.9):tone(base,1.08),.014)
   fq(metal,a0+.08,yt,W-.16,.18,tone(base,.65),.03)
   stickers(panel,a0+.2,a1-.2,y0+.3,yT-.5,0,0)
  }
  sign(spec.sign,a0+.1,yT-.3,W-.2,.28,spec.signColor||'#f5f5f0',spec.textColor||'#222')
 }
 // side extras: AC unit, roller shutter side, wear
 if(!lod){
  if(wear>.25||spec.ac)BOX_(metal,a1,y0+1.5,.8,.5,.3,'#e6e6e2',(b0+b1)/2)
  if(variant==='betting'||variant==='newsstand')for(let y=y0+.3;y<y0+1.9;y+=.09)sq(metal,b0+.15,y,D-.3,.05,(Math.round(y*11)%2)?tone('#8a9096',.9):'#8a9096',.01,-1)
  for(let i=0;i<round(wear*4);i++){const a=a0+kr()*W;fq(panel,a,y0+.4+kr()*1.5,.04+kr()*.1,.6+kr()*.9,tone(base,.82),.016)}
 }
 function BOX_(b,aSide,y,w,hh,d,col,bmid){
  const x=aSide,b0_=bmid-w/2,b1_=bmid+w/2
  const q=[[x,b0_],[x+d,b0_],[x+d,b1_],[x,b1_]]
  for(let i=0;i<4;i++){const A=q[i],B=q[(i+1)%4];b.quad(pt(A[0],A[1],y),pt(B[0],B[1],y),pt(B[0],B[1],y+hh),pt(A[0],A[1],y+hh),col,dir((A[0]+B[0])/2-x-d/2,(A[1]+B[1])/2-bmid))}
  b.poly(q.map(([a,bb])=>pt(a,bb,y+hh)),tone(col,1.05),[0,1,0])
 }
}

// ---- canopy: open lean-to, posts carrying a mono-pitch sheet roof, nothing glazed ------
function canopy(ctx){
 const {T,P,E,bt,y0,yEave,spec,roofSpec,lod,cx,cz}=ctx
 const steel=spec.postMaterial==='steel'||spec.postMaterial==='metal'
 const pb=bt(steel?'metal':'wood'),pc=spec.postColor||(steel?'#5d6468':'#7a5a3c')
 const rb=bt('roof'),rcol=roofSpec.color||'#8d9298'
 const mb=bt('metal')
 // the high side: the edge named by spec.attach, else the one farthest from the street edge
 const st=E.find(e=>e.side==='street')||E[0]
 let hi=spec.attach!==undefined?spec.attach:-1
 if(hi<0||hi>=E.length){let best=-1;E.forEach((e,i)=>{const d=hypot(e.mx-st.mx,e.mz-st.mz);if(d>best){best=d;hi=i}})}
 const H=E[hi],hn=[-H.n[0],-H.n[1]] // pointing from the high edge into the building
 const pitch=(roofSpec.pitch||8)*rad,tn=tan(pitch)
 const dHi=(x,z)=>(x-H.mx)*hn[0]+(z-H.mz)*hn[1]
 const yLow=y0+ctx.gh
 let span=0;for(const [x,z] of P)span=max(span,dHi(x,z))
 const yAt=(x,z)=>yLow+tn*(span-dHi(x,z))
 const th=.07
 const tris=T.ShapeUtils.triangulateShape(P.map(([x,z])=>new T.Vector2(x,z)),[])
 for(const [a,b,c] of tris){
  const q=[a,b,c].map(i=>[P[i][0],yAt(P[i][0],P[i][1]),P[i][1]])
  rb.poly(q,rcol,[0,1,0])
  if(!lod)rb.poly(q.slice().reverse().map(v=>[v[0],v[1]-th,v[2]]),tone(rcol,.7),[0,-1,0])
 }
 // corrugation: seams every .8 m across the slope, drawn as fine ribs
 if(!lod){
  const box=obb(P),ux=cos(box.angle),uz=sin(box.angle)
  const along=abs(ux*hn[0]+uz*hn[1])>.7?[-uz,ux]:[ux,uz] // across the slope
  const n=floor((abs(ux*hn[0]+uz*hn[1])>.7?box.d:box.w)/.8)
  for(let i=0;i<=n;i++){
   const t=(i/n-.5)*(abs(ux*hn[0]+uz*hn[1])>.7?box.d:box.w)
   for(const dir of [hn]){
    const x0=box.cx+along[0]*t,z0=box.cz+along[1]*t
    // clip the rib to the outline by sampling
    let a=null,b=null
    for(let u=-span-3;u<=span+3;u+=.2){
     const x=x0+dir[0]*u,z=z0+dir[1]*u
     if(inside(P,x,z)){if(!a)a=[x,z];b=[x,z]}
    }
    if(!a||!b||hypot(a[0]-b[0],a[1]-b[1])<.5)continue
    const w=.025
    const py=(x,z)=>yAt(x,z)+.03
    rb.quad([a[0]-along[0]*w,py(a[0],a[1]),a[1]-along[1]*w],[b[0]-along[0]*w,py(b[0],b[1]),b[1]-along[1]*w],[b[0]+along[0]*w,py(b[0],b[1]),b[1]+along[1]*w],[a[0]+along[0]*w,py(a[0],a[1]),a[1]+along[1]*w],tone(rcol,.82),[0,1,0])
   }
  }
 }
 // fascia round the sheet
 for(const e of E){
  rb.quad([e.a[0],yAt(e.a[0],e.a[1])-.12,e.a[1]],[e.b[0],yAt(e.b[0],e.b[1])-.12,e.b[1]],[e.b[0],yAt(e.b[0],e.b[1])+.02,e.b[1]],[e.a[0],yAt(e.a[0],e.a[1])+.02,e.a[1]],tone(rcol,.75),[e.n[0],0,e.n[1]])
 }
 // posts: corners, then every ~3.2 m along the edges that run roughly across the slope plus the low edge
 const pts=[]
 const spacing=spec.postSpacing||(spec.posts>0?0:3.2)
 for(const e of E){
  const L=hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])
  const nseg=spec.posts>0?max(1,round(L/(L/max(1,Math.round(spec.posts/E.length*1.2))))):max(1,round(L/spacing))
  for(let i=0;i<nseg;i++){const f=i/nseg;pts.push([e.a[0]+(e.b[0]-e.a[0])*f+e.n[0]*-.12,e.a[1]+(e.b[1]-e.a[1])*f+e.n[1]*-.12])}
 }
 const hw=steel?.05:.09
 for(const [x,z] of pts){
  const top=yAt(x,z)-.12,g=ctx.gAt(x,z)
  const k=[[-hw,-hw],[hw,-hw],[hw,hw],[-hw,hw]].map(([a,b])=>[x+a,z+b])
  for(let i=0;i<4;i++){
   const A=k[i],B=k[(i+1)%4]
   pb.quad([A[0],g,A[1]],[B[0],g,B[1]],[B[0],top,B[1]],[A[0],top,A[1]],i%2?tone(pc,.85):pc,[(A[0]+B[0])/2-x,0,(A[1]+B[1])/2-z])
  }
  if(!lod){ // plate and base
   mb.quad([x-.14,top,z-.14],[x+.14,top,z-.14],[x+.14,top,z+.14],[x-.14,top,z+.14],'#6a6e72',[0,-1,0])
   mb.quad([x-.12,g+.03,z-.12],[x+.12,g+.03,z-.12],[x+.12,g+.03,z+.12],[x-.12,g+.03,z+.12],'#7a7e82',[0,1,0])
  }
 }
 // beam along the low edge and rafters
 if(!lod){
  for(const e of E){
   if(e===H)continue
   const ya=yAt(e.a[0],e.a[1])-.2,yb=yAt(e.b[0],e.b[1])-.2
   pb.quad([e.a[0],ya,e.a[1]],[e.b[0],yb,e.b[1]],[e.b[0],yb+.18,e.b[1]],[e.a[0],ya+.18,e.a[1]],tone(pc,.9),[e.n[0],0,e.n[1]])
  }
 }
}

// ---- skeleton: an unfinished building, columns, slabs and a stair core ---------------
function skeleton(ctx){
 const {T,P,E,bt,y0,yEave,floors,levelY,spec}=ctx
 const wb=bt('wall:concrete'),col=spec.frameColor||'#a9a79f'
 const pts=P.map(([x,z])=>new T.Vector2(x,z))
 const tris=T.ShapeUtils.triangulateShape(pts,[])
 const th=.24
 for(let k=0;k<=floors;k++){
  const y=k<floors?levelY(k):yEave
  if(k===0&&false)continue
  for(const [a,b,c] of tris){
   wb.poly([[P[a][0],y,P[a][1]],[P[b][0],y,P[b][1]],[P[c][0],y,P[c][1]]],col,[0,1,0])
   if(k>0)wb.poly([[P[a][0],y-th,P[a][1]],[P[b][0],y-th,P[b][1]],[P[c][0],y-th,P[c][1]]],tone(col,.85),[0,-1,0])
  }
  for(const e of E){
   wb.quad([e.a[0],y-th,e.a[1]],[e.b[0],y-th,e.b[1]],[e.b[0],y,e.b[1]],[e.a[0],y,e.a[1]],tone(col,.95),[e.n[0],0,e.n[1]])
  }
 }
 const box=obb(P),ux=cos(box.angle),uz=sin(box.angle),vx=-uz,vz=ux
 const nu=max(2,round(box.w/4.6)+1),nv=max(2,round(box.d/4.6)+1)
 const colBox=(x,z,h0,h1,s_,c_)=>{
  const k=[[-s_,-s_],[s_,-s_],[s_,s_],[-s_,s_]].map(([a,b])=>[x+a,z+b])
  for(let i=0;i<4;i++){
   const A=k[i],B=k[(i+1)%4]
   wb.quad([A[0],h0,A[1]],[B[0],h0,B[1]],[B[0],h1,B[1]],[A[0],h1,A[1]],c_,[(A[0]+B[0])/2-x,0,(A[1]+B[1])/2-z])
  }
 }
 const top=levelY(floors-1)+(floors>1?2.8:3.1)
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const u=-box.w/2+.35+(box.w-.7)*i/(nu-1),v=-box.d/2+.35+(box.d-.7)*j/(nv-1)
  const x=box.cx+ux*u+vx*v,z=box.cz+uz*u+vz*v
  if(!inside(P,x,z)||edgeDist(P,x,z)<.15)continue
  colBox(x,z,y0-.2,yEave+.9,.2,tone(col,.92))
 }
 // stair core at one end of the long axis
 const sx=box.cx+ux*(box.w/2-3.2),sz=box.cz+uz*(box.w/2-3.2)
 if(inside(P,sx,sz)){
  const hw=1.4,hd=2.6
  const k=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([a,b])=>[sx+ux*a+vx*b,sz+uz*a+vz*b])
  for(let i=0;i<4;i++){
   const A=k[i],B=k[(i+1)%4]
   wb.quad([A[0],y0-.2,A[1]],[B[0],y0-.2,B[1]],[B[0],yEave+1.2,B[1]],[A[0],yEave+1.2,A[1]],tone(col,.88),[(A[0]+B[0])/2-sx,0,(A[1]+B[1])/2-sz])
  }
  wb.poly(k.map(p=>[p[0],yEave+1.2,p[1]]),tone(col,1.05),[0,1,0])
 }
}
const edgeDist=(P,x,z)=>{
 let best=1e9
 for(let i=0,j=P.length-1;i<P.length;j=i++){
  const [a,b]=P[j],[c,d]=P[i],dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  best=min(best,hypot(a+dx*t-x,b+dz*t-z))
 }
 return best
}

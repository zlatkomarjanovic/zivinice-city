// Geometry helpers of the street building generator (see street-building.js).
// A Batch collects flat-shaded, vertex-coloured quads for ONE material and turns
// them into one mesh. UVs are metric and derived from the world position, so a
// wall, a roof and a plinth all show the same scan at the same scale.
const {abs,hypot,sqrt,atan2,sin,cos,min,max}=Math

export class Batch{
 constructor(T,centre){
  this.T=T;this.cx=centre[0];this.cz=centre[1]
  this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[]
  this.colors=new Map()
 }
 rgb(col){
  let c=this.colors.get(col)
  if(!c){const k=new this.T.Color(col);c=[k.r,k.g,k.b];this.colors.set(col,c)}
  return c
 }
 get empty(){return !this.i.length}
 get triangles(){return this.i.length/3}
 // Four corners, counter-clockwise seen from the front. hint is a world
 // direction the front should look towards; the winding is flipped to match it.
 quad(a,b,c,d,col,hint,uvs){
  let nx=(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1])
  let ny=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2])
  let nz=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])
  if(hint&&nx*hint[0]+ny*hint[1]+nz*hint[2]<0){[b,d]=[d,b];nx=-nx;ny=-ny;nz=-nz;if(uvs)uvs=[uvs[0],uvs[3],uvs[2],uvs[1]]}
  const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
  this.push([a,b,c,d],[nx,ny,nz],col,uvs)
 }
 // Convex planar polygon, fan triangulated.
 poly(pts,col,hint){
  // Corners that fall together (a hip that meets the ridge) must not cost the whole face: the
  // normal comes from all corners, not from the first three.
  pts=pts.filter((q,i)=>{const o=pts[(i||pts.length)-1];return hypot(q[0]-o[0],q[1]-o[1],q[2]-o[2])>1e-5})
  if(pts.length<3)return
  let nx=0,ny=0,nz=0
  for(let i=0;i<pts.length;i++){
   const o=pts[0],a=pts[i],b=pts[(i+1)%pts.length]
   nx+=(a[1]-o[1])*(b[2]-o[2])-(a[2]-o[2])*(b[1]-o[1])
   ny+=(a[2]-o[2])*(b[0]-o[0])-(a[0]-o[0])*(b[2]-o[2])
   nz+=(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
  }
  if(hint&&nx*hint[0]+ny*hint[1]+nz*hint[2]<0){pts=pts.slice().reverse();nx=-nx;ny=-ny;nz=-nz}
  const l=hypot(nx,ny,nz);if(l<1e-9)return
  this.push(pts,[nx/l,ny/l,nz/l],col)
 }
 push(pts,n,col,uvs){
  const base=this.p.length/3,[r,g,b]=this.rgb(col)
  let h=hypot(n[0],n[2])
  for(let k=0;k<pts.length;k++){
   const q=pts[k]
   this.p.push(q[0]-this.cx,q[1],q[2]-this.cz);this.n.push(n[0],n[1],n[2]);this.c.push(r,g,b)
   if(uvs){this.uv.push(uvs[k][0],uvs[k][1]);continue}
   if(h<1e-3)this.uv.push(q[0],q[2])
   else{
    const tx=n[2]/h,tz=-n[0]/h
    // steepest direction in the plane
    const ex=-n[1]*n[0]/h,ey=h,ez=-n[1]*n[2]/h
    this.uv.push(tx*q[0]+tz*q[2],ex*q[0]+ey*q[1]+ez*q[2])
   }
  }
  for(let k=1;k<pts.length-1;k++)this.i.push(base,base+k,base+k+1)
 }
 mesh(material,{shadow=false}={}){
  const T=this.T,g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p),3))
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(this.n),3))
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(this.c),3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(this.uv),2))
  const count=this.p.length/3
  g.setIndex(new T.BufferAttribute(count>65535?new Uint32Array(this.i):new Uint16Array(this.i),1))
  g.computeBoundingSphere()
  const m=new T.Mesh(g,material);m.castShadow=shadow;m.receiveShadow=true
  m.userData.street=true
  return m
 }
}

// ---- 2D polygon helpers (x,z) -------------------------------------------
export const area=p=>{let a=0;for(let i=0;i<p.length;i++){const [x,z]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*z}return a/2}
export function inside(p,x,z){
 let c=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [xi,zi]=p[i],[xj,zj]=p[j]
  if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c
 }
 return c
}
export function edgeDistance(p,x,z){
 let best=1e9
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],[c,d]=p[i],dx=c-a,dz=d-b
  const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  best=min(best,hypot(a+dx*t-x,b+dz*t-z))
 }
 return best
}
export function hull(points){
 const pts=points.map(p=>[p[0],p[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 const lo=[],up=[]
 for(const p of pts){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p)}
 for(const p of pts.reverse()){while(up.length>1&&cross(up.at(-2),up.at(-1),p)<=0)up.pop();up.push(p)}
 return lo.slice(0,-1).concat(up.slice(0,-1))
}
export function isConvex(p){
 let s=0
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],c=p[(i+2)%p.length]
  const k=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])
  if(abs(k)<1e-6)continue
  if(!s)s=Math.sign(k);else if(Math.sign(k)!==s)return false
 }
 return true
}
// Keep the part of a convex polygon where a*x+b*z+c >= 0.
export function clip(poly,a,b,c){
 const out=[]
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length]
  const dp=a*p[0]+b*p[1]+c,dq=a*q[0]+b*q[1]+c
  if(dp>=0)out.push(p)
  if((dp>0&&dq<0)||(dp<0&&dq>0)){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
 }
 return out
}
// Oriented bounding box of a convex polygon: {angle, cx, cz, w (along angle), d}
export function obb(p){
 let best=null
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],ang=atan2(b[1]-a[1],b[0]-a[0]),c=cos(ang),s=sin(ang)
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9
  for(const q of p){const u=q[0]*c+q[1]*s,v=-q[0]*s+q[1]*c;u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)}
  const ar=(u1-u0)*(v1-v0)
  if(!best||ar<best.ar){
   const cu=(u0+u1)/2,cv=(v0+v1)/2
   best={ar,angle:ang,w:u1-u0,d:v1-v0,cx:cu*c-cv*s,cz:cu*s+cv*c}
  }
 }
 return best
}
// Small deterministic generator.
export const rngOf=seed=>{let s=(Math.abs(Math.floor(seed))*2654435761+12345)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
export const mix=(a,b,t)=>a+(b-a)*t
// Blend two '#rrggbb' strings.
export function tone(hex,f){
 const n=parseInt(String(hex).replace('#',''),16)
 const r=(n>>16&255),g=(n>>8&255),b=(n&255)
 const c=v=>max(0,min(255,Math.round(f>=1?v+(255-v)*(f-1):v*f)))
 return '#'+[c(r),c(g),c(b)].map(v=>v.toString(16).padStart(2,'0')).join('')
}

// Once the albedo map has been decoded, the material colour becomes the inverse of its mean colour
// (see normalise in street-building-build.js).
export function measure(mat){
 const b=mat.userData.streetBase
 if(!b||mat.userData.streetMeasured)return
 const img=mat.map?.image
 if(!img||!(img.width>4))return
 const c=document.createElement('canvas');c.width=c.height=24
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,24,24)
 const d=g.getImageData(0,0,24,24).data
 let r=0,gg=0,bb=0
 for(let i=0;i<d.length;i+=4){r+=(d[i]/255)**2.2;gg+=(d[i+1]/255)**2.2;bb+=(d[i+2]/255)**2.2}
 const n=d.length/4
 r/=n;gg/=n;bb/=n
 const m=(r+gg+bb)/3
 // keep the scan's colour cast out, but never boost a channel more than 4x
 mat.color.setRGB(Math.min(4,m/Math.max(r,.02))*Math.min(4,1/Math.max(m,.05)),Math.min(4,m/Math.max(gg,.02))*Math.min(4,1/Math.max(m,.05)),Math.min(4,m/Math.max(bb,.02))*Math.min(4,1/Math.max(m,.05)))
 mat.userData.streetMeasured=true
}

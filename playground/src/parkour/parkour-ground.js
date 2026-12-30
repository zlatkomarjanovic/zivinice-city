// The town as something to stand on, to hold and to run against. Asks the tile worker for the
// shape of the tiles around the player (parkour-tile.js) and answers small questions about it:
//   floor(x,z,y)          highest surface to stand on at or under y {y,ny,kind} or null
//   levels(x,z,lo,hi)     all heights with a surface to hold between lo and hi, from below
//   ray(x,y,z,dx,dz,len)  first upright surface straight ahead {d,nx,nz,kind} or null
//   close(x,z,lo,hi,r)    is there a wall nearer than r between these heights
//   roof(x,z,y)           lowest surface over y or null
// Everything in metres of the town. No three and no DOM.
import {CELL,SIDE,FENCE} from './parkour-tile.js'
const {floor,min,max,hypot,abs,sqrt}=Math
const FAR=6
export function createGround({solid=async()=>null,cars=()=>[],carHeight=()=>0}={}){
 const tiles=new Map(),asked=new Map()
 let seen=0,stamp=0,lastCell='',pending=0
 // Tiles under and beside the player; the four last ones stay.
 function update(x,z){
  const i=floor(x/128),j=floor(z/128),here=i+','+j
  seen++
  if(pending>=2||here===lastCell&&seen%8!==0)return
  lastCell=here
  const u=x/128-i,v=z/128-j,want=[[i,j]],a0=u<.3?-1:u>.7?1:0,b0=v<.3?-1:v>.7?1:0
  if(a0)want.push([i+a0,j]);if(b0)want.push([i,j+b0])
  if(a0&&b0)want.push([i+a0,j+b0])
  if(seen%240===0)for(const [k,at] of asked)if(at<seen)asked.delete(k)
  for(const [a,b] of want){
   const k=a+','+b,t=tiles.get(k);if(t){t.used=seen;continue}
   if(asked.has(k)&&seen<asked.get(k))continue
   asked.set(k,Infinity);pending++
   Promise.resolve().then(()=>solid(a,b)).then(s=>{
    asked.delete(k)
    if(s)add(k,s);else asked.set(k,seen+180)
   }).catch(()=>asked.set(k,seen+45)).finally(()=>pending--)
   break
  }
 }
 function add(k,s){
  tiles.set(k,{...s,mark:new Uint32Array(s.kind.length),used:seen})
  if(tiles.size>FAR){let old=null;for(const [n,t] of tiles)if(n!==k&&(!old||t.used<old[1].used))old=[n,t];tiles.delete(old[0])}
 }
 // Every triangle near a piece of ground, each one once.
 function each(x0,z0,x1,z1,f){
  stamp++
  for(const t of tiles.values()){
   if(x1<t.x0||z1<t.z0||x0>t.x0+t.size||z0>t.z0+t.size)continue
   const i0=max(0,floor((x0-t.x0)/CELL)),i1=min(SIDE-1,floor((x1-t.x0)/CELL)),j0=max(0,floor((z0-t.z0)/CELL)),j1=min(SIDE-1,floor((z1-t.z0)/CELL))
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=j*SIDE+i;for(let q=t.start[c];q<t.start[c+1];q++){const k=t.list[q];if(t.mark[k]===stamp)continue;t.mark[k]=stamp;f(t.tris,k*9,t.kind[k])}}
  }
 }
 // Height of a triangle over (x,z), its slope in `up`.
 let up=0
 function over(P,o,x,z){
  const ax=P[o],az=P[o+2],bx=P[o+3]-ax,bz=P[o+5]-az,cx=P[o+6]-ax,cz=P[o+8]-az,d=bx*cz-cx*bz
  if(abs(d)<1e-5)return null
  const px=x-ax,pz=z-az,u=(px*cz-cx*pz)/d,v=(bx*pz-px*bz)/d
  if(u<-1e-4||v<-1e-4||u+v>1.0002)return null
  const by=P[o+4]-P[o+1],cy=P[o+7]-P[o+1],nx=by*cz-cy*bz,ny=cx*bz-bx*cz,nz=bx*cy-cx*by
  up=abs(ny)/(hypot(nx,ny,nz)||1)
  return P[o+1]+u*by+v*cy
 }
 const hit={y:0,ny:1,kind:0}
 function surface(x,z,y,steep=.5){
  let best=-1e9;each(x,z,x,z,(P,o,k)=>{const h=over(P,o,x,z);if(h!==null&&h<=y&&h>best&&up>=steep){best=h;hit.ny=up;hit.kind=k}})
  for(const c of cars(x,z)){const s=Math.sin(c.yaw),q=Math.cos(c.yaw),u=(x-c.x)*s-(z-c.z)*q,v=(x-c.x)*q+(z-c.z)*s;if(abs(u)<c.hl&&abs(v)<c.hw&&!c.own){const h=(c.y||0)+carHeight(c,u);if(h<=y&&h>best){best=h;hit.ny=1;hit.kind=9;hit.car=c}}}
  if(best<-1e8)return null
  hit.y=best;return hit
 }
 function levels(x,z,lo,hi,steep=.42){
  const out=[];each(x,z,x,z,(P,o)=>{const h=over(P,o,x,z);if(h!==null&&h>=lo&&h<=hi&&up>=steep)out.push(h)})
  for(const c of cars(x,z)){const h=surface(x,z,hi);if(h&&h.kind===9&&h.y>=lo)out.push(h.y);break}
  return out.sort((a,b)=>a-b).filter((h,i,l)=>!i||h-l[i-1]>.03)
 }
 function roof(x,z,y){let best=1e9;each(x,z,x,z,(P,o)=>{const h=over(P,o,x,z);if(h!==null&&h>y&&h<best)best=h});return best<1e8?best:null}
 const wall={d:0,nx:0,nz:0,kind:0}
 function ray(x,y,z,dx,dz,len){
  let best=len;wall.d=-1
  const ex=x+dx*len,ez=z+dz*len
  each(min(x,ex),min(z,ez),max(x,ex),max(z,ez),(P,o,k)=>{
   const y0=P[o+1],y1=P[o+4],y2=P[o+7];if(y0<y&&y1<y&&y2<y||y0>y&&y1>y&&y2>y)return
   // Moeller-Trumbore with a level ray.
   const ax=P[o],az=P[o+2],e1x=P[o+3]-ax,e1y=y1-y0,e1z=P[o+5]-az,e2x=P[o+6]-ax,e2y=y2-y0,e2z=P[o+8]-az
   const px=-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y,det=e1x*px+e1y*py+e1z*pz;if(abs(det)<1e-7)return
   const tx=x-ax,ty=y-y0,tz=z-az,u=(tx*px+ty*py+tz*pz)/det;if(u<-1e-4||u>1.0001)return
   const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dz*qz)/det;if(v<-1e-4||u+v>1.0002)return
   const t=(e2x*qx+e2y*qy+e2z*qz)/det;if(t<0||t>=best)return
   let nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x;const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
   if(abs(ny)>.8)return
   const m=hypot(nx,nz)*(nx*dx+nz*dz>0?-1:1);best=t;wall.d=t;wall.nx=nx/m;wall.nz=nz/m;wall.kind=k
  })
  for(const c of cars(x,z)){if(c.own)continue;for(let t=.05;t<best;t+=.08){const X=x+dx*t,Z=z+dz*t,s=Math.sin(c.yaw),q=Math.cos(c.yaw),u=(X-c.x)*s-(Z-c.z)*q,v=(X-c.x)*q+(Z-c.z)*s;if(abs(u)<c.hl&&abs(v)<c.hw&&y<(c.y||0)+carHeight(c,u)){best=t;wall.d=t;const end=c.hl-abs(u)<c.hw-abs(v);wall.nx=end?s*Math.sign(u):q*Math.sign(v);wall.nz=end?-q*Math.sign(u):s*Math.sign(v);wall.kind=9;break}}}
  return wall.d<0?null:{d:wall.d,nx:wall.nx,nz:wall.nz,kind:wall.kind}
 }
 // The first surface on any line, for a shot: {d,n:[x,y,z]}. Goes along in pieces of six metres.
 function shot(x,y,z,dx,dy,dz,len){
  for(let from=0;from<len;from+=6){
   const to=min(len,from+6);let best=to+.01,n=null
   const ax=x+dx*from,az=z+dz*from,bx=x+dx*to,bz=z+dz*to
   each(min(ax,bx)-.05,min(az,bz)-.05,max(ax,bx)+.05,max(az,bz)+.05,(P,o)=>{
    const X=P[o],Y=P[o+1],Z=P[o+2],e1x=P[o+3]-X,e1y=P[o+4]-Y,e1z=P[o+5]-Z,e2x=P[o+6]-X,e2y=P[o+7]-Y,e2z=P[o+8]-Z
    const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(abs(det)<1e-8)return
    const tx=x-X,ty=y-Y,tz=z-Z,u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)return
    const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)/det;if(v<0||u+v>1)return
    const t=(e2x*qx+e2y*qy+e2z*qz)/det;if(t<.02||t>=best)return
    let a=e1y*e2z-e1z*e2y,b=e1z*e2x-e1x*e2z,c=e1x*e2y-e1y*e2x;const l=(hypot(a,b,c)||1)*(a*dx+b*dy+c*dz>0?-1:1);best=t;n=[a/l,b/l,c/l]
   })
   if(n)return {d:best,n}
  }
  return null
 }
 // Distance on the plan between a point and the part of a triangle between two heights.
 const qx=new Float64Array(8),qz=new Float64Array(8)
 function near(P,o,x,z,lo,hi,r){
  if(P[o+1]<lo&&P[o+4]<lo&&P[o+7]<lo||P[o+1]>hi&&P[o+4]>hi&&P[o+7]>hi)return false
  if(min(P[o],P[o+3],P[o+6])>x+r||max(P[o],P[o+3],P[o+6])<x-r||min(P[o+2],P[o+5],P[o+8])>z+r||max(P[o+2],P[o+5],P[o+8])<z-r)return false
  let n=0
  for(let a=0;a<3;a++){
   const i=o+a*3,j=o+(a+1)%3*3,y0=P[i+1],y1=P[j+1],X=P[i],Z=P[i+2],dx=P[j]-X,dz=P[j+2]-Z
   if(y0>=lo&&y0<=hi){qx[n]=X;qz[n++]=Z}
   if(y0!==y1){const p=(lo-y0)/(y1-y0),q=(hi-y0)/(y1-y0),f=min(p,q),g=max(p,q);if(f>0&&f<1){qx[n]=X+dx*f;qz[n++]=Z+dz*f}if(g>0&&g<1){qx[n]=X+dx*g;qz[n++]=Z+dz*g}}
  }
  if(!n)return false
  let inside=false
  for(let i=0,j=n-1;i<n;j=i++){
   const dx=qx[i]-qx[j],dz=qz[i]-qz[j],t=max(0,min(1,((x-qx[j])*dx+(z-qz[j])*dz)/(dx*dx+dz*dz||1))),u=x-qx[j]-dx*t,v=z-qz[j]-dz*t
   if(u*u+v*v<r*r)return true
   if(qz[i]>z!==qz[j]>z&&x<(qx[j]-qx[i])*(z-qz[i])/(qz[j]-qz[i])+qx[i])inside=!inside
  }
  return inside
 }
 function close(x,z,lo,hi,r,only=-1){let found=false;each(x-r,z-r,x+r,z+r,(P,o,k)=>{if(!found&&(only<0||k===only)&&near(P,o,x,z,lo,hi,r))found=true});return found}
 return {update,add,surface,levels,roof,ray,shot,close,fence:(x,z,y)=>close(x,z,y+.35,y+1.2,.24,FENCE),get ready(){return tiles.size>0},ask:(x,z)=>{for(const t of tiles.values())if(x>=t.x0+16&&x<t.x0+t.size-16&&z>=t.z0+16&&z<t.z0+t.size-16)return true;return false},tiles}
}

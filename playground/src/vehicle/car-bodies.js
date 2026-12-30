// Cars as rigid bodies in the plane: +x east, +z south, yaw clockwise from north, r = yaw rate.
// length and width are half extents. k2 is the yaw inertia over the mass. Mass 0 or Infinity stands
// for something that does not give way. No rendering in here.
const {sin,cos,abs,sign,hypot,exp,min,max,sqrt,atan2,PI}=Math
const clamp=(v,lo,hi)=>min(hi,max(lo,v))
export function body(o){
 return Object.assign({x:0,z:0,yaw:0,vx:0,vz:0,r:0,mass:1500,k2:2,length:2.3,width:.93,stuck:0,awake:true},o)
}
export const inertiaOf=(length,width)=>(length*length+width*width)*.36
export const momentum=(...list)=>list.reduce((s,b)=>[s[0]+b.mass*b.vx,s[1]+b.mass*b.vz,s[2]+b.mass*(b.k2*b.r+b.x*b.vz-b.z*b.vx)],[0,0,0])
export const energy=(...list)=>list.reduce((s,b)=>s+.5*b.mass*(b.vx*b.vx+b.vz*b.vz+b.k2*b.r*b.r),0)
// ---- two boxes ----
// Corners are written into a fixed array, nothing is made new in the hot loop.
const P=new Float64Array(8),Q=new Float64Array(8)
function corners(b,x,z,yaw,to){
 const s=sin(yaw),c=cos(yaw),L=b.length,W=b.width
 for(let i=0;i<4;i++){
  const f=i<2?L:-L,w=i===0||i===3?-W:W
  to[i*2]=x+s*f+c*w;to[i*2+1]=z-c*f+s*w
 }
}
const touch={hit:false,nx:0,nz:0,depth:0,x:0,z:0}
// Do two cars touch? The answer has the normal from a to b, the depth and the middle of the
// contact patch. The same object is used again by the next call.
export function meet(a,b,ax=a.x,az=a.z,ayaw=a.yaw){
 touch.hit=false
 const dx=b.x-ax,dz=b.z-az,reach=hypot(a.length,a.width)+hypot(b.length,b.width)
 if(dx*dx+dz*dz>reach*reach)return touch
 let best=Infinity,axis=0
 const sa=sin(ayaw),ca=cos(ayaw),sb=sin(b.yaw),cb=cos(b.yaw),f=abs(sa*sb+ca*cb),g=abs(sa*cb-ca*sb)
 for(let i=0;i<4;i++){
  // forward and right of a, then of b
  const nx=i===0?sa:i===1?ca:i===2?sb:cb,nz=i===0?-ca:i===1?sa:i===2?-cb:sb,d=dx*nx+dz*nz
  const own=i===0?a.length:i===1?a.width:i===2?b.length:b.width,L=i<2?b.length:a.length,W=i<2?b.width:a.width
  const deep=own+(i%2?L*g+W*f:L*f+W*g)-abs(d)
  if(deep<=0)return touch
  if(deep<best-1e-6){best=deep;axis=i;touch.nx=d<0?-nx:nx;touch.nz=d<0?-nz:nz}
 }
 // The corners of each car inside the other one, and the crossings of the reference sides.
 corners(a,ax,az,ayaw,P);corners(b,b.x,b.z,b.yaw,Q)
 const own=axis<2,ref=own?P:Q,inc=own?Q:P,rx=own?touch.nx:-touch.nx,rz=own?touch.nz:-touch.nz
 const ox=own?ax:b.x,oz=own?az:b.z,half=axis===0?a.length:axis===1?a.width:axis===2?b.length:b.width
 const side=axis===0?a.width:axis===1?a.length:axis===2?b.width:b.length,tx=-rz,tz=rx
 // The side of the other car that looks at the reference side, cut to its ends.
 let k=0,low=Infinity
 for(let i=0;i<4;i++){
  const j=(i+1)%4,ex=inc[j*2]-inc[i*2],ez=inc[j*2+1]-inc[i*2+1],l=hypot(ex,ez)
  // outward normal of the edge: corners run clockwise seen from above
  const v=(ez*rx-ex*rz)/l
  if(v<low){low=v;k=i}
 }
 const j=(k+1)%4
 let ux=inc[k*2]-ox,uz=inc[k*2+1]-oz,vx=inc[j*2]-ox,vz=inc[j*2+1]-oz
 for(const end of ENDS){
  const p=(ux*tx+uz*tz)*end-side,q=(vx*tx+vz*tz)*end-side
  if(p>0&&q>0)break
  if(p>0){const t=p/(p-q);ux+=(vx-ux)*t;uz+=(vz-uz)*t}
  else if(q>0){const t=q/(q-p);vx+=(ux-vx)*t;vz+=(uz-vz)*t}
 }
 const p=half-(ux*rx+uz*rz),q=half-(vx*rx+vz*rz),wp=max(0,p),wq=max(0,q),w=wp+wq
 if(w>1e-9){touch.x=ox+(ux*wp+vx*wq)/w;touch.z=oz+(uz*wp+vz*wq)/w}
 else{touch.x=ox+(ux+vx)/2;touch.z=oz+(uz+vz)/2}
 touch.depth=best;touch.hit=true
 return touch
}
const ENDS=[1,-1]
const share={impulse:0,closing:0,slip:0}
// One hit between two bodies at a point. n points from a to b. Both get the same impulse in
// opposite directions, so momentum stays what it was. e: how much of the closing speed comes
// back, mu: friction of metal on metal.
export function collide(a,b,nx,nz,x,z,e=.18,mu=.34){
 const ax=x-a.x,az=z-a.z,bx=x-b.x,bz=z-b.z
 const ia=a.mass&&a.mass<Infinity?1/a.mass:0,ib=b.mass&&b.mass<Infinity?1/b.mass:0
 const ux=a.vx-a.r*az-b.vx+b.r*bz,uz=a.vz+a.r*ax-b.vz-b.r*bx,vn=ux*nx+uz*nz
 share.impulse=share.closing=share.slip=0
 if(vn<=0||!(ia+ib))return share
 const tx=-nz,tz=nx,vt=ux*tx+uz*tz
 const an=ax*nz-az*nx,bn=bx*nz-bz*nx,at=ax*tz-az*tx,bt=bx*tz-bz*tx
 const kn=ia*(1+an*an/a.k2)+ib*(1+bn*bn/b.k2),kt=ia*(1+at*at/a.k2)+ib*(1+bt*bt/b.k2),kx=ia*an*at/a.k2+ib*bn*bt/b.k2
 const j=(1+e)*vn/kn
 // Friction never turns the slip around.
 const jt=clamp((vt-kx*j)/kt,-mu*j,mu*j)
 const jx=j*nx+jt*tx,jz=j*nz+jt*tz
 a.vx-=jx*ia;a.vz-=jz*ia;a.r-=(ax*jz-az*jx)*ia/a.k2
 b.vx+=jx*ib;b.vz+=jz*ib;b.r+=(bx*jz-bz*jx)*ib/b.k2
 share.impulse=j;share.closing=vn;share.slip=vt
 return share
}
// ---- something fixed ----
const wall={x:0,z:0,yaw:0,vx:0,vz:0,r:0,mass:Infinity,k2:1}
// Middle of the blocked directions around a pose: the way into the wall.
function facing(at,x,z,yaw,vx,vz){
 const way=atan2(vz,vx)
 let sum=0
 for(let side=1;side>-2;side-=2){
  let a=0,b=PI
  for(let i=0;i<8;i++){
   const m=(a+b)*.5,t=way+side*m
   if(at(x+.12*cos(t),z+.12*sin(t),yaw))a=m;else b=m
  }
  sum+=side*b
 }
 return way+sum*.5
}
// Moves a body by one step. Against a wall it stops where it touches, gives the wall the part of
// its speed that points into it and slides on with the rest. hit(contact,x,z,nx,nz,speed) hears of
// it and may answer {absorb}: the thing gave way and took that share of the energy.
export function slide(b,h,at,hit,e=.12,mu=.13){
 b.stuck=0
 let X=b.x+b.vx*h,Z=b.z+b.vz*h,yaw=b.yaw+b.r*h
 let found=at(X,Z,yaw)
 if(!found){b.x=X;b.z=Z;b.yaw=yaw;return}
 if(at(b.x,b.z,b.yaw)){
  // It stands inside something already: out is allowed, further in is not.
  if(!at(b.x,b.z,yaw)){b.yaw=yaw;return}
  const n=facing(at,b.x,b.z,b.yaw,b.vx||1e-6,b.vz),nx=cos(n),nz=sin(n),into=b.vx*nx+b.vz*nz
  if(into>0){b.vx-=into*nx;b.vz-=into*nz}
  b.r*=.8;b.x+=b.vx*h-nx*.012;b.z+=b.vz*h-nz*.012;b.yaw+=b.r*h
  b.stuck=1;return
 }
 // Only the turn is in the way: a corner touches while the car goes on.
 if(!at(X,Z,b.yaw)){
  let lo=0,hi=1
  for(let i=0;i<4;i++){const t=(lo+hi)*.5;if(at(X,Z,b.yaw+b.r*h*t))hi=t;else lo=t}
  b.x=X;b.z=Z;b.yaw+=b.r*h*lo;b.r*=lo*.6;return
 }
 b.stuck=1
 let lo=0,hi=1
 for(let i=0;i<7;i++){const t=(lo+hi)*.5;if(at(b.x+b.vx*h*t,b.z+b.vz*h*t,b.yaw))hi=t;else lo=t}
 b.x+=b.vx*h*lo;b.z+=b.vz*h*lo
 const rest=(1-lo)*h
 found=at(b.x+b.vx*h*(hi-lo),b.z+b.vz*h*(hi-lo),b.yaw)||found
 // Where on the car: the part that found the wall, on the outline of the body.
 const far=at.where?.(b.x+b.vx*h*(hi-lo),b.z+b.vz*h*(hi-lo),b.yaw)
 let px=(far||found).x,pz=(far||found).z
 if(found.whole||px===undefined){px=b.x;pz=b.z}
 const whole=found.whole,kind=(far||found).kind
 const n=facing(at,b.x,b.z,b.yaw,b.vx,b.vz),nx=cos(n),nz=sin(n),into=max(0,b.vx*nx+b.vz*nz)
 if(found.whole!==undefined)found.kind=kind
 const answer=hit?hit(found,px,pz,nx,nz,into):null
 if(answer?.absorb!==undefined&&answer.absorb<1){
  const keep=sqrt(max(0,1-answer.absorb));b.vx*=keep;b.vz*=keep
  const push=into*(1-keep)*((px-b.x)*nz-(pz-b.z)*nx)/b.k2;b.r-=clamp(push,-1.6,1.6)
  X=b.x+b.vx*rest;Z=b.z+b.vz*rest
  if(!at(X,Z,b.yaw)){b.x=X;b.z=Z;b.stuck=0;return}
  // It broke, but something behind it still stands.
 }
 wall.x=px;wall.z=pz
 if(kind==='lamp'||kind==='wall'||kind==='rail'||!kind){
  const speed=hypot(b.vx,b.vz),slow=into<1.7
  // Soft contact only takes the part into the wall. Nothing bounces at walking pace.
  if(whole||slow){b.vx-=into*nx*(1+(slow?0:e));b.vz-=into*nz*(1+(slow?0:e));if(!whole)b.r*=.9}
  else collide(b,wall,nx,nz,px,pz,e,mu)
  // What is left never points into the wall.
  const left=b.vx*nx+b.vz*nz;if(left>0){b.vx-=left*nx;b.vz-=left*nz}
  b.r=clamp(b.r,-3.4,3.4)
  if(speed<.05)b.r=0
 }
 const gap=min(.002,hypot(b.vx,b.vz)*h*.018)
 X=b.x+b.vx*rest-gap*nx;Z=b.z+b.vz*rest-gap*nz
 if(!at(X,Z,b.yaw)){b.x=X;b.z=Z}
 else if(!at(b.x+b.vx*rest,b.z,b.yaw)){b.x+=b.vx*rest}
 else if(!at(b.x,b.z+b.vz*rest,b.yaw)){b.z+=b.vz*rest}
}
// ---- over on its side ----
// o.over is the angle of the roll, o.overV its speed. A car stands on four wheels, on a side and
// on its roof; between them it falls to the nearer one. Returns true while it is off its wheels.
export function rollStep(o,h){
 if(!o.over&&!o.overV)return false
 const a=abs(o.over),s=o.over<0?-1:1,side=PI/2,edge=.94,top=PI-edge
 const f=a<edge?-(1-a/edge*.8):a<side?(a-edge)/(side-edge):a<top?-(a-side)/(top-side):a<PI?(a-top)/(PI-top):-1
 const was=a,v0=o.overV;o.overV+=s*f*8.4*h*(a>edge&&a<top?1.5:1);o.over+=o.overV*h
 const now=abs(o.over)
 // The body meets the road on its side and on its roof.
 for(const rest of [side,PI])if((was-rest)*(now-rest)<0||rest===PI&&now>PI){o.overV*=.42;if(abs(o.overV)<.9){o.over=sign(o.over)*rest;o.overV=0}}
 if(o.over*s<=0||now<.02&&abs(o.overV)<.3){o.over=0;o.overV=abs(v0)>.9?-v0*.18:0;if(abs(o.overV)<.25)o.overV=0}
 return abs(o.over)>.3
}
// How far the middle of the wheels rises above the road then.
export const rollLift=(over,W=.9,H=1.42)=>{const s=abs(sin(over||0)),c=cos(over||0);return W*s+(c<0?-c*H:0)}
// ---- a car nobody drives ----
// Its four tyres rub over the ground: little along the wheels, a lot across them.
export function coast(b,h,{along=.42,across=.78,grip=1}={}){
 const s=sin(b.yaw),c=cos(b.yaw),arm=b.length*.6
 let fx=0,fz=0,t=0
 for(let i=0;i<2;i++){
  const f=i?-arm:arm,dx=s*f,dz=-c*f,vx=b.vx-b.r*dz,vz=b.vz+b.r*dx
  const u=vx*s-vz*c,v=vx*c+vz*s,m=hypot(u,v)
  if(m<1e-4)continue
  const q=min(1,m/.35)*9.81*.5*grip,fu=-along*q*u/m,fv=-across*q*v/m
  const x=fu*s+fv*c,z=-fu*c+fv*s
  fx+=x;fz+=z;t+=dx*z-dz*x
 }
 b.vx+=fx*h;b.vz+=fz*h;b.r+=t/b.k2*h;b.r*=exp(-h*.5)
 if(hypot(b.vx,b.vz)<.06&&abs(b.r)<.05){b.vx=b.vz=b.r=0;b.awake=false}
}

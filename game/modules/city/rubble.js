// What falls out of a broken house: pieces of wall, floor, roof and glass as rigid bodies.
// Fixed pools, no allocation while they move, nothing to do once everything lies still.
//   const heap=rubble({ground,random})
//   heap.drop(list,{floor(x,z),near})   pieces of collapse.js
//   heap.step(dt)      true while something moves
//   heap.height(x,z)   how high the rubble lies there, for the car
//   heap.pools         {kind:{n,most,matrix,tint,shape}}, matrices for whoever draws them
// A body is a box for the ground only. It turns freely, bounces, slides, and lies down on
// one of its sides. Where it comes to rest the heap grows by its volume, so the next piece
// lies on top. That is not a stack of real contacts, but nothing hangs in the air.
import {mesher} from './engine/tile-cut.js'
import {frame,box,soft,seeded} from './rooms.js'
export const POOL={wall:170,slab:90,brick:900,stone:520,tile:420,beam:44,glass:260,plank:90,bar:70,leaf:190,shard:90}
const {min,max,abs,hypot,sqrt,PI}=Math,CELL=.45,TOUCH=.03,whole=Math.floor
const SKIN={wall:[[150,146,136],[128,122,110],[140,136,130]],slab:[[128,128,128],[112,112,112]],brick:[[128,128,128],[112,104,100],[140,132,126]],stone:[[128,124,116],[108,100,92],[140,136,130]],tile:[[128,128,128],[108,100,96]],beam:[[128,128,128]],glass:[[128,140,136]],plank:[[128,116,100]],bar:[[120,124,126]],leaf:[[104,128,84]],shard:[[120,122,120]]}

export function rubble({ground,random=Math.random}){
 const pools={}
 for(const [kind,most] of Object.entries(POOL)){
  pools[kind]={kind,most,n:0,next:0,dirty:false,matrix:new Float32Array(most*16),tint:new Uint8Array(most*4).fill(128),
   body:Array.from({length:most},()=>({kind,at:0,on:false,rest:true,wait:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,b:0,c:0,w:1,wx:0,wy:0,wz:0,sx:1,sy:1,sz:1,age:0,floor:null,hits:0,house:null}))}
  pools[kind].body.forEach((b,k)=>{b.at=k});for(let k=3;k<most*4;k+=4)pools[kind].tint[k]=225
 }
 const heap=new Map(),moving=[],key=(x,z)=>whole(x/CELL)*65536+whole(z/CELL)
 let clock=0
 const pile=(x,z)=>heap.get(key(x,z))||0
 const base=(b,x,z)=>max(ground(x,z)+.03,b.floor?b.floor(x,z):-1e9)
 function spawn(kind){
  const p=pools[kind];if(!p)return null
  // The oldest piece gives its place when the pool is full.
  const b=p.body[p.next];p.next=(p.next+1)%p.most;p.n=min(p.most,p.n+1)
  if(b.on&&!b.rest){const k=moving.indexOf(b);if(k>=0){moving[k]=moving[moving.length-1];moving.pop()}}
  b.on=true;b.rest=false;b.age=0;b.hits=0;moving.push(b);return b
 }
 function drop(list,{floor=null,house=null}={}){
  for(const q of list){
   const b=spawn(q.kind);if(!b)continue
   b.x=q.x;b.y=q.y;b.z=q.z;b.vx=q.vx||0;b.vy=q.vy||0;b.vz=q.vz||0;b.wait=q.wait||0;b.floor=floor;b.house=house
   b.sx=q.size[0];b.sy=q.size[1];b.sz=q.size[2]
   b.a=b.c=0;b.b=Math.sin((q.yaw||0)/2);b.w=Math.cos((q.yaw||0)/2)
   if(!q.flat&&q.kind!=='wall')turn(b,random()*3,random()*3,random()*3,1)
   const s=q.spin||0;b.wx=(random()-.5)*2*s;b.wy=(random()-.5)*s;b.wz=(random()-.5)*2*s
   const t=SKIN[q.kind],c=q.tint||t[whole(random()*t.length)],T=pools[q.kind].tint;for(let k=0;k<3;k++)T[b.at*4+k]=c[k]
   write(b)
  }
 }
 function turn(b,x,y,z,dt){
  const l=hypot(x,y,z);if(l<1e-6)return
  const h=l*dt/2,s=Math.sin(h)/l,qx=x*s,qy=y*s,qz=z*s,qw=Math.cos(h),{a,b:e,c,w}=b
  b.a=qw*a+qx*w+qy*c-qz*e;b.b=qw*e-qx*c+qy*w+qz*a;b.c=qw*c+qx*e-qy*a+qz*w;b.w=qw*w-qx*a-qy*e-qz*c
  const n=1/sqrt(b.a*b.a+b.b*b.b+b.c*b.c+b.w*b.w);b.a*=n;b.b*=n;b.c*=n;b.w*=n
 }
 // Height of the centre above the lowest corner, from the second row of the rotation.
 const up=[0,0,0]
 const reach=b=>{const {a,b:e,c,w}=b;up[0]=2*(a*e+c*w);up[1]=1-2*(a*a+c*c);up[2]=2*(e*c-a*w);return (abs(up[0])*b.sx+abs(up[1])*b.sy+abs(up[2])*b.sz)/2}
 function write(b){
  const p=pools[b.kind],M=p.matrix,o=b.at*16,{a,b:e,c,w}=b
  M[o]=(1-2*(e*e+c*c))*b.sx;M[o+1]=2*(a*e+c*w)*b.sx;M[o+2]=2*(a*c-e*w)*b.sx;M[o+3]=0
  M[o+4]=2*(a*e-c*w)*b.sy;M[o+5]=(1-2*(a*a+c*c))*b.sy;M[o+6]=2*(e*c+a*w)*b.sy;M[o+7]=0
  M[o+8]=2*(a*c+e*w)*b.sz;M[o+9]=2*(e*c-a*w)*b.sz;M[o+10]=(1-2*(a*a+e*e))*b.sz;M[o+11]=0
  M[o+12]=b.x;M[o+13]=b.y;M[o+14]=b.z;M[o+15]=1;p.dirty=true
 }
 // Lies down: the axis that points up most gets upright.
 function level(b,k){
  // A beam or a slab does not stay on its end: the longer a side, the less it may point up.
  reach(b);const p=abs(up[0])/b.sx**3,q=abs(up[1])/b.sy**3,r=abs(up[2])/b.sz**3,i=p>q&&p>r?0:r>q?2:1,s=up[i]<0?-1:1
  // The chosen side in the world, turned towards the sky.
  const {a,b:e,c,w}=b,v=i===0?[1-2*(e*e+c*c),2*(a*e+c*w),2*(a*c-e*w)]:i===1?[2*(a*e-c*w),1-2*(a*a+c*c),2*(e*c+a*w)]:[2*(a*c+e*w),2*(e*c-a*w),1-2*(a*a+e*e)]
  const x=v[0]*s,y=v[1]*s,z=v[2]*s,g=Math.acos(max(-1,min(1,y)));if(g<.015)return 0
  const l=hypot(z,x)||1;turn(b,-z/l*g*k,0,x/l*g*k,1);return g*(1-k)
 }
 function settle(b){
  b.rest=true;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0
  const h=reach(b),volume=b.sx*b.sy*b.sz,wide=max(b.sx,b.sz,.2),n=wide>CELL?1:0,add=n?volume/(9*CELL*CELL)*1.25:volume/(CELL*CELL)*1.1,i=whole(b.x/CELL),j=whole(b.z/CELL)
  for(let p=-n;p<=n;p++)for(let q=-n;q<=n;q++){const k=(i+p)*65536+j+q;heap.set(k,min(1.3,(heap.get(k)||0)+min(add,h*2)))}
 }
 function step(dt){
  if(!moving.length)return false
  dt=min(dt,.05);clock+=dt
  for(let k=moving.length;k--;){
   const b=moving[k]
   if(b.wait>0){b.wait-=dt;continue}
   b.age+=dt;b.vy-=9.81*dt
   const drag=b.kind==='leaf'?3.2:b.kind==='glass'||b.kind==='tile'?.25:.04;if(b.kind==='leaf')b.vy*=1-min(.9,3*dt);b.vx*=1-drag*dt;b.vz*=1-drag*dt
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;turn(b,b.wx,b.wy,b.wz,dt)
   const h=reach(b),floor=base(b,b.x,b.z)+pile(b.x,b.z)*.82,low=b.y-h-floor
   if(low<0){
    b.y-=low;const hit=-b.vy
    if(hit>4.6&&b.kind==='wall'&&b.sx>.55&&b.hits===0)crack(b,hit)
    b.hits++
    if(b.vy<0)b.vy=hit>.8?hit*(b.kind==='glass'?.05:.2):0
    const rub=hit>.8?.62:1-min(1,5*dt);b.vx*=rub;b.vz*=rub
    b.wx=b.wx*.55+(random()-.5)*hit*.5;b.wz=b.wz*.55+(random()-.5)*hit*.5;b.wy*=.6
    const lean=level(b,min(1,dt*(6+b.hits)))
    if(b.vy===0){b.wx*=.4;b.wz*=.4}
    if(hit<.9&&hypot(b.vx,b.vz)<.25&&(lean<TOUCH||b.age>7)||b.age>9){level(b,1);b.y=base(b,b.x,b.z)+pile(b.x,b.z)*.82+reach(b);settle(b);moving[k]=moving[moving.length-1];moving.pop()}
   }
   write(b)
  }
  return true
 }
 // A big piece of wall breaks into two and some bricks.
 function crack(b,hit){
  const {sx,sy,sz,x,y,z,vx,vz}=b,s=.52+random()*.12
  b.sx=sx*s;b.sy=sy*(.75+random()*.25)
  const list=[{kind:'wall',x:x+(random()-.5)*sx,y:y+.1,z:z+(random()-.5)*sx,size:[sx*(1-s),sy*.7,sz],vx:vx+(random()-.5)*2,vy:hit*.12,vz:vz+(random()-.5)*2,spin:4,yaw:random()*6}]
  for(let k=0;k<3;k++)list.push({kind:'brick',x:x+(random()-.5)*sx,y:y+.15,z:z+(random()-.5)*sx,size:[.25,.13,.12],vx:vx+(random()-.5)*3,vy:random()*hit*.3,vz:vz+(random()-.5)*3,spin:7})
  const {floor,house}=b;drop(list,{floor,house})
 }
 // The pieces of one house go, or everything.
 function clear(house){
  for(const p of Object.values(pools)){
   for(const b of p.body)if(b.on&&(house===undefined||b.house===house)){b.on=false;b.rest=true;b.wait=0;p.matrix.fill(0,b.at*16,b.at*16+16);p.matrix[b.at*16+13]=-5000;p.matrix[b.at*16+15]=1;p.dirty=true}
   if(house===undefined){p.n=p.next=0;p.dirty=true}
  }
  for(let k=moving.length;k--;)if(!moving[k].on){moving[k]=moving[moving.length-1];moving.pop()}
  heap.clear()
  if(house!==undefined)for(const p of Object.values(pools))for(const b of p.body)if(b.on&&b.rest)settle(b)
 }

 // A car pushes what is loose aside.
 function push(x,z,vx,vz,r=1.5){
  const v=hypot(vx,vz);if(v<1.5)return
  for(const kind of ['brick','stone','tile','glass','wall','slab','beam','plank','bar','shard']){const p=pools[kind];for(let k=0;k<p.n;k++){const b=p.body[k];if(!b.on||!b.rest||b.wait>0)continue;const dx=b.x-x,dz=b.z-z,d=dx*dx+dz*dz;if(d>r*r||abs(b.y-ground(b.x,b.z))>1.4)continue
   const f=kind==='wall'||kind==='slab'?.35:.75,l=sqrt(d)||1;b.rest=false;b.age=4;b.hits=2;b.vx=vx*f*.6+dx/l*v*.25*f;b.vz=vz*f*.6+dz/l*v*.25*f;b.vy=.4+random()*v*.12*f;b.wx=(random()-.5)*v;b.wz=(random()-.5)*v;moving.push(b)
   const q=key(b.x,b.z),h=heap.get(q);if(h)heap.set(q,h*.8)}}
 }
 return {drop,step,clear,push,height:pile,pools,get moving(){return moving.length}}
}

// The pieces themselves, one cube of a metre each, broken at the edges. uv in metres, so a
// scan stays on its piece while it tumbles.
export function shapes(){
 const r=seeded('pieces'),F=frame({x:0,y:0,z:0,nx:0,nz:1}),out={}
 // A plate with a ragged outline: plaster on the two faces, brick or concrete between.
 const plate=(n,front,side,uv=1,jag=.24)=>{
  const m=mesher(),ring=[]
  for(let k=0;k<n;k++){const a=(k+.2+r()*.6)/n*2*PI,q=1/max(abs(Math.cos(a)),abs(Math.sin(a)))*.5*(1-r()*jag);ring.push([Math.cos(a)*q,Math.sin(a)*q])}
  // Three layers: the middle one stands out here and there, as broken brick does.
  const layer=[[-.5,1],[-.17,1.05],[.2,.94],[.5,1]].map(([z,s])=>ring.map(([x,y])=>{const k=s*(1+(r()-.5)*.09*(abs(z)<.5?1:0));return [x*k,y*k,z]}))
  const t=p=>[p[0]*uv,p[1]*uv]
  for(let k=1;k<n-1;k++){
   const A=layer[3],B=layer[0];m.face(A[0],A[k],A[k+1],front,ONE,225,null,[t(A[0]),t(A[k]),t(A[k+1])]);m.face(B[0],B[k+1],B[k],front,ONE,225,null,[t(B[0]),t(B[k+1]),t(B[k])])
  }
  for(let j=0;j<3;j++)for(let k=0;k<n;k++){
   const e=(k+1)%n,a=layer[j][k],b=layer[j][e],c=layer[j+1][e],d=layer[j+1][k],u=k*.35,w=hypot(b[0]-a[0],b[1]-a[1]),q=[[u,a[2]*.3],[u+w,a[2]*.3],[u+w,d[2]*.3],[u,d[2]*.3]]
   m.face(a,b,c,side,ONE,215,null,[q[0],q[1],q[2]]);m.face(a,c,d,side,ONE,215,null,[q[0],q[2],q[3]])
  }
  return m
 }
 const swap=m=>{for(const t of m.tri){t.p=t.p.map(p=>[p[0],p[2],-p[1]]);t.n=[t.n[0],t.n[2],-t.n[1]]}return m}
 out.wall=plate(11,'render_cream','block_clay')
 out.slab=swap(plate(10,'concrete_floor','concrete_pitted',1,.3))
 {const m=mesher();soft(m,F,-.5,.5,-.5,.5,-.5,.5,.07,'brick_new',ONE,220);out.brick=m}
 {const m=mesher(),n=9,h=5,P=[];for(let j=0;j<=h;j++)for(let k=0;k<n;k++){const a=k/n*2*PI,b=j/h*PI-PI/2,q=j%h?.5*(.74+r()*.34):.44;P.push([Math.cos(a)*Math.cos(b)*q,Math.sin(b)*q,Math.sin(a)*Math.cos(b)*q])}
  for(let j=0;j<h;j++)for(let k=0;k<n;k++){const a=P[j*n+k],b=P[j*n+(k+1)%n],c=P[(j+1)*n+(k+1)%n],d=P[(j+1)*n+k];if(j)m.face(a,c,b,'concrete_pitted',ONE,215);if(j<h-1)m.face(a,d,c,'concrete_pitted',ONE,215)}
  out.stone=m}
 {// a curved clay tile with a chipped corner
  const m=mesher(),n=6;for(const [s,o] of [[1,0],[-1,-1]])for(let k=0;k<n;k++){const y=u=>Math.sin(u*PI)*2.2+o,a=k/n,b=(k+1)/n,l=q=>.5-(q>.7?(q-.7)*.5:0),A=[a-.5,y(a),l(a)],B=[b-.5,y(b),l(b)],C=[b-.5,y(b),-.5],D=[a-.5,y(a),-.5];s>0?m.quad(A,B,C,D,'render_terracotta',ONE,220):m.quad(D,C,B,A,'render_terracotta',[112,104,100],200)}
  out.tile=m}
 {const m=mesher();box(m,F,-.5,.5,-.5,.5,-.5,.5,'wood_planks_dark',ONE,220);out.beam=m}
 for(const [kind,row] of [['plank','wood_planks_grey'],['bar','metal_galvanised'],['leaf','leaves'],['shard','plastic_grey']]){const m=mesher();box(m,F,-.5,.5,-.5,.5,-.5,.5,row,ONE,220);out[kind]=m}
 {const m=mesher(),p=[[-.5,-.4],[.3,-.5],[.5,.1],[-.1,.5]].map(([x,z])=>[x,0,z]);for(const h of [.5,-.5])for(let k=2;k<4;k++){const q=[p[0],p[k-1],p[k]].map(v=>[v[0],h,v[2]]);h<0?m.face(...q,'metal_chrome',[84,104,100],230):m.face(q[0],q[2],q[1],'metal_chrome',[84,104,100],230)};out.glass=m}
 return out
}
const ONE=[128,128,128]


// The still world around the visitor for jolt-world.js: squares of 32 m with the height of the
// ground every metre and the outlines of what blocked() of app.js stops at, as thin upright boxes.
// The squares come one after the other, a few rows of heights in a frame, and go again behind him.
//   const g=joltGround({floor,walls,open,ruins,send:jolt.tell})
//   g.tick(x,z)          once a frame     g.ensure(x,z,r)   there now, before something falls there
//   g.refresh(x,z,r,all) after a hole was broken; all: the heights too, a house has fallen in
import {within} from './collapse.js'
export const SIZE=32,N=32
const {floor:whole,min,max,abs,hypot,atan2,ceil}=Math,STEP=SIZE/(N-1),AROUND=1,ROWS_A_FRAME=5
const key=(i,j)=>i+','+j
export function joltGround({floor,walls,open=()=>false,ruins=()=>[],send}){
 const have=new Map();let job=null,i0=NaN,j0=NaN
 const sizes=new WeakMap()
 // Area, and the box around an outline.
 function sizeOf(p){
  let q=sizes.get(p);if(q)return q
  let a=0,x0=1e9,z0=1e9,x1=-1e9,z1=-1e9
  for(let i=0,j=p.length-1;i<p.length;j=i++){a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];x0=min(x0,p[i][0]);x1=max(x1,p[i][0]);z0=min(z0,p[i][1]);z1=max(z1,p[i][1])}
  sizes.set(p,q={area:abs(a)/2,x0,z0,x1,z1});return q
 }
 // In a broken house the pieces lie on its floor, not on the earth below.
 const inside=[]
 function height(x,z){
  let y=floor(x,z)
  for(const r of inside)if(r.floor>y&&within(r.poly,x,z))y=r.floor
  return Number.isFinite(y)?y:0
 }
 const plan=(i,j,heights=null)=>({i,j,x:i*SIZE,z:j*SIZE,heights:heights||new Float32Array(N*N),row:heights?N:0})
 function rows(q,n){
  inside.length=0;for(const r of ruins()||[])if(r.region&&Number.isFinite(r.floor)&&r.poly){const s=sizeOf(r.poly);if(s.x1>q.x&&s.x0<q.x+SIZE&&s.z1>q.z&&s.z0<q.z+SIZE)inside.push(r)}
  for(const end=min(N,q.row+n);q.row<end;q.row++)for(let k=0;k<N;k++)q.heights[q.row*N+k]=height(q.x+k*STEP,q.z+q.row*STEP)
 }
 function boxes(q){
  const seen=new Set(),out=[]
  // The lists of the town are squares of 40 m, so the four corners and the middle see all of them.
  for(const a of [.01,SIZE/2,SIZE-.01])for(const b of [.01,SIZE/2,SIZE-.01])for(const p of walls(q.x+a,q.z+b)||[]){
   if(seen.has(p)||p.length<3)continue
   seen.add(p);const s=sizeOf(p);if(s.x0>q.x+SIZE||s.x1<q.x||s.z0>q.z+SIZE||s.z1<q.z)continue
   const small=!!p.prop||s.area<1.6,high=p.prop?1.1:small?2.6:s.area<16?2.6:7
   if(small){
    // A post or a bin is one box. Broken off it is no obstacle any more.
    const x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2;if(x<q.x||x>=q.x+SIZE||z<q.z||z>=q.z+SIZE||open(p,x,z))continue
    const [a,b]=[p[0],p[1]],[c]=[p[2]],l=hypot(b[0]-a[0],b[1]-a[1]),w=hypot(c[0]-b[0],c[1]-b[1]),four=p.length===4
    const y=floor(x,z);out.push(x,y+high/2,z,four?l/2:(s.x1-s.x0)*.42,high/2,four?w/2:(s.z1-s.z0)*.42,four?atan2(-(b[1]-a[1]),b[0]-a[0]):0);continue
   }
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [ax,az]=p[j],[bx,bz]=p[i],dx=bx-ax,dz=bz-az,l=hypot(dx,dz);if(l<.05)continue
    // In parts of a metre and a half: every part belongs to the square of its middle, holes stay open.
    const n=max(1,ceil(l/1.5)),turn=atan2(-dz,dx);let from=-1
    for(let k=0;k<=n;k++){
     const t=(k+.5)/n,x=ax+dx*t,z=az+dz*t,on=k<n&&x>=q.x&&x<q.x+SIZE&&z>=q.z&&z<q.z+SIZE&&!open(p,x,z)
     if(on&&from<0)from=k
     // Never more than nine metres in one, so that a wall follows a slope.
     if(from>=0&&(!on||k-from>=6)){
      const f=(from+k)/2/n,x=ax+dx*f,z=az+dz*f,y=floor(x,z),half=(k-from)/n*l/2
      out.push(x,y+high/2-.4,z,half+.05,high/2+.4,.12,turn);from=on?k:-1
     }
    }
   }
   if(out.length>7*700)break
  }
  return out
 }
 function finish(q){have.set(key(q.i,q.j),q);send('area',key(q.i,q.j),{x:q.x,z:q.z,size:SIZE,n:N,heights:q.heights,boxes:boxes(q)})}
 function drop(k){if(have.delete(k))send('drop',k)}
 function ensure(x,z,r=6){
  for(let i=whole((x-r)/SIZE);i<=whole((x+r)/SIZE);i++)for(let j=whole((z-r)/SIZE);j<=whole((z+r)/SIZE);j++){
   if(have.has(key(i,j)))continue
   const q=job&&job.i===i&&job.j===j?job:plan(i,j);if(q===job)job=null
   rows(q,N);finish(q)
  }
 }
 function tick(x,z){
  if(!Number.isFinite(x+z))return
  const i=whole(x/SIZE),j=whole(z/SIZE)
  if(i!==i0||j!==j0){
   i0=i;j0=j
   // One square of patience: whoever walks along a border does not load for ever.
   for(const [k,q] of have)if(abs(q.i-i)>AROUND+1||abs(q.j-j)>AROUND+1)drop(k)
   if(job&&(abs(job.i-i)>AROUND||abs(job.j-j)>AROUND))job=null
  }
  if(!job){
   let near=1e9,a=0,b=0
   for(let u=-AROUND;u<=AROUND;u++)for(let v=-AROUND;v<=AROUND;v++){if(have.has(key(i+u,j+v)))continue;const d=hypot((i+u+.5)*SIZE-x,(j+v+.5)*SIZE-z);if(d<near){near=d;a=i+u;b=j+v}}
   if(near<1e9)job=plan(a,b)
  }
  if(job){rows(job,ROWS_A_FRAME);if(job.row>=N){const q=job;job=null;finish(q)}}
 }
 function refresh(x,z,r=6,all=false){
  for(const q of [...have.values()])if(x+r>q.x&&x-r<q.x+SIZE&&z+r>q.z&&z-r<q.z+SIZE){if(all){q.row=0;rows(q,N)}finish(q)}
 }
 return {tick,ensure,refresh,
  // The world has moved its origin and forgot these.
  lost(keys){for(const k of keys)have.delete(k)},
  again(){for(const k of [...have.keys()])drop(k);job=null},
  has:(x,z)=>have.has(key(whole(x/SIZE),whole(z/SIZE))),get size(){return have.size}}
}

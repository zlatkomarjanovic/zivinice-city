// Cuts convex pieces out of the triangles of a town tile and makes geometry in the format
// of a tile. Pure arithmetic, so Node can test it: city.js reads the part of a tile that a
// crash touches back from the graphics card, asks carve() what is left of it, blanks the
// broken triangles in the index buffer and draws the remains from a small patch. Nothing in
// a shader changes, so the picture, every shadow map and the light all see the same hole.
//
//   volume  {x,y,z,nx,nz,planes,box}   planes [a,b,d,u] in the frame of the wall:
//           a*across + b*up + d*inward <= u is inside. (nx,nz) points into the house.
//   frame   across = dx*nz-dz*nx, up = dy, inward = dx*nx+dz*nz
import {octEncode,octDecode} from './format.js'
export const STRIDE=24

// A box in the frame of the wall as a volume. The outline in the world comes with it.
export function block(c,x0,x1,y0,y1,z0,z1){
 const box=[1e9,c.y+y0,1e9,-1e9,c.y+y1,-1e9]
 for(const a of [x0,x1])for(const d of [z0,z1]){
  const X=c.x+a*c.nz+d*c.nx,Z=c.z-a*c.nx+d*c.nz
  box[0]=Math.min(box[0],X);box[3]=Math.max(box[3],X);box[2]=Math.min(box[2],Z);box[5]=Math.max(box[5],Z)
 }
 return {x:c.x,y:c.y,z:c.z,nx:c.nx,nz:c.nz,box,planes:[[1,0,0,x1],[-1,0,0,-x0],[0,1,0,y1],[0,-1,0,-y0],[0,0,1,z1],[0,0,-1,-z0]]}
}
export const inside=(v,x,y,z,by=0)=>{
 const dx=x-v.x,dz=z-v.z,a=dx*v.nz-dz*v.nx,b=y-v.y,d=dx*v.nx+dz*v.nz
 for(const p of v.planes)if(a*p[0]+b*p[1]+d*p[2]>p[3]+by)return false
 return true
}
export const around=list=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const v of list)for(let k=0;k<3;k++){b[k]=Math.min(b[k],v.box[k]);b[k+3]=Math.max(b[k+3],v.box[k+3])}return b}
export const meet=(a,b,by=0)=>a[0]<=b[3]+by&&a[3]>=b[0]-by&&a[1]<=b[4]+by&&a[4]>=b[1]-by&&a[2]<=b[5]+by&&a[5]>=b[2]-by

// A growing list of vertices in the format of a tile, three per triangle.
export function pack(base,step,stepY=step,room=256){
 let bytes=new ArrayBuffer(room*STRIDE),u16=new Uint16Array(bytes),i16=new Int16Array(bytes),f32=new Float32Array(bytes),u8=new Uint8Array(bytes),n=0
 const grow=()=>{const old=u8;bytes=new ArrayBuffer(bytes.byteLength*2);u16=new Uint16Array(bytes);i16=new Int16Array(bytes);f32=new Float32Array(bytes);u8=new Uint8Array(bytes);u8.set(old)}
 const q=(v,b,s)=>{const k=Math.round((v-b)/s);return k<0?0:k>65535?65535:k}
 return {
  get n(){return n},get bytes(){return u8.subarray(0,n*STRIDE)},
  // position in the world, material, octahedral normal, uv, four colour bytes
  put(x,y,z,mid,a,b,u,v,r,g,c,o){
   if((n+1)*STRIDE>bytes.byteLength)grow()
   const i=n*12,j=n*6,k=n*24
   u16[i]=q(x,base[0],step);u16[i+1]=q(y,base[1],stepY);u16[i+2]=q(z,base[2],step);u16[i+3]=mid
   i16[i+4]=a;i16[i+5]=b;f32[j+3]=u;f32[j+4]=v;u8[k+20]=r;u8[k+21]=g;u8[k+22]=c;u8[k+23]=o;n++
  }
 }
}
// Vertices without repetition would only save memory; the index is needed because the town
// draws everything indexed.
export const counting=n=>{const l=n>65535?new Uint32Array(n):new Uint16Array(n);for(let k=0;k<n;k++)l[k]=k;return l}

// piece: rows of 11 numbers, position 0..2, normal 3..4, uv 5..6, colour 7..10
function split(piece,planes,v,outer){
 let rest=piece
 for(const [a,b,d,u] of planes){
  const A=a*v.nz+d*v.nx,C=d*v.nz-a*v.nx,w=u+A*v.x+b*v.y+C*v.z,keep=[],drop=[]
  for(let k=0;k<rest.length;k++){
   const p=rest[k],q=rest[(k+1)%rest.length],f=A*p[0]+b*p[1]+C*p[2]-w,t=A*q[0]+b*q[1]+C*q[2]-w
   ;(f<=0?keep:drop).push(p)
   if((f>0)!==(t>0)){const s=f/(f-t),m=p.map((c,i)=>c+(q[i]-c)*s);keep.push(m);drop.push(m)}
  }
  if(drop.length>2)outer.push(drop)
  rest=keep;if(rest.length<3)return null
 }
 return rest
}
const areaOf=(p,a,b,c)=>{const ux=p[b][0]-p[a][0],uy=p[b][1]-p[a][1],uz=p[b][2]-p[a][2],vx=p[c][0]-p[a][0],vy=p[c][1]-p[a][1],vz=p[c][2]-p[a][2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2}

// src   {vertex:Uint8Array of the used vertices, first: number of the first of them,
//       index: the indices of one range, base,step,stepY, cls, two}
// vols  volumes to take away
//       a volume with out, a pack(), collects there what it takes
// left  pack() for what stays of the cut triangles
// lines list of {box,test(x,y,z),wall,roof}: the shell of a house has no inner face. Every
//       triangle there gets one, or the sky would be seen through a roof from below.
// Returns the numbers of the triangles that must not be drawn any more.
export function carve(src,vols,left,lines=[]){
 const {index,first,base,step,cls=0,two=0,flat=false}=src,stepY=src.stepY||step,raw=src.vertex
 const buf=raw.byteOffset%4?raw.slice():raw,o=buf.byteOffset,n=buf.byteLength/STRIDE|0
 const u16=new Uint16Array(buf.buffer,o,n*12),i16=new Int16Array(buf.buffer,o,n*12),f32=new Float32Array(buf.buffer,o,n*6),u8=new Uint8Array(buf.buffer,o,n*24)
 const dead=[],wide=around([...vols,...lines])
 const low=new Float64Array(3),high=new Float64Array(3),step3=[step,stepY,step]
 const row=i=>[base[0]+u16[i*12]*step,base[1]+u16[i*12+1]*stepY,base[2]+u16[i*12+2]*step,i16[i*12+4],i16[i*12+5],f32[i*6+3],f32[i*6+4],u8[i*24+20],u8[i*24+21],u8[i*24+22],u8[i*24+23]]
 const write=(out,p,mid)=>{
  for(let k=2;k<p.length;k++)if(areaOf(p,0,k-1,k)>1e-6)for(const q of [p[0],p[k-1],p[k]])out.put(q[0],q[1],q[2],mid,q[3],q[4],q[5],q[6],q[7],q[8],q[9],q[10])
 }
 const lining=(p,line)=>{
  const [a,b,c]=octDecode(p[0][3],p[0][4]),mid=Math.abs(b)>.25?line.roof:line.wall,[e,f]=octEncode(-a,-b,-c)
  for(let k=2;k<p.length;k++)for(const q of [p[0],p[k],p[k-1]])left.put(q[0],q[1],q[2],mid,e,f,0,0,128,128,128,70)
 }
 for(let t=0;t<index.length;t+=3){
  const a=index[t]-first,b=index[t+1]-first,c=index[t+2]-first;if(a===b)continue
  let near=true
  for(let k=0;k<3;k++){
   const s=step3[k],p=u16[a*12+k],q=u16[b*12+k],r=u16[c*12+k]
   low[k]=base[k]+Math.min(p,q,r)*s;high[k]=base[k]+Math.max(p,q,r)*s
   if(low[k]>wide[k+3]||high[k]<wide[k]){near=false;break}
  }
  if(!near)continue
  if(flat){
   // flat: level triangles near the foot of the hole are ground and stay whole.
   const p=row(a),q=row(b),r=row(c),n=normal(p,q,r);if(Math.abs(n[1])>.6&&low[1]<vols[0].y+.9)continue
  }
  let pieces=null
  for(const v of vols){
   const B=v.box;if(low[0]>B[3]||high[0]<B[0]||low[1]>B[4]||high[1]<B[1]||low[2]>B[5]||high[2]<B[2])continue
   const next=[],from=pieces||[[row(a),row(b),row(c)]];let changed=false
   for(const p of from){
    const outer=[],gone=split(p,v.planes,v,outer)
    if(!gone){next.push(p);continue}
    let area=0;for(let k=2;k<gone.length;k++)area+=areaOf(gone,0,k-1,k)
    if(area<1e-7){next.push(p);continue}
    changed=true;if(v.out)write(v.out,gone,u16[a*12+3]);next.push(...outer)
   }
   if(changed)pieces=next
  }
  if(pieces){dead.push(t/3);for(const p of pieces)write(left,p,u16[a*12+3])}
  if(cls===0&&!two)for(const line of lines){
   const x=(low[0]+high[0])/2,y=(low[1]+high[1])/2,z=(low[2]+high[2])/2,B=line.box
   if(x>B[0]&&x<B[3]&&y>B[1]&&y<B[4]&&z>B[2]&&z<B[5]&&line.test(x,y,z))for(const p of pieces||[[row(a),row(b),row(c)]])lining(p,line)
  }
 }
 return dead
}

// Collects made geometry in metres of the world. mid is the name of a material row.
export function mesher(){
 const tri=[]
 const m={tri,get count(){return tri.length}}
 // Corners counterclockwise from outside, uv in metres or none (then the scan is projected).
 m.quad=(a,b,c,d,mid,tint=ONE,open=200,uv=null)=>{
  const n=normal(a,b,c);tri.push({p:[a,b,c],n,mid,tint,open,uv:uv&&[uv[0],uv[1],uv[2]]},{p:[a,c,d],n,mid,tint,open,uv:uv&&[uv[0],uv[2],uv[3]]})
 }
 m.face=(a,b,c,mid,tint=ONE,open=200,n=null,uv=null)=>tri.push({p:[a,b,c],n:n||normal(a,b,c),mid,tint,open,uv})
 m.join=o=>{for(const t of o.tri)tri.push(t);return m}
 return m
}
const ONE=[128,128,128]
export function normal(a,b,c){
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1
 return [x/l,y/l,z/l]
}
// Writes made geometry into the format of a tile. row(name) is the material table.
export function lay(mesh,out,row){
 for(const t of mesh.tri){
  const mid=row(t.mid)??0,flat=t.n.length===3&&!Array.isArray(t.n[0])?octEncode(...t.n):null
  for(let k=0;k<3;k++){const [a,b]=flat||octEncode(...t.n[k]),p=t.p[k],u=t.uv?.[k];out.put(p[0],p[1],p[2],mid,a,b,u?u[0]:0,u?u[1]:0,t.tint[0],t.tint[1],t.tint[2],t.open)}
 }
 return out
}

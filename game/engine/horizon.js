// What stands behind houses is not drawn.
//   const horizon=createHorizon(bytes,{hash})    bytes of solid.gz, see cook/solid.mjs
//   horizon.look(camera)        before culling, a perspective camera with fresh matrices
//   horizon.turn(x,y,z)         the same for all directions around a place
//   horizon.hidden(boxes,at)    true when no ray can reach the box (6 floats)
// The town is a map of squares of 2 m that know how high the inside of a building
// fills them. From the eye rays walk outwards over that map, 1024 for a full turn and
// only those inside the picture, and remember the steepest line of sight that is blocked, once for each of twelve distances. A box is
// hidden when its top lies below that line in its whole width, measured at the
// last distance that is still in front of it. The inside of a building ends at least
// a voxel behind its walls, so a gap between two houses is wider on the map than
// in the town, and wider than the distance between two rays.
// Nothing is read back from the graphics card: the answer belongs to this frame, also
// after a jump or a turn. It holds for the picture only, shadows need all casters.
const TILE=128,CELL=2,SIDE=64,RAYS=1024,SPAN=384,HALF=SPAN/2,NONE=-1e9
const RINGS=[12,18,26,36,50,68,92,122,160,205,255,320],LAST=RINGS.length-1

export {inflate as openSolid} from './gzip.js'
// shown(i,j) tells whether the near town of a tile is really on screen. A house that
// has not arrived yet hides nothing.
export function createHorizon(raw,{hash=null,shown=()=>true}={}){
 const size=new DataView(raw).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,size)))
 if(hash&&head.hash!==hash)return null
 const tiles=new Map();head.tiles.forEach(([i,j,base],k)=>tiles.set(i*4096+j,{base,row:new Uint8Array(raw,4+size+k*SIDE*SIDE,SIDE*SIDE)}))
 // Heights around the eye, copied together when it has moved by a quarter tile.
 const map=new Float32Array(SPAN*SPAN),line=new Float32Array(RINGS.length*RAYS).fill(NONE),cos=new Float32Array(RAYS),sin=new Float32Array(RAYS)
 for(let k=0;k<RAYS;k++){const a=(k+.5)/RAYS*2*Math.PI;cos[k]=Math.cos(a);sin[k]=Math.sin(a)}
 // Steps along a ray: one square near by, a little more far away.
 const steps=[],ends=[];{let s=2.5,r=0;while(r<RINGS.length){if(s>=RINGS[r]){ends.push(steps.length);r++;continue}steps.push(s);s+=Math.max(1.6,s*.02)}}
 const turns=RAYS/(2*Math.PI),walk=new Float32Array(steps),stats={ms:0,boxes:0,hidden:0}
 let mx=NONE,mz=NONE,ex=0,ey=0,ez=0,open=true,stale=true,most=NONE
 // The picture spans the directions centre - half to centre + half, 4 is all of them.
 let centre=0,half=4,first=0,last=-1
 function copy(x,z){
  mx=Math.round(x/64)*32-HALF;mz=Math.round(z/64)*32-HALF;map.fill(NONE);stale=false;most=NONE
  for(let j=Math.floor(mz/SIDE);j*SIDE<mz+SPAN;j++)for(let i=Math.floor(mx/SIDE);i*SIDE<mx+SPAN;i++){
   const t=tiles.get(i*4096+j);if(!t||!shown(i,j))continue
   const a0=Math.max(0,i*SIDE-mx),a1=Math.min(SPAN,(i+1)*SIDE-mx),b0=Math.max(0,j*SIDE-mz),b1=Math.min(SPAN,(j+1)*SIDE-mz)
   for(let b=b0;b<b1;b++)for(let a=a0,q=(b+mz-j*SIDE)*SIDE+a0+mx-i*SIDE;a<a1;a++,q++)if(t.row[q]){const h=t.base+t.row[q];map[b*SPAN+a]=h;if(h>most)most=h}
  }
 }
 function look(camera){
  const e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements,tx=(1+Math.abs(p[8]))/p[0],ty=(1+Math.abs(p[9]))/p[5],a=Math.atan2(-e[10],-e[8]);let b=0
  // With the sky above or the ground below in the picture it shows all directions.
  if(Math.abs(e[9])>Math.cos(Math.min(1.5,Math.atan(Math.hypot(tx,ty))+.03)))b=4
  else for(let k=0;k<4;k++){
   const u=k&1?tx:-tx,v=k&2?ty:-ty;let r=Math.atan2(e[2]*u+e[6]*v-e[10],e[0]*u+e[4]*v-e[8])-a
   if(r>Math.PI)r-=2*Math.PI;else if(r<-Math.PI)r+=2*Math.PI
   if(Math.abs(r)>b)b=Math.abs(r)
  }
  turn(e[12],e[13],e[14],a,b>2?4:b+.02)
 }
 function turn(x,y,z,a=0,b=4){
  if(!stale&&x===ex&&y===ey&&z===ez&&a===centre&&b===half)return
  const t0=performance.now();ex=x;ey=y;ez=z;centre=a;half=b
  first=b>2?0:Math.floor((a-b)*turns-.5)-1;last=b>2?RAYS-1:Math.ceil((a+b)*turns-.5)+1
  if(stale||Math.abs(x/CELL-HALF-mx)>17||Math.abs(z/CELL-HALF-mz)>17)copy(x,z)
  const u=x/CELL-mx,v=z/CELL-mz
  // Inside a building, for example behind a wall one walks through: draw everything.
  open=false;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(map[(Math.floor(v)+b)*SPAN+Math.floor(u)+a]>y-1)open=true
  if(!open)for(let q=first;q<=last;q++){
   const k=q&RAYS-1,c=cos[k]/CELL,s=sin[k]/CELL;let best=NONE,n=0
   for(let r=0;r<=LAST;r++){
    for(const end=ends[r];n<end;n++){
     const d=walk[n],h=map[(v+s*d|0)*SPAN+(u+c*d|0)]
     if(h>NONE){const t=(h-y)/d;if(t>best)best=t}
    }
    // Not even the highest roof reaches over this line any more.
    if(best>0&&best*RINGS[r]>most-y){for(let o=r;o<=LAST;o++)line[o*RAYS+k]=best;break}
    line[r*RAYS+k]=best
   }
  }
  stats.ms=performance.now()-t0
 }
 function hidden(b,o){
  if(open)return false
  const x0=b[o]-ex,x1=b[o+3]-ex,z0=b[o+2]-ez,z1=b[o+5]-ez,nx=x0>0?x0:x1<0?-x1:0,nz=z0>0?z0:z1<0?-z1:0,near=Math.sqrt(nx*nx+nz*nz)
  if(near<=RINGS[0])return false
  let r=LAST;while(RINGS[r]>near)r--
  // Highest line of sight to the box: over its top edge, near or far.
  const up=b[o+4]-ey+.05;let slope
  if(up>0)slope=up/near
  else{const fx=Math.max(-x0,x1),fz=Math.max(-z0,z1);slope=up/Math.sqrt(fx*fx+fz*fz)}
  // The box is entirely on one side of the eye, so it spans less than half a turn.
  const mid=Math.atan2(z0+z1,x0+x1);let lo=0,hi=0
  for(let k=0;k<4;k++){
   let a=Math.atan2(k&2?z1:z0,k&1?x1:x0)-mid;if(a>Math.PI)a-=2*Math.PI;else if(a<-Math.PI)a+=2*Math.PI
   if(a<lo)lo=a;if(a>hi)hi=a
  }
  if(half<4){
   // What reaches out of the picture is hidden there anyway.
   let m=mid-centre;if(m>Math.PI)m-=2*Math.PI;else if(m<-Math.PI)m+=2*Math.PI
   lo=Math.max(lo,-half-m);hi=Math.min(hi,half-m);if(lo>hi)return false
  }
  // One ray more on both sides.
  const from=Math.floor((mid+lo)*turns-.5)-1,to=Math.ceil((mid+hi)*turns-.5)+1,row=r*RAYS
  for(let k=from;k<=to;k++)if(line[row+(k&RAYS-1)]<=slope)return false
  return true
 }
 return {look,turn,hidden,stats,touch(){stale=true},get open(){return open},tiles:tiles.size}
}

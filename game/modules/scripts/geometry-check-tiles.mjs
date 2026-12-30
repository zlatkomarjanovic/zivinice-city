// Worker of geometry-check.mjs: one square of 128 m of the finished town on all three levels.
//   holes    ground of the far level that neither near level has. engine/city.js draws only the rim of a
//            covered far cell (splitPerimeter), so nothing closes such a place
//   pops     a body that one level shows and the next one does not
//   houses   fitted houses (public-data/houses.dat) against the coarse level, the neighbours and the street
//   twins    the same triangle twice in one tile
//   walls    drawn walls without collision, collision without anything drawn (raster of the running game)
import {parentPort,workerData} from 'node:worker_threads'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpack} from './engine/tile-worker.js'
const {floor,ceil,min,max,abs,hypot}=Math
const {dir,kind,houses,boxes,wallsFile,walls}=workerData // kind per material: 1 asphalt 2 paving 3 soft ground 4 anything else 5 glass
const files=new Map(workerData.files),bits=wallsFile?readFileSync(wallsFile):null
const lib=houses?JSON.parse(gunzipSync(readFileSync(houses))):null
if(lib){for(const s of lib.library)for(let k=0;k<3;k++)s[k]=[Int32Array,Int16Array,Uint16Array][k].from(s[k]);for(const t of Object.values(lib.addresses))for(const s of t.sites){const m=lib.models[s.id];s.model={...m,shapes:lib.library}}}
const big=new Map()
// Outlines of the houses on the map: under those a visitor is stopped with good reason.
const {blocks}=workerData,lots=new Map();for(const b of blocks||[]){let a=1e9,c=1e9,d=-1e9,e=-1e9;for(const [x,z] of b){a=min(a,x);d=max(d,x);c=min(c,z);e=max(e,z)}for(let j=floor(c/32);j<=floor(e/32);j++)for(let i=floor(a/32);i<=floor(d/32);i++){const k=i+','+j;(lots.get(k)||lots.set(k,[]).get(k)).push(b)}}
const house=(x,z)=>{for(const p of lots.get(floor(x/32)+','+floor(z/32))||[]){let s=false;for(let a=0,b=p.length-1;a<p.length;b=a++)if((p[a][1]>z)!==(p[b][1]>z)&&x<(p[b][0]-p[a][0])*(z-p[a][1])/(p[b][1]-p[a][1])+p[a][0])s=!s;if(s)return true}return false}
async function open(l,i,j,swap){
 const f=files.get(l+'_'+i+'_'+j);if(!f||!existsSync(dir+f))return null
 const b=readFileSync(dir+f),group=swap&&lib?.addresses[i+'_'+j]
 return unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),group?{houses:{...group,noRooms:true}}:null)
}
// Heights over a raster: top of everything, height of the lowest ground (gravel and slabs lie on roofs too).
function raster(t,x0,z0,size,cell,{skipInner=false}={}){
 const W=size/cell,top=new Float32Array(W*W).fill(-1e9),low=new Float32Array(W*W).fill(1e9),what=new Uint8Array(W*W);if(!t)return {top,low,what}
 const p=new Uint16Array(t.vertex),ix=t.wide?new Uint32Array(t.index):new Uint16Array(t.index),X=v=>(t.base[0]+p[v*12]*t.step-x0)/cell-.5,Y=v=>t.base[1]+p[v*12+1]*t.stepY,Z=v=>(t.base[2]+p[v*12+2]*t.step-z0)/cell-.5
 for(let k=0;k<ix.length;k+=3){
  const A=ix[k],B=ix[k+1],D=ix[k+2];if(A===B)continue
  const a=X(A),c=X(B),e=X(D);if(a<-1&&c<-1&&e<-1||a>W&&c>W&&e>W)continue
  const b=Z(A),d=Z(B),f=Z(D),q=(d-f)*(a-e)+(e-c)*(b-f);if(abs(q)<1e-6)continue
  const y0=Y(A),y1=Y(B),y2=Y(D),m=kind[p[A*12+3]]
  for(let z=max(0,ceil(min(b,d,f)));z<=min(W-1,floor(max(b,d,f)));z++)for(let x=max(0,ceil(min(a,c,e)));x<=min(W-1,floor(max(a,c,e)));x++){
   const u=((d-f)*(x-e)+(e-c)*(z-f))/q,v=((f-b)*(x-e)+(a-e)*(z-f))/q;if(u<-1e-6||v<-1e-6||u+v>1.000001)continue
   const y=u*y0+v*y1+(1-u-v)*y2,o=z*W+x;if(y>top[o])top[o]=y;if(m<4&&y<low[o]){low[o]=y;what[o]=m}
  }
 }
 return {top,low,what}
}
function regions(mask,W,f){const seen=new Uint8Array(mask.length),st=[];for(let s=0;s<mask.length;s++)if(mask[s]&&!seen[s]){const l=[];st.push(s);seen[s]=1;while(st.length){const i=st.pop();l.push(i);const x=i%W;for(const k of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(k>=0&&k<mask.length&&mask[k]&&!seen[k]){seen[k]=1;st.push(k)}}f(l)}}
const blocked=(x,z)=>{if(!bits)return -1;const i=floor((x-walls.x0)/walls.step),j=floor((z-walls.z0)/walls.step);if(i<0||j<0||i>=walls.w||j>=walls.h)return -1;const k=j*walls.w+i;return bits[k>>3]>>(k&7)&1}
async function square(i,j){
 const out=[],say=(cat,x,z,size,what,more={})=>out.push({cat,x:Math.round(x*10)/10,z:Math.round(z*10)/10,size:Math.round(size*100)/100,what,...more})
 const x0=i*128,z0=j*128,near=await open(0,i,j,true),mid=await open(1,i,j),I=floor(i/4),J=floor(j/4),far=await open(2,I,J)
 // ---- 1 m: holes and pops. The rim of 16 m belongs to splitPerimeter, it stays drawn.
 // A triangle belongs to the tile of its middle and reaches over the border: the neighbours count too.
 const around=async(l,x,z,r)=>{for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(a||b){const k=l+'_'+(x+a)+'_'+(z+b);let t=big.get(k);if(t===undefined){t=await open(l,x+a,z+b,l===0);big.set(k,t);if(big.size>14)big.delete(big.keys().next().value)}const s=raster(t,x0,z0,128,1);for(let k=0;k<s.top.length;k++)if(s.top[k]>r.top[k])r.top[k]=s.top[k]}return r}
 const N=await around(0,i,j,raster(near,x0,z0,128,1)),M=await around(1,i,j,raster(mid,x0,z0,128,1)),F=await around(2,I,J,raster(far,x0,z0,128,1)),mask=new Uint8Array(128*128)
 const at=l=>{let x=0,z=0;for(const k of l){x+=k%128;z+=floor(k/128)}x/=l.length;z/=l.length;let b=l[0],d=1e9;for(const k of l){const e=hypot(k%128-x,floor(k/128)-z);if(e<d){d=e;b=k}}return [x0+b%128+.5,z0+floor(b/128)+.5]}
 if(near)for(const [name,R] of [['near',N],['middle',M]]){
  for(let k=0;k<mask.length;k++)mask[k]=R.top[k]<-1e8&&F.top[k]>-1e8?1:0
  regions(mask,128,l=>{if(l.length<2)return;const [x,z]=at(l),inner=l.filter(k=>k%128>=16&&k%128<112&&k>=16*128&&k<112*128).length;say(inner?'TILE_HOLE':'TILE_RIM',x,z,l.length,`${l.length} m2 that the ${name} level lacks${inner?', the far one leaves it open too':', closed by the rim of the far level'}`,{unit:'m2',level:name})})
 }
 if(near&&mid)for(const [name,A,B,h,least] of [['middle',N,M,2.2,12],['far',M,F,4,40]]){
  for(const [sign,text] of [[1,'missing on the '+name+' level'],[-1,'only on the '+name+' level']]){
   for(let k=0;k<mask.length;k++)mask[k]=(A.top[k]-B.top[k])*sign>h&&A.top[k]>-1e8&&B.top[k]>-1e8?1:0
   // Thin things (masts, trees, wires) and shifted edges are no bodies: a cell counts with its neighbours.
   const solid=mask.slice();for(let k=129;k<solid.length-129;k++)if(mask[k]&&mask[k-1]+mask[k+1]+mask[k-128]+mask[k+128]<4)solid[k]=0
   regions(solid,128,l=>{if(l.length<least/2.4)return;const [x,z]=at(l);let d=0;for(const k of l)d+=abs(A.top[k]-B.top[k]);say('LEVEL_POP',x,z,l.length*d/l.length,`about ${Math.round(l.length*1.5)} m2 of a body, ${(d/l.length).toFixed(1)} m high, ${text}`,{unit:'m3',level:name})})
  }
 }
 const info={i,j,tris:near?.tris||0,ground:0}
 if(!near)return {out,info,doors:[]}
 // ---- the same triangle twice
 {
  const p=new Uint16Array(near.vertex),ix=near.wide?new Uint32Array(near.index):new Uint16Array(near.index),seen=new Set(),spots=new Map()
  for(let k=0;k<ix.length;k+=3){
   const v=[ix[k],ix[k+1],ix[k+2]];if(v[0]===v[1])continue
   const q=v.map(n=>[p[n*12],p[n*12+1],p[n*12+2]]),u=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],w=[q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]]
   const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]].map((c,k)=>c*(k===1?near.step*near.step:near.step*near.stepY)),s=hypot(...n)/2;if(s<.02)continue
   // Same corners and same side; the back of a sheet is another triangle.
   const face=n.map(c=>Math.sign(Math.round(c*50))).join(''),key=q.map(c=>c.join()).sort().join(' ')+face
   if(!seen.has(key)){seen.add(key);continue}
   const x=near.base[0]+q[0][0]*near.step,z=near.base[2]+q[0][2]*near.step,c=floor(x/8)+','+floor(z/8),o=spots.get(c)||{n:0,s:0,x,z,m:p[v[0]*12+3]};o.n++;o.s+=s;spots.set(c,o)
  }
  for(const o of spots.values())if(o.s>1)say('TILE_TWICE',o.x,o.z,o.s,`${o.n} triangles of ${workerData.names[o.m]} twice, ${o.s.toFixed(1)} m2`,{unit:'m2'})
 }
 // ---- 0.5 m: walls against collision
 const doors=[],W=256,cell=.5,G=raster(near,x0,z0,128,cell)
 if(bits&&blocked(x0+64,z0+64)>=0){
  const wall=new Uint8Array(W*W),any=new Uint8Array(W*W),p=new Uint16Array(near.vertex),ix=near.wide?new Uint32Array(near.index):new Uint16Array(near.index)
  const g=new Float32Array(W*W);for(let k=0;k<g.length;k++)g[k]=G.low[k]>1e8?-1e9:G.low[k]
  const P=v=>[near.base[0]+p[v*12]*near.step-x0,near.base[1]+p[v*12+1]*near.stepY,near.base[2]+p[v*12+2]*near.step-z0]
  for(let k=0;k<ix.length;k+=3){
   if(ix[k]===ix[k+1])continue
   const m=kind[p[ix[k]*12+3]];if(m<4)continue
   const a=P(ix[k]),b=P(ix[k+1]),c=P(ix[k+2]);if(max(a[0],b[0],c[0])<0||max(a[2],b[2],c[2])<0||min(a[0],b[0],c[0])>128||min(a[2],b[2],c[2])>128)continue
   const long=max(hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),hypot(b[0]-c[0],b[1]-c[1],b[2]-c[2]),hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2]))
   const n=min(160,ceil(long/.3)),steep=abs((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))<.3*hypot((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
   const tall=max(a[1],b[1],c[1])-min(a[1],b[1],c[1])>.9
   for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){
    const s=u/n,t=v/n,x=a[0]+(b[0]-a[0])*s+(c[0]-a[0])*t,z=a[2]+(b[2]-a[2])*s+(c[2]-a[2])*t,q=floor(x/cell),r=floor(z/cell);if(q<0||r<0||q>=W||r>=W)continue
    const o=r*W+q,h=a[1]+(b[1]-a[1])*s+(c[1]-a[1])*t-g[o];if(g[o]<-1e8||h<.35||h>2)continue
    any[o]=1;if(steep&&tall&&h>.7&&h<1.6)wall[o]=1
   }
  }
  for(const s of near.sets){
   const b=boxes[s.proto];if(!b)continue
   const door=/house_door_entry|shop_bay_door/.test(b.name)
   for(let k=0;k<s.count;k++){
    const m=s.matrix.subarray(k*12,k*12+12),x=m[9],z=m[11];if(!m[0]&&!m[2]&&!m[6]&&!m[8])continue
    if(door){const l=hypot(m[6],m[8])||1;doors.push([x,m[10],z,m[6]/l,m[8]/l,b.name.replace('House part ','')])}
    let a=1e9,c=1e9,d=-1e9,e=-1e9,lo=1e9,hi=-1e9
    for(let q=0;q<8;q++){const X=b.box[q&1?3:0],Y=b.box[q&2?4:1],Z=b.box[q&4?5:2],u=m[0]*X+m[3]*Y+m[6]*Z+x-x0,v=m[2]*X+m[5]*Y+m[8]*Z+z-z0,h=m[1]*X+m[4]*Y+m[7]*Z+m[10];a=min(a,u);d=max(d,u);c=min(c,v);e=max(e,v);lo=min(lo,h);hi=max(hi,h)}
    const o=min(W-1,max(0,floor((z-z0)/cell)))*W+min(W-1,max(0,floor((x-x0)/cell)));if(g[o]>-1e8&&(lo>g[o]+2||hi<g[o]+.35))continue
    for(let r=max(0,floor(c/cell));r<=min(W-1,floor(e/cell));r++)for(let q=max(0,floor(a/cell));q<=min(W-1,floor(d/cell));q++)any[r*W+q]=1
   }
  }
  const solid=new Uint8Array(W*W);for(let k=0;k<solid.length;k++)solid[k]=blocked(x0+(k%W+.5)*cell,z0+(floor(k/W)+.5)*cell)===1?1:0
  const m2=new Uint8Array(W*W),place=l=>{const k=l[l.length>>1];return [x0+(k%W+.5)*cell,z0+(floor(k/W)+.5)*cell]}
  // Collision where nothing at all stands within a metre and no roof is over it.
  for(let k=0;k<m2.length;k++){m2[k]=0;if(!solid[k]||g[k]<-1e8||G.top[k]>g[k]+1.2)continue;const x=k%W,z=floor(k/W);let hit=house(x0+(x+.5)*cell,z0+(z+.5)*cell);for(let v=max(0,z-2);v<=min(W-1,z+2)&&!hit;v++)for(let u=max(0,x-2);u<=min(W-1,x+2);u++)if(any[v*W+u]){hit=true;break}if(!hit)m2[k]=1}
  regions(m2,W,l=>{if(l.length<12)return;const [x,z]=place(l);say('WALL_UNSEEN',x,z,l.length/4,`${(l.length/4).toFixed(1)} m2 one cannot walk on, nothing is drawn there`,{unit:'m2'})})
  // A drawn wall one walks through: no collision within a metre.
  for(let k=0;k<m2.length;k++){m2[k]=0;if(!wall[k])continue;const x=k%W,z=floor(k/W);let hit=x<2||z<2||x>W-3||z>W-3;for(let v=max(0,z-2);v<=min(W-1,z+2)&&!hit;v++)for(let u=max(0,x-2);u<=min(W-1,x+2);u++)if(solid[v*W+u]){hit=true;break}if(!hit)m2[k]=1}
  regions(m2,W,l=>{if(l.length<12)return;const [x,z]=place(l);say('WALL_OPEN_LIVE',x,z,l.length*cell,`about ${(l.length*cell).toFixed(0)} m of drawn wall without collision`,{unit:'m'})})
 }
 return {out,info,doors}
}
parentPort.on('message',async ([i,j])=>{try{parentPort.postMessage(await square(i,j))}catch(e){parentPort.postMessage({error:i+','+j+' '+e.stack,out:[],doors:[],info:{i,j}})}})

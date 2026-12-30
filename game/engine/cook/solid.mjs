// Which columns of the town are solid: what stands behind a house is hidden.
//   node engine/cook/solid.mjs [--town=../Assets/Cooked/city] [--out=<town>/solid.gz]
// Runs after pack-tiles.mjs, about two minutes. Without --out it also names the file in
// city.json, which is what the game goes by.
// Reads the finished tiles of level 0 and writes one byte per square of 2 m: the
// height up to which the inside of a building fills it. engine/horizon.js looks over
// these squares in every frame and leaves out what no ray can reach.
//
// Method. The opaque triangles of a block of 4 x 4 tiles and one tile around it mark
// voxels of 1 m. Air flows in from above through everything that is not marked. A voxel
// that no air reaches is the inside of a closed building, and every ray through it
// has to cross a wall. Passages, arcades, open halls, clear glass and houses with an
// open door fill with air and hide nothing, so mistakes go to the safe side. Glass
// with a painted room, placed windows and doors do close a wall, as in the picture.
// Windows are narrower than a few voxels, and one may look in through one and out
// through another. So straight lines are drawn through the outer squares of every
// building, against its real triangles. Where a line gets through, the building
// hides nothing above it any more.
//
// solid.gz: gzip of u32 length, JSON {hash,cell:2,side:64,tiles:[[i,j,base],...]},
// then 64 x 64 bytes per tile, row by row in z. Height in metres = base + value,
// 0 is not solid. hash is that of city.json: another town ignores the file.
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import os from 'node:os'
import {decodeTile,rowMatrix} from '../format.js'
import where from './where.cjs'
const TILE=128,BLOCK=4,SIDE=(BLOCK+2)*TILE,LAYERS=128,W=LAYERS/32,STEP=.45,LINES=40,R=2

// marks, 4 words per column of 1 m. floor is the lowest layer that is marked.
// rooms: material ids of glass that shows a painted room and lets nothing through.
// kinds: opaque triangles of every prototype, 9 numbers each.
export function solidBlock(bi,bj,tiles,rooms=new Set(),kinds=[]){
 let low=1e9;for(const t of tiles)low=Math.min(low,t.head.base[1])
 low=Math.floor(low)
 const marks=new Uint32Array(SIDE*SIDE*W),x0=(bi-1)*TILE,z0=(bj-1)*TILE
 const put=(x,y,z)=>{const i=Math.floor(x-x0),j=Math.floor(z-z0),k=Math.floor(y-low);if(i<0||j<0||i>=SIDE||j>=SIDE||k<0||k>=LAYERS)return;marks[(j*SIDE+i)*W+(k>>5)]|=1<<(k&31)}
 for(const {head,vertex,index,wide} of tiles){
  const p=new Uint16Array(vertex),q=wide?new Uint32Array(index):new Uint16Array(index),[bx,by,bz]=head.base,S=head.step,Y=head.stepY||S
  for(const part of head.parts){
   if(part.cls)continue
   for(let k=part.i0;k<part.i0+part.ni;k+=3){
    const a=q[k]*12,b=q[k+1]*12,c=q[k+2]*12,ax=bx+p[a]*S,ay=by+p[a+1]*Y,az=bz+p[a+2]*S,ux=(p[b]-p[a])*S,uy=(p[b+1]-p[a+1])*Y,uz=(p[b+2]-p[a+2])*S,vx=(p[c]-p[a])*S,vy=(p[c+1]-p[a+1])*Y,vz=(p[c+2]-p[a+2])*S
    const n=Math.max(1,Math.ceil(Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz),Math.hypot(ux-vx,uy-vy,uz-vz))/STEP))
    if(n===1){put(ax,ay,az);put(ax+ux,ay+uy,az+uz);put(ax+vx,ay+vy,az+vz);continue}
    // Rows along the shorter side keep long thin triangles cheap.
    const lu=Math.hypot(ux,uy,uz),lv=Math.hypot(vx,vy,vz),nu=Math.max(1,Math.ceil(lu/STEP)),nv=Math.max(1,Math.ceil(lv/STEP))
    for(let i=0;i<=nu;i++){const s=i/nu,m=Math.ceil(nv*(1-s));for(let j=0;j<=m;j++){const t=m?(1-s)*j/m:0;put(ax+ux*s+vx*t,ay+uy*s+vy*t,az+uz*s+vz*t)}}
   }
  }
 }
 const cols=SIDE*SIDE,bit=(m,c,k)=>m[c*W+(k>>5)]>>>(k&31)&1,floor=new Int16Array(cols).fill(-1),free=new Uint32Array(marks.length),air=new Uint32Array(marks.length)
 for(let c=0;c<cols;c++){
  for(let w=0;w<W;w++){const v=marks[c*W+w];if(v){floor[c]=w*32+31-Math.clz32(v&-v);break}}
  // Below its lowest surface a column is closed: a gap in the ground lets no air in.
  for(let w=0;w<W;w++){let f=~marks[c*W+w];const g=floor[c]-w*32;if(g>=32)f=0;else if(g>0)f&=~((1<<g)-1);free[c*W+w]=f>>>0}
 }
 // Air spreads through whole columns at a time.
 const queue=new Int32Array(cols),waits=new Uint8Array(cols);let head=0,count=0
 const push=c=>{if(!waits[c]){waits[c]=1;queue[(head+count++)%cols]=c}}
 for(let c=0;c<cols;c++)if(free[c*W+W-1]>>>31){air[c*W+W-1]|=1<<31;push(c)}
 while(count){
  const c=queue[head];head=(head+1)%cols;count--;waits[c]=0
  const o=c*W;let more=true
  // Up and down inside the column until nothing changes.
  while(more){
   more=false;let carry=0
   for(let w=0;w<W;w++){const f=free[o+w];let a=air[o+w],b=(a|carry)&f;for(;;){const n=(b|b<<1)&f;if(n===b)break;b=n}b>>>=0;if(b!==a){air[o+w]=b;more=true}carry=b>>>31}
   carry=0
   for(let w=W;w--;){const f=free[o+w];let a=air[o+w],b=(a|carry<<31)&f;for(;;){const n=(b|b>>>1)&f;if(n===b)break;b=n}b>>>=0;if(b!==a){air[o+w]=b;more=true}carry=b&1}
  }
  const i=c%SIDE,j=c/SIDE|0
  for(let d=0;d<4;d++){
   const n=d===0?(i?c-1:-1):d===1?(i<SIDE-1?c+1:-1):d===2?(j?c-SIDE:-1):j<SIDE-1?c+SIDE:-1
   if(n<0)continue
   let fresh=false;for(let w=0;w<W;w++){const v=(air[o+w]&free[n*W+w]&~air[n*W+w])>>>0;if(v){air[n*W+w]=(air[n*W+w]|v)>>>0;fresh=true}}
   if(fresh)push(n)
  }
 }
 // The top of the closed room that begins at the floor of a column, 0 for none.
 const top=new Uint8Array(cols)
 for(let c=0;c<cols;c++)if(floor[c]>=0)for(let k=floor[c];k<LAYERS&&!bit(air,c,k);k++)if(!bit(marks,c,k))top[c]=k+1
 see(top)
 // Lines through the outer squares, see above.
 function see(top){
  // Triangles by voxel, only around columns that claim to be solid.
  const close=new Uint8Array(cols);for(let j=2;j<SIDE-2;j++)for(let i=2;i<SIDE-2;i++)if(top[j*SIDE+i])for(let b=-2;b<=2;b++)close.fill(1,(j+b)*SIDE+i-2,(j+b)*SIDE+i+3)
  const near=[-1,0,1],lists=new Map();let tri=new Float32Array(9e5),many=0
  function add(a,b,c){
   const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
   if(Math.hypot(...n)<.01)return
   const lo=[0,1,2].map(d=>Math.max(0,Math.floor(Math.min(a[d],b[d],c[d])-1e-3))),hi=[0,1,2].map(d=>Math.min((d===1?LAYERS:SIDE)-1,Math.floor(Math.max(a[d],b[d],c[d])+1e-3)));let id=-1
   for(let z=lo[2];z<=hi[2];z++)for(let x=lo[0];x<=hi[0];x++){
    if(!close[z*SIDE+x])continue
    for(let y=lo[1];y<=hi[1];y++){
     // Does its plane pass through the voxel at all?
     if(Math.abs(n[0]*(x+.5-a[0])+n[1]*(y+.5-a[1])+n[2]*(z+.5-a[2]))>.501*(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])))continue
     if(id<0){id=many++;if(many*9>tri.length){const more=new Float32Array(tri.length*1.7|0);more.set(tri);tri=more}tri.set(a,id*9);tri.set(u,id*9+3);tri.set(v,id*9+6)}
     const key=(z*SIDE+x)*LAYERS+y,l=lists.get(key);if(l)l.push(id);else lists.set(key,[id])
    }
   }
  }
  const m=new Float32Array(16)
  for(const {head,vertex,index,wide,rows} of tiles){
   const p=new Uint16Array(vertex),q=wide?new Uint32Array(index):new Uint16Array(index),[bx,by,bz]=head.base,S=head.step,Y=head.stepY||S,P=k=>[bx+p[k*12]*S-x0,by+p[k*12+1]*Y-low,bz+p[k*12+2]*S-z0]
   for(const part of head.parts)if(part.cls===0||part.cls===2)for(let k=part.i0;k<part.i0+part.ni;k+=3)if(!part.cls||rooms.has(p[q[k]*12+3]))add(P(q[k]),P(q[k+1]),P(q[k+2]))
   // Doors, windows and blinds are placements that close the openings of the walls.
   if(rows)for(const set of head.sets){
    const list=kinds[set.proto];if(!list?.length)continue
    for(let r=0;r<set.count;r++){
     rowMatrix(rows,set,r,m)
     const cx=Math.floor(m[12]-x0),cz=Math.floor(m[14]-z0);if(cx<0||cz<0||cx>=SIDE||cz>=SIDE||!close[cz*SIDE+cx])continue
     const at=(l,k)=>{const x=l[k],y=l[k+1],z=l[k+2];return [m[0]*x+m[4]*y+m[8]*z+m[12]-x0,m[1]*x+m[5]*y+m[9]*z+m[13]-low,m[2]*x+m[6]*y+m[10]*z+m[14]-z0]}
     for(let k=0;k<list.length;k+=9)add(at(list,k),at(list,k+3),at(list,k+6))
    }
   }
  }
  const t9=tri
  // From a point inside to the open air or to the first wall: true when it gets out.
  const path=[]
  function out(px,py,pz,dx,dy,dz){
   let x=Math.floor(px),y=Math.floor(py),z=Math.floor(pz),late=0
   const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,ex=Math.abs(1/dx),ey=Math.abs(1/dy),ez=Math.abs(1/dz)
   let tx=(dx>0?x+1-px:px-x)*ex,ty=(dy>0?y+1-py:py-y)*ey,tz=(dz>0?z+1-pz:pz-z)*ez
   for(let n=0;n<600;n++){
    // Below the ground is no way out.
    if(x<0||z<0||x>=SIDE||z>=SIDE||y<0||y>=LAYERS||y<floor[z*SIDE+x])return false
    const c=z*SIDE+x,l=lists.get(c*LAYERS+y);path.push(c,y)
    if(l)for(const id of l){
     const o=id*9,ux=t9[o+3],uy=t9[o+4],uz=t9[o+5],vx=t9[o+6],vy=t9[o+7],vz=t9[o+8],hx=dy*vz-dz*vy,hy=dz*vx-dx*vz,hz=dx*vy-dy*vx,det=ux*hx+uy*hy+uz*hz
     if(Math.abs(det)<1e-12)continue
     const f=1/det,rx=px-t9[o],ry=py-t9[o+1],rz=pz-t9[o+2],a=f*(rx*hx+ry*hy+rz*hz);if(a<-1e-6||a>1+1e-6)continue
     const kx=ry*uz-rz*uy,ky=rz*ux-rx*uz,kz=rx*uy-ry*ux,b=f*(dx*kx+dy*ky+dz*kz);if(b<-1e-6||a+b>1+1e-6)continue
     if(f*(vx*kx+vy*ky+vz*kz)>1e-6)return false
    }
    // A wall may lie exactly on the border to the open voxel, so one more is looked at.
    // The layer that holds the ground is never open itself, the one above it is.
    if((bit(air,c,y)||y+1<LAYERS&&bit(air,c,y+1))&&late++)return true
    if(tx<ty&&tx<tz){x+=sx;tx+=ex}else if(ty<tz){y+=sy;ty+=ey}else{z+=sz;tz+=ez}
   }
   return false
  }
  const cap=top.slice();let seed=1;const dice=()=>(seed=seed*16807%2147483647)/2147483647
  // What was cut back lays new squares open, so the next round starts from those.
  const done=new Uint8Array(cols*LAYERS/4)
  for(let round=0,more=true;more&&round<6;round++){more=false;for(let j=TILE;j<SIDE-TILE;j+=2)for(let i=TILE;i<SIDE-TILE;i+=2){
   const c=j*SIDE+i;if(!cap[c])continue
   for(let k=floor[c];k<cap[c];k++){
    const mark=((j>>1)*(SIDE>>1)+(i>>1))*LAYERS+k
    if(done[mark]||bit(marks,c,k)&&k>floor[c]||near.every(b=>near.every(a=>cap[c+b*2*SIDE+a*2]>k)))continue
    done[mark]=1;more=true
    const turn=dice()
    for(let n=0;n<LINES&&k<cap[c];n++){
     const a=(n+turn)/LINES*Math.PI,dx=Math.cos(a),dz=Math.sin(a),dy=(dice()-.5)*(n&1?.7:.06),px=i+dice()*2,py=k+dice(),pz=j+dice()*2
     path.length=0;if(!out(px,py,pz,dx,dy,dz)||!out(px,py,pz,-dx,-dy,-dz))continue
     // The window beside this one lets a line through as well: 2 m around count too.
     for(let q=0;q<path.length;q+=2){const o=path[q],x=o%SIDE,z=o/SIDE|0,y=path[q+1];if(x<R||z<R||x>=SIDE-R||z>=SIDE-R)continue;for(let b=-R;b<=R;b++)for(let e=o+b*SIDE-R,a=-R;a<=R;a++,e++)if(cap[e]>y)cap[e]=y}
    }
   }
  }}
  top.set(cap)
 }
 // A bridge over a river without a bed has its floor in the air. Then rays pass below.
 const deep=new Int16Array(((SIDE/8)|0)**2).fill(999),D=SIDE/8
 for(let c=0;c<cols;c++)if(floor[c]>=0){const k=((c/SIDE|0)>>3)*D+(c%SIDE>>3);if(floor[c]<deep[k])deep[k]=floor[c]}
 const out=[]
 for(let tj=0;tj<BLOCK;tj++)for(let ti=0;ti<BLOCK;ti++){
  const h=new Int16Array(64*64);let least=999,any=0
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   let m=999;const X=(ti+1)*TILE+i*2,Z=(tj+1)*TILE+j*2
   for(let b=0;b<2;b++)for(let a=0;a<2;a++){
    const c=(Z+b)*SIDE+X+a;let v=top[c]
    if(v){let g=999;const gx=(X+a)>>3,gz=(Z+b)>>3;for(let q=-1;q<=1;q++)for(let r=-1;r<=1;r++)g=Math.min(g,deep[(gz+q)*D+gx+r]);if(floor[c]>g+5)v=0}
    m=Math.min(m,v)
   }
   h[j*64+i]=m;if(m){any++;least=Math.min(least,m)}
  }
  if(!any)continue
  const base=low+least-1,row=new Uint8Array(4096);for(let k=0;k<4096;k++)row[k]=h[k]?Math.min(255,h[k]-least+1):0
  out.push({i:bi+ti,j:bj+tj,base,row,any})
 }
 return out
}
// What closes an opening: [material ids of glass with a room, triangles per prototype].
export function opaque(town){
 let rooms=new Set();try{rooms=new Set(JSON.parse(readFileSync(town+'/mat/materials.json','utf8')).rows.filter(r=>r.flags&4096).map(r=>r.id))}catch{}
 const d=load(town,{file:'protos.zt'}),p=new Uint16Array(d.vertex),q=d.wide?new Uint32Array(d.index):new Uint16Array(d.index)
 const kinds=d.head.protos.map(h=>{
  const l=h.levels[0],Y=l.stepY||l.step,out=[],P=k=>[l.base[0]+p[k*12]*l.step,l.base[1]+p[k*12+1]*Y,l.base[2]+p[k*12+2]*l.step]
  for(const part of l.parts)if(part.cls===0||part.cls===2)for(let k=part.i0;k<part.i0+part.ni;k+=3){
   if(part.cls&&!rooms.has(p[q[k]*12+3]))continue
   const [a,b,c]=[0,1,2].map(i=>P(q[k+i])),u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>c[i]-a[i])
   // Unit cubes are stretched by their rows, everything else has its true size.
   if(h.name&&Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<.02)continue
   out.push(...a,...b,...c)
  }
  return out
 })
 return [rooms,kinds]
}
const load=(town,t)=>{const b=gunzipSync(readFileSync(town+'/'+t.file));return decodeTile(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))}
export async function solid(town,out=town+'/solid.gz',threads=Math.min(4,os.availableParallelism())){
 const city=JSON.parse(readFileSync(town+'/city.json','utf8')),near=new Map(),blocks=new Map()
 for(const t of city.tiles)if(t.level===0){near.set(t.i+','+t.j,t);const a=Math.floor(t.i/BLOCK)*BLOCK,b=Math.floor(t.j/BLOCK)*BLOCK;blocks.set(a+','+b,[a,b])}
 const jobs=[...blocks.values()].map(([a,b])=>{const list=[];for(let j=-1;j<=BLOCK;j++)for(let i=-1;i<=BLOCK;i++){const t=near.get((a+i)+','+(b+j));if(t)list.push({file:t.file})}return [a,b,list]}),tiles=[]
 await Promise.all(Array.from({length:Math.min(threads,jobs.length)},()=>new Promise((ok,fail)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{solid:town}}),give=()=>{const k=jobs.shift();if(k)w.postMessage(k);else w.terminate().then(ok)}
  w.on('message',r=>{tiles.push(...r);give()});w.on('error',fail);give()
 })))
 tiles.sort((a,b)=>a.j-b.j||a.i-b.i)
 const json=Buffer.from(JSON.stringify({hash:city.hash,cell:2,side:64,tiles:tiles.map(t=>[t.i,t.j,t.base])})),size=Buffer.alloc(4);size.writeUInt32LE(json.length)
 const data=gzipSync(Buffer.concat([size,json,...tiles.map(t=>t.row)]),{level:9});data[9]=255
 writeFileSync(out+'.new',data);renameSync(out+'.new',out)
 if(out===town+'/solid.gz'){
  const text=JSON.stringify({...city,solid:{file:'solid.gz',bytes:data.length,hash:createHash('sha256').update(data).digest('hex').slice(0,12)}}).replaceAll('{"level":','\n{"level":')
  writeFileSync(town+'/city.json.new',text);renameSync(town+'/city.json.new',town+'/city.json')
 }
 return {tiles:tiles.length,squares:tiles.reduce((a,t)=>a+t.any,0),bytes:data.length}
}
if(!isMainThread&&workerData?.solid){const [rooms,kinds]=opaque(workerData.solid);parentPort.on('message',([a,b,list])=>parentPort.postMessage(solidBlock(a,b,list.map(t=>load(workerData.solid,t)),rooms,kinds)))}
else if(isMainThread&&process.argv[1]===fileURLToPath(import.meta.url)){
 const take=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),town=(take('town')||where.city).replace(/[\/\\]*$/,''),t0=performance.now()
 if(!existsSync(town+'/city.json'))throw Error('no cooked town in '+town)
 const r=await solid(town,take('out'));console.log(`solid: ${r.tiles} tiles, ${(r.squares*4/1e4).toFixed(1)} hectares inside buildings, ${(r.bytes/1e3).toFixed(0)} kB, ${((performance.now()-t0)/1e3).toFixed(1)} s`)
}

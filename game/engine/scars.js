// Doorways and rooms cut into the streamed town. Used by city.js only, which hands over its
// graphics context and the few functions this needs.
//
//   city.carve(id,{vols,mesh,line,box,take})   cut volumes out of every tile, now and whenever
//                      one arrives later. mesh (tile-cut.js) is drawn with it: broken walls and
//                      the rooms behind them. take(pack,box) gets what was cut away once.
//   city.mend(id)      whole again, mend() without a name mends everything
//   city.loose(name,mesh,most)  a movable object in the materials of the town:
//                      {matrix,tint,n,flush()}, matrices of three.js in metres
import {STRIDE,pack,lay,counting,meet,around,inside} from './tile-cut.js'
import {wound,keyOf} from './wound.js'

export function scars({gl,T,scene,tiles,tileAt,stats,rowOf,touched,refill}){
 const cuts=new Map(),wounds=new Set(),objects=[]
 let missing=[]
 const usable=t=>t.level<2&&t.vb&&t.list&&t.matrix
 const place=t=>{const e=t.matrix.elements;return {base:[e[12],e[13],e[14]],step:e[0],stepY:e[5]}}
 const read=(buffer,offset,into)=>{gl.bindBuffer(gl.COPY_READ_BUFFER,buffer);gl.getBufferSubData(gl.COPY_READ_BUFFER,offset,into);return into}
 const write=(buffer,offset,data)=>{gl.bindBuffer(gl.COPY_WRITE_BUFFER,buffer);gl.bufferSubData(gl.COPY_WRITE_BUFFER,offset,data)}
 // One range of a tile with the vertices it uses. Ranges never share vertices. A tile that is just
 // arriving still has its data here (fresh), otherwise the card has to be asked, and waits.
 let fresh=null
 function range(t,k){
  const a=t.part[k*2],n=t.part[k*2+1],Kind=t.wide===4?Uint32Array:Uint16Array,own=fresh?.t===t?fresh.d:null
  const index=own?new Kind(own.index,a*t.wide,n):read(t.ib,a*t.wide,new Kind(n))
  let low=1e9,high=0;for(let i=0;i<n;i++){const v=index[i];if(v<low)low=v;if(v>high)high=v}
  const vertex=own?new Uint8Array(own.vertex,low*STRIDE,(high-low+1)*STRIDE):read(t.vb,low*STRIDE,new Uint8Array((high-low+1)*STRIDE))
  return {index,vertex,first:low,a}
 }
 function free(p){for(const v of p.vaos.values())gl.deleteVertexArray(v);gl.deleteBuffer(p.vb);gl.deleteBuffer(p.ib);stats.gpuBytes-=p.gpu}
 // ---- triangles of a tile that are switched off
 //   t.scar {records,shown,patch,cells,all,box}   records: what should be, shown: what is on the card
 //   record {ids of the cuts,e,was,parts}, see wound.js
 function blank(t,record,off){
  const {e,was}=record,Kind=t.wide===4?Uint32Array:Uint16Array
  for(let i=0;i<e.length;){
   let j=i+1;while(j<e.length&&e[j]===e[j-1]+3)j++
   const w=new Kind((j-i)*3);for(let k=i;k<j;k++)for(let c=0;c<3;c++)w[(k-i)*3+c]=was[k*3+(off?0:c)]
   write(t.ib,e[i]*t.wide,w);i=j
  }
 }
 function whole(t){const s=t.scar;if(s?.cells&&t.vb){t.cells.set(s.cells);t.all=s.all;t.box.set(s.box)}}
 function heal(t){
  const s=t.scar;if(!s)return
  t.scar=t.patch=null
  if(t.vb){for(const r of s.shown)blank(t,r,false);if(s.cells){t.cells.set(s.cells);t.all=s.all;t.box.set(s.box)}}
  if(s.patch)free(s.patch)
 }
 function drop(t){if(t.scar?.patch)free(t.scar.patch);t.scar=t.patch=null;wounds.delete(t)}
 const scarOf=t=>t.scar??={records:[],shown:[],patch:null,cells:t.cells.slice(),all:t.all,box:t.box.slice()}
 const here=t=>{const l=[];for(const c of cuts.values())if(meet(c.reach,t.box,.5))l.push(c);return l}
 function operate(t){
  wounds.delete(t);if(!usable(t))return
  heal(t)
  const list=here(t);if(!list.length)return
  const at=place(t),s=scarOf(t),ranges=[]
  for(let k=0;k<t.part.length/2;k++){let cls=0;for(const e of t.list)if(k>=e[1]&&k<e[2])cls=e[0];const f=k*4;ranges.push({a:t.part[k*2],cls,cell:t.flag[f],two:t.flag[f+2],cast:t.flag[f+3],read:()=>range(t,k)})}
  s.records=[wound({...at,cells:t.cells,level:t.level,ranges},list)]
  const j=ready(t);if(j.bytes){Object.assign(j,buffers(j.bytes,j.index))}
  settle(t,j);give(s.records[0],at)
 }
 // What was cut out of the first tile goes to whoever asked for it.
 function give(record,at){for(const [id,list] of record.taken||[]){const c=cuts.get(id);if(c?.take){const take=c.take;c.take=null;take(list,at)}}record.taken=null}
 // Everything that is drawn instead of the switched off triangles: rests and the made rooms.
 function ready(t){
  const s=t.scar,parts=[],grown=[],{base,step,stepY}=place(t)
  for(const r of s.records)parts.push(...r.parts)
  for(const c of cuts.values()){
   if(!(c.mesh?.count||c.made)||!meet(c.reach,s.box,.5))continue
   // The rooms belong to the tile in whose square they stand, so they are drawn once.
   const x=(c.box[0]+c.box[3])/2,z=(c.box[2]+c.box[5])/2;if(tileAt(t.level,Math.floor(x/128),Math.floor(z/128))!==t)continue
   const key=keyOf(t.level,t.i,t.j);let out=(c.made??=new Map()).get(key)
   if(!out&&c.mesh){const o=lay(c.mesh,pack(base,step,stepY,c.mesh.count*3),rowOf);c.made.set(key,out={bytes:o.bytes,n:o.n})}
   if(!out)continue
   const i=Math.min(3,Math.max(0,Math.floor((x/128-t.i)*4))),j=Math.min(3,Math.max(0,Math.floor((z/128-t.j)*4)))
   let cell=t.level===0?j*4+i:0;if(!(s.all>>cell&1))for(cell=0;cell<15&&!(s.all>>cell&1);)cell++
   parts.push({cls:0,cell,small:0,two:0,cast:1,bytes:out.bytes,n:out.n});grown.push([cell,c.box])
  }
  return {t,records:[...s.records],grown,...(parts.length?patch(t,parts):{bytes:null})}
 }
 // In one frame: the old triangles back, the new ones off, the new patch in the place of the old.
 function settle(t,j){
  const s=t.scar
  for(const r of s.shown)if(!j.records.includes(r))blank(t,r,false)
  for(const r of j.records)if(!s.shown.includes(r))blank(t,r,true)
  if(s.patch)free(s.patch)
  whole(t);for(const [cell,b] of j.grown)for(const B of [t.box,t.cells.subarray(cell*6,cell*6+6)])for(let k=0;k<3;k++){B[k]=Math.min(B[k],b[k]);B[k+3]=Math.max(B[k+3],b[k+3])}
  s.shown=j.records;s.patch=t.patch=j.bytes?{vb:j.vb,ib:j.ib,gpu:j.gpu,part:j.part,flag:j.flag,list:j.list,type:j.type,wide:j.wide,vaos:new Map(),matrix:t.matrix}:null
 }
 function patch(t,parts){
  parts.sort((a,b)=>a.cls-b.cls||a.two-b.two)
  let n=0;for(const p of parts)n+=p.n
  const bytes=new Uint8Array(n*STRIDE),part=new Uint32Array(parts.length*2),flag=new Uint8Array(parts.length*4),list=[];let at=0
  parts.forEach((p,k)=>{
   bytes.set(p.bytes,at*STRIDE);part[k*2]=at;part[k*2+1]=p.n;at+=p.n
   flag[k*4]=p.cell;flag[k*4+1]=p.small;flag[k*4+2]=p.two;flag[k*4+3]=p.cast
   if(list.at(-1)?.[0]!==p.cls)list.push([p.cls,k,k,0,0]);const l=list.at(-1);l[2]=k+1;l[3]|=1<<p.cell;l[4]|=p.cast
  })
  const index=counting(n)
  return {bytes,index,part,flag,list,type:index.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,wide:index.BYTES_PER_ELEMENT}
 }
 function buffers(bytes,index){
  const vb=gl.createBuffer(),ib=gl.createBuffer(),before=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);gl.bindVertexArray(before)
  const gpu=bytes.byteLength+index.byteLength;stats.gpuBytes+=gpu
  return {vb,ib,gpu}
 }
 const shadow=b=>touched(new T.Box3(new T.Vector3(b[0],b[1],b[2]),new T.Vector3(b[3],b[4],b[5])))
 const reach=c=>{const hull=c.vols.length?around(c.vols):c.box,l=c.line?.box||c.box;return [0,1,2].map(k=>Math.min(hull[k],c.box[k],l[k])).concat([3,4,5].map(k=>Math.max(hull[k],c.box[k],l[k])))}
 function add(id,c){
  c.id=id;c.vols??=[];c.box=c.box||around(c.vols);c.reach=reach(c);cuts.set(id,c);change(c)
  // What is on screen is cut in this very frame, the other level in the next ones.
  for(const t of [...wounds])if(t.level===0)operate(t)
 }
 function change(c){
  missing=[];for(const q of cuts.values())if(q.vols.length&&q.rows!==false)missing.push({box:around(q.vols),vols:q.vols})
  for(const t of tiles)if(usable(t)&&meet(c.reach,t.box,.5))wounds.add(t)
  shadow(c.reach);refill(c.reach)
 }
 function mend(id){
  if(id===undefined){for(const k of [...cuts.keys()])mend(k);return}
  const c=cuts.get(id);if(!c)return
  cuts.delete(id);change(c)
  // A hole that shares no triangle with another one is closed with what was kept of it.
  for(const t of [...wounds]){const q=t.scar;if(!q||!q.records.every(r=>!r.ids.includes(id)||r.ids.length===1))continue
   q.records=q.records.filter(r=>r.ids[0]!==id);wounds.delete(t);if(!q.records.length){heal(t);continue}
   const j=ready(t);if(j.bytes)Object.assign(j,buffers(j.bytes,j.index));settle(t,j)}
  for(const t of [...wounds])if(t.level===0)operate(t)
 }
 // Windows, doors, gutters and fences are placements: hidden when they stood in the hole.
 function lost(x,y,z){
  for(let k=0;k<missing.length;k++){
   const m=missing[k],b=m.box;if(x<b[0]-.2||x>b[3]+.2||y<b[1]-.2||y>b[4]+.2||z<b[2]-.2||z>b[5]+.2)continue
   for(let j=0;j<m.vols.length;j++)if(inside(m.vols[j],x,y,z,.3))return true
  }
  return false
 }
 // ---- movable things
 // Drawn as a prototype of its own by drawProps: one level, one group, own buffers.
 function loose(name,mesh,most){
  let b,n,parts,base,step,stepY
  if(mesh.tri){
   const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const t of mesh.tri)for(const p of t.p)for(let k=0;k<3;k++){box[k]=Math.min(box[k],p[k]);box[k+3]=Math.max(box[k+3],p[k])}
   step=stepY=Math.max(box[3]-box[0],box[4]-box[1],box[5]-box[2])/65000||1e-4;base=box.slice(0,3)
   const out=lay(mesh,pack(base,step,stepY,mesh.count*3),rowOf);n=out.n;parts=[{cls:0,i0:0,ni:n,two:0}];b=buffers(out.bytes,counting(n))
  }else{
   // Pieces that were cut out of a tile, [class,pack] each.
   ({base,step,stepY}=mesh);n=0;for(const [,p] of mesh.list)n+=p.n
   const bytes=new Uint8Array(n*STRIDE);let at=0;parts=[]
   for(const [cls,p] of mesh.list){bytes.set(p.bytes,at*STRIDE);parts.push({cls,i0:at,ni:p.n,two:1});at+=p.n}
   b=buffers(bytes,counting(n))
  }
  const wide=n>65535?4:2,o={name,matrix:new Float32Array(most*16),tint:new Uint8Array(most*4).fill(128),n:0,most}
  for(let k=3;k<most*4;k+=4)o.tint[k]=255
  const quantised=new Float32Array(most*16),l={depot:{...b,type:wide===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,wide},matrix:gl.createBuffer(),tint:gl.createBuffer(),n:0,
   base,step,stepY,origin:new T.Vector3(-base[0]/step,-base[1]/stepY,-base[2]/step),band:new T.Vector4(-2,-1,9998,9999),parts,has:parts.reduce((a,q)=>a|1<<q.cls,0),tris:n/3,
   first:new Uint32Array([0,0]),groups:1,near:1,mid:1,bounds:new Float32Array(6),box:new Float32Array(6),view:-1,runs:new Int32Array(8),run:0,vaos:new Map()}
  gl.bindBuffer(gl.ARRAY_BUFFER,l.matrix);gl.bufferData(gl.ARRAY_BUFFER,quantised,gl.DYNAMIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,l.tint);gl.bufferData(gl.ARRAY_BUFFER,o.tint,gl.DYNAMIC_DRAW)
  const p={levels:[l],coarse:true};objects.push(p);stats.gpuBytes+=most*68
  o.flush=()=>{
   const M=o.matrix,Q=quantised,w=l.box,many=o.n;w[0]=w[1]=w[2]=1e9;w[3]=w[4]=w[5]=-1e9
   for(let a=0;a<many*16;a+=16){
    for(let c=0;c<3;c++){Q[a+c]=M[a+c]*step;Q[a+4+c]=M[a+4+c]*stepY;Q[a+8+c]=M[a+8+c]*step;Q[a+12+c]=M[a+c]*base[0]+M[a+4+c]*base[1]+M[a+8+c]*base[2]+M[a+12+c]}
    Q[a+15]=1
    for(let c=0;c<3;c++){const r=(Math.abs(M[a+c])+Math.abs(M[a+4+c])+Math.abs(M[a+8+c]))*reach;if(M[a+12+c]-r<w[c])w[c]=M[a+12+c]-r;if(M[a+12+c]+r>w[c+3])w[c+3]=M[a+12+c]+r}
   }
   l.bounds.set(w);l.n=l.first[1]=many;l.view=-1;if(!many)return
   gl.bindBuffer(gl.ARRAY_BUFFER,l.matrix);gl.bufferSubData(gl.ARRAY_BUFFER,0,Q,0,many*16)
   gl.bindBuffer(gl.ARRAY_BUFFER,l.tint);gl.bufferSubData(gl.ARRAY_BUFFER,0,o.tint,0,many*4)
  }
  const reach=Math.max(...[0,1,2].map(c=>Math.max(Math.abs(base[c]),Math.abs(base[c]+65535*(c===1?stepY:step)))),.01)
  o.box=l.box
  o.dispose=()=>{const k=objects.indexOf(p);if(k<0)return;objects.splice(k,1);for(const v of l.vaos.values())gl.deleteVertexArray(v.vao);gl.deleteBuffer(l.matrix);gl.deleteBuffer(l.tint);gl.deleteBuffer(b.vb);gl.deleteBuffer(b.ib);stats.gpuBytes-=b.gpu+most*68}
  return o
 }
 return {carve:add,mend,loose,lost,objects,drop,shadow,
  get missing(){return missing.length>0},
  arrived(t,d=null){fresh=d&&{t,d};try{for(const c of cuts.values())if(meet(c.reach,t.box,.5)){operate(t);break}}finally{fresh=null}},
  left(t){drop(t)},
  // One tile per frame: the levels nobody sees at this moment.
  step(){for(const t of wounds){operate(t);return}},
  forget(){for(const t of tiles)t.scar=t.patch=null;wounds.clear();objects.length=0},
  dispose(){for(const t of tiles)drop(t);for(const p of [...objects])for(const l of p.levels){for(const v of l.vaos.values())gl.deleteVertexArray(v.vao);for(const b of [l.matrix,l.tint,l.depot.vb,l.depot.ib])gl.deleteBuffer(b)}objects.length=0},
  get count(){return {cuts:cuts.size,wounds:wounds.size,objects:objects.length}}}
}

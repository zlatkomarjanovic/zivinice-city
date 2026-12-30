// The walking mesh itself: Detour of recast-navigation (WebAssembly, MIT, see CREDITS.md) over
// the ground files of nav-bake.mjs. No DOM and no three: runs in nav-worker.js and in Node.
//   const mesh=await navCore({wasm})             wasm: bytes of recast-navigation.wasm.wasm
//   mesh.add(row,others)                         one tile of unpack(), others: the rows of the same square
//   mesh.leave(rows)                             takes tiles out again, their ground stays packed
//   mesh.path([x,z,y?],[x,z,y?],{who,reach})     {points:[[x,z,y],...],partial,length} or null
//   mesh.near(x,z,{y,reach,who})                 {x,z,y,area,d} or null
//   mesh.obstacle(id,{x,z,r} or {x,z,yaw,hl,hw} or null)   then mesh.settle() until it says true
// Wherever a height is left out the ground counts, not the deck of a bridge above it.
import {init,Raw,Detour,NavMesh,NavMeshParams,NavMeshQuery,QueryFilter,TileCache,TileCacheMeshProcess,DetourTileCacheParams,UnsignedCharArray,buildTileCacheLayer} from '@recast-navigation/core'
import recast from '@recast-navigation/wasm/wasm'
import {CS,CH,TILE,SPAN,ORIGIN,AREA,spread} from './nav-format.js'
const {hypot,PI,max,min}=Math
// What a metre costs, in the order of AREA: paved, crossing, street, open, yard, rail. Never below 1.
export const COSTS={
 walker:[1,1.1,4,1.8,6,7],
 // Goes to somebody's house or comes from there.
 home:[1,1.1,4,1.6,1.5,7],
 // On duty but not in a hurry.
 police:[1,1,2,1.4,2.2,5],
 // Shortest way, only a little care for the garden.
 chase:[1,1,1.1,1.15,1.35,2],
 flee:[1,1,1.25,1.05,1.15,1.6]}
// Neighbours in the order Detour counts them.
const DX=[-1,0,1,0],DZ=[0,1,0,-1],STEP=2,CLIMB=.45
const LAYERS=8192,NAV_TILES=2048,NAV_POLYS=2048,OBSTACLES=256
export const BODY=.35
export const failed=s=>(s&Detour.DT_FAILURE)!==0
let ready=null
export const boot=wasm=>ready??=init(()=>recast({wasmBinary:wasm,locateFile:f=>f}))

export async function navCore({wasm}={}){
 await boot(wasm)
 const filters={}
 for(const [who,cost] of Object.entries(COSTS)){const f=filters[who]=new QueryFilter();f.includeFlags=0xffff;f.excludeFlags=0;cost.forEach((c,i)=>f.setAreaCost(i+1,c))}
 const orig={x:ORIGIN[0],y:0,z:ORIGIN[1]}
 const pack=new Raw.RecastFastLZCompressor(),room=new Raw.RecastLinearAllocator(3<<20)
 const marks=new TileCacheMeshProcess((params,areas,flags)=>{for(let i=0,n=params.polyCount();i<n;i++)flags.set(i,1<<areas.get(i)-1)})
 const cache=new TileCache(),mesh=new NavMesh()
 if(!cache.init(DetourTileCacheParams.create({orig:[orig.x,0,orig.z],cs:CS,ch:CH,width:TILE,height:TILE,walkableHeight:1.9,walkableRadius:BODY,walkableClimb:CLIMB,maxSimplificationError:.9,maxTiles:LAYERS,maxObstacles:OBSTACLES}),room,pack,marks))throw Error('nav: no tile cache')
 if(!mesh.initTiled(NavMeshParams.create({orig,tileWidth:SPAN,tileHeight:SPAN,maxTiles:NAV_TILES,maxPolys:NAV_POLYS})))throw Error('nav: no mesh')
 const query=new NavMeshQuery(mesh,{maxNodes:16384})
 // Ground stays in the cache once it is packed (a few kB for each tile). refs: key -> ref in the cache.
 const refs=new Map(),inside=new Set(),key=r=>r.tx+','+r.ty+','+r.layer
 const grids={heights:new UnsignedCharArray(),areas:new UnsignedCharArray(),cons:new UnsignedCharArray()}
 const H=new Uint8Array(TILE*TILE),A=new Uint8Array(TILE*TILE),C=new Uint8Array(TILE*TILE)

 // Which neighbours can be reached with one step. On the edge and towards another floor of the same
 // tile it is a door (high half of the byte), Detour joins doors that meet.
 function joints(row,others){
  const rest=others.filter(o=>o!==row&&o.tx===row.tx&&o.ty===row.ty).map(o=>({cells:o.cells,base:o.base,h:spread(o)}))
  for(let j=0,k=0;j<TILE;j++)for(let i=0;i<TILE;i++,k++){
   let c=0
   if(A[k])for(let d=0;d<4;d++){
    const u=i+DX[d],v=j+DZ[d];if(u<0||v<0||u>=TILE||v>=TILE){c|=16<<d;continue}
    const q=v*TILE+u;if(A[q]&&Math.abs(H[q]-H[k])<=STEP){c|=1<<d;continue}
    for(const o of rest)if(o.cells[q]&&Math.abs(o.base+o.h[q]*CH-row.base-H[k]*CH)<=(STEP+.6)*CH){c|=16<<d;break}
   }
   C[k]=c
  }
 }
 // 0 when all is well, else the status of Detour.
 function add(row,others=[]){
  const id=key(row);let ref=refs.get(id)
  if(!ref){
   spread(row,H);A.set(row.cells);joints(row,others)
   let x0=TILE,x1=-1,z0=TILE,z1=-1,top=0
   for(let j=0,k=0;j<TILE;j++)for(let i=0;i<TILE;i++,k++)if(A[k]){if(i<x0)x0=i;if(i>x1)x1=i;if(j<z0)z0=j;z1=j;if(H[k]>top)top=H[k]}else H[k]=255
   if(x1<0)return 0
   const h=new Raw.dtTileCacheLayerHeader(),x=ORIGIN[0]+row.tx*SPAN,z=ORIGIN[1]+row.ty*SPAN
   h.magic=Detour.DT_TILECACHE_MAGIC;h.version=Detour.DT_TILECACHE_VERSION;h.tx=row.tx;h.ty=row.ty;h.tlayer=row.layer
   h.set_bmin(0,x);h.set_bmin(1,row.base);h.set_bmin(2,z);h.set_bmax(0,x+SPAN);h.set_bmax(1,row.base+(top+1)*CH);h.set_bmax(2,z+SPAN)
   h.width=h.height=TILE;h.minx=x0;h.maxx=x1;h.miny=z0;h.maxy=z1;h.hmin=0;h.hmax=top
   grids.heights.copy(H);grids.areas.copy(A);grids.cons.copy(C)
   const data=new UnsignedCharArray(),made=buildTileCacheLayer(pack,h,grids.heights,grids.areas,grids.cons,data);Raw.destroy(h)
   if(failed(made)){data.destroy();return made}
   const put=cache.addTile(data);if(failed(put.status)){data.destroy();return put.status}
   refs.set(id,ref=put.tileRef)
  }
  // By place, since buildNavMeshTile() of the package takes no plain number (0.44.0).
  const s=cache.buildNavMeshTilesAt(row.tx,row.ty,mesh);if(failed(s))return s
  inside.add(id);return 0
 }
 function leave(rows){for(const r of rows){const id=key(r);if(!inside.delete(id))continue;const t=mesh.getTileRefAt(r.tx,r.ty,r.layer);if(t)mesh.removeTile(t)}}

 // ---- places and ways ----
 function find(x,z,{y,reach=2.5,who='walker'}={}){
  // Nearest in the plane. Without a height the lowest floor within reach counts.
  const f=filters[who]||filters.walker,at={x,y:y??200,z}
  let best=null
  const one=(cy,hy,r)=>{const p=query.findNearestPoly({x,y:cy,z},{halfExtents:{x:r,y:hy,z:r},filter:f});return p.success&&p.nearestRef?p:null}
  for(const r of [.6,reach]){
   if(y!==undefined){best=one(y,3,r)||one(y,12,r)}
   else{
    const q=query.queryPolygons({x,y:200,z},{x:r,y:900,z:r},{filter:f,maxPolys:128});let least=1e9
    if(q.success)for(const ref of q.polyRefs){
     const c=query.closestPointOnPoly(ref,at);if(!c.success)continue
     const p=c.closestPoint,d=hypot(p.x-x,p.z-z),s=d*4+p.y*.5;if(d<=r*1.42&&s<least){least=s;best={nearestRef:ref,nearestPoint:p}}
    }
   }
   if(best)break
  }
  return best&&{ref:best.nearestRef,p:best.nearestPoint,d:hypot(best.nearestPoint.x-x,best.nearestPoint.z-z)}
 }
 function near(x,z,options){
  const q=find(x,z,options);if(!q)return null
  return {x:q.p.x,z:q.p.z,y:q.p.y,d:q.d,area:areaAt(q.ref)}
 }
 const names=Object.keys(AREA)
 function areaAt(ref){const r=mesh.getPolyArea?.(ref);return names[(r?.area??r)-1]||''}
 // reach: how far from the two ends the mesh may lie. partial: ends at the nearest place that can be reached.
 function path(from,to,{who='walker',reach=4}={}){
  const f=filters[who]||filters.walker,a=find(from[0],from[1],{y:from[2],reach,who}),b=a&&find(to[0],to[1],{y:to[2],reach:max(reach,6),who})
  if(!a||!b)return null
  const w=query.findPath(a.ref,b.ref,a.p,b.p,{filter:f,maxPathPolys:1024})
  try{
   if(!w.success||!w.polys.size)return null
   let end=b.p,partial=(w.status&(Detour.DT_PARTIAL_RESULT|Detour.DT_BUFFER_TOO_SMALL|Detour.DT_OUT_OF_NODES))!==0
   const last=w.polys.get(w.polys.size-1);if(last!==b.ref){partial=true;const c=query.closestPointOnPoly(last,b.p);if(c.success)end=c.closestPoint}
   const s=query.findStraightPath(a.p,end,w.polys,{maxStraightPathPoints:512})
   try{
    if(!s.success)return null
    const points=[];let length=0
    for(let i=0;i<s.straightPathCount;i++){
     const p=[s.straightPath.get(i*3),s.straightPath.get(i*3+2),s.straightPath.get(i*3+1)],q=points.at(-1),d=q?hypot(p[0]-q[0],p[1]-q[1]):0
     if(q&&d<.05)continue;length+=d;points.push(p)
    }
    // The last metres to a place beside the mesh are up to the walker.
    return points.length?{points,partial,length,gap:hypot(points.at(-1)[0]-to[0],points.at(-1)[1]-to[1])}:null
   }finally{s.straightPath.destroy();s.straightPathFlags.destroy();s.straightPathRefs.destroy()}
  }finally{w.polys.destroy()}
 }

 // ---- things in the way for a while ----
 const stuff=new Map();let waiting=0
 function put(o){
  const y=o.y===undefined?-100:o.y-1.2,h=o.y===undefined?2000:3.4,pad=BODY
  const r=o.r!==undefined?cache.addCylinderObstacle({x:o.x,y,z:o.z},o.r+pad,h):cache.addBoxObstacle({x:o.x,y:y+h/2,z:o.z},{x:o.hl+pad,y:h/2,z:o.hw+pad},(o.yaw||0)-PI/2)
  o.made=r.success?r.obstacle:null;if(r.success)waiting++;return r.success
 }
 const take=o=>{if(o.made){cache.removeObstacle(o.made);o.made=null;waiting++}}
 function obstacle(id,what){
  const old=stuff.get(id);if(old){take(old);stuff.delete(id)}
  if(!what||!Number.isFinite(what.x)||!Number.isFinite(what.z))return !!old
  if(stuff.size>=OBSTACLES-8)return false
  const o={x:what.x,z:what.z,y:what.y,yaw:what.yaw||0};if(what.r!==undefined)o.r=min(12,what.r);else{o.hl=min(15,what.hl??1);o.hw=min(15,what.hw??1)}
  stuff.set(id,o);put(o);if(waiting>40)settle();return true
 }
 // Detour keeps for every obstacle the tiles it touched. Ground that came later does not know of it.
 function again(x0,z0,x1,z1){let n=0;for(const o of stuff.values()){const r=(o.r??hypot(o.hl,o.hw))+1;if(o.x+r>x0&&o.x-r<x1&&o.z+r>z0&&o.z-r<z1){take(o);put(o);if(++n%20===0)settle()}}return n}
 // Works until the ground is up to date or the milliseconds are over.
 function settle(ms=1e9){
  if(!waiting)return true
  const until=performance.now()+ms
  for(let k=0;k<400;k++){if(cache.update(mesh).upToDate){waiting=0;return true}if(performance.now()>until)return false}
  return false
 }
 return {add,leave,path,near,obstacle,again,settle,get full(){return refs.size>LAYERS-900},get tiles(){return inside.size},get things(){return stuff.size},mesh,query}
}

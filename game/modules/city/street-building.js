// One accurate building from surveyed facts. Owned by the "builder" workstream.
// The segment modules of a surveyed street (alije-1.js ...) describe each real
// building as a spec and call building(city, spec). This contract is fixed:
// add fields, never rename or remove one.
//
// building(city, spec)
//   hides whatever the game draws inside the footprint today (base city mesh
//   and other modules' dressing), builds the surveyed building in its place and
//   returns {group, footprint, edges, height}. Unknown fields are ignored and
//   every field has a sensible default, so a spec with only `id` and `floors`
//   already gives a clean building.
// clear(city, polygon, {margin=0.6, above=0.25})
//   only removes: everything inside the polygon that stands above the ground.
//   Use it for wrong fragments (things that do not exist in reality).
// edges(city, idOrFootprint, faces)
//   lists the facade edges: [{index, length, bearing, side}] where bearing is
//   the compass direction the wall looks at and side is 'street', 'back',
//   'left' or 'right' (left and right as seen from the street).
//
// spec = {
//  id: 238959778,            OSM building id from D.blocks whose outline is used, or
//  footprint: [[x,z],...],   explicit outline in world metres when the map has none or is wrong
//  name: 'Bezistan', status: 'verified' | 'estimated', note: '',
//  faces: [x,z],             point the 'street' facade looks at (default: the nearest point of the street passed in city.street)
//  floors: 3,                storeys including the ground floor
//  groundHeight: 3.2, floorHeight: 2.8, plinth: 0.4,
//  wall: {material:'plaster_painted', color:'#d8c9a8', base:'#8f8a80',
//         band:{color:'#b5651d', height:0.25, at:'floors' | 'top' | 'ground'}},
//  roof: {type:'flat' | 'gable' | 'hip' | 'mono' | 'mansard', pitch:30, material:'roof_tile_red', color:'#9a4a34',
//         overhang:0.5, ridge:'long' | 'short', parapet:0.5, chimneys:2, dormers:0, gutter:true,
//         gable:{material:'plaster_painted', color:'#d8c9a8', windows:1}},
//  sides: {street:{...facade}, back:{...facade}, left:{...facade}, right:{...facade}},
//  edges: {4:{...facade}},   facade of one outline edge by index, wins over sides
//  extras: [{type:'sign' | 'awning' | 'ac' | 'canopy' | 'stairs' | 'satellite', ...}]
// }
// facade = {
//  wall: {material, color},                 this facade only
//  bays: 6,                                 window columns across the facade (default from its length)
//  window: {w:1.3, h:1.4, sill:0.9, frame:'#f2f2f2', leaves:2,
//           type:'casement' | 'ribbon' | 'french' | 'fixed', shutter:'roller' | 'louvre' | 'none'},
//  storeys: {2:{window:{...}, bays:4}},      a storey that differs (0 is the ground floor)
//  blank: [0,5],                            bay indexes without a window
//  balconies: [{bays:[1,2], floors:[1,2], depth:1.2, type:'solid' | 'rail' | 'glass' | 'loggia', color:'#8d9c8d', flowers:true}],
//  ground: {type:'flats' | 'shops' | 'garage' | 'blank', height:3.2, color:'#cfc6b4',
//           units:[{width:5.5, name:'Apoteka', sign:'APOTEKA', signColor:'#c8102e', textColor:'#ffffff', signHeight:0.8,
//                   glazing:'full' | 'window' | 'door', frame:'#333333', awning:'#b22222', door:'left' | 'centre' | 'right', closed:false}],
//           canopy:{depth:1.2, color:'#555555'}, steps:2},
//  entrance: {bay:2, type:'door' | 'double' | 'stairwell', canopy:true, steps:3},
//  pilasters: {every:1, color:'#7ac143', width:0.35},
//  ac: [[bay,floor],...], downpipes: [0,6], graffiti: false
// }
//
// ---- what the builder added (fields only, nothing renamed) -------------------
//  Outline order. building() and edges() orient the outline clockwise seen from
//  above (x east, z south) before numbering edges, so `index` always comes from
//  edges(); each entry also carries a, b (world end points), t, n, mx, mz.
//  facade.entrance.color (door colour), facade.balconies[].type also 'wood',
//  facade.window.type 'ribbon' fills the bay, facade.downpipes are bay
//  boundaries (0 = left corner, bays = right corner), unit.sub (small second
//  line under a sign), unit.font, spec.extras[].{side,edge,u,bay,y,floor,w,h,
//  depth,text,color,textColor,steps}, roof.flatColor, roof.stairHead:false,
//  roof.chimneyColor, spec.party:[edgeIndex,...] to force a blank party wall
//  (found automatically from touching footprints otherwise).
//  spec.corners:[{at:vertexIndex, type:'chamfer'|'round'|'bay', size:2, segments:5, depth:0.8}]
//  treats corners of the raw outline (index before orienting) as a chamfer, a rounded
//  arc or a projecting bay; edges(city, {id|footprint, corners, faces}) lists the result.
//  wall.material also takes the scans by short names: 'brick' (facing brick, red-brown
//  courses), 'render' (rough render), 'smooth' (smooth plaster), 'panels' (concrete
//  panels), or any pbr key (brick_red, brick_hollow, plaster_weathered, concrete_blocks,
//  facade_insulation ...). Colours stay exact: wall.color is what the viewer sees.
//  Ribbon windows: facade.window={type:'ribbon', span:true, unit:1.3, h, sill} gives one
//  continuous band of white-framed units (thin mullions every `unit` metres) per floor
//  between the verticals; verticals are facade.pilasters={every:n | at:[boundary indexes],
//  width:1.2 (any width, a framed coloured bay), depth:0.06, color, fromFirst:true to
//  start above the ground floor}. Without span a ribbon window fills each bay.
//  A shop sign is drawn only when unit.sign is given; name alone draws nothing.
//  spec.frame:true builds an unfinished skeleton instead (bare concrete columns, slabs
//  with open floors and a stair core, no walls, windows or roof); spec.frameColor.
//  Spec colours are exact: scan albedo is normalised so a wall written #f0d060 reads
//  as #f0d060 in sun. Shop glass is transparent over a furnished interior.
//  Round three additions:
//  spec.wear 0..1 (seeded): plinth dirt, rain streaks under sills and roof edges, patched
//  or repainted areas, mismatched window frames, AC units with pipes, a cable run.
//  balconies type:'loggia' (recessed, stacked per bay; depth, glazed:true, color, flowers).
//  Concave outlines get a roof per convex piece, so an L-shaped house has a valley.
//  spec.type:'canopy' (or open:true): posts and a mono-pitch sheet roof, nothing glazed.
//    height (eave, m), roof:{pitch,color}, postMaterial:'steel'|'wood', postColor,
//    postSpacing (m), attach: edge index of the high side (else the edge farthest from
//    the street). The footprint is the roof outline; inside there are only the rooms
//    behind shop fronts (room-window.js; unit.kind or spec.trade names the trade).
//  spec.type:'kiosk', variant:'container'|'newsstand'|'pagoda'|'betting'|'shutter',
//    color, accent, roofColor, awning, sign/signColor/textColor (sign only if given),
//    height, wear (stickers, posters, AC box, side shutter). Footprint about 2x3 m.
//  extras: {type:'barrel', u, y, w, depth, color, color2} curved awning;
//    {type:'arch', u, w, h, color} glazed brick arch entrance;
//    {type:'bayband', floor|y, u0, u1, h, depth, module} glazed band across a facade.
//  consolidate(city): runs by itself 1.5 s after the last building() and merges the
//  buildings of each 100 m cell into one mesh per material (URL merge=0 disables it).
//  Wall alias render and rough_render now map to plaster_painted (fine grain).
//  sweep() skips surfaces only by the mesh's own name or material, never by a parent's,
//  and always sweeps fences, gates, pillars, posts, rails, hedges, walls and similar.
//  Demo URLs: buildingdemo=1 plus extras=1 (canopies, loggias, L house, at=<metres>) or
//  colourtest=1 (pure #f0d060 and #ffffff walls beside a white kit box).
//  building() also returns {id, stats:{near,far}} and tags everything it makes
//  with userData.street=true. claimedAt(x,z) tells whether a point lies in a
//  built footprint (homes-dress and kit.field use it to skip those houses).
import {outline,orient,classify,generate,measure,applyCorners} from './street-building-build.js'
import {area,inside,edgeDistance,rngOf} from './street-building-geo.js'
import {SignAtlas} from './street-building-sign.js'
import {Batch} from './street-building-geo.js'
import {demoBuildings} from './street-building-demo.js'
import {roomMeshes} from './room-window.js'
import {addFixture} from './fixture-lights.js'
import {reaches,middle,retire,own} from './geo-shell.js'
const {abs,hypot,min,max}=Math

export const ready=true

// ---- claims: footprints that belong to a built building ------------------------
const claims=new Map()
function remember(c){
 for(let i=Math.floor(c.x0/32);i<=Math.floor(c.x1/32);i++)
 for(let j=Math.floor(c.z0/32);j<=Math.floor(c.z1/32);j++){
  const key=i*10000+j
  if(!claims.has(key))claims.set(key,[])
  claims.get(key).push(c)
 }
}
export function claimedAt(x,z){
 const rows=claims.get(Math.floor(x/32)*10000+Math.floor(z/32))
 if(!rows)return false
 for(const c of rows){
  if(x<c.x0||x>c.x1||z<c.z0||z>c.z1)continue
  if(inside(c.poly,x,z)||edgeDistance(c.poly,x,z)<c.margin)return true
 }
 return false
}
const boxOf=(poly,m=0)=>{
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
 for(const [x,z] of poly){x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)}
 return {x0:x0-m,x1:x1+m,z0:z0-m,z1:z1+m}
}
if(typeof globalThis!=='undefined')globalThis.__streetClaimed=claimedAt

// ---- footprint lookup ---------------------------------------------------------------
const blockIndex=new WeakMap()
function blocksOf(city){
 let ix=blockIndex.get(city.D)
 if(ix)return ix
 const byId=new Map(),cell=48,grid=new Map()
 const polys=city.D.blocks.map(([p,id],i)=>{
  const q=outline(p);byId.set(id,i)
  const b=boxOf(q)
  for(let a=Math.floor(b.x0/cell);a<=Math.floor(b.x1/cell);a++)for(let c=Math.floor(b.z0/cell);c<=Math.floor(b.z1/cell);c++){
   const k=a*100003+c;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i)
  }
  return {poly:q,id,box:b,beforeRefit:city.D.blocks[i].beforeRefit}
 })
 ix={byId,polys,grid,cell}
 blockIndex.set(city.D,ix)
 return ix
}
function nearbyBlocks(city,x,z){
 const ix=blocksOf(city)
 return (ix.grid.get(Math.floor(x/ix.cell)*100003+Math.floor(z/ix.cell))||[]).map(i=>ix.polys[i])
}
function resolve(city,idOrFootprint,spec){
 if(Array.isArray(idOrFootprint))return outline(idOrFootprint)
 const ix=blocksOf(city),i=ix.byId.get(idOrFootprint)
 if(i===undefined)return null
 return ix.polys[i].poly
}
function streetPoint(city,P){
 const s=city.street
 if(!s?.locate||!s.along)return null
 let cx=0,cz=0;for(const [x,z] of P){cx+=x;cz+=z};cx/=P.length;cz/=P.length
 const l=s.locate(cx,cz),p=s.along(l.metres)
 return [p.x,p.z]
}

export function edges(city,idOrFootprint,faces,corners){
 try{
  let src=idOrFootprint
  if(src&&!Array.isArray(src)&&typeof src==='object'){faces=faces||src.faces;corners=corners||src.corners;src=src.footprint||src.id}
  let raw=resolve(city,src)
  if(!raw)return []
  raw=applyCorners(raw,corners)
  const P=orient(raw)
  return classify(P,faces,streetPoint(city,P)).map(e=>({index:e.index,length:+e.length.toFixed(2),bearing:Math.round(e.bearing),side:e.side,a:e.a,b:e.b,t:e.t,n:e.n,mx:e.mx,mz:e.mz}))
 }catch(error){console.error('[builder] edges',error);return []}
}

// ---- clear -----------------------------------------------------------------------------
const GROUND=['grass','forest','field','park','pitch','road','path','plaza','square','yard','water','rail','stripe','sand','earth']
const MOVING=/(^|[\s_:·-])(car|cars|vehicle|traffic|bus|human|people|person|pedestrian|crowd|npc|player|walker|life|actor|bird)/i
const STANDING=/(fence|gate|pillar|column|post|rail|hedge|bollard|wall|ograd|kapij|stub|pergola|canopy|shed|lamp|sign)/i
const SURFACE=/(sidewalk|pavement|kerb|curb|road|asphalt|terrain|ground|lawn|grass|crossing|marking|paving|river|water)/i
const pending=[]
let sweepTimers=false
function chain(o,test){for(let p=o;p;p=p.parent)if(test(p))return true;return false}
export function clear(city,polygon,{margin=.6,above=.25,shell=false}={}){
 try{
  const poly=outline(polygon)
  const b=boxOf(poly,margin)
  const m2=Math.max(margin,1.5),b2=boxOf(poly,m2)
  let count=0
  const nearP=(x,z)=>inside(poly,x,z)||edgeDistance(poly,x,z)<=m2+.3
  const {chunks=[],mats={},ground}=city
  const skip=new Set(GROUND.map(k=>mats[k]).filter(Boolean))
  // The base town draws the shop awnings of a map outline in the colour of sand. The ground
  // stays, the sheets at head height go with the house: they hung in the air beside the new one.
  const awning=mats.sand;skip.delete(awning)
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,radius=hypot(b.x1-b.x0,b.z1-b.z0)/2
  const inP=(x,z)=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&(inside(poly,x,z)||edgeDistance(poly,x,z)<margin)
  for(const [mesh,sphere] of chunks){
   if(mesh.userData?.street||skip.has(mesh.material))continue
   if(hypot(sphere.center.x-cx,sphere.center.z-cz)>sphere.radius+radius)continue
   const pos=mesh.geometry.attributes.position,a=pos.array
   const index=mesh.geometry.index?.array
   let changed=false
   const nt=index?index.length/3:a.length/9
   for(let t=0;t<nt;t++){
    let i0,i1,i2
    if(index){i0=index[t*3]*3;i1=index[t*3+1]*3;i2=index[t*3+2]*3}else{i0=t*9;i1=i0+3;i2=i0+6}
    const x=(a[i0]+a[i1]+a[i2])/3,z=(a[i0+2]+a[i1+2]+a[i2+2])/3
    if(x<b2.x0||x>b2.x1||z<b2.z0||z>b2.z1)continue
    const y=(a[i0+1]+a[i1+1]+a[i2+1])/3
    if(mesh.material===awning&&y<=(ground?ground(x,z):0)+1.8)continue
    if(!inP(x,z)){
     // eaves and overhangs of the old roof reach past the outline
     if(y<=(ground?ground(x,z):0)+2.2)continue
     if(!nearP(x,z)||!nearP(a[i0],a[i0+2])||!nearP(a[i1],a[i1+2])||!nearP(a[i2],a[i2+2]))continue
    }
    // a former shell leaves nothing behind, its plinth included
    if(!shell&&y<=(ground?ground(x,z):0)+above)continue
    if(a[i0]===a[i1]&&a[i1]===a[i2]&&a[i0+1]===a[i1+1]&&a[i0+2]===a[i1+2])continue
    if(index){index[t*3+1]=index[t*3];index[t*3+2]=index[t*3]}
    else{a.copyWithin(i0+3,i0,i0+3);a.copyWithin(i0+6,i0,i0+3)}
    changed=true;count++
   }
   if(changed){if(index)mesh.geometry.index.needsUpdate=true;else pos.needsUpdate=true}
  }
  if(shell){
   // The old outline of a house that was rebuilt smaller or elsewhere. Its site is open
   // ground now: trees, cars and paving on it stay. Only what hung on its walls (window
   // frames, signs, awnings) goes with them, along each wall line.
   poly.forEach((a,i)=>{
    const wall=[a,poly[(i+1)%poly.length]]
    pending.push({poly:wall,b:boxOf(wall,.9),margin:.9,above})
   })
   // The house dressing is generated by footprint centre. A small claim there stops it.
   const [x,z]=middle(poly)
   if(!claimedAt(x,z)){
    const spot=[[x-.2,z-.2],[x+.2,z-.2],[x+.2,z+.2],[x-.2,z+.2]]
    remember({poly:spot,margin:.2,...boxOf(spot)})
   }
   if(!city.batchStreets)schedule(city)
   return count
  }
  const claim={poly,margin:Math.max(.2,margin),...boxOf(poly)}
  remember(claim)
  pending.push({poly,b,margin,above})
  try{city.kit?.claim?.((x,z)=>x>=claim.x0-.2&&x<=claim.x1+.2&&z>=claim.z0-.2&&z<=claim.z1+.2&&(inside(poly,x,z)||edgeDistance(poly,x,z)<claim.margin),boxOf(poly,.2))}catch{}
  if(!city.batchStreets)schedule(city)
  return count
 }catch(error){console.error('[builder] clear',error);return 0}
}
function schedule(city){
 if(sweepTimers||typeof setTimeout==='undefined')return
 sweepTimers=true
 // Later streamed instances already use kit.claim and the residential claims.
 setTimeout(()=>{sweepTimers=false;try{sweep(city)}catch(e){console.error('[builder] sweep',e)}},0)
}
// Other modules' objects inside a cleared footprint: instances shrink to nothing,
// small meshes hide, large merged meshes lose the triangles that lie inside.
export function sweep(city){
 const {scene,T,ground,chunks=[]}=city
 if(!scene||!pending.length)return 0
 const all=boxOf(pending.flatMap(p=>[[p.b.x0,p.b.z0],[p.b.x1,p.b.z1]]))
 const chunkMeshes=new Set(chunks.map(c=>c[0]))
 const bins=new Map(),key=(x,z)=>Math.floor(x/24)*10000+Math.floor(z/24)
 for(const p of pending){
  for(let i=Math.floor(p.b.x0/24);i<=Math.floor(p.b.x1/24);i++)
  for(let j=Math.floor(p.b.z0/24);j<=Math.floor(p.b.z1/24);j++){
   const k=i*10000+j
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(p)
  }
 }
 const inAny=(x,z)=>{
  if(x<all.x0||x>all.x1||z<all.z0||z>all.z1)return null
  const candidates=bins.get(key(x,z));if(!candidates)return null
  for(const p of candidates)if(x>=p.b.x0&&x<=p.b.x1&&z>=p.b.z0&&z<=p.b.z1&&(inside(p.poly,x,z)||edgeDistance(p.poly,x,z)<p.margin))return p
  return null
 }
 const v=new T.Vector3(),bbox=new T.Box3(),zero=new T.Matrix4().makeScale(0,0,0),mat=new T.Matrix4()
 let hidden=0
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.visible||chunkMeshes.has(o)||(!o.isMesh&&!o.isInstancedMesh))return
  if(o.userData?.street||chain(o,p=>p.userData?.street))return
  const nm=[];for(let p=o;p;p=p.parent)if(p.name)nm.push(p.name)
  const names=nm.join(' ')
  // surfaces are matched on the mesh's own name and material, never on a parent's, and
  // anything named like a fence, gate, pillar or railing is always swept
  const own=(o.name||'')+' '+(Array.isArray(o.material)?o.material.map(m=>m?.name||'').join(' '):(o.material?.name||''))
  const standing=STANDING.test(names)
  if(MOVING.test(names)||(!standing&&SURFACE.test(own))||o.userData?.dynamic)return
  if(o.isSkinnedMesh||!o.geometry?.attributes?.position)return
  if(o.isInstancedMesh){
   let changed=false
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,mat);v.setFromMatrixPosition(mat).applyMatrix4(o.matrixWorld)
    if(mat.elements[0]===0&&mat.elements[5]===0)continue
    if(inAny(v.x,v.z)){o.setMatrixAt(i,zero);changed=true;hidden++}
   }
   if(changed){o.instanceMatrix.needsUpdate=true}
   return
  }
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  bbox.copy(g.boundingBox).applyMatrix4(o.matrixWorld)
  if(bbox.max.x<all.x0||bbox.min.x>all.x1||bbox.max.z<all.z0||bbox.min.z>all.z1)return
  const sx=bbox.max.x-bbox.min.x,sz=bbox.max.z-bbox.min.z
  let pos=g.attributes.position
  if(max(sx,sz)<14){
   v.set((bbox.min.x+bbox.max.x)/2,0,(bbox.min.z+bbox.max.z)/2)
   const base=bbox.min.y
   if(inAny(v.x,v.z)&&base>(ground?ground(v.x,v.z):0)-.3){o.visible=false;o.userData.retired=true;hidden++}
   return
  }
  // large merged mesh: collapse the triangles inside
  let idx=g.index?.array
  const nt=idx?idx.length/3:pos.count/3
  const w=new T.Vector3()
  let changed=false
  // An affine transform preserves the centroid. Avoid three temporary arrays per triangle.
  for(let t=0;t<nt;t++){
   const i0=idx?idx[t*3]:t*3,i1=idx?idx[t*3+1]:t*3+1,i2=idx?idx[t*3+2]:t*3+2
   if(i0===i1&&i1===i2)continue
   const {x,y,z}=w.set((pos.getX(i0)+pos.getX(i1)+pos.getX(i2))/3,(pos.getY(i0)+pos.getY(i1)+pos.getY(i2))/3,(pos.getZ(i0)+pos.getZ(i1)+pos.getZ(i2))/3).applyMatrix4(o.matrixWorld)
   const hit=inAny(x,z)
   if(!hit||y<=(ground?ground(x,z):0)+hit.above)continue
   // Shared kit instances must never lose geometry in unrelated locations.
   if(!changed){
    o.geometry=g.clone()
    if(idx)idx=o.geometry.index.array
    else pos=o.geometry.attributes.position
   }
   if(idx){idx[t*3+1]=idx[t*3];idx[t*3+2]=idx[t*3]}
   else for(const i of [i1,i2])pos.setXYZ(i,pos.getX(i0),pos.getY(i0),pos.getZ(i0))
   changed=true;hidden++
  }
  if(changed){if(idx)o.geometry.index.needsUpdate=true;else pos.needsUpdate=true}
 })
 return hidden
}

// ---- building ------------------------------------------------------------------------------
function partyFlags(city,P,spec){
 const flags=P.map(()=>false)
 const cx=P.reduce((s,p)=>s+p[0],0)/P.length,cz=P.reduce((s,p)=>s+p[1],0)/P.length
 const near=nearbyBlocks(city,cx,cz)
 for(let i=0;i<P.length;i++){
  const a=P[i],b=P[(i+1)%P.length],L=hypot(b[0]-a[0],b[1]-a[1])
  if(L<1)continue
  let shared=0
  for(const f of [.25,.5,.75]){
   const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
   for(const q of near){
    if(spec.id!==undefined&&q.id===spec.id)continue
    if(x<q.box.x0-.5||x>q.box.x1+.5||z<q.box.z0-.5||z>q.box.z1+.5)continue
    // skip the base copy of this very building
    const qc=[q.poly.reduce((s,p)=>s+p[0],0)/q.poly.length,q.poly.reduce((s,p)=>s+p[1],0)/q.poly.length]
    if(hypot(qc[0]-cx,qc[1]-cz)<1.2)continue
    if(edgeDistance(q.poly,x,z)<.3&&!inside(q.poly,x,z)||edgeDistance(q.poly,x,z)<.3){shared++;break}
   }
  }
  flags[i]=shared>=3
 }
 for(const k of spec.party||[])flags[k]=true
 return flags
}
function materialFor(city,M,key,spec){
 const {T}=city
 const ALIAS={brick:'brick_red',facing_brick:'brick_red',render:'plaster_painted',rough_render:'plaster_painted',smooth:'plaster_white',plaster:'plaster_white',panels:'concrete_blocks',concrete_panels:'concrete_blocks',facade:'facade_insulation'}
 const pick=n=>M.get(ALIAS[n]||n)
 if(key.startsWith('wall:'))return pick(key.slice(5))
 switch(key){
  case 'roof':return pick(spec.roof?.material||'roof_tile_red')
  case 'roofFlat':return pick('concrete')
  case 'frame':return pick('pvc_white')
  case 'metal':return pick('paint')
  case 'wood':return pick('wood_planks')
  case 'fabric':return pick('fabric_awning')
  case 'glass':return M.glass
  case 'shopGlass':return M.shopGlass
  case 'flora':return M.flora||(M.flora=Object.assign(new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),{userData:{street:true}}))
 }
 return pick('plaster_white')
}
const SHADOW=new Set(['roof','roofFlat'])
export function building(city,spec){
 // No walls are made while the tiles show them, so town.js does not look for any.
 if(city.tileFacades)city.drawn?.('street-building')
 try{
  const raw=spec.footprint?outline(spec.footprint):resolve(city,spec.id)
  if(!raw||raw.length<3){console.warn('[builder] no outline for',spec.id,spec.name);return null}
  const P=orient(applyCorners(raw,spec.corners))
  // wrong fragments of the old city first
  if(spec.id!=null){
   const ix=blocksOf(city),previous=ix.polys[ix.byId.get(spec.id)]?.beforeRefit
   if(previous)clear(city,previous,{margin:.36,shell:true})
  }
  clear(city,P,{margin:.2})
  // The map's outline of the same house can be larger or stand elsewhere. Its solid is
  // replaced below, so walls left there could be walked through.
  own(city.D,spec.id)
  const former=spec.id==null?null:resolve(city,spec.id)
  if(former&&reaches(former,P))clear(city,former,{margin:.4,shell:true})
  // base buildings that stand where the surveyed outline is (the outline may differ from the map's)
  {
   const cxp=P.reduce((t,q)=>t+q[0],0)/P.length,czp=P.reduce((t,q)=>t+q[1],0)/P.length
   for(const q of nearbyBlocks(city,cxp,czp)){
    if(q.id===spec.id)continue
    const qc=[q.poly.reduce((t,r)=>t+r[0],0)/q.poly.length,q.poly.reduce((t,r)=>t+r[1],0)/q.poly.length]
    if(inside(P,qc[0],qc[1])||inside(q.poly,cxp,czp)){
     clear(city,q.poly,{margin:.2})
     // the solid goes with the walls, unless a surveyed building uses that outline
     retire(city.D,q.id)
    }
   }
  }
  const party=partyFlags(city,P,spec)
  const sp=streetPoint(city,P)
  const g=generate(city,spec,P,{streetPoint:sp,party})
  g.E.forEach((e,i)=>{e.party=party[i]})
  return assemble(city,spec,P,g,sp,party)
 }catch(error){console.error('[builder] '+(spec?.name||spec?.id)+': '+(error?.stack||error));return null}
}
function assemble(city,spec,P,g,sp,party){
 const {T,scene}=city
 // generate() walks the edges while it builds; party flags must be known first
 const serial=buildCount.get(city)||0;buildCount.set(city,serial+1)
 const lods=[]
 const stats={near:0,far:0,triangles:0}
 const root=new T.Group()
 root.name='Zgrada · '+(spec.name||spec.id||'bez imena')
 root.userData={street:true,id:spec.id,status:spec.status||'estimated'}
 const lod=new T.LOD()
 lod.position.set(g.info.cx,0,g.info.cz)
 const M=g.M
 g.levels.forEach((lv,li)=>{
  const grp=new T.Group()
  grp.userData.street=true
  for(const [key,batch] of lv.batches){
   if(batch.empty)continue
   const mat=materialFor(city,M,key,spec)
   const mesh=batch.mesh(mat,{shadow:key.startsWith('wall:')||SHADOW.has(key)||key==='roof'||key==='metal'&&li===0})
   mesh.name=key;if(mat.userData.streetBase)mesh.onBeforeRender=()=>measure(mat)
   mesh.castShadow=key.startsWith('wall:')||key==='roof'||key==='roofFlat'||(key==='metal'&&li===0)
   grp.add(mesh)
   stats[li?'far':'near']++
   stats.triangles+=batch.triangles
  }
  const {room,lamps}=lv.ctx
  if(room?.count){
   for(const mesh of [...roomMeshes(city,room,'',g.info.cx,g.info.cz).children]){grp.add(mesh);stats.near++}
   stats.rooms=lv.ctx.trades;stats.roomTriangles=room.count;stats.triangles+=room.count
   for(const l of lamps)addFixture(scene,l,l.hex,l.radius,l.power,.34)
  }
  if(lv.atlas.count&&li===0){
   const tex=lv.atlas.build()
   const sb=new Batch(T,[g.info.cx,g.info.cz])
   for(const q of lv.signQuads)sb.quad(q.corners[0],q.corners[1],q.corners[2],q.corners[3],'#ffffff',q.hint,lv.atlas.uvs(q.idx))
   const sm=new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.5,metalness:0,envMapIntensity:.6})
   sm.userData.street=true
   const mesh=sb.mesh(sm);mesh.name='signs'
   grp.add(mesh);stats.near++
  }
  lods.push(grp)
 })
 let rad=0
 for(const [x,z] of P)rad=max(rad,hypot(x-g.info.cx,z-g.info.cz))
 if(lods.length){
 lod.addLevel(lods[0],0)
 lod.addLevel(lods[1],170+rad*.5)
 root.add(lod)
 }
 scene.add(root)
 // Keep the collision grid and the map aligned with the replacement facades.
 if(city.D?.blocks&&spec.type!=='canopy'&&!spec.open){
  const old=spec.id==null?null:city.D.blocks.find(b=>b[1]===spec.id)
  if(old)old[0]=P
  else city.D.blocks.push([P,spec.id??('street-'+serial)])
  // A tree of the base map cannot stand inside the house.
  const trees=city.D.trees
  for(let i=(trees?.length||0)-1;i>=0;i--){
   const [x,z]=trees[i]
   if(abs(x-g.info.cx)<=rad&&abs(z-g.info.cz)<=rad&&inside(P,x,z))trees.splice(i,1)
  }
 }
 if(lods.length)built.push({root,lod,cx:g.info.cx,cz:g.info.cz,rad,merged:false})
 if(!city.batchStreets)scheduleConsolidate(city)
 let top=g.yEave+(g.H.top||0)
 return {group:root,footprint:P,edges:g.E.map(e=>({index:e.index,length:+e.length.toFixed(2),bearing:Math.round(e.bearing),side:e.side,party:!!e.party})),height:top-g.B,id:spec.id,stats}
}

// ---- consolidation: one mesh per material per street cell -----------------------------------
// Every building is built as its own two-level LOD. A moment after the last building() call
// the buildings are grouped into cells of CELL metres along the street and the static
// geometry of each cell is merged per material (same material instance, world positions baked,
// cell centre as the local origin). A cell gets its own near and far level, so ten shops with
// the same plaster, glass and metal cost three draws, not thirty. The per-building LOD is
// removed from the render tree once the cell takes over its geometry.
// hiding or removing result.group afterwards does not affect the merged cell geometry.
// URL merge=0 turns this off; street.consolidate(city) can be called by hand.
const CELL=100
const built=[],buildCount=new WeakMap()
let consolidateTimer=0
function scheduleConsolidate(city){
 if(typeof setTimeout==='undefined'||(typeof location!=='undefined'&&new URLSearchParams(location.search).get('merge')==='0'))return
 clearTimeout(consolidateTimer)
 consolidateTimer=setTimeout(()=>{try{consolidate(city)}catch(e){console.error('[builder] consolidate',e)}},1500)
}
export function consolidate(city){
 const {T,scene}=city
 const todo=built.filter(b=>!b.merged&&b.root.parent===scene)
 if(todo.length<2)return null
 const cells=new Map()
 for(const b of todo){
  const key=Math.floor(b.cx/CELL)+':'+Math.floor(b.cz/CELL)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(b)
 }
 for(const b of todo)b.root.updateWorldMatrix(true,true)
 const v=new T.Vector3()
 const report={cells:0,buildings:0,before:0,after:0}
 for(const [key,list] of cells){
  if(list.length<2)continue
  let ox=0,oz=0;for(const b of list){ox+=b.cx;oz+=b.cz};ox/=list.length;oz/=list.length
  let rad=0;for(const b of list)rad=max(rad,hypot(b.cx-ox,b.cz-oz)+b.rad)
  const cellLod=new T.LOD();cellLod.position.set(ox,0,oz);cellLod.name='Ulica ćelija '+key
  cellLod.userData.street=true
  for(let li=0;li<2;li++){
   const groups=new Map(),grp=new T.Group();grp.userData.street=true
   for(const b of list){
    const level=b.lod.levels[li].object
    report.before+=level.children.length
    for(const mesh of [...level.children]){
     if(!mesh.isMesh)continue
     const g=mesh.geometry,pos=g.attributes.position
     if(mesh.name==='signs'||!mesh.material||Array.isArray(mesh.material)){
      mesh.updateMatrixWorld(true)
      mesh.matrix.copy(mesh.matrixWorld).decompose(mesh.position,mesh.quaternion,mesh.scale)
      mesh.position.x-=ox;mesh.position.z-=oz
      level.remove(mesh);grp.add(mesh);continue
     }
     const k=mesh.material.uuid+':'+(mesh.castShadow?1:0)
     let m=groups.get(k)
     if(!m){m={mat:mesh.material,shadow:mesh.castShadow,name:mesh.name,p:[],n:[],c:[],uv:[],i:[],count:0};groups.set(k,m)}
     const me=mesh.matrixWorld.elements
     const nrm=g.attributes.normal,col=g.attributes.color,uv=g.attributes.uv
     for(let q=0;q<pos.count;q++){
      v.set(pos.getX(q),pos.getY(q),pos.getZ(q)).applyMatrix4(mesh.matrixWorld)
      m.p.push(v.x-ox,v.y,v.z-oz)
      m.n.push(nrm.getX(q),nrm.getY(q),nrm.getZ(q))
      m.c.push(col.getX(q),col.getY(q),col.getZ(q))
      m.uv.push(uv.getX(q),uv.getY(q))
     }
     const idx=g.index
     if(idx)for(let q=0;q<idx.count;q++)m.i.push(idx.getX(q)+m.count)
     else for(let q=0;q<pos.count;q++)m.i.push(q+m.count)
     m.count+=pos.count
    }
   }
   for(const m of groups.values()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(m.p),3))
    g.setAttribute('normal',new T.BufferAttribute(new Float32Array(m.n),3))
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(m.c),3))
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(m.uv),2))
    g.setIndex(new T.BufferAttribute(m.count>65535?new Uint32Array(m.i):new Uint16Array(m.i),1))
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,m.mat);mesh.name='cell:'+m.name;mesh.castShadow=m.shadow;mesh.receiveShadow=true
    // Vertices are cell-local. Only cellLod supplies the world translation.
    mesh.userData.street=true
    if(m.mat.userData?.streetBase)mesh.onBeforeRender=()=>measure(m.mat)
    grp.add(mesh)
   }
   report.after+=grp.children.length
   cellLod.addLevel(grp,li===0?0:190+rad*.5)
  }
  scene.add(cellLod)
  for(const b of list){
   b.merged=true;b.lod.visible=false;b.lod.userData.retired=true
   // The merged cell owns the draw data. Release redundant GPU buffers.
   b.lod.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
   b.root.removeFromParent()
  }
  report.cells++;report.buildings+=list.length
 }
 // the far level is drawn at the building's own distance too, so the merged one begins where it did
 for(let i=built.length-1;i>=0;i--)if(built[i].merged)built.splice(i,1)
 console.log('[builder] consolidated '+report.buildings+' buildings into '+report.cells+' cells: '+report.before+' mesh draws before, '+report.after+' after (near and far levels counted together)')
 return report
}

// ---- demo ----------------------------------------------------------------------------------------
// Four test buildings on real outlines of Ulica Alije Izetbegovica, built when
// the page address has buildingdemo=1.
export function demo(city){
 const out=[]
 for(const spec of demoBuildings(city,{resolve:id=>resolve(city,id)})){
  const r=building(city,spec)
  if(r){out.push(r);console.log('[builder] '+spec.name+': '+r.stats.near+' draws near, '+r.stats.far+' far, '+r.stats.triangles+' triangles')}
 }
 return out
}

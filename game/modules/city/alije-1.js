// Ulica Alije Izetbegovica, stretch 1 (0 to 247 m from the northern end: 25. novembar to Oslobodjenja).
// Owned by the alije1 workstream (ALIJE.md). Receives the city object plus
// city.street (alije-data.js). Return {places:[[name,x,z,yaw,pitch],...]}.
// Facts: ../Reference/Alije Izetbegovica/survey-1.md, data: alije-1-data.js.
import {hedgeLine} from './nature-hedge.js'
import {ready,building,clear} from './street-building.js'
import * as data from './alije-1-data.js'
import {MONTE} from './monte-plan.js'

export function segment(city){
 const {T,scene,ground,kit,street}=city
 const group=new T.Group();group.name='alije-1'
 const pt=(m,o)=>street.point(m,o)
 const has=n=>kit&&kit.has&&kit.has(n)
 // yaw that turns an object's local +z (its front) to look at the street from offset `o`
 const facing=(q,o)=>q.yaw-Math.PI/2+(o>0?Math.PI:0)

 // ---- buildings: only once the generator exists ----
 if(ready){
  for(const spec of data.buildings){
   try{
    // The PZC has an open stair, a glazed arcade and a third corner
    // storey. Remove the original shell here, assemble it after the sweep.
    if(spec.id===MONTE){
     const P=city.D.blocks.find(b=>b[1]===MONTE)?.[0]
     // The exporter also uses its ground material for high shop awnings.
     if(P)clear({...city,mats:{...city.mats,sand:null}},P,{margin:.27})
     continue
    }
    const s={...spec};delete s.footprint
    building(city,s)
   }catch(e){console.error('[alije-1] building '+(spec.name||spec.id),e)}
  }
 }

 // ---- helpers placing kit assets ----
 const heightOf=new Map()
 const natural=name=>{
  if(heightOf.has(name))return heightOf.get(name)
  const b=new T.Box3().setFromObject(kit.get(name));const h=Math.max(.01,b.max.y-b.min.y)
  heightOf.set(name,h);return h
 }
 // trees: a plane tree uses tree_plane_a/b when the nature workstream has built it, else a linden stands in
 try{
  let k=0
  for(const t of data.trees){
   let name='tree_'+t.kind
   if(t.kind==='plane')name=has('tree_plane_a')?(k%2&&has('tree_plane_b')?'tree_plane_b':'tree_plane_a'):(k%2?'tree_linden_b':'tree_linden_a')
   k++
   if(!has(name))continue
   const p=t.pit||pt(t.m,t.off)
   group.add(kit.place(name,p.x,ground(p.x,p.z),p.z,(t.m*7.31)%6.28,t.h/natural(name)))
  }
 }catch(e){console.error('[alije-1] trees',e)}
 // hedges: 1 m long modules laid along the street
 try{
  const leafy=hedgeLine(city,data.hedges.map(h=>{const a=pt(h.from,h.off),b=pt(h.to,h.off);return [a.x,a.z,b.x,b.z,.8,h.h]}),'Alije Izetbegovića · živica 1')
  if(leafy)group.add(leafy)
  else if(has('plant_hedge_1m')){
   for(const h of data.hedges){
    for(let m=h.from;m<h.to;m+=1){
     const a=pt(m,h.off),b=pt(m+1,h.off)
     const o=kit.place('plant_hedge_1m',a.x,ground(a.x,a.z),a.z,Math.atan2(-(b.z-a.z),b.x-a.x),1)
     o.scale.y=h.h/natural('plant_hedge_1m');group.add(o)
    }
   }
  }
 }catch(e){console.error('[alije-1] hedges',e)}
 // props (turned to face the street)
 try{
  for(const p of data.props){
   if(!has(p.asset))continue
   const q=pt(p.m,p.off)
   group.add(kit.place(p.asset,q.x,ground(q.x,q.z),q.z,facing(q,p.off),1))
  }
 }catch(e){console.error('[alije-1] props',e)}
 // kiosks and the town-name sign, built from boxes (verified position and size, estimated detail)
 try{
  const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.8,metalness:0})
  const box=(w,h,d,c,x,y,z,parent)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
  for(const k of data.kiosks){
   const q=pt(k.m,k.off),g=new T.Group()
   box(k.w,k.h,k.d,k.color,0,k.h/2+.1,0,g)
   box(k.w+.3,.12,k.d+.3,k.trim,0,k.h+.16,0,g)
   box(k.w*.9,.9,.04,k.trim,0,k.h*.62,k.d/2+.03,g)
   box(k.w*.8,1.1,.05,0x203038,0,1.45,k.d/2+.03,g)
   if(k.graffiti)box(k.w*.55,.8,.03,0xc23a35,-k.w*.1,1.3,-k.d/2-.03,g)
   g.position.set(q.x,ground(q.x,q.z),q.z)
   g.rotation.y=facing(q,k.off)
   group.add(g)
  }
  const s=data.townSign,q=pt(s.m,s.off),g=new T.Group()
  box(s.len,.8,.35,0xf1f1ee,0,.4,0,g)
  g.name='I ♥ ŽIVINICE'
  const letters=[]
  const glyphs={
   I:[[0,0],[.24,0],[.24,1],[0,1]],
   Z:[[0,1],[.9,1],[.9,.79],[.32,.21],[.9,.21],[.9,0],[0,0],[0,.21],[.58,.79],[0,.79]],
   V:[[0,1],[.255,1],[.497,.286],[.75,1],[1,1],[.63,0],[.358,0]],
   N:[[0,0],[.23,0],[.23,.605],[.655,0],[.897,0],[.897,1],[.667,1],[.667,.394],[.242,1],[0,1]],
   C:[[.9,.162],[.701,0],[.222,0],[0,.218],[0,.783],[.222,1],[.701,1],[.9,.838],[.736,.674],[.603,.779],[.33,.779],[.234,.674],[.234,.324],[.33,.221],[.603,.221],[.736,.326]],
   E:[[0,0],[.825,0],[.825,.213],[.239,.213],[.239,.409],[.736,.409],[.736,.609],[.239,.609],[.239,.787],[.825,.787],[.825,1],[0,1]]
  }
  let cursor=-3.71
  const add=points=>letters.push(new T.Shape(points.map(([x,y])=>new T.Vector2(cursor+.863*x,.82*y))))
  for(const ch of 'I ZIVINICE'){
   if(ch===' '){cursor+=1.24;continue}
   add(glyphs[ch])
   if(ch==='Z')add([[.11,1.28],[.333,1.28],[.45,1.176],[.569,1.28],[.794,1.28],[.563,1.047],[.338,1.047]])
   cursor+=.863*Math.max(...glyphs[ch].map(p=>p[0]))+.153
  }
  const heart=new T.Shape()
  heart.moveTo(0,0);heart.bezierCurveTo(-1,.772,-.332,1.173,0,.747)
  heart.bezierCurveTo(.332,1.173,1,.772,0,0)
  for(const [shapes,x,col] of [[letters,0,0xf9f9f4],[heart,-2.956,0xcb172c]]){
   const m=new T.Mesh(new T.ExtrudeGeometry(shapes,{depth:.189,bevelSegments:2,bevelThickness:.012,bevelSize:.009}),mat(col))
   m.position.set(x,.807,-.096);m.castShadow=m.receiveShadow=true;g.add(m)
  }
  g.position.set(q.x,ground(q.x,q.z),q.z)
  g.rotation.y=facing(q,s.off)
  // The footing lies on the verge beside the diagonal park approach.
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[
   q.x+a*q.dx*s.len/2+b*q.dz*.18,q.z+a*q.dz*s.len/2-b*q.dx*.18])
  city.D.blocks.push([corners,0])
  group.add(g)
 }catch(e){console.error('[alije-1] kiosks',e)}

 // car park behind the shelters: dark asphalt slab with white bay lines
 try{
  const c=data.carPark,ps=[pt(c.from,c.near),pt(c.to,c.near),pt(c.to,c.far),pt(c.from,c.far)]
  const sh=new T.Shape(ps.map(p=>new T.Vector2(p.x,p.z)))
  const g=new T.ShapeGeometry(sh);g.rotateX(Math.PI/2)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,ground(pos.getX(i),pos.getZ(i))+.04)
  g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x3b3b3d,roughness:.95,side:T.DoubleSide}));m.receiveShadow=true;group.add(m)
  const lm=new T.MeshBasicMaterial({color:0xe8e8e8})
  for(let u=c.from+2;u<c.to;u+=2.6){const a=pt(u,c.near-.5),b=pt(u,c.near-5.5);const l=new T.Mesh(new T.PlaneGeometry(.1,5),lm);l.rotation.order='YXZ';l.rotation.x=-Math.PI/2;const x=(a.x+b.x)/2,z=(a.z+b.z)/2;l.position.set(x,ground(x,z)+.06,z);l.rotation.y=Math.atan2(-(a.x-b.x),-(a.z-b.z));group.add(l)}
 }catch(e){console.error('[alije-1] carpark',e)}

 scene.add(group)
 return {places:[]}
}

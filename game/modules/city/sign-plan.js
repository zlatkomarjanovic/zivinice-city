// Where a traffic sign may stand, and the check of those that do.
//
// Modules ask for a sign (D.signWish.push({kind,x,z,yaw,at})), nobody puts one up himself.
// raiseSigns() finds the street that is meant, walks along it and takes the best place:
//   on the right of the drivers it speaks to, facing them, before the junction,
//   .3 to 1.5 m behind the edge of the asphalt, with .8 m of footway left to pass,
//   not in a house, a hedge, a gate, a post or on another street.
// A wish without such a place is dropped: no sign is better than one in the carriageway.
//
// yaw turns the plate as kit.place does: at 0 it looks along +z. x is east, z is south.
import {kerbOf} from './road-surface.js'
import {settler} from './footway.js'
const {hypot,abs,min,max,floor,sin,cos,atan2,sqrt}=Math
export const CLEAR=[.3,1.5]
const GIVEWAY=/yield|stop/,BIN=24
const NAMES={STOP:'stop',yield:'yield',noEntry:'noentry',direction:'direction',priority:'priority',round:'roundabout'}
export const signAsset=k=>k.startsWith('prop_sign_')?k:'prop_sign_'+(NAMES[k]||(/^\d+$/.test(k)?'speed'+k:k))

export function signRules({roads,gap,blocked=()=>false,housed=()=>false,tight=()=>false,taken=()=>false,reach=()=>3.6}){
 // Pieces of centre lines by squares, junctions where the end of one street meets another.
 const cells=new Map(),key=(x,z)=>floor(x/BIN)*65536+floor(z/BIN),ways=[]
 roads.forEach((r,i)=>{
  if(r[0]!=='road'||r[4]||r[2].length<2)return
  const way={i,w:r[1],p:r[2],name:r[3]};ways.push(way)
  for(let k=1;k<way.p.length;k++){
   const [a,b]=way.p[k-1],[c,d]=way.p[k],l=hypot(c-a,d-b);if(l<.01)continue
   const s={way,k,a,b,ux:(c-a)/l,uz:(d-b)/l,l},seen=new Set()
   for(let t=0;;t=min(l,t+BIN/2)){const q=key(a+s.ux*t,b+s.uz*t);if(!seen.has(q)){seen.add(q);if(!cells.has(q))cells.set(q,[]);cells.get(q).push(s)}if(t>=l)break}
  }
 })
 function* near(x,z){for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of cells.get((floor(x/BIN)+i)*65536+floor(z/BIN)+j)||[])yield s}
 const foot=(s,x,z)=>{const t=max(0,min(s.l,(x-s.a)*s.ux+(z-s.b)*s.uz)),X=s.a+s.ux*t,Z=s.b+s.uz*t;return {t,X,Z,d:hypot(x-X,z-Z)}}
 // The street whose drivers see the front of a plate that looks along yaw. side: metres to their right.
 function approach(x,z,yaw,limit=16){
  const fx=-sin(yaw),fz=-cos(yaw);let best=null
  for(const s of near(x,z)){
   const along=s.ux*fx+s.uz*fz;if(abs(along)<.82)continue
   const q=foot(s,x,z),sign=along<0?-1:1,ux=s.ux*sign,uz=s.uz*sign,side=-uz*(x-q.X)+ux*(z-q.Z),off=q.d-s.way.w/2
   if(q.d>limit+s.way.w/2||abs(side)<q.d*.72)continue
   const cost=abs(off)+(side<0?.8:0);if(!best||cost<best.cost)best={cost,s,sign,ux,uz,side,off,...q}
  }
  return best
 }
 // Metres to the next junction ahead of a point of a street, 1e9 without one within 60 m.
 function ahead(s,sign,t){
  let from=sign>0?t:s.l-t,k=s.k,way=s.way,go=0
  for(let guard=0;guard<40;guard++){
   const a=way.p[k-1],b=way.p[k],l=hypot(b[0]-a[0],b[1]-a[1]),left=l-from,e=sign>0?b:a
   go+=max(0,left)
   for(const o of near(...e))if(o.way!==way&&foot(o,...e).d<max(1.2,o.way.w*.35))return go
   k+=sign;from=0;if(k<1||k>=way.p.length||go>60)return 1e9
  }
  return 1e9
 }
 // What is wrong with the sign at this place, empty when it stands well.
 function audit({kind,x,z,yaw}){
  const out=[],g=gap(x,z),r=approach(x,z,yaw)
  if(g<.02)out.push('in the carriageway');else if(g<CLEAR[0]-.02)out.push('at the kerb')
  else if(g>CLEAR[1]+.02)out.push('far from the kerb')
  if(!r)out.push('faces no street');else{
   if(r.side<0)out.push('left side')
   if(GIVEWAY.test(kind)){const m=ahead(r.s,r.sign,r.t);if(m>32)out.push('no junction ahead');else if(m<1.5)out.push('past the junction')}
   // Another carriageway between the drivers and the plate, or closer to it than their own.
   for(const o of near(x,z))if(o.way!==r.s.way&&foot(o,x,z).d<o.way.w/2+.05){out.push('on another street');break}
  }
  if(housed(x,z))out.push('in a house')
  if(tight(x,z))out.push('blocks the footway')
  if(blocked(x,z))out.push('in something')
  return out
 }
 // The best place along the meant approach, or null. back: metres before (+) or behind (-) the wish.
 function place({kind,x,z,yaw,back=GIVEWAY.test(kind)?[-2,14]:[-12,16]}){
  const from=approach(x,z,yaw,22);if(!from)return null
  let best=null
  for(let s=back[0];s<=back[1];s+=.5){
   const p=walk(from,s);if(!p)continue
   const far=p.w/2+reach(p.x,p.z)
   for(let u=max(.5,p.w/2-1.2);u<=far;u+=.1){
    // Further out it only gets dearer: no better place can follow.
    if(best&&abs(s)*.10+(u-p.w/2)*.12>=best.cost)break
    const X=p.x-p.uz*u,Z=p.z+p.ux*u,g=gap(X,Z);if(g<CLEAR[0]+.1)continue
    if(g>CLEAR[1]-.1)break
    const cost=abs(s)*.10+abs(g-.55)*.8+(u-p.w/2)*.12;if(best&&cost>=best.cost)continue
    const q={kind,x:X,z:Z,yaw:atan2(-p.ux,-p.uz)}
    if(taken(X,Z)||audit(q).length)continue
    best={...q,cost,moved:hypot(X-x,Z-z)}
   }
  }
  return best
 }
 // A point s metres back along the street, with the direction of travel there.
 function walk({s,sign,t},back){
  const p=s.way.p;let k=s.k,at=sign>0?t-back:t+back
  for(let guard=0;guard<30;guard++){
   const a=p[k-1],b=p[k],l=hypot(b[0]-a[0],b[1]-a[1])||1e-6
   if(at<0){if(k<2)return null;k--;at+=hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);continue}
   if(at>l){if(k>=p.length-1)return null;k++;at-=l;continue}
   const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l
   return {x:a[0]+ux*at,z:a[1]+uz*at,ux:ux*sign,uz:uz*sign,w:s.way.w}
  }
  return null
 }
 return {audit,place,approach,ahead}
}

// The surroundings of the running town for the rules.
export function signGround({D,scene},{roads=D.roads,crossing=null,blocked=()=>false}={}){
 const kerb=kerbOf(roads),walks=scene?.userData.walks
 // Inside of Raskrsnica the asphalt was drawn anew (bingo-cross.js): there its own outline counts,
 // wider than the mapped streets. Before, plates stood in the slip lanes.
 const own=crossing&&((x,z)=>abs(x+581.84)<56&&abs(z+1028.9)<56)
 const lane=(x,z)=>{const h=crossing.height(x,z);return h>0&&h<.25}
 function gap(x,z){
  const g=min(kerb.gap(x,z),kerb.postGap?.(x,z)??Infinity);if(!own?.(x,z))return g
  if(lane(x,z))return -.1
  let d=2.2
  for(let r=.1;r<d;r+=.1)for(let k=0;k<16;k++)if(lane(x+r*cos(k*.3927),z+r*sin(k*.3927))){d=r;break}
  return d>=2.2?max(2.2,g):d
 }
 const cells=new Map(),open=new Set(D.openSites),C=16
 for(const [p,id] of D.blocks){
  if(open.has(id)||p.length<3)continue
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
  for(let i=floor((min(...xs)-.4)/C);i<=floor((max(...xs)+.4)/C);i++)for(let j=floor((min(...zs)-.4)/C);j<=floor((max(...zs)+.4)/C);j++){const k=i*65536+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p)}
 }
 const housed=(x,z)=>(cells.get(floor(x/C)*65536+floor(z/C))||[]).some(p=>{
  let hit=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[j],[c,d]=p[i],u=c-a,v=d-b;if((b>z)!==(d>z)&&x<a+(z-b)*u/v)hit=!hit
   const t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));if(hypot(a+t*u-x,b+t*v-z)<.22)return true
  }
  return hit
 })
 const round=new Map(),stand=(x,z,r)=>{const k=floor(x/8)*65536+floor(z/8);if(!round.has(k))round.set(k,[]);round.get(k).push([x,z,r])}
 for(const [x,z,r=.3] of D.circles||[])stand(x,z,min(r,1.6)+.18)
 for(const [x,z] of D.trees||[])stand(x,z,.5)
 for(const [x,z] of D.props||[])stand(x,z,.45)
 for(const p of D.poles||[])stand(p.x,p.z,.5)
 // A plate in front of a shrub is hidden by it.
 for(const l of [D.arcadeBeds,D.campusBeds,D.courtBeds])for(const b of l||[])stand(b.length>5?b[1]:b[0],b.length>5?b[3]:b[2],.6)
 const crowded=(x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,r] of round.get((floor(x/8)+i)*65536+floor(z/8)+j)||[])if((a-x)**2+(b-z)**2<r*r)return true;return blocked(x,z)}
 return {roads,gap,housed,blocked:crowded,tight:settler(kerb,walks).tight,reach:(x,z)=>own?.(x,z)?9:3.6,none:kerb.none}
}

// All wishes at their places. One plate of right of way per approach, a priority plate at most
// every 200 m of a street, no two signs within 1.6 m.
export function planSigns(D,ground){
 const list=[],spots=[],rules=signRules({...ground,taken:(x,z)=>spots.some(([a,b])=>abs(a-x)<2&&abs(b-z)<2&&hypot(a-x,b-z)<1.6)}),dropped=[]
 const order=k=>GIVEWAY.test(k)?0:/priority/.test(k)?2:1
 const wishes=(D.signWish||[]).map(w=>({...w,kind:signAsset(w.kind)})).sort((a,b)=>(b.first?1:0)-(a.first?1:0)||order(a.kind)-order(b.kind))
 for(const w of wishes){
  const same=GIVEWAY.test(w.kind)?16:/priority/.test(w.kind)?200:/direction|noentry/.test(w.kind)?6:/crossing/.test(w.kind)?22:30
  const twin=q=>list.some(o=>hypot(o.x-q.x,o.z-q.z)<same&&cos(o.yaw-q.yaw)>.8&&(GIVEWAY.test(w.kind)?GIVEWAY.test(o.kind):o.kind===w.kind)&&(same<100||abs((o.x-q.x)*cos(q.yaw)-(o.z-q.z)*sin(q.yaw))<14))
  if(twin(w)){dropped.push({...w,why:'twin'});continue}
  const q=rules.place(w);if(!q){dropped.push({...w,why:'no place'});continue}
  if(twin(q)){dropped.push({...w,why:'twin'});continue}
  spots.push([q.x,q.z]);list.push(q)
 }
 return {list,dropped,rules}
}

// Puts them up as kit fields. The tiles of the town hold no signs (engine/edits.js, rules of the cook).
// The signs as things that a car can hit, the interface of engine/city.js:
//   standing(x,z,r)   the post here, {x,z,name}, or null
//   tip(x,z,turn)     lay it over: nine numbers of a rotation, column by column, three of a shift.
//                     Without turn it stands again, without a place all do.
export function signPosts(T,list,fields){
 const grid=new Map(),key=(x,z)=>Math.floor(x/4)*8192+Math.floor(z/4),leaning=new Map(),turn=new T.Matrix4()
 for(const s of list){const k=key(s.x,s.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push({x:s.x,z:s.z,name:s.kind})}
 function standing(x,z,r=.5){
  for(let i=Math.floor((x-r)/4);i<=Math.floor((x+r)/4);i++)for(let j=Math.floor((z-r)/4);j<=Math.floor((z+r)/4);j++){const l=grid.get(i*8192+j);if(l)for(let k=0;k<l.length;k++)if((l[k].x-x)**2+(l[k].z-z)**2<r*r)return l[k]}
  return null
 }
 // Levels that are built later take the matrix of the cell, those that are there get a new one.
 const go=new T.Matrix4(),back=new T.Matrix4(),m=new T.Matrix4()
 function set(q,R){
  const o=q.home.elements,now=q.home.clone()
  if(R){
   turn.set(R[0],R[3],R[6],0,R[1],R[4],R[7],0,R[2],R[5],R[8],0,0,0,0,1)
   go.makeTranslation(o[12]+(R[9]||0),o[13]+(R[10]||0),o[14]+(R[11]||0));back.makeTranslation(-o[12],-o[13],-o[14])
   now.premultiply(back).premultiply(turn).premultiply(go)
  }
  const step=q.cell.matrices[q.i].clone().invert().premultiply(now)
  for(const built of q.cell.built)if(built)for(const mesh of built.children){
   mesh.getMatrixAt(q.i,m);mesh.setMatrixAt(q.i,m.premultiply(step));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
  }
  q.cell.matrices[q.i]=now
 }
 function tip(x,z,R=null){
  if(x===undefined){for(const q of leaning.values())set(q,null);leaning.clear();return}
  const id=Math.round(x*20)+','+Math.round(z*20);let q=leaning.get(id)
  if(!q){
   if(!R)return
   for(const f of fields)for(const cell of f.cells.values())cell.rows.forEach((r,i)=>{if(Math.abs(r[0]-x)<.06&&Math.abs(r[2]-z)<.06)q={cell,i,home:cell.matrices[i]}})
   if(!q)return
   leaning.set(id,q)
  }
  set(q,R);if(!R)leaning.delete(id)
 }
 return {standing,tip}
}
import {savedSigns} from './engine/start-index.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// The square and rectangular signs showed the black back of the artwork.
// Rivet a galvanized backing to the post mesh before the kit is instanced.
// It follows the same LOD, transform and collision response, with no new draw.
export function plateBacks(T,kit){
 for(const [kind,w,h] of [['crossing',.621,.621],['parking',.621,.621],['priority',.652,.652],['direction',.901,.301]]){
  for(const level of kit?.models?.get('prop_sign_'+kind)?.levels||[]){
   if(level.userData.backPlate)continue
   level.traverse(mesh=>{
    const g=mesh.geometry
    if(!mesh.isMesh||!g?.index||!g.attributes.uv||!g.attributes.normal)return
    if(!g.boundingBox)g.computeBoundingBox()
    const {min,max}=g.boundingBox
    if(min.y>.1||max.y<3||max.x-min.x>.14)return
    const parts=[g,new T.BoxGeometry(w,h,.007).translate(0,2.55,.044)]
    for(const s of [-1,1])parts.push(new T.BoxGeometry(w*.89,.023,.01).translate(0,2.55+s*h*.29,.036))
    if(g.attributes.uv1)for(const part of parts.slice(1))part.setAttribute('uv1',part.attributes.uv.clone())
    const combined=mergeGeometries(parts)
    if(combined){mesh.geometry=combined;level.userData.backPlate=true}
   })
  }
 }
}
export function raiseSigns(city,{roads,crossing,blocked}={}){
 plateBacks(city.T,city.kit)
 const {scene,D,kit,ground}=city,plan=savedSigns(city)||planSigns(D,signGround(city,{roads,crossing,blocked})),rows=new Map(),walks=scene.userData.walks,fields=[]
 for(const s of plan.list){
  const y=ground(s.x,s.z)-.02+max(0,crossing?.height?.(s.x,s.z)||0,walks?.paved(s.x,s.z)?walks.height(s.x,s.z):0)
  if(!rows.has(s.kind))rows.set(s.kind,[]);rows.get(s.kind).push([s.x,y,s.z,s.yaw,1])
 }
 for(const [name,list] of rows)if(kit?.has?.(name)){const f=kit.field(name,list,{cell:72,near:[34,80],far:150,placed:true});f.group.userData.live=true;scene.add(f.group);fields.push(f)}
 D.signsUp=plan.list
 scene.userData.signs=signPosts(city.T,plan.list,fields)
 return plan
}

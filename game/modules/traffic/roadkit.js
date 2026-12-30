// Road furniture from the Blender kit (prop_*). Every object has a reason:
//  - distribution poles and sagging cables follow built-up residential streets,
//    one side per street, with a transformer pole and cabinet every few spans
//  - cobra-head lights on the through roads (width 7 m and more) where no mapped
//    lamp is within reach
//  - stop and yield plates plus stop lines on side streets that end on a through
//    road, priority plates on the through road, zebra stripes on side street
//    mouths that have paved sidewalks either side
//  - drain grates at the curb of paved streets, manholes in the lane
//  - repaired asphalt: patches, collars round manholes, trenches to gullies and
//    houses (road-repairs.js)
//  - bus shelters on the through roads where a paved footway exists
// All positions are derived from the road network, not scattered. The plates and
// priority at junctions are an estimate: the extract carries no control tags.
import {hash,inside,walkPath,roadWays,roadGrid,precomputedCuts,VERGE_STEP} from './engine/verges.js'
import {relief} from './relief.js'
import {m18Ways} from './sidewalks.js'
import {locate,along as alijeAlong,point as alijePoint} from './alije-data.js'
import * as alijeData from './alije-roads.js'
import {roadArea,edged} from './road-marks.js'
import {repairs,repairMaterial,SEWER,LIGHTS} from './road-repairs.js'
import {moveBingoLights} from './bingo-lamps.js'
import {kerbOf,VERGE} from './road-surface.js'
import {settler} from './footway.js'
export function roadKit(ctx){const run=roadKitSteps(ctx);for(;;){const r=run.next();if(r.done)return r.value}}
export function* roadKitSteps(ctx){
 const {T,scene,D,ground,kit,walks,blocked,obstructed,reserve,housingData}=ctx
 const {sin,cos,hypot,atan2,floor,min,max,abs,PI}=Math
 const out={lamps:[],solids:[],counts:{},tick(){}}
 if(!kit||!kit.has('prop_pole_concrete')||!kit.has('prop_light_cobra'))return out
 const ROAD=.135
 // Built-up test from building footprints (centroid grid, 3x3 cells of 60 m).
 const grid=new Map(),cell=60
 for(const [ring] of D.blocks||[]){
  if(!ring||!ring.length)continue
  let x=0,z=0;for(const p of ring){x+=p[0];z+=p[1]}
  x/=ring.length;z/=ring.length
  const k=floor(x/cell)*4096+floor(z/cell);grid.set(k,(grid.get(k)||0)+1)
 }
 const density=(x,z)=>{
  let n=0;const i=floor(x/cell),j=floor(z/cell)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)n+=grid.get((i+a)*4096+j+b)||0
  return n
 }
 // Where the asphalt really ends, round corners included, and the line half a metre behind it.
 const kerb=kerbOf(D.roads),postGap=kerb.postGap||kerb.gap,known=!kerb.none,verge=kerb.verge
 const dbg={st:[],ways:0}
 // Drives that cross the footway (D.walkMouths) stay open, with a metre beside them.
 const inDrive=(x,z)=>(D.walkMouths||[]).some(q=>{const w=q.reduce((a,[b,c],i)=>{const [d,e]=q[(i+1)%q.length];return a+b*e-d*c},0)<0?-1:1;return q.every(([a,b],i)=>{const [c,d]=q[(i+1)%q.length],l=hypot(c-a,d-b)||1;return w*((c-a)*(z-b)-(d-b)*(x-a))/l>-1})})
 const why=(x,z,r)=>inDrive(x,z)?'drive':blocked(x,z)||blocked(x+r,z)||blocked(x-r,z)||blocked(x,z+r)||blocked(x,z-r)?'blocked':obstructed(x,z)?'obstructed':''
 const clear=(x,z,r=.45)=>!inDrive(x,z)&&!blocked(x,z)&&!blocked(x+r,z)&&!blocked(x-r,z)&&!blocked(x,z+r)&&!blocked(x,z-r)&&!obstructed(x,z)
 // Posts on narrow footways leave 0.8 m to walk (footway.js).
 const settle=settler(kerb,walks,(x,z)=>clear(x,z,.3))
 // Mapped lamps already modelled by lighting.js.
 const lampGrid=new Map()
 for(const [x,z] of D.props||[]){const k=floor(x/24)*4096+floor(z/24);if(!lampGrid.has(k))lampGrid.set(k,[]);lampGrid.get(k).push([x,z])}
 const lampNear=(x,z,r)=>{
  const i=floor(x/24),j=floor(z/24)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const p of lampGrid.get((i+a)*4096+j+b)||[])if(hypot(p[0]-x,p[1]-z)<r)return true
  return false
 }
 const ways=roadWays(D)
 const rows={}
 // Signs are only wished for here, sign-plan.js finds the place where each may stand.
 const wish=(kind,x,z,yaw)=>{out.solids.push([x,z]);(D.signWish??=[]).push({kind,x,z,yaw})}
 // Every post is a thing a car can hit: class, place, height and radius at the foot (D.poles).
 const put=(name,x,z,yaw,scale=1,sink=.03)=>{
  if(/prop_pole|cobra/.test(name))(D.poles??=[]).push({x,z,cls:/cobra/.test(name)?'lamp':'power',h:(/cobra/.test(name)?7.9:9)*scale,r:.13,name})
  if(/pole|sign|cobra|cabinet|lamp/.test(name))out.solids.push([x,z]);(rows[name]||(rows[name]=[])).push([x,ground(x,z)-sink,z,yaw,scale])}
 // ------------------------------------------------------------ utility poles and cables
 // One family of power poles in the whole town: the concrete mast of 9 m. It carries a bundle of four
 // wires, below it the telephone cable, on wider streets the crossarm of the 10 kV line above, and
 // now and then a transformer. The only other post with a light is the usual street lamp.
 const LOW=[[.17,6.9],[.17,7.2],[.17,7.5],[.17,7.8]],PHONE=[.16,6.15]
 const SLOT={concrete:[PHONE,...LOW]}
 SLOT.concrete_mv=[...SLOT.concrete,[-.72,8.75],[0,8.75],[.72,8.75]]
 SLOT.transformer=SLOT.concrete_mv
 const chains=[],lampM=new T.Matrix4()
 const through=(x,z,X,Z)=>{const n=Math.ceil(hypot(X-x,Z-z)/1.5);for(let k=1;k<n;k++)if(blocked(x+(X-x)*k/n,z+(Z-z)*k/n))return true;return false}
 let lightCount=0
 for(const way of ways){
  yield
  const {w,path,i}=way
  if(w>8||w<4)continue // service lanes get no line of their own
  const side=hash(i,7)<.5?-1:1,mv=w>=6.6||hash(i,5)<.22
  let chain=null,sinceTx=3+floor(hash(i,9)*4)
  const span=34+hash(i,11)*8
  walkPath(path,6+hash(i,13)*span,span,(x,z,dx,dz)=>{
   {const L=locate(x,z);if(L.distance<16&&L.metres<650){chain=null;return 9}}
   let px=0,pz=0,sd=side,found=false,reason=''
   // Alije south of 630 m: the survey puts the poles and thin cables on the east kerb
   let pref=side
   {const L=locate(x,z);if(L.distance<20&&L.metres>=630){const a=alijeAlong(L.metres);pref=(a.dx*dx+a.dz*dz)>0?-1:1}}
   for(const s of [pref,-pref])for(const o of [VERGE,1.55,2.3,3.1]){
    const off=w*.5+o,qx=x-dz*s*off,qz=z+dx*s*off
    if(!inside(qx,qz)){reason='outside';continue}
    // Neither in the lane of another street nor on a round corner.
    if(kerb.gap(qx,qz)<VERGE-.03||postGap(qx,qz)<.28){reason='lane';continue}
    // The cables of a bend do not run through a house, the pole goes to the other side then.
    const from=chain?.at(-1);if(from&&hypot(from.x-qx,from.z-qz)<78&&through(from.x,from.z,qx,qz)){reason='cable';continue}
    const r=why(qx,qz,.3)
    if(!r){const q=settle(qx,qz);if(settle.tight(...q)||postGap(...q)<.28){reason='narrow';continue}[px,pz]=q;sd=s;found=true;break}
    reason=r
   }
   if(abs(x-330)<120&&abs(z+585)<120)dbg.st.push([i,w,Math.round(x),Math.round(z),found?(density(px,pz)<3?'density'+density(px,pz):'ok'):reason])
   if(!found||density(px,pz)<3){chain=null;return 9}
   let type=mv?'concrete_mv':'concrete'
   sinceTx++
   if(sinceTx>=7&&density(px,pz)>=14){type='transformer';sinceTx=0}
   const yaw=atan2(dx,dz)+(sd<0?PI:0)
   const gy=ground(px,pz)
   const pole={x:px,z:pz,y:gy,yaw,type}
   if(chain&&hypot(chain.at(-1).x-px,chain.at(-1).z-pz)<78)chain.push(pole)
   else chains.push(chain=[pole])
   if(w<=6.6&&++lightCount%3===0&&density(px,pz)>=8){
    const [lx,lz]=verge(px+dx*3.2,pz+dz*3.2)||[1e7,0]
    if(inside(lx,lz)&&postGap(lx,lz)>=.28&&clear(lx,lz,.3)&&!lampNear(lx,lz,14)){
     const ly=atan2(dx*sd,dz*sd);put('prop_light_cobra',lx,lz,ly,.85,.02);reserve(lx,lz,lx,lz,1.2)
     lampM.compose(new T.Vector3(lx,ground(lx,lz),lz),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ly),new T.Vector3(.85,.85,.85))
     out.lamps.push({x:1e7,z:1e7,M:lampM.clone(),modern:false,kit:true})
    }
   }
   put('prop_pole_'+(type==='transformer'?'transformer':type==='concrete_mv'?'concrete_mv':'concrete'),px,pz,yaw)
   reserve(px,pz,px,pz,1.3)
   if(type==='transformer'&&kit.has('prop_cabinet')){
    const [cx,cz]=settle(px+dz*sd*2.6+dx*1.1,pz-dx*sd*2.6+dz*1.1,.45)
    if(inside(cx,cz)&&kerb.gap(cx,cz)>.8&&!settle.tight(cx,cz,.45)&&clear(cx,cz,.9)){put('prop_cabinet',cx,cz,atan2(-dz*sd,dx*sd)+PI/2,1,.02);reserve(cx,cz,cx,cz,1.4)}
   }
   return span*(.85+hash(i,floor(x),floor(z))*.3)
  })
 }
 // Wires: one catenary per attachment slot, merged per 256 m cell.
 const wireCells=new Map()
 let spans=0
 const wireVerts=(cx)=>wireCells.get(cx)||wireCells.set(cx,[]).get(cx)
 const attach=(p,slot)=>{const c=cos(p.yaw),s=sin(p.yaw);return [p.x+slot[0]*c,p.y+slot[1],p.z-slot[0]*s]}
 // One hanging cable as a run of short lines. sag: metres at the middle.
 const hang=(p,q,sag,steps)=>{
  const list=wireVerts(floor((p[0]+q[0])/512)*4096+floor((p[2]+q[2])/512));let prev=p
  for(let j=1;j<=steps;j++){const t=j/steps,m=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-4*sag*t*(1-t),p[2]+(q[2]-p[2])*t];list.push(...prev,...m);prev=m}
 }
 function span(A,B){
  const sa=SLOT[A.type],sb=SLOT[B.type],n=min(sa.length,sb.length),len=hypot(B.x-A.x,B.z-A.z)
  for(let k=0;k<n;k++){
   // The telephone cable is heavier than a wire, no two wires of a bundle hang quite alike.
   const p=attach(A,sa[k]),q=attach(B,sb[k]),sag=(k?.12+len*.011+hash(floor(A.x*3),floor(B.z*3),k)*.12:.14+len*.009)
   hang(p,q,sag,Math.max(5,Math.ceil(len/5)))
  }
  spans++
 }
 for(const chain of chains){for(let a=1;a<chain.length;a++)span(chain[a-1],chain[a]);yield}
 // A line does not end in the open when the next street has one: its last pole is joined to it.
 const poleGrid=new Map(),P=48,links=[]
 for(const c of chains)for(const p of c){p.chain=c;const k=floor(p.x/P)*4096+floor(p.z/P);if(!poleGrid.has(k))poleGrid.set(k,[]);poleGrid.get(k).push(p)}
 const joined=new Set()
 for(const c of chains)for(const p of new Set([c[0],c.at(-1)])){
  let best=null,bd=P
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of poleGrid.get((floor(p.x/P)+a)*4096+floor(p.z/P)+b)||[]){
   const d=hypot(q.x-p.x,q.z-p.z);if(q.chain!==c&&d<bd&&d>4&&!joined.has(q.chain)&&!through(p.x,p.z,q.x,q.z)){best=q;bd=d}
  }
  if(best){span(p,best);joined.add(c);links.push([p,best])}
 }
 // Drops to the houses: from every pole to the nearest houses that have none yet. The cable goes to
 // the wall under the eaves; where it would hang too low over a street, to a mast on the roof edge.
 const homes=new Map(),H=40
 for(const row of [...housingData?.links||[],...housingData?.doors||[]]){
  const b=D.blocks[row[0]];if(b&&(D.openSites?.includes?.(b[1])||D.retired?.has(b[1])))continue
  const tall=row.length>7?row[9]:row[5];if(!b||!(tall>2.3)||homes.has(row[0]))continue
  let x=0,z=0;for(const q of b[0]){x+=q[0];z+=q[1]}homes.set(row[0],{ring:b[0],x:x/b[0].length,z:z/b[0].length,tall})
 }
 const homeGrid=new Map();for(const h of homes.values()){const k=floor(h.x/H)*4096+floor(h.z/H);if(!homeGrid.has(k))homeGrid.set(k,[]);homeGrid.get(k).push(h)}
 let drops=0;const ends=[],masts=[]
 const wallPoint=(ring,x,z)=>{let best=null,bd=1e9;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[j],[c,d]=ring[i],u=c-a,v=d-b,l=u*u+v*v;if(l<1)continue;const t=max(.12,min(.88,((x-a)*u+(z-b)*v)/l)),X=a+u*t,Z=b+v*t,e=hypot(X-x,Z-z);if(e<bd){bd=e;best=[X,Z,e]}}return best}
 for(const chain of chains)for(const p of chain){
  yield
  const near=[]
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const h of homeGrid.get((floor(p.x/H)+a)*4096+floor(p.z/H)+b)||[])if(!h.fed){const w=wallPoint(h.ring,p.x,p.z);if(w&&w[2]>3.5&&w[2]<34)near.push([h,w])}
  near.sort((a,b)=>a[1][2]-b[1][2])
  let fed=0
  for(const [h,[wx,wz,d]] of near){
   if(fed>=3)break
   const ux=(p.x-wx)/d,uz=(p.z-wz)/d
   // Nothing else may stand between the pole and the wall.
   if(d>4&&through(p.x,p.z,wx+ux*1.6,wz+uz*1.6))continue
   const A=attach(p,LOW[fed]),B=attach(p,PHONE),gy=ground(wx,wz),sag=.06+d*.013
   const over=y=>{for(let k=1;k<12;k++){const t=k/12,x=B[0]+(wx-B[0])*t,z=B[2]+(wz-B[2])*t;if(kerb.gap(x,z)<0&&B[1]+(y-B[1])*t-4*sag*t*(1-t)-ground(x,z)<5.2)return false}return true}
   let top=gy+min(h.tall-.3,7.4),mast=false
   if(!over(top-.35)){mast=true;top=gy+h.tall+1.55;if(h.tall>7||!over(top-.35))continue}
   hang(A,[wx+ux*.05,top,wz+uz*.05],sag,7)
   // Every second house has a telephone line too.
   if(hash(floor(wx*2),floor(wz*2),31)<.6)hang(B,[wx+ux*.05,top-.35,wz+uz*.05],sag*1.1,6)
   if(mast)masts.push([wx-ux*.12,gy+h.tall-1,wz-uz*.12,2.7])
   h.fed=true;fed++;drops++;ends.push([wx,wz])
  }
 }
 out.counts.drops=drops;out.counts.masts=masts.length
 if(masts.length){
  // Roof masts: a galvanised pipe with a bent end, one mesh for the town.
  const pos=[],nor=[],idx=[]
  const pipe=(x,y,z,dx,dy,dz,r)=>{const n=pos.length/3,l=hypot(dx,dy,dz),a=[dx/l,dy/l,dz/l],u=abs(a[1])>.9?[1,0,0]:[0,1,0],c=[a[1]*u[2]-a[2]*u[1],a[2]*u[0]-a[0]*u[2],a[0]*u[1]-a[1]*u[0]],m=hypot(...c)||1,e=c.map(q=>q/m),f=[a[1]*e[2]-a[2]*e[1],a[2]*e[0]-a[0]*e[2],a[0]*e[1]-a[1]*e[0]]
   for(let k=0;k<6;k++){const q=k*PI/3,o=[0,1,2].map(i=>e[i]*cos(q)+f[i]*sin(q));for(const t of [0,1]){pos.push(x+dx*t+o[0]*r,y+dy*t+o[1]*r,z+dz*t+o[2]*r);nor.push(...o)}const b=(k+1)%6;idx.push(n+k*2,n+b*2,n+k*2+1,n+b*2,n+b*2+1,n+k*2+1)}}
  for(const [x,y,z,l] of masts){pipe(x,y,z,0,l,0,.03);pipe(x,y+l,z,.16,.07,0,.03);pipe(x+.16,y+l+.07,z,.1,-.1,0,.026)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);g.computeBoundingSphere()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x8d9495,roughness:.5,metalness:.6,side:T.DoubleSide}));m.name='Krovni nosači';m.castShadow=true;scene.add(m)
 }
 const wireMat=new T.LineBasicMaterial({color:0x1a1c1d,transparent:true,opacity:.82,depthWrite:false})
 const wires=[]
 for(const [key,list] of wireCells){
  yield
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(list,3));g.computeBoundingSphere()
  const m=new T.LineSegments(g,wireMat);m.name='Električni vodovi';m.frustumCulled=true;m.renderOrder=1
  scene.add(m);wires.push(m)
 }
 wireCells.clear()
 globalThis.__roadkit={dbg,rows,chains:[...chains,...links],drops:ends}
 out.counts.poles=chains.reduce((s,c)=>s+c.length,0);out.counts.spans=spans
 // ------------------------------------------------------------ cobra-head lights on through roads
 for(const way of ways){
  yield
  const {w,path,i}=way
  if(w<7)continue
  let n=0
  walkPath(path,10+hash(i,2)*20,33,(x,z,dx,dz)=>{
   n++
   {const L=locate(x,z);if(L.distance<16)return 12}
   const side=n%2?1:-1,off=w*.5+VERGE,px=x-dz*side*off,pz=z+dx*side*off
   if(postGap(px,pz)<.28||kerb.gap(px,pz)<VERGE-.03||!inside(px,pz)||density(px,pz)<5||lampNear(px,pz,17)||!clear(px,pz,.4))return 6
   // Arm reaches over the carriageway: local +x points to the road centre line.
   const yaw=atan2(dx*side,dz*side)
   put('prop_light_cobra',px,pz,yaw,1,.02)
   reserve(px,pz,px,pz,1.2)
   lampM.makeRotationY(yaw).setPosition(px,ground(px,pz),pz)
   // x,z far away: impacts.js indexes by position and would topple a fixture it cannot redraw.
   out.lamps.push({x:1e7,z:1e7,M:lampM.clone(),modern:false,kit:true})
   return 33*(.9+hash(i,floor(px),floor(pz))*.2)
  })
 }
 out.counts.lights=out.lamps.length
 // ------------------------------------------------------------ guardrail where the M-18 stands above the terrain
 let rails=0
 if(kit.has('prop_guardrail'))for(const way of m18Ways(D)){
  const [,w,path,,bridge]=way
  if(bridge)continue
  walkPath(path,2,4,(x,z,dx,dz)=>{
   for(const side of [1,-1]){
    const off=w*.5+1.3,ex=x-dz*side*off,ez=z+dx*side*off
    const ox=x-dz*side*(off+3.6),oz=z+dx*side*(off+3.6)
    if(!inside(ex,ez)||ground(ex,ez)-ground(ox,oz)<1.1)continue
    if(blocked(ex,ez))continue
    const cx=side>0?ex+dx*4:ex,cz=side>0?ez+dz*4:ez
    put('prop_guardrail',cx,cz,atan2(-dz,dx)+(side>0?PI:0),1,.0)
    rails++
   }
   return 4
  })
 }
 out.counts.rails=rails
 // ------------------------------------------------------------ junction plates, stop lines, zebra
 const {segGrid,G,crossesOther}=roadGrid(ways,kerb)
 function otherRoad(x,z,self){
  let best=null,bd=1.9
  for(const [way,a,b,c,d] of segGrid.get(floor(x/G)*4096+floor(z/G))||[]){
   if(way===self)continue
   const dx=c-a,dz=d-b,l2=dx*dx+dz*dz;if(l2<.01)continue
   const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/l2)),dist=hypot(a+dx*t-x,b+dz*t-z)
   if(dist<bd){bd=dist;const l=Math.sqrt(l2);best={way,dx:dx/l,dz:dz/l,x:a+dx*t,z:b+dz*t}}
  }
  return best
 }
 const marks={stripe:new Map(),patch:new Map()},softCells=new Map()
 function quad(kind,c,tone){
  const cells=marks[kind],k=floor(c[0][0]/256)*4096+floor(c[0][2]/256)
  if(!cells.has(k))cells.set(k,{p:[],uv:[],col:[],i:[]})
  const m=cells.get(k),base=m.p.length/3
  for(const q of c){m.p.push(...q);m.uv.push(q[0]*.37,q[2]*.37);m.col.push(tone[0],tone[1],tone[2])}
  m.i.push(base,base+2,base+1,base,base+3,base+2)
 }
 function strip(cx,cz,ux,uz,len,wid,kind='stripe',tone=[.86,.85,.8],lift=.012){
  const vx=-uz,vz=ux,h=ROAD+lift+(kind==='stripe'&&hypot(cx+346.08,cz+777.71)<8?.021:0)
  if(kind==='stripe'){const j=.72+.28*hash(floor(cx*3),floor(cz*3),9);tone=[tone[0]*j,tone[1]*j,tone[2]*j]}
  const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const x=cx+ux*a*len/2+vx*b*wid/2,z=cz+uz*a*len/2+vz*b*wid/2;return [x,ground(x,z)+h,z]})
  quad(kind,c,tone)
 }
 // One shoulder run along a street side. rows of points share their neighbours, so there is no seam,
 // the width wanders slowly and both ends fade out over 3 m.
 function softRun(run){
  if(run.length<3)return
  const k=floor(run[0].x/256)*4096+floor(run[0].z/256)
  if(!softCells.has(k))softCells.set(k,{runs:[],samples:0})
  const cell=softCells.get(k)
  cell.runs.push(run)
  cell.samples+=run.length
 }
 // Allocate each final GPU attribute once, with no intermediate number lists.
 function shoulderGeometry(cell){
  const count=4*cell.samples,p=new Float32Array(count*3),uv=new Float32Array(count*2),col=new Float32Array(count*4)
  const Index=count>=65536?Uint32Array:Uint16Array,idx=new Index((cell.samples-cell.runs.length)*18)
  let v=0,k=0
  for(const run of cell.runs){
   const first=run[0],last=run[run.length-1],total=last.d-first.d
   for(let n=0;n<run.length;n++){
    const q=run[n],end=min(1,first.open?1:(q.d-first.d)/3,last.open?1:(total-(q.d-first.d))/3),fade=end*end*(3-2*end),W=q.W*(.45+.55*fade)
    for(let r=0;r<4;r++,v++){
     const o=r===0?-.12:r===1?.06:r===2?.06+W*.45:.06+W,a=r===1?.72:r===2?.42:0,drop=r===2?.07:r===3?.12:0
     const px=q.x+q.nx*(q.e+o),pz=q.z+q.nz*(q.e+o),j=.55+.45*hash(floor(px*2),floor(pz*2),6),tone=.86+.14*j
     p[v*3]=px;p[v*3+1]=ground(px,pz)+max(.02,ROAD+.004-drop);p[v*3+2]=pz
     uv[v*2]=px*.45;uv[v*2+1]=pz*.45
     col[v*4]=q.tone[0]*tone;col[v*4+1]=q.tone[1]*tone;col[v*4+2]=q.tone[2]*tone;col[v*4+3]=a*j*fade
    }
    if(n)for(let r=0;r<3;r++){
     const b=v-8+r
     idx[k++]=b;idx[k++]=b+1;idx[k++]=b+5;idx[k++]=b;idx[k++]=b+5;idx[k++]=b+4
    }
   }
  }
  cell.runs.length=0
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,4))
  g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
 const signSpots=[],painted=[] // painted: [x,z,radius] of stop lines and crossings, no repair cuts through them
 const west=alijeData.westCrossing()
 const raisedCrossings=[{x:west.x,z:west.z,ux:west.dx,uz:west.dz,rx:-west.dz,rz:west.dx,L:3.5,R:3.5}]
 for(let k=-3;k<=3;k++){
  const q=alijeData.westCrossing(0,k*.96)
  strip(q.x,q.z,west.dx,west.dz,3.2,.48)
 }
 painted.push([west.x,west.z,4.2])
 const mouths=[] // crossings and stop lines of all street mouths, painted below in order of street length
 let plates=0,zebras=0
 for(const way of ways){
  yield
  const {w,path,i}=way
  if(w>6.6||w<4.7)continue
  for(const end of [0,1]){
   const e=end?path.at(-1):path[0]
   // approach direction from a point about 9 m back along the street
   let pt=null,acc=0
   for(let s=1;s<path.length&&!pt;s++){
    const a=end?path[path.length-s]:path[s-1],b=end?path[path.length-s-1]:path[s]
    if(!b)break
    const l=hypot(b[0]-a[0],b[1]-a[1]);if(acc+l>=9){const t=(9-acc)/l;pt=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
    acc+=l
   }
   if(!pt)continue
   const hit=otherRoad(e[0],e[1],way)
   if(!hit||hit.way.w<5||(hit.way.w<7&&hash(i,29)>.45)||!inside(e[0],e[1])||density(e[0],e[1])<4)continue
   const ux=(e[0]-pt[0])/9,uz=(e[1]-pt[1])/9
   const J=[hit.x,hit.z],half=hit.way.w*.5
   if(signSpots.some(([a,b])=>hypot(a-J[0],b-J[1])<7))continue
   signSpots.push(J)
   const rx=-uz,rz=ux
   // The corners of the mouth are round: arc metres from the junction the street has its own width.
   const mouth=kerb.mouths.find(m=>m[4]===i&&hypot(m[0]-J[0],m[1]-J[1])<.5),arc=mouth?mouth[5]:0
   const back=max(half+2.1,arc),[sx,sz]=verge(J[0]-ux*back+rx*(w*.5+VERGE),J[1]-uz*back+rz*(w*.5+VERGE))||[1e7,0]
   const yaw=atan2(-ux,-uz)
   const type=hit.way.w<7||hash(i,21)<.55?'prop_sign_yield':'prop_sign_stop'
   if(inside(sx,sz)&&clear(sx,sz,.3)&&kit.has(type)){wish(type,sx,sz,yaw);reserve(sx,sz,sx,sz,1.2);plates++}
   // stop line on the right half of the approach, zebra behind it. At traffic lights signals.js
   // and bingo-cross.js have painted them already, a second set would lie across the first.
   // The car park behind Monte has its own bays right up to its entrance (monte-plan.js).
   if(!LIGHTS.some(([a,b,r])=>hypot(a-J[0],b-J[1])<r)&&hypot(J[0]+21.94,J[1]+364.4)>1){
   // The crossing lies where the arcs are nearly over, the stop line a metre before it. Both reach
   // the kerb as it is there. side(s,o): metres from the centre line to the kerb, s back from J.
   const side=(s,o)=>{let q=w*.5-.3;while(q<w*.5+3&&kerb.gap(J[0]-ux*s+rx*o*q,J[1]-uz*s+rz*o*q)<-.05)q+=.1;return min(q,w*.5+3)}
   const school=hypot(J[0]+346.08,J[1]+777.71)<.55
   // The narrow lane off Tita has a flared mouth beside the projecting house.
   // Keep all five bars within the straight 5 m envelope, ahead of the house.
   const narrow=hypot(J[0]+84.08,J[1]+330.71)<.45
   const cross=narrow?7.16:school?6.45:max(half+2.7,min(arc-1.2,half+9)),zx=J[0]-ux*cross,zz=J[1]-uz*cross
   const R=known&&!narrow?side(cross,1):w*.5,L=known&&!narrow?side(cross,-1):w*.5,pa=walks.paved(zx+rx*(R+1),zz+rz*(R+1)),pb=walks.paved(zx-rx*(L+1),zz-rz*(L+1))
   {const s=pa&&pb?cross+2.85:max(half+1.3,min(arc-2.4,half+7)),q=known?side(s,1)-.25:w*.5-.2,lx=J[0]-ux*s+rx*(q/2+.05),lz=J[1]-uz*s+rz*(q/2+.05)
    const m={long:path.reduce((n,p,k)=>k?n+hypot(p[0]-path[k-1][0],p[1]-path[k-1][1]):0,0),end:J,line:[lx,lz,rx,rz,q-.05,.45],zebra:null}
    if(pa&&pb)m.zebra={x:zx,z:zz,ux,uz,rx,rz,R,L,narrow,r:hypot(w*.5,1.6)+.4}
    mouths.push(m)}
   }
   // priority plates on the through road, one per approach
   const mx=hit.dx,mz=hit.dz
   for(const sg of [1,-1]){
    if(!kit.has('prop_sign_priority'))continue
    const hx=mx*sg,hz=mz*sg,r2x=-hz,r2z=hx
    const [px,pz]=settle(...verge(J[0]-hx*16+r2x*(half+VERGE),J[1]-hz*16+r2z*(half+VERGE))||[1e7,0])
    if(inside(px,pz)&&clear(px,pz,.3)&&!settle.tight(px,pz)){wish('prop_sign_priority',px,pz,atan2(-hx,-hz));reserve(px,pz,px,pz,1.2);plates++}
   }
  }
 }
 // One crossing per arm. At a roundabout the map splits an arm into short entry and exit lanes, and
 // each of them asked for its own crossing: two lay across each other at an angle. The longer street
 // paints first, whatever would lie on its bars or its stop line stays away.
 {
  const laid=[] // [centre, direction, half length, half width] of painted rectangles
  const rect=(x,z,ux,uz,a,b)=>({x,z,ux,uz,a,b})
  const meets=(p,q)=>{ // separating axes of two rectangles, .3 m of room
   for(const [ax,az] of [[p.ux,p.uz],[-p.uz,p.ux],[q.ux,q.uz],[-q.uz,q.ux]]){
    const reach=o=>o.a*abs(o.ux*ax+o.uz*az)+o.b*abs(-o.uz*ax+o.ux*az)
    if(abs((q.x-p.x)*ax+(q.z-p.z)*az)>reach(p)+reach(q)+.3)return false
   }
   return true
  }
  const free=q=>!laid.some(p=>meets(p,q))
  mouths.sort((a,b)=>b.long-a.long)
  for(const m of mouths){
   yield
   const [lx,lz,rx,rz,len,wid]=m.line,bar=rect(lx,lz,rx,rz,len/2,wid/2),c=m.zebra,mid=c&&(c.R-c.L)/2
   const field=c&&rect(c.x+c.rx*mid,c.z+c.rz*mid,c.ux,c.uz,1.6,(c.R+c.L)/2)
   if(!free(bar)||field&&!free(field))continue
   strip(...m.line);painted.push([lx,lz,len/2+.55]);laid.push(bar)
   if(!c)continue
   raisedCrossings.push(c)
   const nStripes=c.narrow?5:floor((c.R+c.L-.5)/.95)
   for(let k=0;k<nStripes;k++){
    const o=mid+(k-(nStripes-1)/2)*.95
    strip(c.x+c.rx*o,c.z+c.rz*o,c.ux,c.uz,3.2,.45)
   }
   painted.push([c.x,c.z,c.r]);laid.push(field)
   zebras++
  }
  if(globalThis.__roadkit)globalThis.__roadkit.crossings=laid
  out.counts.mouths=mouths.length;out.counts.doubled=mouths.length-laid.length+zebras
 }
 out.counts.plates=plates;out.counts.zebras=zebras
 // ------------------------------------------------------------ dropped kerbs at driveway gates
 let ramps=0
 for(const row of housingData?.gates||[]){
  yield
  const gx=row[0],gz=row[1]
  if(!Number.isFinite(gx)||!inside(gx,gz))continue
  let best=null,bd=9
  const gi=floor(gx/G),gj=floor(gz/G)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [way,x0,z0,x1,z1] of segGrid.get((gi+a)*4096+gj+b)||[]){
   const dx=x1-x0,dz=z1-z0,l2=dx*dx+dz*dz;if(l2<.01)continue
   const t=max(0,min(1,((gx-x0)*dx+(gz-z0)*dz)/l2)),px=x0+dx*t,pz=z0+dz*t,d=hypot(gx-px,gz-pz)
   if(d<bd)bd=d,best={way,px,pz}
  }
  if(!best||best.way.w<4.7)continue
  const nx=(gx-best.px)/bd,nz=(gz-best.pz)/bd,half=best.way.w*.5,tx=-nz,tz=nx
  const ex=best.px+nx*half,ez=best.pz+nz*half
  const h=walks.height(ex+nx*1.3,ez+nz*1.3)
  if(h<.1||kerb.corner(ex,ez)<1.2)continue
  const rowsO=[[-.45,ROAD+.01],[0,h+.02],[1.8,h+.02]],hw=1.6
  const pts=rowsO.map(([o,y])=>[-hw,hw].map(c=>{const x=ex+nx*o+tx*c,z=ez+nz*o+tz*c;return [x,ground(x,z)+(o<0?y:y),z]}))
  for(let r=0;r<2;r++)quad('patch',[pts[r][0],pts[r][1],pts[r+1][1],pts[r+1][0]],[.7,.69,.69])
  ramps++
 }
 out.counts.ramps=ramps
 // ------------------------------------------------------------ crumbling edges, gravel shoulders
 const cutAt=ctx.repaired&&precomputedCuts(ways,kerb)
 const streetTone=[.2,.192,.172],ruralTone=[.24,.216,.168]
 let edges=0
 for(const way of ways){
  yield
  const {w,path,i}=way
  if(w<3.5)continue
  let sample=0
  const runs=[[],[]],STEP=VERGE_STEP,flush=n=>{softRun(runs[n]);runs[n]=[]}
  const wide=(d,n)=>{const t=d/6,k=floor(t),f=t-k,u=f*f*(3-2*f);return hash(k,i,n+3)*(1-u)+hash(k+1,i,n+3)*u}
  walkPath(path,hash(i,51)*STEP,STEP,(x,z,dx,dz,d)=>{
   if(!inside(x,z)){flush(0);flush(1);return 20}
   const mask=cutAt?cutAt(way,sample++):-1
   const town=density(x,z)>=5
   for(let n=0;n<2;n++){
    const side=n?1:-1,nx=-dz*side,nz=dx*side,e=w*.5
    if(walks.paved(x+nx*(e+1),z+nz*(e+1))||(mask<0?crossesOther(x+nx*e,z+nz*e,way):mask&(1<<n))||blocked(x+nx*(e+.6),z+nz*(e+.6))){flush(n);continue}
    // A long run continues in the next piece from the same point, without a fade.
    runs[n].push({x,z,nx,nz,e,d,W:(town?.4:.7)+.5*wide(d,n),tone:town?streetTone:ruralTone,open:false})
    if(runs[n].length>90){const last=runs[n].at(-1);last.open=true;flush(n);runs[n].push(last)}
    edges++
   }
   return STEP
  })
  flush(0);flush(1)
 }
 out.counts.edges=edges
 // ------------------------------------------------------------ drains and manholes
 let drains=0,holes=0
 const fittings=new Map(),fit=(i,x,z,kind,iron)=>{if(!fittings.has(i))fittings.set(i,[]);fittings.get(i).push([x,z,kind,iron])}
 for(const way of ways){
  yield
  const {w,path,i}=way
  if(w<4.7)continue
  walkPath(path,12+hash(i,31)*30,52,(x,z,dx,dz)=>{
   if(!inside(x,z)||density(x,z)<5||kerb.corner(x,z)<w*.5+1)return 8
   const side=hash(floor(x/30),floor(z/30))<.5?1:-1
   const ex=x-dz*side*(w*.5-.28),ez=z+dx*side*(w*.5-.28)
   if(!blocked(ex,ez)){
    rows.prop_drain_grate=rows.prop_drain_grate||[]
    rows.prop_drain_grate.push([ex,ground(ex,ez)+ROAD-.002,ez,atan2(-dz,dx),1]);drains++
    fit(i,ex,ez,'gully',[rows.prop_drain_grate.at(-1),-.002])
   }
   if(hash(floor(x),floor(z),5)<.55){
    const mx=x-dz*SEWER,mz=z+dx*SEWER
    rows.prop_manhole=rows.prop_manhole||[]
    rows.prop_manhole.push([mx,ground(mx,mz)+ROAD-.008,mz,hash(floor(x),floor(z))*PI,1]);holes++
    fit(i,mx,mz,'manhole',[rows.prop_manhole.at(-1),-.008])
   }
   return 52*(.7+hash(floor(x),floor(z),9)*.6)
  })
 }
 out.counts.drains=drains;out.counts.manholes=holes
 // ------------------------------------------------------------ repaired asphalt
 {
  // The walk of every garden ends at its street. That is where the pipes of the house come in.
  if(!ctx.repaired)for(const l of housingData?.links||[]){
   const x=l[5],z=l[6];let best=null,bd=9
   if(!Number.isFinite(x))continue
   for(const [way,a,b,c,d] of segGrid.get(floor(x/G)*4096+floor(z/G))||[]){
    const dx=c-a,dz=d-b,l2=dx*dx+dz*dz;if(l2<.01||way.w<4.7)continue
    const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/l2)),e=hypot(a+dx*t-x,b+dz*t-z);if(e<bd)bd=e,best=way
   }
   if(best)fit(best.i,x,z,'house')
  }
  // The tiles show every repair. Built here a second time they cost half a second of the start,
  // and 50 cells of them came out different from the cook and lay on top of the old ones.
  if(!ctx.repaired){
  const lines=edged.get(D.roads),lift=(x,z)=>{
   const u=max(0,min(419.999,x/20+210)),v=max(0,min(419.999,z/20+210)),i=u|0,j=v|0,a=u-i,b=v-j,q=D.grid
   return ground(x,z)-relief(x,z)-(q[j][i]*(1-a)+q[j][i+1]*a)*(1-b)-(q[j+1][i]*(1-a)+q[j+1][i+1]*a)*b
  }
  const trunk=new Set(m18Ways(D)),list=repairs({ways,chunks:ctx.chunks,road:ctx.mats?.road,area:roadArea(D.roads),ground,hash,fittings,painted,
   lined:i=>D.roads[i][1]>=6.5||!!lines?.keep.has(i),
   // Not on Alije Izetbegovica, whose surface follows the survey, and not where the asphalt was
   // moved, dips under a bridge or goes down to the river, there it has other faces.
   free:(x,z)=>inside(x,z)&&density(x,z)>=3&&locate(x,z).distance>=16&&abs(lift(x,z))<.01&&(known||!lines?.moved(x,z)),
   even:(x,z)=>abs(lift(x,z))<.01&&(known||!lines?.moved(x,z)),
   fine:i=>known&&!trunk.has(D.roads[i]),
   // y is the asphalt, n its normal. Tilted rows of the kit carry a whole matrix.
   settle([row,sunk],y,n){
    row[1]=y+sunk
    const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...n))
    row[5]=new T.Matrix4().compose(new T.Vector3(row[0],row[1],row[2]),turn.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),row[3])),new T.Vector3(1,1,1))
   }
  },(points,triangles)=>{
   const cells=marks.patch,k=floor(points[0][0]/256)*4096+floor(points[0][2]/256)
   if(!cells.has(k))cells.set(k,{p:[],uv:[],col:[],i:[]})
   const m=cells.get(k),base=m.p.length/3
   for(const [x,y,z,r,g,b,u,v] of points){m.p.push(x,y,z);m.uv.push(u,v);m.col.push(r,g,b)}
   for(const t of triangles)m.i.push(...t.map(k=>base+k))
  })
  out.counts.patches=list.length
  Object.assign(globalThis.__roadkit,{repairs:list,painted,iron:{manhole:rows.prop_manhole||[],grate:rows.prop_drain_grate||[]}})
  }
 }
 // ------------------------------------------------------------ Alije Izetbegovića from the survey data (alije-roads.js)
 try{
  let zebraCount=0,bayCount=0,alijeLamps=0
  // zebra crossings at the surveyed metres: bars 0.5 m wide and 3 m long (survey-3.md), seven across the carriageway
  for(const c of alijeData.crossings){
   const m=Math.min(1038,Math.max(4,c.metres)),p=alijePoint(m,0)
   for(let k=-3;k<=3;k++){const q=alijePoint(m,k*.98);strip(q.x,q.z,p.dx,p.dz,3.2,.5)}
   zebraCount++
  }
  // perpendicular bays: boundary lines every 2.5 m and a back line, white (yellow where surveyed). They lie on the
  // carriageway apron and are lifted onto the footway wherever the pavement covers them.
  const bayLine=(a,b,wid,tone)=>{
   const dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz);if(l<.05)return
   const nx=-dz/l*wid/2,nz=dx/l*wid/2
   const y=(x,z)=>{const h=walks.height(x,z);return ground(x,z)+(h>.02?h+.014:ROAD+.014)}
   const c=[[a.x-nx,a.z-nz],[b.x-nx,b.z-nz],[b.x+nx,b.z+nz],[a.x+nx,a.z+nz]].map(([x,z])=>[x,y(x,z),z])
   quad('stripe',c,tone)
  }
  for(const r of alijeData.bayRuns()){
   const tone=r.yellow?[.95,.76,.12]:[.88,.88,.84],o0=r.side*4.25,o1=r.side*9.25
   const n=Math.max(1,Math.round((r.to-r.from)/2.5)),step=(r.to-r.from)/n
   for(let k=0;k<=n;k++)bayLine(alijePoint(r.from+k*step,o0),alijePoint(r.from+k*step,o1),.1,tone)
   for(let k=0;k<n;k++)bayLine(alijePoint(r.from+k*step,o1),alijePoint(r.from+(k+1)*step,o1),.1,tone)
   bayCount+=n
  }
  // lamps by type and kerb side. A mapped lamp within 11 m already stands there (lighting.js): skip. The warm light
  // comes from the same (1.79, 7.39) point as the cobra head, so night.js lights it unchanged.
  for(const l of alijeData.lamps){
   // The survey saw several kinds here. The town has one street lamp now, places stay as surveyed.
   const name='prop_light_cobra',off=l.side==='W'?4.55:-4.55,m=l.metres
   if(l.side==='island')continue
   const q=alijePoint(m,off),sd=off>0?1:-1
   if((lampNear(q.x,q.z,11)||(q.x> -22&&q.x<28&&q.z> -375&&q.z< -244)))continue
   if(!clear(q.x,q.z,.3))continue
   // arm points to the carriageway centre line
   const cx=q.dz*sd,cz=-q.dx*sd,yaw=atan2(-cz,cx)
   put(name,q.x,q.z,yaw,1,.0);reserve(q.x,q.z,q.x,q.z,1.2);alijeLamps++
   {
    lampM.makeRotationY(yaw).setPosition(q.x,ground(q.x,q.z),q.z)
    out.lamps.push({x:1e7,z:1e7,M:lampM.clone(),modern:false,kit:true})
   }
  }
  // bin shelter on the west corner of Paše Gogića (survey-3/4): three recycling containers side by side, back to the fence
  for(const [k,nm] of ['prop_recycling_paper','prop_recycling_plastic','prop_recycling_glass'].entries()){
   const q=alijePoint(637+k*1.4,6.4)
   if(kit.has(nm)&&clear(q.x,q.z,.3)){
    put(nm,q.x,q.z,atan2(q.dz,-q.dx),1,-.263)
    reserve(q.x,q.z,q.x,q.z,.8)
   }
  }
  // flush hard aprons (asphalt, concrete, cobble, gravel, terracotta): one merged mesh per surface, no texture
  {
   const isAlije=new Map(),alijeWay=way=>{
    if(!isAlije.has(way)){const p=way.path;isAlije.set(way,[p[0],p[p.length>>1],p.at(-1)].every(q=>locate(q[0],q[1]).distance<3.5))}
    return isAlije.get(way)
   }
   const onSideRoad=(x,z)=>{
    for(const [way,a,b,c,d] of segGrid.get(floor(x/G)*4096+floor(z/G))||[]){
     if(alijeWay(way))continue
     const dx=c-a,dz=d-b,l2=dx*dx+dz*dz;if(l2<.01)continue
     const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/l2))
     if(hypot(a+dx*t-x,b+dz*t-z)<way.w*.5+.1)return true
    }
    return false
   }
   const surf={}
   for(const a of alijeData.aprons){
    const sg=a.inner>0?1:-1,i0=Math.abs(a.inner)-.12,i1=Math.abs(a.outer),cols=3
    const base=alijeData.apronTone[a.surface]||alijeData.apronTone.concrete
    const m=surf[a.surface]||(surf[a.surface]={p:[],c:[],i:[]})
    for(let d=a.from;d<a.to;d+=3){
     const d1=Math.min(a.to,d+3)
     for(let c=0;c<cols;c++){
      const o0=sg*(i0+(i1-i0)*c/cols),o1=sg*(i0+(i1-i0)*(c+1)/cols)
      const mid=alijePoint((d+d1)/2,(o0+o1)/2)
      if(onSideRoad(mid.x,mid.z)||!inside(mid.x,mid.z))continue
      const t=.88+.24*hash(floor(d),c,a.from),b=m.p.length/3
      for(const [dd,oo] of [[d,o0],[d1,o0],[d1,o1],[d,o1]]){
       const q=alijePoint(dd,oo);m.p.push(q.x,ground(q.x,q.z)+ROAD+.004,q.z);m.c.push(base[0]*t,base[1]*t,base[2]*t)
      }
      sg>0?m.i.push(b,b+2,b+1,b,b+3,b+2):m.i.push(b,b+1,b+2,b,b+2,b+3)
     }
    }
   }
   for(const [name,m] of Object.entries(surf)){
    if(!m.p.length)continue
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(m.p,3));g.setAttribute('color',new T.Float32BufferAttribute(m.c,3))
    g.setIndex(m.i);g.computeVertexNormals();g.computeBoundingSphere()
    const nrm=g.attributes.normal.array;for(let i=1;i<nrm.length;i+=3)nrm[i]=Math.abs(nrm[i])
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:name==='gravel'?.98:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide})
    mat.userData.weather={value:name==='asphalt'?2:1}
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.name='Kolovoz: ploha '+name;scene.add(mesh)
   }
  }
  out.counts.alije={zebras:zebraCount,bays:bayCount,lamps:alijeLamps}
 }catch(e){console.warn('roadkit: Alije data skipped',e)}
 // ------------------------------------------------------------ bus shelters
 let shelters=0
 for(const way of ways){
  yield
  const {w,path,i}=way
  if(w<7||shelters>=16)continue
  let last=-1e9
  walkPath(path,40+hash(i,41)*60,70,(x,z,dx,dz,d)=>{
   if(shelters>=16||d-last<420)return 25
   for(const side of [1,-1]){
    const off=w*.5+2.4,px=x-dz*side*off,pz=z+dx*side*off
    if(!inside(px,pz)||density(px,pz)<10||!walks.paved(px,pz)||walks.height(px,pz)<.2)continue
    if(![[0,0],[1.4,0],[-1.4,0],[0,.7],[0,-.7]].every(([a,b])=>clear(px+dx*a-dz*b,pz+dz*a+dx*b,.2)))continue
    const toRoad=[dz*side,-dx*side]
    put('prop_bus_shelter',px,pz,atan2(toRoad[0],toRoad[1]),1,.0)
    // the paved level is raised: lift the shelter slab onto it
    rows.prop_bus_shelter.at(-1)[1]+=walks.height(px,pz)
    reserve(px,pz,px,pz,2.2);shelters++;last=d
    return 25
   }
   return 25
  })
 }
 out.counts.shelters=shelters
 // ------------------------------------------------------------ small things on the footway
 // They stand at the back of a paved footway and leave 0.8 m to walk. Every kind has its place:
 // notice boards and letter boxes at stops and in dense streets, planters in the centre only,
 // hydrants along the paved streets.
 {
  const count={}
  const stand=(name,x,z,dx,dz,side,w,r)=>{
   for(const o of [2.2,1.9,1.6,1.3,2.6]){
    const px=x-dz*side*(w*.5+o),pz=z+dx*side*(w*.5+o)
    if(!kit.has(name)||!inside(px,pz)||!walks.paved(px,pz)||walks.height(px,pz)<.2||kerb.gap(px,pz)<.5||!clear(px,pz,r)||settle.tight(px,pz,r))continue
    put(name,px,pz,atan2(dz*side,-dx*side),1,0);rows[name].at(-1)[1]+=walks.height(px,pz)
    out.solids.push([px,pz]);reserve(px,pz,px,pz,r+1);count[name]=(count[name]||0)+1
    return true
   }
   return false
  }
  for(const [x,,z,yaw] of rows.prop_bus_shelter||[]){
   // Along the kerb from the shelter: the board on one side, the bin on the other.
   const fx=sin(yaw),fz=cos(yaw),dx=fz,dz=-fx
   for(const [name,at,r] of [['prop_notice_board',2.9,.8],['prop_bin',-2.4,.35]]){
    const px=x+dx*at,pz=z+dz*at
    if(kit.has(name)&&walks.paved(px,pz)&&walks.height(px,pz)>=.2&&!blocked(px,pz)&&kerb.gap(px,pz)>.5&&!inDrive(px,pz)){put(name,px,pz,yaw,1,0);rows[name].at(-1)[1]+=walks.height(px,pz);out.solids.push([px,pz]);reserve(px,pz,px,pz,r+.5);count[name]=(count[name]||0)+1}
   }
  }
  const spaced=(list,x,z,r)=>list.every(([a,b])=>hypot(a-x,b-z)>r),seen={prop_hydrant:[],prop_letterbox:[],prop_notice_board:(rows.prop_notice_board||[]).map(q=>[q[0],q[2]]),prop_planter:[]}
  for(const way of ways){
   const {w,path,i}=way;if(w<4.7)continue
   yield
   walkPath(path,9+hash(i,51)*14,13,(x,z,dx,dz)=>{
    const n=density(x,z),side=hash(i,floor(x),52)<.5?1:-1,far=hypot(x,z+250)
    for(const [name,apart,least,most,r] of [['prop_hydrant',130,8,1e9,.35],['prop_letterbox',420,16,1700,.4],['prop_notice_board',330,18,1900,.8],['prop_planter',26,20,620,.55]]){
     if(n<least||far>most||!spaced(seen[name],x,z,apart))continue
     if(stand(name,x,z,dx,dz,side,w,r)||stand(name,x,z,dx,dz,-side,w,r)){seen[name].push([x,z]);break}
    }
   })
  }
  // The plate of a crossing stands before every painted zebra, for both directions of the street.
  const zebras=raisedCrossings
  for(const q of zebras)for(const s of [1,-1]){const o=(s>0?q.R:q.L)+.6;(D.signWish??=[]).push({kind:'prop_sign_crossing',x:q.x-q.ux*s*2.4-q.uz*s*o,z:q.z-q.uz*s*2.4+q.ux*s*o,yaw:atan2(-q.ux*s,-q.uz*s)})}
  out.counts.small=count
 }
 // ------------------------------------------------------------ instancing
 if(rows.prop_light_cobra)moveBingoLights({rows:rows.prop_light_cobra,lamps:out.lamps,solids:out.solids,poles:D.poles,ground})
 const fields=[]
 for(const [name,list] of Object.entries(rows)){
  if(!kit.has(name)||!list.length)continue
  yield
  const small=/manhole|grate/.test(name),sign=name.includes('sign'),pole=name.includes('pole')||name.includes('cabinet')
  // few large cells and short ranges keep the draw count low; nothing here casts shadows except lights and shelters
  const f=kit.field(name,list,{cell:small?40:sign?56:96,near:small?[22,50]:sign?[40,90]:[40,100],far:small?90:sign?130:pole?240:(name.includes('cobra')||name.includes('lamp'))?300:name.includes('guardrail')?160:200,castShadow:/cobra|shelter/.test(name),shadowFar:60})
  scene.add(f.group);fields.push(f)
 }
 // markings and dressing: noise alpha maps give chipped paint and ragged shoulders
 {
  const N=128,mk=(thr)=>{
   const data=new Uint8Array(N*N*4)
   const v=(x,y,s)=>{const f=hash(floor(x/s),floor(y/s),77),g=hash(floor(x/s)+1,floor(y/s),77),h=hash(floor(x/s),floor(y/s)+1,77),k=hash(floor(x/s)+1,floor(y/s)+1,77),a=x/s%1,b=y/s%1;return (f*(1-a)+g*a)*(1-b)+(h*(1-a)+k*a)*b}
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const n=.5*v(x,y,16)+.3*v(x,y,6)+.2*v(x,y,2),c=n>thr?0:255,o=(y*N+x)*4
    data[o]=data[o+1]=data[o+2]=c;data[o+3]=255
   }
   const t=new T.DataTexture(data,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
   return t
  }
  const base={vertexColors:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:T.DoubleSide}
  const mats={
   stripe:new T.MeshStandardMaterial({...base,roughness:.78,}),
   patch:repairMaterial(T,scene,D)
  }
  mats.stripe.userData.cityFinish='stripe'
  globalThis.__roadkit.grain=!!mats.patch.map // false: the scan of the road was not found, the repairs are plain
  const meshes=[]
  for(const [kind,cells] of Object.entries(marks))if(kind!=='patch'||!ctx.repaired)for(const m of cells.values()){
   yield
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(m.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(m.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(m.col,3))
   g.setIndex(m.i);g.computeVertexNormals();g.computeBoundingSphere()
   const nrm=g.attributes.normal.array;for(let i=1;i<nrm.length;i+=3)nrm[i]=Math.abs(nrm[i])
   const mesh=new T.Mesh(g,mats[kind]);mesh.receiveShadow=true;mesh.name='Kolovoz: '+kind
   // A single authority for stop bars and crossings after the sidewalks change.
   if(kind==='stripe')mesh.userData.live=true
   scene.add(mesh);meshes.push(mesh)
  }
  // soft gravel and dust shoulder: vertex alpha fades into asphalt and grass, noise breaks the line
  const sn=new Uint8Array(64*64*4)
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const n=.5*hash(floor(x/8),floor(y/8),3)+.3*hash(floor(x/3),floor(y/3),4)+.2*hash(x,y,5),c=Math.round(255*(.35+.65*n)),o=(y*64+x)*4
   sn[o]=sn[o+1]=sn[o+2]=c;sn[o+3]=255
  }
  const st=new T.DataTexture(sn,64,64);st.wrapS=st.wrapT=T.RepeatWrapping;st.magFilter=T.LinearFilter;st.minFilter=T.LinearMipmapLinearFilter;st.generateMipmaps=true;st.needsUpdate=true
  const softMat=new T.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:.96,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide})
  for(const m of softCells.values()){
   yield
   const g=shoulderGeometry(m)
   const nrm=g.attributes.normal.array;for(let i=1;i<nrm.length;i+=3)nrm[i]=Math.abs(nrm[i])
   const mesh=new T.Mesh(g,softMat);mesh.receiveShadow=true;mesh.renderOrder=1;mesh.name='Kolovoz: bankina';scene.add(mesh);meshes.push(mesh)
  }
  // The lists the meshes were made of: 90 MB that the tick below would hold for the whole visit.
  softCells.clear();marks.stripe.clear();marks.patch.clear()
  out.tick=(x,z)=>{
   for(const m of wires){const b=m.geometry.boundingSphere;m.visible=hypot(b.center.x-x,b.center.z-z)<b.radius+380}
   for(const m of meshes){const b=m.geometry.boundingSphere;m.visible=hypot(b.center.x-x,b.center.z-z)<b.radius+200}
  }
 }
 out.counts.rows=Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.length]))
 return out
}

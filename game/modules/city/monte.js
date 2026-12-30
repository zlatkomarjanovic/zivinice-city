// Monte and the two PZC wings: placement, floors, pavement, light and collision.
// The body itself is monte-build.js, the measured plan monte-plan.js, the
// readings behind both are in monte.md.
import {Batch} from './street-building-geo.js'
import {addFixture} from './fixture-lights.js'
import {brickPaving,kerbBlocks} from './brick-paving.js'
import {GREY,RED} from './fountain-paths.js'
import {buildMonte} from './monte-build.js'
import {montePlan,monteOutline,MONTE,cornerAsphalt} from './monte-plan.js'
export function monteBuilding(city){
 const {T,scene,ground,D,kit}=city
 const footprint=D.blocks.find(b=>b[1]===MONTE)
 if(!footprint)return null
 const outline=monteOutline(D)
 const plan=montePlan(outline,ground),{base,edges,front,deck}=plan
 // Until 23 December 2026 the gallery hung 3.42 m over the pavement in front of
 // this outline. In the film its columns stand on the line itself and the shops
 // lie behind them, so the solid part is now the recessed wall.
 footprint[0]=plan.outline
 const root=new T.Group()
 root.name='Monte · PZC'
 root.position.y=base
 root.userData.street=true
 const limits=[]
 const made=buildMonte(city,plan,root),{E}=made.frames
 D.monteSeats=made.seats
 limits.push([made.detail,58])
 for(const [x,z,r] of plan.posts)D.circles.push([x,z,r])

 // ---- pavement: red and grey interlocking pavers up to a concrete kerb ----
 const level=(x,z)=>ground(x,z)+plan.paving(x,z)
 const floor=new T.Group();floor.name='Monte / tlo';floor.position.y=-base;root.add(floor)
 const kerbAt=(f,t,cut)=>{const v=f.depth(t*f.L)-cut;return f.at(f.lo(v)*(1-t)+f.hi(v)*t,v)}
 const kerb=(f,a,b,cut)=>{const n=Math.ceil(f.L*Math.abs(b-a)/.8);return Array.from({length:n+1},(_,i)=>kerbAt(f,a+(b-a)*i/n,cut))}
 const [w,p,q,e]=[edges[7],edges[6],edges[5],edges[4]],in_=-plan.shop+.05,seamW=w.at(w.L,0),seamE=front.at(plan.B,0)
 const areas=[
  {name:'Monte / paving',dir:[w.tx,w.tz],from:w.at(0,0),field:GREY,bands:[[-.6,.3,RED],[1.65,2.65,RED],[4.6,12,RED]],
   area:[w.at(0,in_),w.at(plan.wing,in_),w.at(plan.wing,0),seamW,...kerb(w,1,0,0)]},
  {name:'Monte / paving ugao',dir:[p.tx+q.tx,p.tz+q.tz],from:front.at((plan.A+plan.B)/2,0),field:RED,bands:[[.8,2.3,GREY],[3.4,3.9,GREY]],
   area:[...front.path(plan.A,plan.B,-.55),seamE,...kerb(q,1,0,0),...kerb(p,1,0,0).slice(1),seamW]},
  {name:'Monte / paving istok',dir:[e.tx,e.tz],from:e.at(0,0),field:GREY,bands:[[-.6,.3,RED],[1.65,2.65,RED],[5.1,14,RED]],
   area:[seamE,front.at(plan.B,in_),front.at(front.L,in_),...kerb(e,1,0,0)]}
 ]
 const paved=[]
 for(const o of areas){
  const made=brickPaving(city,{...o,height:level,cell:.8,parent:floor,shade:(x,z)=>{const v=front.where(x,z)[1];return v>.3?1:v>-.1?.93:.72}})
  paved.push(made);limits.push([made.group,330])
 }
 const kerbs=new Batch(T,[0,0]),dark=new Batch(T,[0,0]),junction=new Batch(T,[0,0])
 for(const f of [w,p,q,e]){
  const n=Math.ceil(f.L)
  for(let j=0;j<n;j++){
   const at=(t,cut)=>{const [x,z]=kerbAt(f,t,cut);return [x,level(x,z),z]},g=.004/f.L
   const a=at(j/n+g,.2),b=at((j+1)/n-g,.2),c=at((j+1)/n-g,0),d=at(j/n+g,0),tone=[0xb1aca1,0xa8a398,0xbab4a8][j*7%3]
   // The kerb stones of the street plan already lie here: only the outer face is drawn.
   kerbs.quad(d,c,[c[0],c[1]-.26,c[2]],[d[0],d[1]-.26,d[2]],tone,[d[0]-a[0],0,d[2]-a[2]])
  }
 }
 // Bare concrete under the terrace.
 {
  const up=[0,1,0],y=base-.034,at=(u,v)=>{const [x,z]=w.at(u,v);return [x,y,z]}
  for(let v=0;v>plan.back;v-=1){
   const to=Math.max(plan.back,v-1),end=v=>{let u=plan.wing;while(u<34&&plan.beside(...w.at(u,v))<.1&&!(v>-.2&&u>w.L))u+=.1;return u}
   dark.quad(at(plan.wing,v),at(end(v),v),at(end(to),to),at(plan.wing,to),v>-2?0x77736b:0x4f4c47,up)
  }
 }
 cornerAsphalt(junction,ground,base)
 const road=city.mats?.road,paint=(key,color)=>{const m=city.pbr?.get?.(key,{scale:1.0021});if(m){m.vertexColors=true;return m}return new T.MeshStandardMaterial({vertexColors:true,color,roughness:.92})}
 for(const [b,name,m,parent] of [
  [kerbs,'rubnik',paint('curb_concrete',0xffffff),floor],[dark,'beton',paint('concrete_weathered',0xffffff),floor],
  [junction,'junction',new T.MeshStandardMaterial({vertexColors:true,map:road?.map||null,normalMap:road?.normalMap||null,roughnessMap:road?.roughnessMap||null,roughness:.91,color:road?.color??0x726e6b}),root]]){
  const o=b.mesh(m);o.name='Monte / '+name;parent.add(o);limits.push([o,name==='junction'?690:330])
 }
 // Yellow blocks on the kerb of Oslobođenja and the dark bollard at the corner
 // (seconds 318 and 325).
 const blocks=[]
 for(let u=3.2;u<17;u+=2.25){const [x,z]=e.at(u,e.depth(u)-.48);blocks.push([x,z,Math.atan2(e.tz,e.tx)]);D.circles.push([x,z,.3])}
 for(const o of kerbBlocks(city,blocks,level,'Monte / graničnici')){floor.add(o);limits.push([o,150])}
 {
  const [x,z]=q.at(4.6,q.depth(4.6)-.95),g=new T.LatheGeometry([[.13,-.05],[.13,.06],[.095,.1],[.085,.55],[.105,.58],[.105,.62],[.08,.65],[.085,.78],[.05,.84],[0,.85]].map(p=>new T.Vector2(...p)),14)
  const o=new T.Mesh(g,city.pbr?.get?.('metal_painted',{color:0x35302c})??new T.MeshStandardMaterial({color:0x35302c,roughness:.6}))
  o.position.set(x,level(x,z),z);o.name='Monte / stubić';o.castShadow=true;floor.add(o);limits.push([o,90]);D.circles.push([x,z,.16])
 }
 // Green parasols in front of the east wing in the 05:14 shot.
 const patio=new Map(),south=e,angle=Math.atan2(-south.tz,south.tx)
 function place(id,u,v,turn=0,size=1){
  if(!kit?.has?.(id))return
  const [x,z]=south.at(u,v)
  if(!patio.has(id))patio.set(id,[])
  patio.get(id).push(new T.Matrix4().makeRotationY(angle+turn).scale(new T.Vector3(size,size,size)).setPosition(x,level(x,z)-base,z))
 }
 for(const u of [12.19,17.036]){
  place('cafe_parasol_green',u,2.408,0,.927)
  place('cafe_table_square',u,1.419)
  for(const k of [-1,1])place('cafe_chair_rattan',u+k*.732,1.425,-k*Math.PI/2)
  if(kit?.has?.('cafe_table_square'))D.circles.push([...south.at(u,1.42),.927])
  if(kit?.has?.('cafe_parasol_green'))D.circles.push([...south.at(u,2.41),.331])
 }
 place('cafe_menu_board',9.097,2.683,-.32)
 place('cafe_icecream_freezer',20.39,.738)
 place('centre_cypress_pot',8.102,2.79,0,.71)
 for(const [name,rows] of patio){
  const item=kit.instanced(name,rows,{lod:0})
  root.add(item);limits.push([item,name==='cafe_parasol_green'?166:67])
 }
 // Lamps under the galleries.
 const lamp=(F,x,y,z,r=3.9,power=1.15)=>{const [a,b,c]=F.pt(x,y,z);addFixture(scene,new T.Vector3(a,b+base,c),0xffd297,r,power)}
 for(const u of [2.3,11.4,16])lamp(made.frames.W,u,3.4,-.7)
 for(const u of [8.5,19,29])lamp(E,u,3.4,-.7)
 for(const k of [2.6,7.3,12])for(const y of [3.2,6.9]){const s=made.frames.front(k),[x,z]=front.at(s,-.8);addFixture(scene,new T.Vector3(x,y+base,z),0xffd297,4.4,y>4?2.1:1.15)}
 scene.add(root)
 kit?.register?.({id:'monte',title:'Monte · PZC',group:'Živinice',status:'estimated',build(){
  const g=root.clone()
  g.visible=true
  for(const o of g.children.slice()){o.visible=true;if(o.name==='Monte / tlo'||o.name==='Monte / junction')o.removeFromParent()}
  return g
 }})
 function tick(x,z,h){
  const d=Math.hypot(x-40,z+267,h)
  root.visible=d<690
  if(!root.visible)return
  for(const [o,r] of limits)o.visible=d<r
  const k=scene.userData.lightState?.[17]??0
  made.signMat.emissiveIntensity=.09+.8*k
 }
 D.montePlan=plan
 const bench=w.at(12,-.7)
 return {root,tick,plan,triangles:made.triangles,paved,places:[['Monte · PZC',17.22,-232.256,.433,.142],
  ['Monte · galerija',...bench,Math.atan2(w.tx,-w.tz),.12],
  ['Monte · fontana',43.83,-282.84,2.87,.142]]}
}

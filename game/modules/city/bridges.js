import {coveredDecks} from './engine/waterway-plan.js'
import {inTurns} from './engine/in-turns.js'
import {highwayLevel,bosanska,slipBed,besideM18,OPENING} from './highway.js'
import {footings} from './geo-bank.js'
import {m18Ways} from './sidewalks.js'
import {wings,underpass,LEDGE} from './underpass.js'
import {footbridge,isFootbridge} from './footbridge.js'
import {limexUnderpass,solidNorth,CROSS} from './limex-underpass.js'
import {stationMeadow} from './mobility.js'
// Local coordinates in metres, X east, Z south. D.roads carries bridge flags
// from the same OSM snapshot as the underlying Blender strips.
export function bridges(city){return inTurns(city,bridgesSteps(city))}
export function* bridgesSteps(city){
 const {T,scene,D,ground,tex={},mats={},chunks=[]}=city
 const {abs,min,max,hypot,ceil,floor,sin,cos}=Math, clamp=t=>max(0,min(1,t))
 // Keep the exact deck probes, support collisions and live underpass groups.
 const baked=coveredDecks(city)
 const {grade,land,deck,chain,wing}=yield* gradeM18({T,D,scene,ground,tex,mats,chunks},city,baked)
 const groups=[], closeUp=[], piers=[], bins=new Map(), cell=(i,j)=>i*10000+j
 const near=(x,z)=>bins.get(cell(floor(x/32),floor(z/32)))
 const len=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
 const find=(x,z,r)=>D.roads.find(([k,w,p,n,b])=>b&&k===r&&len(p[0],[x,z])<.06)
 const major=new Map()
 // M-18 meets local roads close to both ends. Stop ramps at mapped
 // junctions. The two adjoining railway spans share one raised embankment.
 for(const [x,z,k,left,right] of [
   [-137.58,-825.21,'road',0,0],[331.87,-343.21,'road',54.1,84],
   [485.58,996.08,'rail',160,0],[584.9,1095.62,'rail',0,170],
   [1108.89,1144.08,'rail',134,145],[499.88,1349.6,'rail',68,46],
   [-1083.91,2737.73,'rail',155,155]
 ]){
  const q=find(x,z,k)
  if(q)major.set(q,[left,right])
 }
 const joining=D.roads.find(([k,,q])=>k==='rail'&&q.some(p=>len(p,[504.26,1019.47])<.06)&&q.some(p=>len(p,[584.9,1095.62])<.06))
 // Keep short deck ways in the NPC routes. Route ends otherwise land on
 // the expansion joints, where the traffic code starts a U-turn.
 const routes=[...D.roads]
 for(const way of major.keys()){
  if(way[0]!=='road')continue
  const pts=[...way[2]]
  for(const first of [true,false]){
   const p=first?pts[0]:pts.at(-1)
   const i=routes.findIndex(([k,w,q,,b])=>k==='road'&&!b&&w===way[1]&&(len(p,q[0])<.01||len(p,q.at(-1))<.01))
   if(i<0)continue
   const q=[...routes.splice(i,1)[0][2]]
   if(first){
    if(len(p,q[0])<.01)q.reverse()
    pts.unshift(...q.slice(0,-1))
   }else{
    if(len(p,q.at(-1))<.01)q.reverse()
    pts.push(...q.slice(1))
   }
  }
  routes[routes.indexOf(way)]=['road',way[1],pts,way[3],false]
 }
 function ramp(origin,kind,width,limit){
  if(!limit)return []
  const match=D.roads.find(([k,w,p,n,b])=>!b&&k===kind&&abs(w-width)<.8&&(len(origin,p[0])<.01||len(origin,p.at(-1))<.01))
  if(!match)return []
  let path=match[2]
  if(len(origin,path[0])>.01)path=[...path].reverse()
  let out=[]
  for(let i=1;i<path.length&&limit>.01;i++){
   const a=path[i-1],b=path[i],l=len(a,b)
   if(l<.01)continue
   // Snap M-18 transitions to original Blender cross-sections.
   const t=kind==='road'&&width===8&&abs(limit-l)<3.26?1:min(limit/l,1)
   out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
   limit-=l
  }
  return out
 }
 const paint=(key,color,roughness,metalness=0)=>new T.MeshStandardMaterial({
  map:tex[key]||null,normalMap:tex[key+'_nor']||null,normalScale:new T.Vector2(.48,.48),
  color,roughness,roughnessMap:tex[key+'_rough']||null,metalness,side:T.DoubleSide,vertexColors:true,envMapIntensity:.36
 })
 const materials={
  road:paint('asphalt_02',0xe5ded7,.84),
  cast:paint('white_plaster_02',0xe8e5df,.89),
  steel:paint('',0xffffff,.52,.31),
  path:paint('concrete_pavers_02',0xaaa79d,.88)
 }
 materials.road.userData.cityFinish='road'
 materials.path.userData.cityFinish='paved'
 materials.cast.userData.cityFinish='masonry'
 const covered=new Set()
 yield
 for(const way of D.roads){
  const [kind,width,pts,,tag]=way
  if(!tag&&way!==joining||kind==='river')continue
  const rail=kind==='rail', road=kind==='road', linked=way===joining
  const big=major.has(way)||linked
  // The north water span meets the regraded Blender carriageway directly.
  // Retaining walls at the two urban underpasses still need approaches.
  const [start,end]=major.get(way)||(linked||chain.includes(way)?[0,0]:[road?17:14,road?17:14])
  const left=ramp(pts[0],kind,width,start).reverse(),right=ramp(pts.at(-1),kind,width,end)
  const path=[...left,...pts,...right]
  const stations=[0]
  for(let i=1;i<path.length;i++)stations.push(stations.at(-1)+len(path[i-1],path[i]))
  const from=stations[left.length],to=stations[left.length+pts.length-1],total=stations.at(-1)
  const highway=road&&width===8,main=chain.includes(way)
  const railwayLift=linked||rail&&[485.58,584.9].includes(pts[0][0])
  const silver=main&&pts[0][0]<0&&big
  const rise=silver?3.1:big?(rail?(railwayLift?7.35:6.35):5.85):highway?2.06:min(1.65,.45+min(from,total-to)*.072)
  // Oslobođenja has a wide ledge on the deck; beyond the deck it narrows to the old .49.
  const wide=!!wing&&main&&big&&!silver
  const half=width/2,edge=half+(main?(silver?1.04:wide?LEDGE:.49):road?1.42:rail?.82:.19),top=rail?.15:road?.14:.165
  const group=new T.Group(),acc={},ink=new T.Color()
  group.name='Bridge '+kind+' '+pts[0].join(',')
  const shrink=s=>wide?1-(1-.49/LEDGE)*clamp((max(from-s,s-to)-1.4)/6):1
  function profile(s){
   let t=s<from?s/(from||1):s>to?(total-s)/(total-to||1):1
   t=clamp(t)
   // Blended parabolic vertical curves with a constant central grade.
   const roll=.19
   if(t===1)return rise
   const base=highway?grade(...(s<from?path[0]:path.at(-1))):0
   return base+(rise-base)*(t<roll?t*t/(2*roll):t>1-roll?1-roll-(1-t)**2/(2*roll):t-roll*.5)/(1-roll)
  }
  function point(x,z,s){
   // The deck of the footbridge keeps its height over the lowered meadow.
   const h=main?deck(x,z):profile(s)-stationMeadow(x,z)
   return {x,z,s,h,y:ground(x,z)+top+h}
  }
  const nodes=[point(...path[0],0)]
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],l=len(a,b)
   if(l<.01)continue
   const n=ceil(l/(big?2.7:isFootbridge(kind,pts)?.6:4.4))
   for(let m=1;m<=n;m++){
    const t=m/n
    nodes.push(point(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,stations[j-1]+l*t))
   }
  }
  if(nodes.length<2)continue
  for(let j=0;j<nodes.length;j++){
   const a=nodes[max(0,j-1)],b=nodes[min(nodes.length-1,j+1)],v=nodes[j]
   const r=hypot(b.x-a.x,b.z-a.z)
   v.nx=(a.z-b.z)/r;v.nz=(b.x-a.x)/r
  }
  // Reuse the mitre of the adjacent source road at each end of M-18.
  if(road&&big)for(const v of [nodes[0],nodes.at(-1)]){
   for(const [k,w,path,,bridge] of D.roads){
    if(k!=='road'||bridge||w!==width)continue
    const i=path.findIndex(p=>len(p,[v.x,v.z])<.01)
    if(i<1||i>=path.length-1)continue
    const p=path[i-1],q=path[i],r=path[i+1]
    const u=len(p,q),t=len(q,r)
    const x=((q[0]-p[0])/u+(r[0]-q[0])/t)/2,z=((q[1]-p[1])/u+(r[1]-q[1])/t)/2
    const norm=max(.47,x*x+z*z)
    v.nx=-z/norm;v.nz=x/norm
    break
   }
  }
  function quad(key,c,a,b,d,e,scale=3,s0=null,s1=null,side=0){
   const bucket=acc[key]??={p:[],uv:[],color:[]}
   const w=hypot(...a.map((v,i)=>v-b[i]))/scale,h=hypot(...a.map((v,i)=>v-e[i]))/scale
   ink.setHex(c)
   bucket.p.push(...a,...b,...d,...a,...d,...e)
   const u=s0===null?(a[0]*.23+a[2]*.104)%1:s0/scale
   const v=s0===null?(a[0]*.31+a[2]*.246)%1:side/scale
   const U=s1===null?u+w:s1/scale
   bucket.uv.push(u,v,U,v,U,v+h,u,v,U,v+h,u,v+h)
   for(let i=0;i<6;i++)bucket.color.push(ink.r,ink.g,ink.b)
  }
  const concrete=0xb9b8b1,shadow=0x75756f,metal=rail?0x606762:0x8b989a
  const cable=isFootbridge(kind,pts)
  for(let j=1;j<nodes.length;j++){
   const a=nodes[j-1],b=nodes[j],dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz)
   const span=!linked&&a.s>=from-.001&&b.s<=to+.001
   const ka=shrink(a.s),kb=shrink(b.s),own=half+(edge-half)*(ka+kb)/2
   const piece={x:a.x,z:a.z,dx:dx/l,dz:dz/l,l,h:a.h,end:b.h,main,edge:own,span,rail,road,big,wide}
   for(let i=floor((min(a.x,b.x)-edge-1)/32);i<=floor((max(a.x,b.x)+edge+1)/32);i++)
    for(let k=floor((min(a.z,b.z)-edge-1)/32);k<=floor((max(a.z,b.z)+edge+1)/32);k++){
     const id=cell(i,k)
     if(!bins.has(id))bins.set(id,[])
     bins.get(id).push(piece)
    }
   if(cable)continue
   const at=(s,q,y)=>{const u=wide&&abs(q)>half?(q<0?-1:1)*(half+(abs(q)-half)*(ka+(kb-ka)*s)):q;return [a.x+dx*s+(a.nx+(b.nx-a.nx)*s)*u,a.y+(b.y-a.y)*s+y,a.z+dz*s+(a.nz+(b.nz-a.nz)*s)*u]}
   function ribbon(key,c,u,v,y1,y2=y1,lo=0,hi=1){
    quad(key,c,at(lo,u,y1),at(hi,u,y1),at(hi,v,y2),at(lo,v,y2),
     key==='road'||key==='path'?4:3,a.s+(b.s-a.s)*lo,a.s+(b.s-a.s)*hi,u)
   }
   function bar(key,c,u,w,y,h,lo=0,hi=1){
    const A=u-w/2,B=u+w/2
    ribbon(key,c,A,B,y+h,y+h,lo,hi)
    ribbon(key,c,B,A,y,y,lo,hi)
    for(const side of [A,B])ribbon(key,c,side,side,y,y+h,lo,hi)
    for(const t of [lo,hi])quad(key,c,at(t,A,y),at(t,B,y),at(t,B,y+h),at(t,A,y+h))
   }
   // Two bents under the long railway span, outside the M-18 road
   // and its shoulders. The pier shape and pile spacing are estimates.
   if(span&&rail&&abs(pts[0][0]-584.9)<.01){
    for(const station of [14.2,35.5]){
     const t=(station+from-a.s)/l
     if(t<0||t>=1)continue
     const support=(u,w,y,h,d,c,m='cast')=>bar(m,c,u,w,y,h,t-d/(2*l),t+d/(2*l))
     const [x,,z]=at(t,0,0)
     piers.push([x,z,dx/l,dz/l])
     if(baked)continue
     support(0,4.3,-6.83,.78,1.92,0x93908a)
     support(0,3.6,-6.06,.24,1.22,0xb1aba3)
     for(const k of [-1,1]){
      support(k*1.18,1.01,-6,4.67,1.06,0xd5d1c4)
      support(k*1.18,1.28,-1.99,.53,1.24,0xbebbb4)
      support(k*1.18,1.04,-1.06,.19,.88,0x454649,'steel')
      for(const s of [-1,1]){
       support(k*1.18+s*.46,.13,-5.92,4,1.116,0xb3afa4)
       support(k*1.18+s*.37,.042,-5.92,4,1.07,0x959282)
      }
     }
     support(0,4.74,-1.64,.58,1.51,0xd3d1c9)
     support(0,4.93,-1.27,.14,1.68,0xaaa89e)
    }
   }
   if(baked)continue
   const slab=span?(silver?.6:big?.7:.4):max(a.h,b.h)+.25
   ribbon('cast',shadow,edge,-edge,-slab)
   ribbon(road?'road':rail?'cast':'path',rail?0x796c59:0xfefefe,-half,half,0)
   for(const side of [-1,1]){
    const outer=side*edge,border=side*half
    ribbon('cast',concrete,outer,outer,-slab,.14)
    ribbon(rail||main?'cast':'path',0xdddcd9,border,outer,.14)
    ribbon('cast',0xa09f99,border,border,0,.14)
    ribbon('cast',0x868580,outer+side*.004,outer+side*.004,-.29,-.235)
    // The deck over Bosanska is a plain slab, its edges, walls and rails are in limex-underpass.js.
    if(big&&!silver){
     // Drip moulding, exposed flange, longitudinal service conduit and saddles.
     const rim=outer+side*.085
     bar('cast',0xe4e1d7,outer,.31,-.076,.228)
     bar('cast',0x929089,rim,.098,-.14,.074)
     if(span){
      bar('cast',0xb9b8b5,outer,.22,-.69,.19)
      bar('steel',rail?0x774c39:0x857e73,rim,.153,-.46,.144)
      bar('steel',0x98958c,rim,.17,-.348,.044)
      bar('steel',0x545b5e,rim,.23,-.485,.244,.02,.02+.082/l)
      bar('steel',0x86837b,outer,.14,-.238,.109,.02,.02+.082/l)
      if(rail)bar('steel',0x5d5e5a,side*(edge-.36),.25,-.935,.29)
     }else if(slab>.8){
      // Joint reveals, stain below cap and formwork seams on the abutments.
      const lip=outer+side*.017
      const start=clamp(.034/l)
      ribbon('cast',0x5a5b56,lip,lip,-slab,-.13,0,start)
      bar('cast',j%4?0xbdbcb6:0xc6c0b2,lip,.111,-slab,slab-.1,start,start+min(.15,.104/l))
      for(let level=1.15;level<slab;level+=1.08)
       ribbon('cast',0x84827e,lip,lip,-level,-level+.023)
      if(j%4===1&&slab>1.5){
       bar('steel',0x7a7873,rim,.145,-slab,slab-.044,.28,.34)
       for(let j=1.25;j<slab;j+=1.45)
        bar('steel',0x484844,rim,.18,-j,.07,.266,.354)
      }
     }
    }
    if(road)ribbon('steel',0xf1ecda,side*(half-.2),side*(half-.095),.014)
    if(span&&big&&!silver){
     bar('cast',0x90908b,side*half*.58,.34,-.98,.32)
     bar('cast',shadow,side*half*.58,.46,-1.03,.09)
    }
    if(silver){}else if(main&&big){
     // The local road at Oslobođenja has a short tubular rail in oxide
     // red.
     const lane=side*(edge-.092),mid=(a.s+b.s-from-to)/2
     // Drone.mp4 8:25: brown tubes over about 13 m, then an off-white guard rail, 45 m of it
     // towards the south-east and nothing at the exit of the petrol station.
     const reach=!wide?32:side>0?(mid<0?45:32):9
     if(abs(mid)<6.5){
      for(const y of [.55,1.008])bar('steel',0x6a4b3d,lane,.049,y,.049)
      bar('steel',0x5c4136,lane,.054,.136,.919,0,.057/l)
      if(abs(mid)>4.8)bar('steel',0x5c4136,lane,.054,.136,.919,1-.057/l,1)
     }else if(abs(mid)<reach){
      const u=side*(wide?edge-.32:half+.205)
      bar('steel',wide?0xcfcdc4:0x858784,u,.096,.454,.261)
      for(const h of [.473,.642])bar('steel',wide?0xdedcd3:0xb1ada2,u-side*.053,.092,h,.061)
      bar('steel',0x717673,u+side*.074,.098,.115,.51,0,.112/l)
      if(j%3===0)bar('steel',side<0?0xd78242:0xefe9dc,u-side*.113,.027,.54,.089,.013,.078)
     }
    }else if(span||max(a.h,b.h)>.32+(big&&road?max(grade(a.x,a.z),grade(b.x,b.z)):0)){
     const lane=side*(edge-.1)
     bar('steel',metal,lane,.067,1.15,.07)
     bar('steel',metal,lane,.07,.14,1.03,0,.08/l)
     for(const h of [.45,.8])bar('steel',metal,lane,.035,h,.04)
     if(road){
      bar('steel',0x929a99,side*(half+.21),.11,.44,.22)
      bar('steel',0xbfc4c3,side*(half+.21),.14,.54,.052)
      bar('steel',0x686e71,side*(half+.28),.09,.14,.33,0,.09/l)
      if(!(j%4))bar('steel',side<0?0xefbc77:0xf5f5e3,side*(half+.128),.042,.49,.13,.02,.09)
     }
    }
    if(rail){
     bar('steel',0x5c5247,side*.72,.103,.08,.085)
     ribbon('steel',0xc3bbb0,side*.72-.043,side*.72+.043,.168)
    }
   }
   if(road&&width>=6.5&&(main&&big||j%3===0))ribbon('steel',0xfff6da,-.072,.072,.015)
   if(rail)for(let q=0;q<l;q+=.65)bar('cast',0x9f9b90,0,2.62,.008,.072,q/l,min(1,(q+.21)/l))
   if(!span)continue
   for(const t of [0,1]){
    if(abs((t?b:a).s-(t?to:from))>.002)continue
    const part=min(.5,.35/l)
    if(!silver)bar('cast',0x94958f,0,edge*2,-rise-.48,rise+.09,t?1-part:0,t?1:part)
    if(big&&!silver)for(const side of [-1,1]){
     const lo=t?1-part:0,hi=t?1:part
     bar('cast',0xc9c8be,side*(edge-.08),.68,-rise-.36,rise-.16,lo,hi)
     bar('cast',0xd7d6cb,side*(edge-.08),.94,-1.28,.54,lo,hi)
     const u=side*(edge+.27)
     ribbon('steel',0xe9e7d6,u,u,-rise+.13,-rise+1.4,lo,hi)
     for(let k=0;k<4;k++){
      const y=-rise+.24+k*.29
      quad('steel',0x6e2622,at(lo,u+side*.01,y),at(hi,u+side*.01,y+.15),
        at(hi,u+side*.01,y+.284),at(lo,u+side*.01,y+.134))
     }
    }
    if(road)ribbon('steel',0x484b49,-half,half,.022,.022,t?1-.09/l:0,t?1:.09/l)
   }
  }
  covered.add(way)
  if(baked&&!cable)continue
  for(const [key,bucket] of Object.entries(acc)){
   const g=new T.BufferGeometry()
   for(const [name,arr,n] of [['position',bucket.p,3],['color',bucket.color,3],['uv',bucket.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n))
   g.computeVertexNormals();g.computeBoundingSphere()
   const mesh=new T.Mesh(g,materials[key]);mesh.receiveShadow=true;mesh.castShadow=true
   group.add(mesh)
  }
  if(cable){const f=footbridge(city,nodes,from,to,half,ground);group.add(f.root);closeUp.push([f.close,nodes[0].x,nodes[0].z])}
  scene.add(group)
  groups.push({group,x:nodes[0].x,z:nodes[0].z,r:total+535})
 }
 // Choose a travel layer from its previous lift, never from camera height.
 // Direction resolves NPC traffic traversing a projected intersection.
 function probe(x,z,current,yaw,wall=false){
  const list=near(x,z)
  if(!list)return 0
  if(wall&&current<3)for(const [px,pz,ax,az] of piers){
   const u=x-px,v=z-pz
   if(abs(u*ax+v*az)<1.04&&abs(v*ax-u*az)<2.25)return true
  }
  if(wall&&current<3.2&&wing?.blocked(x,z))return true
  let best=Infinity,lift=0
  for(const p of list){
   const dx=x-p.x,dz=z-p.z,s=dx*p.dx+dz*p.dz,d=dx*p.dz-dz*p.dx
   if(abs(d)>p.edge+.2||s<-.3||s>p.l+.3)continue
   const t=clamp(s/p.l),h=p.main?deck(x,z):p.h+t*(p.end-p.h)
   const gap=(s-t*p.l)**2+d*d
   if(gap>=best)continue
   if(yaw!==undefined&&(p.rail||abs(sin(yaw)*p.dx-cos(yaw)*p.dz)<.73))continue
   if(current!==undefined&&h-current>1.15) {
    if(wall&&!p.span)return true
    continue
   }
   if(wall){
    if(p.main&&p.big&&abs(d)>(p.wide?p.edge-.3:4.05)&&abs(d)<p.edge+.18&&p.span)return true
    if(h>(p.big&&p.road?grade(x,z):0)+.29&&abs(d)>p.edge-.33)return true
    continue
   }
   best=gap;lift=h
  }
  return lift
 }
 // Mask original road triangles along the M-18 approaches, including lines
 // and paving. Keep crossing roads and footpaths at their original levels.
 // Retain the original position arrays for roadHeight and the grass mask.
 const ids=new Set([mats.road,mats.rail,mats.stripe,mats.metal,mats.path])
 yield
 for(const [mesh] of chunks){
  const g=mesh.geometry
  if(!ids.has(mesh.material)||g.index)continue
  const pos=g.attributes.position.array
  let keep
  for(let n=0;n<pos.length;n+=9){
   const x=(pos[n]+pos[n+3]+pos[n+6])/3,z=(pos[n+2]+pos[n+5]+pos[n+8])/3
   const list=near(x,z)
   let remove=false
   if(list&&list.some(e=>e.span)){
    const h=pos[n+1]-(mesh.material===mats.rail||mesh.material===mats.metal?ground:land)(pos[n],pos[n+2])
    if(h>.253&&h<.365){
     for(const e of list){
      const u=x-e.x,v=z-e.z,s=u*e.dx+v*e.dz
      if(e.span&&abs(u*e.dz-v*e.dx)<e.edge+.25&&s>=-.1&&s<=e.l+.1){remove=true;break}
     }
    }
   }
   if(!remove&&list&&(mesh.material===mats.road||mesh.material===mats.stripe||mesh.material===mats.path)){
    const h=pos[n+1]-land(pos[n],pos[n+2])
    if(h>.118&&h<.155)for(const e of list){
     if(!e.main||e.span)continue
     const u=x-e.x,v=z-e.z,s=u*e.dx+v*e.dz
     if(s<-.04||s>e.l+.04||abs(u*e.dz-v*e.dx)>e.edge+.1)continue
     // Only mask strips with at least one edge along the deck axis.
     for(let i=0;i<3;i++){
      const j=n+i*3,k=n+((i+1)%3)*3,dx=pos[k]-pos[j],dz=pos[k+2]-pos[j+2]
      if(abs(dx*e.dx+dz*e.dz)>.996*hypot(dx,dz)){remove=true;break}
     }
     if(remove)break
    }
   }
   const j=n/3
   if(remove)keep??=Array.from({length:j},(_,k)=>k)
   else if(keep)keep.push(j,j+1,j+2)
  }
  if(keep)g.setIndex(keep)
 }
 // The lower street at Oslobođenja: walls and paving, after the old triangles are out.
 yield
 if(wing&&tex){const u=underpass(city,wing);scene.add(u.root);groups.push({group:u.root,x:326.7,z:-350.9,r:620});closeUp.push([u.close,326.7,-350.9])}
 // The northern slab is intentionally plain. Attach its lower road
 // and parapets only after grading and masking the old upper road.
 yield
 const north=major.has(D.roads[65])?limexUnderpass(city,land):null
 if(north){
  scene.add(north.root)
  groups.push({group:north.root,x:CROSS[0],z:CROSS[1],r:620})
  closeUp.push([north.close,...CROSS])
 }
 function tick(x,z,alt=0){
  north?.signs?.tick(x,z,alt)
  for(const b of groups)b.group.visible=(x-b.x)**2+(z-b.z)**2<(b.r+alt*2)**2
  for(const [g,X,Z] of closeUp)g.visible=(x-X)**2+(z-Z)**2+alt*alt<140**2
 }
 function road(x,z,current,flatDeck){
  const list=near(x,z)
  const base=grade(x,z)
  if(!list)return base>0?ground(x,z)+base+.147:flatDeck(x,z)
  const lift=probe(x,z,current)
  if(lift>0)return ground(x,z)+lift+.152
  // Blender roadHeight uses the highest source triangle. Suppress the old
  // 16 cm bridge offset while crossing under the new deck.
  for(const p of list){
   if(!p.span||!p.road)continue
   const dx=x-p.x,dz=z-p.z,s=dx*p.dx+dz*p.dz
   if(s>=-.03&&s<=p.l+.03&&abs(dx*p.dz-dz*p.dx)<p.edge)return ground(x,z)+.147
  }
  return base>0?ground(x,z)+base+.147:flatDeck(x,z)
 }
 const level=(x,z,current,yaw)=>probe(x,z,current,yaw)||grade(x,z)
 tick(0,0)
 return {grade,land,height:(x,z,current)=>level(x,z,current),
  surface:(x,z,current)=>ground(x,z)+level(x,z,current),
  blocked:(x,z,current)=>!!probe(x,z,current,undefined,true)||!!north&&solidNorth(x,z,current),
  auto:(x,z,yaw)=>level(x,z,undefined,yaw),tick,road,routes,count:covered.size-Number(!!joining)}
}

// Grade the M-18 foundation along the mapped chain. Embankments fall
// away from the roadway before reaching the lower streets and factories.
function* gradeM18({T,D,scene,ground,tex,mats,chunks},city,baked){
 const {abs,hypot,max,min,floor,ceil}=Math
 const chain=m18Ways(D),bins=new Map(),key=(x,z)=>x*8192+z
 if(!chain.length)return {grade:()=>0,deck:()=>0,land:ground,chain,wing:null}
 const path=chain.flatMap((way,i)=>way[2].slice(i?1:0))
 const smooth=t=>t*t*(3-2*t)
 const lengths=[0]
 for(let j=1;j<path.length;j++)lengths.push(lengths.at(-1)+hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
 const lines=[]
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[X,Z]=path[j],s=lengths[j-1],len=lengths[j]-lengths[j-1]
  if(len<.01)continue
  const e={x,z,X,Z,s,len,dx:(X-x)/len,dz:(Z-z)/len}
  lines.push(e)
  for(let i=floor((min(x,X)-26)/32);i<=floor((max(x,X)+26)/32);i++)
   for(let k=floor((min(z,Z)-26)/32);k<=floor((max(z,Z)+26)/32);k++){
    const id=key(i,k)
    if(!bins.has(id))bins.set(id,[])
    bins.get(id).push(e)
   }
 }
 const room=footings(D,path),wing=wings(D,ground,highwayLevel)
 function sample(x,z,upper){
  const list=bins.get(key(floor(x/32),floor(z/32)))
  if(!list)return 0
  let best=26*26,s=0,line=null
  for(let j=0;j<list.length;j++){
   const e=list[j],a=x-e.x,b=z-e.z
   const t=max(0,min(e.len,a*e.dx+b*e.dz))
   const d=(a-e.dx*t)**2+(b-e.dz*t)**2
   if(d<best){best=d;s=e.s+t;line=e}
  }
  if(best>=26*26)return 0
  const h=highwayLevel(s)-ground(x,z)
  if(upper)return h
  // The base of the retaining wall retreats on either side of each
  // underpass. Local streets cross the full embankment at their own level.
  const dist=Math.sqrt(best),outer=max(0,dist-4.35)
  // At Oslobođenja a wing wall holds the bank instead (underpass.js).
  const held=wing&&outer>0&&h>0?wing.find(x,z,s,(line.x-x)*line.dz+(z-line.z)*line.dx>0?1:-1):null
  const flare=outer*.61
  // Bosanska turns below the deck, so its bank follows the street: the abutment holds the first
  // two metres, boulders and grass come round its corner.
  let cut=max(3431.26-s,s-3451.82)-flare
  const north=s>4060&&s<4200
  if(north){const e=bosanska(x,z)[1],c=(e>0?e-OPENING.east:OPENING.west-e)-.3;cut=4.9*(c-outer*.16)/(2.2+outer*.14)}
  if(held){if(wing.local(held,x,z)[1]<=0)return 0}
  else if(cut<=0||h<=0)return 0
  const width=min(20,10+2.4*h)
  const t=max(0,outer/width)
  let bank=t>=1?0:(1-smooth(t))*(held?1:smooth(min(1,cut/4.9)))
  const level=held?q=>wing.bank(held,x,z,q):q=>q
  // The slope ends in front of a house instead of climbing its wall. The deck, the
  // HIFA bench and the access road below keep their own height.
  if(bank>0&&outer>0)bank*=room(x,z,outer)
  // The yellow HIFA site sits on the same bench as the M-18. Its back
  // edge falls away towards the service lane below the shop.
  if(s>3360&&s<3430&&x<360){
   const u=-.511*(x-337)-.86*(z+305),v=.86*(x-337)-.511*(z+305)
   const across=smooth(min(1,max(0,(v+10.54)/11.6)))
   const ends=smooth(min(1,max(0,min((u+29)/18,(32-u)/11))))
   if(v<15.2)return level(h*max(bank,across*ends))
  }
  // Filling stations beside the road (station-yards.js): their plot takes up the height evenly.
  for(const share of D.benches||[]){const k=share(x,z,dist);if(k>0)return level(h*max(bank,k))}
  // The slip road to Limex climbs on its own bed (highway.js), the bank stays off it.
  if(north){const bed=slipBed(x,z);if(bed)bank*=1-bed.w*smooth(min(1,max(0,(besideM18(x,z)[1]-5.5)/4)))}
  return level(h*bank)
 }
 const grade=(x,z)=>sample(x,z,false),deck=(x,z)=>sample(x,z,true)
 const land=(x,z)=>ground(x,z)+grade(x,z)
 // Retain existing surfaces and their UVs. Side roads and footpaths share
 // this deformation at intersections. Intersections below the spans stay low.
 const change=new Set([mats.road,mats.stripe,mats.path,mats.square,mats.plaza].filter(Boolean))
 for(const [m,bound] of chunks){
  if(!change.has(m.material))continue
  yield
  const g=m.geometry,attr=g.attributes.position,p=attr.array
  let changed=false
  for(let i=0;i<p.length;i+=3){
   const y=grade(p[i],p[i+2])
   if(!y)continue
   p[i+1]+=y;changed=true
  }
  if(changed){
   attr.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
   if(bound&&bound!==g.boundingSphere)bound.copy(g.boundingSphere)
  }
 }
 // The cooked slope and facing are static. Keep the road grade and collision queries above.
 if(baked||city.facts?.whole?.includes("bridges")&&city.leaves?.("bridges","M-18 embankment"))return {grade,land,chain,deck,wing}
 // Cross sections run from the road edge to a buried toe. Subdivide at
 // bends and use a shared lateral frame for the seam between sections.
 const profile=[]
 for(let j=0;j<lines.length;j++){
  const e=lines[j],a=lines[j-1]||e,c=lines[j+1]||e
  // Short steps where the bank comes round the corner of the underpass.
  const count=ceil(e.len/(e.s+e.len>4080&&e.s<4150?.52:2.35))
  for(let k=0;k<=count;k++){
   if(k===0&&j>0)continue
   const s=e.len*k/count,u=k===0?a:e,v=k===count?c:e
   const div=1+u.dx*v.dx+u.dz*v.dz
   const x=e.x+e.dx*s,z=e.z+e.dz*s
   profile.push({s:e.s+s,x,z,nx:-(u.dz+v.dz)/div,nz:(u.dx+v.dx)/div})
  }
 }
 const earth=new T.MeshStandardMaterial({color:0xc9d3b0,map:tex.grass_ground||null,
  normalMap:tex.grass_ground_nor||null,normalScale:new T.Vector2(.67,.67),
  roughnessMap:tex.grass_ground_rough||null,roughness:.94,envMapIntensity:.34,
  vertexColors:true,side:T.DoubleSide})
 earth.userData.cityFinish='grass'
 const sectors=new Map(),offsets=[3.94,4.5,5.7,7,9,11,13,15.5,18,20.5,23,25.75]
 const fine=[3.94,4.35,4.7,5,5.3,5.6,5.95,6.3,6.65,7,7.4,7.8,8.2,8.6,9,9.5,10,10.5,11,11.6,12.2,12.8,13.5,14.2,14.9,15.6,16.3,17,17.75,18.5,19.3,20,21,22,23,24,25.75],spreadAt=s=>s>4080&&s<4150?fine:offsets
 const facing={p:[],uv:[]}
 // Where a house limits the slope, six of the points are moved in front of its wall.
 // The fixed offsets are two metres apart there and would cut the corner into the wall.
 // Behind it, the rest marks where the slope returns and where a second house ends it.
 const tight=(p,side)=>{
  const f=[]
  let near=false
  for(let a=4.6;a<26&&!near;a+=2.6)near=room.near(p.x+p.nx*a*side,p.z+p.nz*a*side)
  if(!near)return null
  for(let a=4.6;a<25.5;a+=.2)f.push([a,room(p.x+p.nx*a*side,p.z+p.nz*a*side,a-4.35)])
  const low=min(...f.map(q=>q[1]))
  if(low>.7)return null
  // past a corner the factor stays low all along the side wall: take its near end
  const at=f.findIndex(q=>q[1]<=low+.05),foot=max(4.9,f[at][0]),end=max(25.75,foot+1)
  const back=f.findIndex((q,i)=>i>at&&q[1]>low+.1)
  let tail=[1,2,3,4].map(i=>foot+(end-foot)*i/4)
  if(back>0){
   const out=f[back][0]-.2
   let peak=back,next=0
   for(let i=back;i<f.length&&!next;i++)if(f[i][1]>f[peak][1])peak=i;else if(f[i][1]<.04)next=i
   tail=next?[out,f[peak][0],f[next][0],end]:[out,(out*2+end)/3,(out+end*2)/3,end]
  }
  return [3.94,4.45,...[1,2,3,4,5,6].map(i=>4.45+(foot-4.45)*i/6),...tail]
 }
 for(const side of [-1,1]){
  let prev=null
  const walls=[],stations=[]
  for(const p of profile){walls.push(tight(p,side));yield}
  for(const [i,p] of profile.entries()){
   yield
   const q=profile[i+1];stations.push([p,walls[i]])
   if(!q||!walls[i]&&!walls[i+1])continue
   for(let k=1;k<4;k++){
    const t=k/4,m={};for(const n of ['s','x','z','nx','nz'])m[n]=p[n]+(q[n]-p[n])*t
    stations.push([m,tight(m,side)])
   }
  }
  const cut=(p,wall,spread)=>{
   const section=[]
   section.wall=!!wall
   for(const a of spread){
    let x=p.x+p.nx*a*side,z=p.z+p.nz*a*side,front=!!wing?.inner(a,p.s)
    const held=a>4.35&&wing?.find(x,z,p.s,side)
    if(held)[x,z,front]=wing.fit(held,x,z)
    const y=front?0:grade(x,z)
    const soil=a<5?.69:a<6?.78:.86+.09*Math.sin(p.s*.11+a*.53),worn=wing?max(0,1-wing.near(x,z)/1.3):0
    section.push({x,z,y,h:ground(x,z)+y-.038+.058*min(1,y/.11),
      u:x/4,v:-z/4,front,c:a<5?[soil,soil*.91,soil*.85]:[soil,soil*(1-.17*worn),soil*(.79-.13*worn)]})
   }
   return section
  }
  // Both ends of a strip are cut at the same distances from the road. Where the slope in front of
  // a house meets the open one, a strip from 4.9 m to 13 m lay as a ridge across the lane.
  let last=null
  for(const [p,wall] of stations){
   yield
   let section=cut(p,wall,wall||spreadAt(p.s))
   if(prev&&last){
    if(!prev.wall&&!wall&&prev.length!==section.length)prev=cut(last[0],null,spreadAt(p.s))
    if(prev.wall&&!wall)section=cut(p,wall,last[1])
    else if(!prev.wall&&wall)prev=cut(last[0],null,wall)
   }
   if(prev){
    const id=floor(p.s/210)
    let g=sectors.get(id)
    if(!g)sectors.set(id,g={p:[],uv:[],c:[],idx:[]})
    let start=-1
    // A vertex shared across stations also shares its normal. This
    // removes alternating bands of light on the continuous bank.
    const joined=prev.sector===g
    for(let i=1;i<section.length;i++){
     if(max(section[i].y,section[i-1].y,prev[i].y,prev[i-1].y)<.003)continue
     // in front of a wing wall lies the street, not a slope
     if(section[i].front||section[i-1].front||prev[i].front||prev[i-1].front)continue
     if(start<0){
      start=g.p.length/3
      for(let k=0;k<section.length;k++)for(const q of [prev[k],section[k]]){
       if(joined&&q===prev[k])continue
       q.index=g.p.length/3
       g.p.push(q.x,q.h,q.z);g.uv.push(q.u,q.v);g.c.push(...q.c)
      }
      section.sector=g
     }
     const a=prev[i-1].index,b=section[i-1].index,c=prev[i].index,d=section[i].index
     // Too steep for grass: a concrete facing holds the bank in front of the wall.
     // The slopes beside the bridges are as steep without a house and stay as they were.
     const drop=max(section[i-1].y-section[i].y,prev[i-1].y-prev[i].y),run=min(hypot(section[i].x-section[i-1].x,section[i].z-section[i-1].z),hypot(prev[i].x-prev[i-1].x,prev[i].z-prev[i-1].z))
     if((wall||prev.wall)&&drop>.12&&drop>run*.95){
      const q=[prev[i-1],section[i-1],prev[i],section[i]].map(v=>[v.x,v.h+.035,v.z])
      for(const k of side<0?[0,1,2,2,1,3]:[0,2,1,2,3,1]){facing.p.push(...q[k]);facing.uv.push((k%2?p.s:p.s-2.35)/3,(k>1?1:0)*hypot(run,drop)/3+i*.3)}
     }
     if(side<0)g.idx.push(a,b,c,c,b,d)
     else g.idx.push(a,c,b,c,d,b)
    }
   }
   // The next strip starts at the station's own distances again.
   prev=prev?.wall&&!wall?cut(p,wall,spreadAt(p.s)):section
   last=[p,wall||spreadAt(p.s)]
  }
 }
 let count=0
 for(const b of sectors.values()){
  if(!b.idx.length)continue
  yield
  const g=new T.BufferGeometry()
  for(const [name,arr,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n))
  g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,earth)
  m.name='M-18 embankment '+(++count);m.receiveShadow=true;scene.add(m)
 }
 if(facing.p.length){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(facing.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(facing.uv,2));g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb9b8b1,roughness:.9,map:tex.white_plaster_02||null,normalMap:tex.white_plaster_02_nor||null,side:T.DoubleSide,envMapIntensity:.36}))
  m.material.userData.cityFinish='masonry'
  m.name='M-18 facing';m.receiveShadow=true;scene.add(m)
 }
 return {grade,land,chain,deck,wing}
}

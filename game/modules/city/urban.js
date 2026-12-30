// Overhead network from the local extract. All street furniture is illustrative.
import {inTurns} from './engine/in-turns.js'
import {streetFurniture} from './furniture.js'
import {roadKitSteps} from './roadkit.js'
import {kerbOf} from './road-surface.js'
import {settler} from './footway.js'
export function urban(city,network,walks,blocked,housingData){return inTurns(city,urbanSteps(city,network,walks,blocked,housingData))}
export function* urbanSteps({T,scene,D,ground,kit:assets,chunks,mats,tileFacades,leaves},network,walks,blocked,housingData={}){
 const {sin,cos,min,max,floor,abs,hypot,atan2,PI}=Math
 const settle=settler(kerbOf(D.roads),walks)
 const steel=0x737a79,bright=0xa0a49f,rust=0x69594b,ink=0x394243,paint=0x52645e,blue=0x345868
 const box=new T.BoxGeometry(),pipe=new T.CylinderGeometry(.5,.5,1,16)
 const iron=new T.MeshStandardMaterial({roughness:.59,metalness:.39,envMapIntensity:.57,vertexColors:true})
 const finish=new T.MeshStandardMaterial({roughness:.76,envMapIntensity:.37,vertexColors:true})
 iron.userData.cityFinish='metal'
 finish.userData.cityFinish='masonry'
 const temp=new T.Object3D(),v=new T.Vector3(),u=new T.Vector3(),tint=new T.Color()
 const yAxis=new T.Vector3(0,1,0),normal=new T.Matrix3()
 // One shared model per style. Cache colours in the vertices, including
 // fittings, so bolt plates, bin lids and timber slats do not add draws.
 function model(build){
  const p=[],n=[],col=[],idx=[]
  function append(shape,tone){
   const base=p.length/3
   temp.updateMatrix();normal.getNormalMatrix(temp.matrix);tint.setHex(tone)
   for(let i=0;i<shape.attributes.position.count;i++){
    v.fromBufferAttribute(shape.attributes.position,i).applyMatrix4(temp.matrix);p.push(v.x,v.y,v.z)
    v.fromBufferAttribute(shape.attributes.normal,i).applyNormalMatrix(normal);n.push(v.x,v.y,v.z)
    col.push(tint.r,tint.g,tint.b)
   }
   for(const i of shape.index.array)idx.push(base+i)
  }
  const beam=(a,b,w,tone=steel,d=w)=>{
   u.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   temp.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
   temp.scale.set(w,u.length()+.008,d);temp.quaternion.setFromUnitVectors(yAxis,u.normalize())
   append(box,tone)
  }
  const bar=(x,y,z,w,h,d,tone,rot=0,shape=box)=>{
   temp.position.set(x,y+h*.5,z);temp.rotation.set(rot,0,0)
   temp.scale.set(w,h,d);append(shape,tone)
  }
  build(bar,beam)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(idx);g.computeBoundingSphere()
  return g
 }
 const arms=[[17.29,4.51],[21.73,5.66],[26.23,4.37]]
 function lattice(close){
  return model((bar,beam)=>{
   const stages=close?[[0,2.448],[3.6,2.046],[7.2,1.649],[10.8,1.339],[14.2,1.042],[17.29,.803],[19.5,.696],[21.73,.598],[24,.551],[26.23,.532],[29.2,.153]]:
    [[0,2.448],[7.2,1.649],[14.2,1.042],[17.29,.803],[21.73,.598],[26.23,.532],[29.2,.153]]
   // Tapered four-leg truss, diagonals on two orthogonal faces per corner.
   for(const i of [-1,1])for(const j of [-1,1]){
    if(close){
     bar(i*2.448,-.783,j*2.448,.875,1.203,.875,0x929083)
     bar(i*2.448,.417,j*2.448,.615,.078,.615,rust)
     for(const a of [-1,1])for(const b of [-1,1])bar(i*2.448+a*.237,.491,j*2.448+b*.237,.059,.095,.059,steel)
    }
    for(let k=1;k<stages.length;k++){
     const [y0,r0]=stages[k-1],[y1,r1]=stages[k]
     const a=[i*r0,y0,j*r0],b=[i*r1,y1,j*r1]
     beam(a,b,close?.141:.173,steel)
     beam(a,[-i*r1,y1,j*r1],close?.072:.102,0x6c7474)
     beam(a,[i*r1,y1,-j*r1],close?.073:.102,0x848986)
     if(i===1)beam(b,[-r1,y1,j*r1],.088,bright)
     if(j===1)beam(b,[i*r1,y1,-r1],.088,bright)
     if(close&&k<5){
      const mid=[i*(r0+r1)*.5,(y0+y1)/2,j*(r0+r1)/2]
      beam(mid,[0,(y0+y1)*.5,j*(r0+r1)*.5],.056)
      bar(b[0],y1-.122,b[2],.212,.245,.212,0x687076)
     }
    }
   }
   for(const [height] of arms){
    for(const side of [-1,1])beam([-1.11,height,.58*side],[1.11,height,.58*side],.125)
    beam([0,height,-.82],[0,height,.82],.119)
   }
   for(const [height,width] of arms)for(const i of [-1,1]){
    const tip=[width*i,height,0]
    for(const j of [-1,1]){
     const corner=[i*.54,height,j*.58]
     beam(corner,tip,.11);beam([i*.51,height+1.45,j*.55],tip,.099)
     if(close){
      for(let k=1;k<4;k++){
       const a=k/4,w=.54+(width-.54)*a
       const b=(k+1)/4,r=.54+(width-.54)*b
       beam([w*i,height+1.42*(1-a),j*.553*(1-a)],[w*i,height,j*.58*(1-a)],.064)
       beam([w*i,height+1.42*(1-a),j*.553*(1-a)],[r*i,height,j*.58*(1-b)],.064)
      }
     }
    }
    beam(tip,[i*width,height-1.32,0],.085,ink)
    if(close){
     for(let j=0;j<9;j++)bar(i*width,height-1.183+j*.114,0,.231,.065,.231,j%2?0x496e61:0x548676,0,pipe)
     bar(i*width,height-1.374,0,.146,.184,.26,steel)
    }
   }
   if(close){
    for(const x of [-.024,.403]){
     beam([x,3.103,2.362],[x,16.11,.989],.048)
     for(const [y,z] of stages.slice(1,5))beam([x,y,z],[x,y,2.362-.10555*(y-3.103)],.067)
    }
    for(let i=0;i<43;i++)bar(.19,3.2+.303*i,2.352-i*.032,.455,.037,.044,bright)
    for(const x of [-.237,.237])beam([x,3.056,2.207],[x,3.6,2.046],.04)
    bar(0,2.76,2.201,.612,.667,.041,ink)
    bar(0,2.81,2.233,.528,.557,.033,0xf1c047)
    beam([-.108,2.855,2.271],[.114,3.266,2.271],.055,ink)
   }
  })
 }
 const templates=[lattice(false),lattice(true)]
 const poles=[],wires=[],nodes=new Map(),key=(x,z)=>x+','+z
 for(const [x,z,yaw,scale] of network.towers||[]){
  const pole=new T.Mesh(templates[0],iron)
  pole.name='Dalekovod';pole.rotation.y=-yaw;pole.position.set(x,ground(x,z),z);pole.scale.setScalar(scale)
  pole.receiveShadow=true;scene.add(pole)
  poles.push(pole);nodes.set(key(x,z),{yaw,scale})
 }
 const wireMat=new T.LineBasicMaterial({color:0x293237,transparent:true,opacity:.54,depthWrite:false})
 // Use the angle of the actual pylon at shared endpoints. Mirrored input
 // spans get the side index reversed so that conductors never cross.
 for(const [x,z,X,Z,scale] of network.wires||[]){
  const len=hypot(X-x,Z-z),a=atan2(X-x,z-Z),p=[]
  if(len<1)continue
  const at=(x,z,h,r)=>{
   const node=nodes.get(key(x,z))||{scale,yaw:a},factor=node.scale
   const offset=r*(cos(a-node.yaw)<0?-1:1)*factor
   return [x+offset*cos(node.yaw),ground(x,z)+h*factor,z+offset*sin(node.yaw)]
  }
  const steps=max(8,Math.ceil(len/18)),sag=min(8.24,len*.0195)
  for(const [y,w] of [...arms,[30.52,0]])for(const side of (w?[1,-1]:[0])){
   const from=at(x,z,y-1.32,w*side),to=at(X,Z,y-1.32,w*side)
   let prev=from
   for(let j=1;j<=steps;j++){
    const t=j/steps,mid=[from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1])-4*t*(1-t)*sag*(w?1:.76),from[2]+t*(to[2]-from[2])]
    p.push(...prev,...mid);prev=mid
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeBoundingSphere()
  const m=new T.LineSegments(g,wireMat)
  m.name='Vodiči';scene.add(m);wires.push(m)
 }

 // Deterministic street furniture. No stack of per-object scene graphs.
 const bench=model((b,beam)=>{
  const slats=[0x965d39,0x8a5634,0x9d6b43,0x956641]
  for(let i=0;i<5;i++)b(0,.432,-.194+i*.102,1.86,.064,.09,slats[i%4])
  for(let i=0;i<3;i++)b(0,.605+i*.114,-.204-i*.023,1.86,.095,.051,slats[(i+1)%4],-.17)
  for(const k of [-1,1]){
   const x=k*.676
   b(x,.012,0,.126,.059,.525,ink)
   b(x,.372,0,.085,.057,.526,ink)
   for(const j of [-1,1]){
    beam([x,.039,j*.206],[x,.39,j*.133],.079,paint)
    b(x,.482,j*.186,.029,.016,.029,steel)
   }
   beam([x,.372,-.199],[x,.878,-.299],.063,ink)
   b(x,.487,.158,.049,.166,.051,ink)
   b(x,.64,-.024,.069,.043,.418,ink)
  }
 })
 const bin=model((b)=>{
  b(0,0,0,.299,.127,.298,ink,0,pipe)
  b(0,.117,0,.373,.674,.373,0x2f493e,0,pipe)
  for(let i=0;i<14;i++)b(.182*cos(i*.4488),.131,.182*sin(i*.4488),.024,.595,.024,paint)
  b(0,.751,0,.398,.072,.398,steel,0,pipe)
  b(0,.823,0,.337,.011,.337,0x222927,0,pipe)
  for(const k of [-1,1])b(k*.179,.795,0,.032,.209,.055,ink)
  b(0,.994,0,.447,.062,.447,paint,0,pipe)
 })
 const containers=[0x27615d,0x467080,0x5c635c].map(paint=>model((b,beam)=>{
  b(0,.174,0,1.135,.895,.825,paint)
  b(0,.217,0,1.156,.071,.852,ink)
  for(const j of [-1,1]){
   b(j*.609,.788,0,.068,.146,.221,steel)
   for(const k of [-1,1]){
    b(k*.454,.026,j*.334,.136,.114,.091,ink,PI/2,pipe)
    b(k*.454,.093,j*.334,.054,.127,.056,steel)
    b(k*.484,.763,j*.435,.107,.184,.024,0xe9e6d9)
    b(k*.484,.781,j*.451,.086,.104,.019,0xb64036)
    b(k*.321,.379,j*.412,.043,.595,.037,0x425555)
   }
   b(.025,1.113,j*.378,.711,.037,.049,steel)
  }
  b(0,.921,.427,1.216,.041,.089,ink)
  b(0,1.021,0,1.236,.093,.912,ink)
  b(0,1.114,0,1.176,.092,.787,paint)
  for(const x of [-.384,0,.384])b(x,1.191,0,.074,.057,.674,paint)
 }))
 const stand=model((b,beam)=>{
  for(const x of [-.46,0,.46]){
   for(const j of [-1,1])b(x,0,.243*j,.061,.674,.061,steel,0,pipe)
   b(x,.643,0,.067,.507,.067,steel,PI/2,pipe)
  }
  for(const j of [-1,1])b(0,.022,.243*j,1.205,.038,.087,ink)
 })
 const kit=streetFurniture(T)
 const types=[
  {name:'Klupa',geo:bench,half:.96,r:.39,h:1.11},
  {name:'Korpa',geo:bin,half:.245,r:.245,h:1.01},
  {name:'Kontejner',geo:null,half:.72,r:.603,h:1.39},
  {name:'Stalak za bicikle',geo:stand,half:.654,r:.324,h:1.15}
 ]
 // Index roads, footways, entrances, vegetation and already occupied
 // surfaces once. Width includes a conservative pedestrian clearance.
 const cells=new Map(),id=(x,z)=>floor(x/16)*4096+floor(z/16)
 function reserve(x,z,a,b,r){
  const dx=a-x,dz=b-z,rec=[x,z,dx,dz,1/max(.0001,dx*dx+dz*dz),r*r]
  const xmax=floor((max(x,a)+r)/16),zmax=floor((max(z,b)+r)/16)
  for(let i=floor((min(x,a)-r)/16);i<=xmax;i++)for(let j=floor((min(z,b)-r)/16);j<=zmax;j++){
   const n=i*4096+j
   if(!cells.has(n))cells.set(n,[])
   cells.get(n).push(rec)
  }
 }
 function obstructed(x,z){
  const cell=cells.get(id(x,z))
  if(!cell)return false
  for(let i=0;i<cell.length;i++){
   const [a,b,u,v,f,r]=cell[i],dx=x-a,dz=z-b,t=min(1,max(0,(dx*u+dz*v)*f))
   if((dx-u*t)**2+(dz-v*t)**2<=r)return true
  }
  return false
 }
 for(const [k,w,path] of D.roads){
  const r=w*.5+(k==='road'?.315:k==='rail'?2.3:.41)
  for(let i=1;i<path.length;i++)reserve(...path[i-1],...path[i],r)
  if(k==='road')for(const p of [path[0],path.at(-1)])reserve(...p,...p,w*.5+5.2)
 }
 yield
 for(const [x,z] of [...D.trees,...D.props,...D.circles])reserve(x,z,x,z,1.06)
 for(const [x,z] of network.signs||[])if(Number.isFinite(x)&&Number.isFinite(z))reserve(x,z,x,z,1.43)
 for(const [,x,z,angle,step,rx,rz,w] of housingData.links||[]){
  const a=x+cos(angle)*step,b=z+sin(angle)*step
  reserve(x,z,a,b,w*.5+1.147)
  reserve(a,b,rx,rz,w*.5+1.147)
 }
 for(const [,x,z,angle] of housingData.doors||[])reserve(x,z,x+cos(angle)*5,z+sin(angle)*5,1.53)
 for(const [x,z,,r] of housingData.gates||[])reserve(x,z,x,z,r+1.53)
 const placements=[],groups=new Map(),counters=[0,0,0,0],kitRows=[]
 let seed=38581
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const [kind,w,path,,bridge] of D.roads){
  if(kind!=='road'||w<4.7||bridge)continue
  yield
  let next=8+random()*18
  for(let j=1;j<path.length;j++){
   const [x,z]=path[j-1],[X,Z]=path[j],len=hypot(X-x,Z-z)
   if(len<.01)continue
   const dx=(X-x)/len,dz=(Z-z)/len
   for(;next<len;next+=16+random()*22){
    const px=x+next*dx,pz=z+next*dz
    if(abs(px)>3930||abs(pz)>2930)continue
    const roll=random(),kind=roll<.36?0:roll<.59?1:roll<.89?2:3
    const def=types[kind],side=random()<.5?-1:1
    const {half,r}=def
    // Place at the outside of a continuous sidewalk. Keep a corridor
    // between furniture and curb. Skip all grade changes and dropped curbs.
    for(const j of [side,-side]){
     const distance=w*.5+r+def.h
     const a=px-dz*j*distance,b=pz+dx*j*distance
     if(!walks.paved(a,b)||obstructed(a,b)||blocked(a,b))continue
     const h=walks.height(a,b)
     if(h<.244)continue
     let good=true,low=Infinity,high=-Infinity
     for(const t of [-half,0,half])for(const q of [-r-.548,-r,r]){
      const u=a+t*dx-q*dz*j,v=b+t*dz+q*dx*j
      const y=ground(u,v)+walks.height(u,v)
      if(walks.height(u,v)<.246||blocked(u,v)||obstructed(u,v)){good=false;break}
      low=min(low,y);high=max(high,y)
     }
     if(!good||high-low>.083)continue
     if(blocked(a-dz*j*1.18,b+dx*j*1.18)||blocked(a-dz*j*1.75,b+dx*j*1.75))continue
     // A bin leaves 0.8 m to walk on one side of it.
     if(kind===1&&settle.tight(a,b))continue
     const style=kind===2?floor(random()*containers.length):0,geo=def.geo||containers[style]
     const key=kind*3+style
     if(!groups.has(key))groups.set(key,{geo,name:def.name,matrices:[]})
     const angle=-atan2(dz,dx)+(j===1?PI:0)
     temp.position.set(a,low-.009,b);temp.rotation.set(0,angle,0)
     temp.scale.setScalar(1);temp.updateMatrix()
     groups.get(key).matrices.push(temp.matrix.clone())
     reserve(a,b,a,b,6.8)
     placements.push([kind,a,b,angle]);counters[kind]++
     kitRows.push([kind,a,low-.009,b,angle,style])
     break
    }
   }
   next-=len
  }
 }
 yield
 const clusters=[]
 // Authored kit assets replace the old procedural furniture where they exist.
 let kitDone=false
 try{
  const names=['prop_bench','prop_bin','prop_container_1100','prop_bike_rack']
  if(assets&&names.every(n=>assets.has(n))){
   const recycle=['prop_recycling_paper','prop_recycling_plastic','prop_recycling_glass'].filter(n=>assets.has(n))
   const sets={}
   for(const [kind,a,y,b,angle,style] of kitRows){
    let n=names[kind]
    if(kind===2&&recycle.length&&(style===1||style===2))n=recycle[Math.abs(Math.floor(a*7+b*13))%recycle.length]
    ;(sets[n]||(sets[n]=[])).push([a,y,b,angle,1])
   }
   for(const [n,rows] of Object.entries(sets))scene.add(assets.field(n,rows,{near:[28,80],far:300,shadowFar:70}).group)
   kitDone=true
  }
 }catch(e){console.error('[roads]',e)}
 let extra={lamps:[],solids:[],tick(){},counts:{}}
 // The streamed town already carries the repairs in its tiles. Only index the
 // asphalt in the classic town and when baking the tiles themselves.
 try{extra=yield* roadKitSteps({T,scene,D,ground,kit:assets,chunks,repaired:!!tileFacades&&!!leaves?.('roadkit','zakrpe asfalta su samo u tilovima'),mats,walks,blocked,obstructed,reserve,housingData})}catch(e){console.error('[roads]',e)}
 // posts and poles are solid: kind 4 in the footprint table of app.js
 for(const [x,z] of extra.solids)placements.push([4,x,z,0])
 for(const {geo,name,matrices} of kitDone?[]:groups.values()){
  const m=new T.InstancedMesh(geo,finish,matrices.length)
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.name=name;m.castShadow=true;m.receiveShadow=true
  const nearGeo=name==='Klupa'?kit.bench:name==='Kontejner'?kit.skip:name==='Korpa'?kit.bin:null
  let close=null
  if(nearGeo){
   close=new T.InstancedMesh(nearGeo,finish,matrices.length)
   close.frustumCulled=false;close.instanceMatrix.setUsage(T.DynamicDrawUsage)
   close.name=name+' · detalji';close.castShadow=true;close.receiveShadow=true;scene.add(close)
  }
  scene.add(m);clusters.push([m,matrices,close])
 }
 box.dispose();pipe.dispose()
 cells.clear() // nothing asks obstructed() after the construction
 let lastX=Infinity,lastZ=Infinity,lastAlt=Infinity
 function tick(x,z,alt=0){
  extra.tick(x,z)
  for(const m of poles){
   const d=(m.position.x-x)**2+(m.position.z-z)**2+(alt-14)**2
   m.visible=d<2100**2
   if(!m.visible)continue
   m.geometry=templates[Number(d<337**2)];m.castShadow=d<199**2
  }
  for(const m of wires){
   const b=m.geometry.boundingSphere
   m.visible=(b.center.x-x)**2+(b.center.z-z)**2+(alt-23)**2<(1170+b.radius)**2
  }
  if((lastX-x)**2+(lastZ-z)**2+(lastAlt-alt)**2<16)return
  lastX=x;lastZ=z;lastAlt=alt
  for(const [m,matrices,close] of clusters){
   let count=0,hi=0
   for(const matrix of matrices){
    const t=matrix.elements
    const r2=(t[12]-x)**2+(t[14]-z)**2+alt**2
    if(close&&r2<43**2)close.setMatrixAt(hi++,matrix)
    else if(r2<126**2)m.setMatrixAt(count++,matrix)
   }
   m.count=count;m.visible=count>0
   if(count)m.instanceMatrix.needsUpdate=true
   if(close){close.count=hi;close.visible=hi>0;if(hi)close.instanceMatrix.needsUpdate=true}
  }
 }
 tick(0,0,1.65)
 return {tick,placements,counters,kit,lamps:extra.lamps,roadKit:extra.counts}
}

// Moving cars of the town in the scene. How they drive is in traffic-sim.js, where they drive in
// traffic-graph.js. motorRoutes() keeps the plain map lines for placing the player's own car.
import {replayTurns} from './engine/street-bake.js'
import * as T from 'three'
import {laneGraph,laneGraphSteps,pockets} from './traffic-graph.js'
import {drivers,attachLights,attachCrossings,random} from './traffic-sim.js'
import {crossings,westCrossing} from './alije-roads.js'
import {point as onStreet} from './alije-data.js'
import {lampFor,junctions} from './traffic-lights.js'
import {contactShadow} from './car-kit.js'
import {carLook} from './fleet.js'
import {visits,withYards,HALF} from './traffic-visits.js'
const {sin,cos,abs,min,max,hypot,floor,ceil,PI}=Math
const clamp=T.MathUtils.clamp
const wrap=a=>Math.atan2(sin(a),cos(a))
const segmentKey=p=>Math.round(p[0]*20)*200000+Math.round(p[1]*20)
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])

// Keep the map indices before filtering. Normalise the order of each
// one-way once. Never attach a reversed continuation against its direction.
export function motorRoutes(roads,path,rules={}){
 const ways=[]
 for(const [index,[kind,w,pts,n]] of roads.entries()){
  const rule=rules[index],dir=rule?.dir||0
  if(kind!=='road'||pts.length<2||w<(dir?3.45:4.8))continue
  const p=[...pts]
  if(dir<0)p.reverse()
  const limit=rule?.limit>0?rule.limit/3.6:Infinity
  ways.push({w,p,n,index,limit,oneWay:!!dir,visited:false})
 }
 // R455a and I ulica meet at Bingo with different widths. The service
 // road joins the north arm just behind the stop bar, not a dead end.
 const north=ways.find(r=>r.index===85),drive=ways.find(r=>r.index===31)
 if(north&&drive&&!north.oneWay&&!drive.oneWay&&dist(drive.p[0],north.p.at(-2))<.12){
  const j=north.p.length-2,b=north.p[j],before=north.p[j-1],after=drive.p[1]
  const cut=(p,r)=>p.map((v,i)=>b[i]+(v-b[i])*Math.min(.88,r/dist(p,b)))
  const start=cut(before,8),end=cut(after,8)
  const arc=Array.from({length:10},(_,i)=>{
   const t=i/9
   return b.map((v,k)=>start[k]*(1-t)**2+2*v*(1-t)*t+end[k]*t*t)
  })
  let first=j-1,length=0
  while(first>0&&length<210)length+=dist(north.p[first],north.p[--first])
  drive.p=[...north.p.slice(first,j),...arc,...drive.p.slice(1)]
 }
 const ends=new Map()
 for(const q of ways)for(const i of [0,-1]){
  const key=segmentKey(q.p.at(i))
  if(!ends.has(key))ends.set(key,[])
  ends.get(key).push(q)
 }
 const out=[]
 for(const q of ways){
  if(q.visited)continue
  q.visited=true
  const pts=[...q.p],indices=[q.index]
  let limit=q.limit
  for(let end=0;end<2;end++){
   if(end)pts.reverse()
   for(;;){
    const a=pts.at(-2),b=pts.at(-1),list=ends.get(segmentKey(b))
    let best=q.oneWay?.04:.82,chosen
    for(const other of list){
     if(other.visited||other.oneWay!==q.oneWay||abs(other.w-q.w)>([85,878].includes(q.index)&&[85,878].includes(other.index)?1.3:.36))continue
     if(q.oneWay&&dist(other.p.at(end?-1:0),b)>.05)continue
     const c=other.p[0]===b||dist(other.p[0],b)<.05?other.p[1]:other.p.at(-2)
     const dot=((c[0]-b[0])*(b[0]-a[0])+(c[1]-b[1])*(b[1]-a[1]))/(dist(a,b)*dist(b,c))
     if(dot>best){best=dot;chosen=other}
    }
    if(!chosen)break
    if(dist(chosen.p[0],b)>.05)chosen.p.reverse()
    chosen.visited=true;pts.push(...chosen.p.slice(1))
    limit=min(limit,chosen.limit);indices.push(chosen.index)
   }
  }
  pts.reverse()
  const r=path(pts,q.w,q.n)
  r.oneWay=q.oneWay;r.speedLimit=limit;r.indices=indices
  r.bingo=indices.some(i=>i===64||i===85||i===878||i===31)
  r.loop=dist(pts[0],pts.at(-1))<.05
  if(r.total>(q.oneWay?12:44))out.push(r)
 }
 return out
}

export const SHARE={golf4:6,golf2:3,golf6:5,golf7:4,passat:5,octavia:4,astra:3,clio:3,merc:3,x1:2,q5:2,x6:1,tiguan:2,van:3,truck:1,bus:1}

// The lanes of the whole town, built in portions of a few milliseconds while the rest loads.
export async function streetPlan(roads,rules){
 try{
  const run=laneGraphSteps(withYards(roads),rules,{wide:pockets(junctions),replay:replayTurns})
  for(let t=performance.now();;){
   const step=run.next()
   if(step.done)return step.value
   if(performance.now()-t>9){await new Promise(go=>setTimeout(go));t=performance.now()}
  }
 }catch(e){console.error('[traffic] lanes',e)}
}
// Cars on the lane graph (traffic-graph.js) driven by traffic-sim.js. This part knows the scene:
// which models drive, what stands in their way, how they sit on the road and what is drawn.
//
// roads and rules, or a finished graph in `plan`. lights: the controllers of signals.js.
// barrier(x,z,yaw): metres to a closed barrier. Without lights stopDistance answers for both.
export function trafficFlow({inSight,roads,rules,plan,lights,barrier,scene,cars,farCars,align,stopDistance,night,span,blocked,shoulderBlocked,obstacles,street,
 liftGetter,traffic,nearVehicle,overlaps,flow=()=>1,lots=null,size=()=>({width:1.02,length:2.38})}){
 const view=[]
 const dimensions=cars.map(({geometry:g})=>{
  if(!g.boundingBox)g.computeBoundingBox()
  const size=g.boundingBox.getSize(new T.Vector3())
  const axles=g.userData.axles
  const base=axles?Math.max(...axles.map(p=>p.z))-Math.min(...axles.map(p=>p.z)):2.6
  return {bodyHeight:size.y,width:clamp(size.x*.455,.82,1.12),length:size.z*.5,radius:axles?.[0]?.y||.31,base}
 })
 // Cooked cars bring one instanced draw per model and level (fleet.js).
 const render=street?.moving||fleet(scene,cars,farCars)
 // Common cars first, buses and trucks rarely. Later roster entries are optional.
 // The fleet mix follows the owner's walk: Golf and Passat everywhere.
 const mixTable=cars.flatMap((o,i)=>Array(street?SHARE[o.name]||1:i<8?4:i<13?2:1).fill(i))
 const small=mixTable.filter(i=>dimensions[i].length<2.75),point=new T.Vector3()
 let graph=plan||null,sim=null,parking=null,clock=0,frame=0,made=0,last=null,eye=[0,0,0],hornAt=-1e9
 // What the ears need: cars around, the last horn and where it was.
 const sound={near:0,horn:null}
 const seen=(x,z)=>{point.set(x,eye[1],z);return !inSight||(x-eye[0])**2+(z-eye[2])**2<210**2&&inSight(point)}
 function start(){
  graph??=laneGraph(lights&&lots?withYards(roads):roads,rules,lights?{wide:pockets(junctions)}:{})
  if(lights)attachLights(graph,lights)
  // Where the people of crowd.js cross the main street.
  if(lights){
   const rows=crossings.map(c=>onStreet(min(1038,max(4,c.metres))))
   rows.push(westCrossing())
   attachCrossings(graph,rows.map(p=>({x:p.x,z:p.z,dx:-p.dz,dz:p.dx,half:5.2})))
  }
  sim=drivers(graph,{seed:20261224,seen,rail:lights?barrier||null:stopDistance,
   lights:lights?lampFor:()=>2,level:span?(x,z,yaw)=>span.auto(x,z,yaw)||0:null,
   open:l=>{
    const side=l.w<5.6?.94:0
    for(let i=0;i<=l.n;i++){
     const x=l.x[i],z=l.z[i]
     if(blocked(x,z))return false
     if(!side)continue
     const a=min(i,l.n-1),dx=l.x[a+1]-l.x[a],dz=l.z[a+1]-l.z[a],k=side/(hypot(dx,dz)||1)
     if(blocked(x-dz*k,z+dx*k)||blocked(x+dz*k,z-dx*k))return false
    }
    return true
   },
   pick:(rnd,l)=>(l.w>=6?mixTable:small)[floor(rnd()*(l.w>=6?mixTable:small).length)],dims:k=>dimensions[k]})
  // Cars that park (traffic-visits.js), small and middle ones only.
  const compact=mixTable.filter(i=>dimensions[i].length<=HALF.length&&dimensions[i].width<=HALF.width)
  if(lots&&lights&&compact.length){parking=visits(lots);parking.attach(sim,graph,{pick:rnd=>compact[floor(rnd()*compact.length)],random})}
 }
 function dress(c){
  const paint=c.type,n=made++
  c.paint=paint;c.actor=c;c.vx=c.vz=0;c.rolling=c.steer=0
  if(!street)return
  c.look=carLook(n*2.71+13,cars[paint].name)
  // Never two equal ones after each other.
  if(last&&last.model===c.look.model&&last.r===c.look.r&&last.b===c.look.b)c.look=carLook(n*5.3+71,c.look.model)
  last=c.look
 }
 function reset(){
  sim?.reset();clock=0;lag=0;known=false;lastPlayer=null
  traffic.length=0;view.length=0;render.begin();render.end()
 }
 let px=0,pz=0,known=false,lag=0,lastPlayer=null
 function tick(dt,x,z,yaw,driving,air){
  if(!sim)start()
  clock+=dt;frame++
  const vx=known&&dt?(x-px)/dt:0,vz=known&&dt?(z-pz)/dt:0,speed=hypot(vx,vz),fast=speed<90
  px=x;pz=z;known=true;eye[0]=x;eye[1]=span?.land?.(x,z)||0;eye[2]=z
  // Everyone outside the solver sees the same pose as the player. Restore the
  // fixed-step centre before any lane, crosswalk or queue decisions are made.
  for(let i=sim.cars.length-1;i>=0;i--){
   const c=sim.cars[i]
   if(c.disabled){sim.remove(c);continue}
   if(c.between){c.x=c.simX;c.z=c.simZ;c.yaw=c.simYaw;c.between=false}
  }
  const playerLevel=liftGetter(),spec=driving&&!air?size():null
  const player=air?null:{x,z,yaw,vx:fast?vx:0,vz:fast?vz:0,speed:fast?speed:0,width:driving?spec.width+.09:.35,length:driving?spec.length+.08:.35,driving,level:playerLevel}
  // Feed the turning and braking arc into the same predictor as city cars.
  // Do not infer forces from a camera cut, a long pause or an entry into a car.
  if(player&&driving&&lastPlayer?.driving&&dt>0&&dt<.15&&fast&&lastPlayer.speed>1){
   const dv=(lastPlayer.speed-player.speed)/dt,weight=1-Math.exp(-12*dt)
   player.r=clamp(wrap(yaw-lastPlayer.yaw)/dt,-2,2)
   player.slow=clamp((lastPlayer.slow||0)*(1-weight)+dv*weight,0,9)
  }
  const env={x,z,flow:flow(),player,obstacles,shoulderBlocked,solid:lots?.solid||blocked}
  // The simulation is steady up to steps of a twentieth of a second.
  // Physics stays frame-synchronous beside a driver. On foot use fixed 30 Hz
  // steps. People, sound and pick-up tests use the same interpolated positions.
  const fixed=!driving&&fast&&dt>0&&dt<.05,interval=1/30
  lag+=dt
  const n=fixed?Math.floor(lag/interval):max(1,ceil(lag/.05-1e-6)),step=fixed?interval:lag/n
  for(let i=0;i<n;i++){
   for(const c of sim.cars){c.prevX=fixed?c.x:undefined;c.prevZ=c.z;c.prevYaw=c.yaw}
   env.first=i===0;parking?.step(step,env);sim.step(step,env);lastPlayer=player
  }
  lag=fixed?lag-n*step:0
  view.length=0;traffic.length=0;sound.near=0
  render.begin()
  const darkness=night(),yards=parking?.yards
  for(let i=-1;i<(yards?.length||0);i++)for(const c of i<0?sim.cars:yards[i].cars){
   if(c.gone||c.disabled)continue
   if(c.look===undefined)dress(c)
   if(fixed&&i<0&&c.prevX!==undefined&&!c.off&&abs(c.prevX-c.x)+abs(c.prevZ-c.z)<3){
    c.simX=c.x;c.simZ=c.z;c.simYaw=c.yaw;c.between=true
    const f=1-lag/interval
    c.x+=(c.prevX-c.x)*f;c.z+=(c.prevZ-c.z)*f;c.yaw+=wrap(c.prevYaw-c.yaw)*f
   }
   // yaw is where the car goes, ang where its bonnet points.
   const {x:X,z:Z,level}=c,d2=(x-X)**2+(z-Z)**2,back=c.back||c.rollback>sim.clock-.1?-1:1,ang=c.back?wrap(c.yaw+PI):c.yaw
   const fx=c.px===undefined?0:X-c.px,fz=c.px===undefined?0:Z-c.pz,travel=hypot(fx,fz)
   // Someone in his way stops the car within the frame. The contact still gets its speed.
   const hitting=c.cause==='hold'&&c.lead===lastPlayer,speed=hitting?c.hit||0:c.v
   c.hit=hitting?(c.hit||0)*.6:c.v
   c.vx=sin(c.yaw)*speed;c.vz=-cos(c.yaw)*speed
   const size=dimensions[c.paint]
   if(travel>0&&travel<4){
    c.rolling=((c.rolling+back*travel/size.radius)%(2*PI)+2*PI)%(2*PI)
    const steer=clamp(Math.atan(size.base*wrap(ang-c.pyaw)/max(.02,travel))*back,-.6,.6)
    if(travel>.004)c.steer+=(steer-c.steer)*min(1,dt*9)
   }else if(travel>=4)c.steer=0
   c.px=X;c.pz=Z;c.pyaw=ang
   view.push(c)
   if(d2<50**2&&!c.off)sound.near++
   if(d2<22**2&&abs(level-playerLevel)<1.85)traffic.push(c)
   if(!c.off&&player?.driving&&d2<22**2&&player.speed>15&&clock-hornAt>2.8&&abs(level-player.level)<1.85){
    const dx=X-x,dz=Z-z,ux=player.vx/player.speed,uz=player.vz/player.speed
    if(dx*ux+dz*uz>0&&abs(dx*uz-dz*ux)<2.75&&player.speed-speed>7){
     hornAt=clock;sound.horn={x:X,z:Z,at:clock}
    }
   }
   // A driver who stands behind somebody who does not move for no reason uses the horn.
   if(!c.off&&c.still>5&&d2<70**2&&clock-hornAt>9&&(c.cause==='player'||c.cause==='car'&&c.lead?.cause==='player')){hornAt=clock;sound.horn={x:X,z:Z,at:clock}}
   const o=render.pose
   // Four wheels on the road surface every frame near the camera. Further
   // out the last slope carries the car for a few frames.
   const every=d2<50**2?1:d2<100**2?3:6
   if(!c.ride||travel>4||every===1||(frame+c.id)%every===0){
    align(o,X,Z,ang,level)
    c.ride??={};c.ride.y=o.position.y;c.ride.pitch=o.rotation.x;c.ride.roll=o.rotation.z
   }else{
    c.ride.y+=Math.tan(c.ride.pitch)*travel*back
    o.position.set(X,c.ride.y,Z);o.rotation.set(c.ride.pitch,-ang,c.ride.roll,'YXZ')
   }
   c.renderY=o.position.y
   if(inSight&&!inSight(o.position))continue
   const braking=!c.off&&(c.a<-.7||c.v<.32),blink=!c.off&&c.signal&&((clock*1.47+c.id*.371)%1)<.49?c.signal:0
   render.add(o,d2,street?c.look:c.paint,braking,c.off?-1:darkness,c.rolling,c.steer,blink)
  }
  render.end()
 }
 return {tick,reset,view,sound,get graph(){return graph},get sim(){return sim}}
}
// Reuse the Blender triangles and material groups. Only moving near cars
// need per-instance articulation. Parked, damaged and distant copies stay static.
export function rollingBody(car,capacity){
 const src=car.geometry,ranges=src.userData.axles
 if(!ranges?.length||!Array.isArray(car.material))return car
 const geo=new T.BufferGeometry()
 for(const [k,a] of Object.entries(src.attributes))geo.setAttribute(k,a)
 for(const g of src.groups)geo.addGroup(g.start,g.count,g.materialIndex)
 const hubs=new Int16Array(src.attributes.position.count*3)
 for(const {start,end,x,y,z} of ranges)for(let j=start;j<end;j++){
  hubs[3*j]=Math.round(x*1000);hubs[3*j+1]=Math.round(y*1000);hubs[3*j+2]=Math.round(z*1000)
 }
 geo.setAttribute('hubMM',new T.Int16BufferAttribute(hubs,3))
 geo.setAttribute('driveState',new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage))
 const material=car.material.map((source,i)=>{
  const wheel=ranges.some(r=>r.start<geo.groups[i].start+geo.groups[i].count&&r.end>geo.groups[i].start)
  if(!wheel&&i<4)return source
  const m=source.clone()
  m.customProgramCacheKey=()=> 'trafficDrive3'+i+(wheel?'w':'')
  m.onBeforeCompile=s=>{
   s.vertexShader='attribute vec4 driveState;\n'+s.vertexShader
   if(wheel){
    s.vertexShader='attribute vec3 hubMM;\n'+s.vertexShader
     .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec3 hub=hubMM*.001;
      mat3 wheelTurn=mat3(1.);
      if(hub.y>.01){
       float ca=cos(driveState.x),sa=sin(driveState.x);
       float turn=hub.z<0.?driveState.y:0.;
       float ct=cos(turn),st=sin(turn);
       wheelTurn=mat3(ct,0.,st, 0.,1.,0., -st,0.,ct)*mat3(1.,0.,0., 0.,ca,-sa, 0.,sa,ca);
       objectNormal=wheelTurn*objectNormal;
      }`)
     .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=hub+wheelTurn*(transformed-hub);')
   }
   if(i===4||i===5){
    s.vertexShader='varying float lensOutput;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlensOutput='+(i===4?'0.12+4.7*driveState.w':'0.18+1.4*driveState.w+12.*driveState.z')+';')
    s.fragmentShader='varying float lensOutput;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=lensOutput;')
   }
  }
  return m
 })
 return {geometry:geo,material}
}
function fleet(scene,cars,farCars){
 const pose=new T.Object3D(),dummy=new T.Object3D(),tint=new T.Color(),items=[]
 const glow=new T.MeshBasicMaterial({toneMapped:false})
 function instantiate(geo,mat,n,name){
  const mesh=new T.InstancedMesh(geo,mat,n)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0
  mesh.receiveShadow=true;mesh.name=name;scene.add(mesh);items.push(mesh)
  return mesh
 }
 const mid=cars.mid||cars
 const sets=[cars,mid,farCars]
 const lod=sets.map((set,k)=>set===sets[k-1]&&k?null:set.map(o=>{const body=k===0?rollingBody(o,36):o;const m=instantiate(body.geometry,body.material,36,['City traffic','Mid traffic','Distant traffic'][k]);m.castShadow=k===0&&Array.isArray(o.material);return m}))
 if(!lod[1])lod[1]=lod[0]
 if(!lod[2])lod[2]=lod[1]
 const info=cars.map((o,i)=>{
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  const b=o.geometry.boundingBox,l=o.userData.lamp||{}
  return {box:b,size:b.getSize(new T.Vector3()),head:l.head,tail:l.tail}
 })
 const lamps=instantiate(new T.BoxGeometry(.3,.07,.023),glow,1024,'Traffic lamps')
 const shadow=instantiate(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x000000,map:contactShadow(),transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),256,'Vehicle shadows')
 function begin(){for(const o of items)o.count=0}
 function add(o,d,i,brake,night,rolling,steer,indicator){
  const level=d>78*78?2:d>26*26?1:0
  const m=lod[level][i]
  if(m.count>=36)return
  o.updateMatrix()
  m.setMatrixAt(m.count++,o.matrix)
  function part(target,x,y,z,w,h,l,col){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,l);dummy.updateMatrix()
   if(target.count>=target.instanceMatrix.count)return
   const j=target.count++
   target.setMatrixAt(j,dummy.matrix.premultiply(o.matrix))
   if(col)target.setColorAt(j,tint.setHex(col))
  }
  const f=info[i]
  part(shadow,0,.039,0,f.size.x*1.18,1,f.size.z*1.12)
  if(level>1)return
  if(indicator){
   for(const front of [true,false]){
    const lens=front?f.head:f.tail
    const x=min(f.size.x*.425,Math.abs(lens?.x??.56)+.117)
    const z=(lens?.z??(front?f.box.min.z:f.box.max.z))+(front?-.027:.027)
    part(lamps,x*indicator,lens?.y??(front?.676:.773),z,.47,1.08,1.3,0xff980c)
   }
  }
  const drive=m.geometry.attributes.driveState
  if(drive){
   drive.setXYZW(m.count-1,rolling,steer,brake?1:0,night)
   if(m.geometry.groups[4].count&&m.geometry.groups[5].count)return
  }
  if(brake||night>.09)for(const side of [-1,1]){
   const t=f.tail||{x:.568,y:.783},h=f.head||{x:.573,y:.674}
   part(lamps,Math.abs(t.x)*side,t.y,(t.z??f.box.max.z)+.006,1,brake?1.4:.76,1,brake?0xff2b0e:0x912010)
   if(night>.09)part(lamps,Math.abs(h.x)*side,h.y,(h.z??f.box.min.z)-.006,1,1.4,1,0xfff0be)
  }
 }
 function end(){
  for(const m of items){
   m.visible=!!m.count
   if(!m.count)continue
   for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.driveState])if(a){
    a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
 return {pose,begin,add,end}
}

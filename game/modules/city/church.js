import parishPlan from './engine/parish-layout.json' with {type:'json'}
import {hash,text} from './engine/cook/ledger.js'
import {stoneUV} from './paving.js'
import {inTurns} from './engine/in-turns.js'
import {movingDoor,doorBell} from './doors.js'
import {parishWalks as paving,yardFinishSteps} from './church-yard.js'
import {sanctuary} from './sanctuary.js'
import {seats,standing} from './congregation.js'
import {gardenSteps,trees,trunks,fences,inLot} from './garden.js'
import {massSteps} from './mass.js'
import {F,shell,batch,finishOf,trim as clip} from './church-parts.js'
import {shellParts,towerParts,roofPlanes,ceilingAt,deck,mound,steps,terraceWalls,bell,cross as memorial,trough,pots} from './church-shell.js'
import {windowGLSL,colourGLSL,porchLight} from './church-light.js'
import {copperPans} from './church-copper.js'
import {dropInnerRoofs} from './parish-roofs.js'
import {GARAGE,garageParts,outline as garageOutline,covers as garageCovers} from './parish-garage.js'
import {houseParts,yardParts,patron,house as residence,shelter,lamps,statue} from './parish-house.js'
// Župa sv. Ivana Krstitelja. The measured plan frame uses metres from the OSM church outline.
const X=-722.44,Z=-1272.56,A=-.327,C=Math.cos(A),S=Math.sin(A),PI=Math.PI
const churchId=198670558,rectoryId=-64407,schoolId=198669888
const world=(u,v)=>[X+u*C-v*S,Z+u*S+v*C]
const local=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
const prepared=new WeakSet()
const pews=Array.from({length:8},(_,i)=>-2.27+1.13*i)
// Everything of the property that is not lawn.
const built=(u,v)=>deck(u,v)!==null||Math.abs(u)<9.3&&Math.abs(v)<9.3||Math.abs(u)<5.5&&v>9&&v<17.2||
 u>residence.W-.5&&u<residence.E+.4&&v>residence.N-.4&&v<residence.S+.5||u>22.7&&u<27.4&&v>14&&v<16.8||
 Math.abs(u-shelter.u)<shelter.w/2+.35&&Math.abs(v-shelter.v)<shelter.d/2+.35||
 u>trough[0]-.1&&u<trough[1]+.1&&v>trough[2]-.1&&v<trough[3]+.1||u>-14.5&&u<13.1&&v>13&&v<17&&deck(u,Math.min(v,13.5))!==null
export function prepareChurch(D,housingData,corridorData,christmas=false){
 if(prepared.has(D))return
 prepared.add(D)
 const ids=new Set([churchId,rectoryId,schoolId,GARAGE])
 const keep=([i])=>!ids.has(D.blocks[i]?.[1])
 if(housingData)for(const key of ['links','doors'])if(housingData[key])housingData[key]=housingData[key].filter(keep)
 if(corridorData?.facades)corridorData.facades=corridorData.facades.filter(keep)
 for(const own of [churchId,GARAGE])if(!D.openSites.includes(own))D.openSites.push(own)
 // Preserve the original block for the directory and shadows. Replace only the solid collision.
 let id=-800001
 function obstacle(u,v,w,d){
  const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>world(u+a*w/2,v+b*d/2))
  D.blocks.push([q,id--])
 }
 obstacle(0,-9.05,18.2,.2)
 obstacle(0,-5.71,2.54,1.092)
 obstacle(8.11,-5.07,1.24,.397)
 obstacle(7.2,-5.95,.514,.528)
 obstacle(3.95,-6.31,.392,.392)
 if(christmas)for(const i of [-1,1])obstacle(i*6.12,-5.59,1.11,1.11)
 obstacle(2.724,-5.78,.82,.69)
 obstacle(-3.252,-7.234,.619,.619)
 for(const i of [-1,1]){
  obstacle(i*6.62,-6.90,4.52,.164)
  obstacle(i*4.414,-7.91,.14,1.97)
 }
 for(const [,x,row] of seats)obstacle(x,pews[row]-.31,.52,.44)
 for(const [,x,v] of standing)obstacle(x,v,.5,.45)
 obstacle(bell.u,bell.v,1.8,1.8)
 const block=D.blocks.find(b=>b[1]===rectoryId),{W:w,E:e,N:n,S:s}=residence
 // Before December 2026 the centre of the house was (24.6,6.8).
 if(block)block[0]=[[w,s],[w,n],[e,n],[e,s]].map(([u,v])=>world(u,v))
 obstacle((residence.bay[0]+residence.bay[1])/2,(s+residence.porch)/2,4,residence.porch-s)
 // The garage has its own model, so the block of the map no longer counts (parish-garage.js).
 D.blocks.push([garageOutline().map(p=>world(...p)),id--])
 obstacle(memorial.u,memorial.v,.68,.68)
 obstacle((trough[0]+trough[1])/2,(trough[2]+trough[3])/2,trough[1]-trough[0],trough[3]-trough[2])
 obstacle(shelter.u,shelter.v,3.1,2.2);obstacle(statue.u,statue.v,1.5,1.5)
 for(const [u,v] of lamps)obstacle(u,v,.3,.3)
 obstacle(-10.8,14.35,2.05,.5)
 const wall=([a,b,c,d])=>obstacle((a+c)/2,(b+d)/2,Math.abs(a-c)+.3,Math.abs(b-d)+.3)
 for(const w of terraceWalls)wall(w)
 for(const i of [-1,1]){
  wall([i*5.24,14.1,i*5.24,16.75])
  obstacle(9.05*i,0,.2,18.2);obstacle(5.28*i,9.07,7.66,.2)
  // The roof comes down to the ground at the four corners, inside and outside.
  for(const j of [-1,1]){
   obstacle(7.7*i,9.55*j,3,.9);obstacle(9.55*i,7.7*j,.9,3)
   obstacle(8.5*i,7.4*j,1,3.1);obstacle(7.4*i,8.5*j,3.1,1)
  }
  for(const v of pews)obstacle(4.172*i,v,5.786,.489)
 }
 D.trees=D.trees.filter(([x,z])=>{
  if(Math.abs(x-X)>75||Math.abs(z-Z)>82)return true
  const [u,v]=local(x,z)
  return !inLot(u,v)&&!paving.height(u,v)&&!(u>-24&&u<24&&v>-24&&v<-10)&&!(u<-20&&u>-33&&v>-8&&v<46)
 })
 for(const [u,v,h,kind] of trees)D.trees.push([...world(u,v),h,kind])
 for(const [u,v,h] of trunks)obstacle(u,v,h*.042,h*.042)
 for(const [x,z,a,b] of fences){
  const len=Math.hypot(a-x,b-z),du=(z-b)/len*.083,dv=(a-x)/len*.083
  D.blocks.push([[[x+du,z+dv],[a+du,b+dv],[a-du,b-dv],[x-du,z-dv]].map(p=>world(...p)),id--])
 }
}
// Remove old filled gables, floor and rectory in the renderer, leaving other exported buildings intact.
function suppress({mats,chunks}){
 const old=new Set(['stone','trim','bronze','glass','greenRoof','patina','metal','ivoryStone'].map(k=>mats[k]))
 const house=new Set(['flat','tile','cream'].map(k=>mats[k]))
 const land=new Set(['grass','path','road','stripe','park','yard','plaza','square','forest','pitch','water','field'].map(k=>mats[k]).filter(Boolean))
 for(const [m,s] of chunks){
  if(Math.hypot(s.center.x-X,s.center.z-Z)>s.radius+45)continue
  // Walls, both roofs, windows and awnings of the garage.
  if(!land.has(m.material)){
   const p=m.geometry.attributes.position,t=p.array
   let gone=false
   for(let j=0;j<t.length;j+=9){
    const x=(t[j]+t[j+3]+t[j+6])/3-X,z=(t[j+2]+t[j+5]+t[j+8])/3-Z
    if(Math.abs(x-22)<16&&Math.abs(z+27)<16&&garageCovers(x*C+z*S,z*C-x*S,1.45)){t.copyWithin(j+3,j,j+3);t.copyWithin(j+6,j,j+3);gone=true}
   }
   if(gone)p.needsUpdate=true
  }
  const rect=house.has(m.material)
  if(!rect&&!old.has(m.material))continue
  const p=m.geometry.attributes.position,t=p.array
  let changed=false
  for(let j=0;j<t.length;j+=9){
   const x=(t[j]+t[j+3]+t[j+6])/3-X,z=(t[j+2]+t[j+5]+t[j+8])/3-Z
   if(Math.abs(x)>36||Math.abs(z)>24)continue
   const u=x*C+z*S,v=z*C-x*S
   if(rect?(u>11&&u<30&&v>-3.6&&v<12):(u>-15&&u<14&&v>-11.6&&v<13.61)){
    t.copyWithin(j+3,j,j+3);t.copyWithin(j+6,j,j+3);changed=true
   }
  }
  if(changed)p.needsUpdate=true
 }
}
export function church(city){return inTurns(city,churchSteps(city))}
export function* churchSteps(city){
 const {T,scene,D,ground,tex}=city
 prepareChurch(D,null,null,city.christmas);suppress(city)
 try{city.innerRoofs=dropInnerRoofs(city)}catch(e){console.error('[church] roofs',e)}
 const Y=ground(X,Z)
 // Shared by glass, floor, benches, shafts and dust. The sun vector is in the church frame.
 const dusk={value:0},distanceFade={value:0},sunLocal={value:new T.Vector3(.82,.45,.26).normalize()},incident={value:1}
 const origin=new T.Vector3(X,Y,Z)
 const stone=0x929188,cream=0xe5dbca,white=0xefece1,metal=0x535459,bronze=0x896743,gold=0xc89a58
 const oak=0x7c4429,walnut=0x512e22,red=0x802132,slate=0x394448,light=0xc5cbc9,navy=0x1d2739
 const model=new T.Group(),fine=new T.Group(),inside=new T.Group(),doorways=[]
 model.name='Crkva sv. Ivana Krstitelja';fine.name='Obrada i zvona';inside.name='Unutrašnjost'
 model.position.set(X,Y,Z);model.rotation.y=-A;const court=new T.Group(),house=new T.Group(),tower=new T.Group(),roofLayer=new T.Group()
 court.name='Župno dvorište';house.name='Župni dvor';tower.name='Zvonik';roofLayer.name='Bakreni krov'
 model.add(fine,inside,court,house,tower,roofLayer);scene.add(model)
 const boxGeometry=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,14,9),potSoil=0x4f4232
 const rod=new T.CylinderGeometry(.5,.5,1,18),dummy=new T.Object3D(),paint=new T.Color(),up=new T.Vector3(0,1,0)
 const bins=new Map(),triangles=new Map()
 const material=(opt={},finish='masonry')=>{
  const m=new T.MeshStandardMaterial(opt)
  if(finish)m.userData.cityFinish=finish
  return m
 }
 const materials={
  plaster:material({roughness:.78,envMapIntensity:.26},null),
  frosted:material({roughness:.54,metalness:.05,envMapIntensity:.29,emissive:0x635442,emissiveIntensity:.24},null),
  concrete:material({roughness:.89,map:tex.centre_concrete||null}),
  floor:material({roughness:.239,envMapIntensity:.249}),
  stone:material({roughness:.324,envMapIntensity:.38}),
  wall:material({roughness:.81,envMapIntensity:.34,map:tex.white_plaster_02||null,normalMap:tex.white_plaster_02_nor||null,normalScale:new T.Vector2(.18,.18)}),
  brass:material({roughness:.384,metalness:.49}),
  glass:material({metalness:.38,roughness:.174,envMapIntensity:.84},'shopGlass'),
  lamp:material({roughness:.382,emissive:0xffddb0,emissiveIntensity:.59},null),
  sconce:material({roughness:.37,emissive:0xffdfad,emissiveIntensity:.24},null),
  transom:material({metalness:.22,roughness:.099,envMapIntensity:1.12},null),
  oak:material({roughness:.352,envMapIntensity:.573}),
  lacquer:material({roughness:.42,envMapIntensity:.45},null),
  streetLamp:material({roughness:.4,emissive:0xffe2b0,emissiveIntensity:.25},null),
  copperSeam:material({roughness:.4,metalness:.34,envMapIntensity:.62})
 }
 function fill(layer,key,g,color){
  const name=[layer.id,key,g.id].join('/')
  if(!bins.has(name))bins.set(name,{layer,key,g,list:[]})
  dummy.updateMatrix();bins.get(name).list.push([dummy.matrix.clone(),color])
 }
 function block(layer,color,x,y,z,w,h,d,key='wall',a=0,b=0,c=0,g=boxGeometry){
  dummy.position.set(x,y+h/2,z)
  dummy.rotation.set(b,-a,c,'YXZ');dummy.scale.set(w,h,d);fill(layer,key,g,color)
 }
 const base=(...a)=>block(model,...a),trim=(...a)=>block(fine,...a),inlay=(...a)=>block(inside,...a)
 function beam(layer,color,a,b,width,key='brass',g=boxGeometry){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),L=B.distanceTo(A)
  dummy.position.lerpVectors(A,B,.5)
  dummy.quaternion.setFromUnitVectors(up,B.sub(A).normalize())
  dummy.scale.set(width,L,width);fill(layer,key,g,color)
 }
 // Standing-seam geometry. The pans run down the fall line of each roof
 // plane, so both the seam beams and the texture use the same local frame.
 // Measured pitch of the pans on the drone film, on both kinds of roof plane.
 const SEAM=.533
 function roofFrame(pts){
  const [P,R,E]=pts.map(q=>new T.Vector3(...q)),n=R.clone().sub(P).cross(E.clone().sub(P)).normalize()
  if(n.y<0)n.negate()
  const d=new T.Vector3(0,-1,0);d.addScaledVector(n,-d.dot(n)).normalize()
  return {d,n,e:d.clone().cross(n).normalize()}
 }
 function seams(outline,color){
  const {n,e}=roofFrame(outline),pts=outline.map(q=>new T.Vector3(...q)),s=pts.map(q=>q.dot(e))
  const lo=Math.min(...s),hi=Math.max(...s)
  for(let t=(Math.ceil(lo/SEAM-.5)+.5)*SEAM;t<hi-.05;t+=SEAM){
   const hit=[]
   for(let i=0;i<pts.length;i++){
    const j=(i+1)%pts.length
    if((s[i]-t)*(s[j]-t)<0)hit.push(pts[i].clone().lerp(pts[j],(t-s[i])/(s[j]-s[i])))
   }
   if(hit.length<2||hit[0].distanceTo(hit[1])<.4)continue
   // Stop short of the hips and the eave so the flashing stays clean.
   const dir=hit[1].clone().sub(hit[0]).normalize()
   beam(roofLayer,color,hit[0].addScaledVector(dir,.07).addScaledVector(n,.018).toArray(),hit[1].addScaledVector(dir,-.07).addScaledVector(n,.018).toArray(),.036,'copperSeam')
  }
 }
 function face(layer,key,color,...pts){
  if(!triangles.has(key))triangles.set(key,{layer,position:[],colors:[],uv:[]})
  const {position,colors,uv}=triangles.get(key)
  paint.setHex(color)
  const frame=key==='copper'?roofFrame(pts):null
  for(let j=1;j<pts.length-1;j++)for(const p of [pts[0],pts[j],pts[j+1]]){
   position.push(...p);colors.push(paint.r,paint.g,paint.b)
   if(key==='paved')uv.push(...stoneUV(...world(p[0],p[2])))
   else if(frame){const q=new T.Vector3(...p);uv.push(q.dot(frame.e)/(2*SEAM),q.dot(frame.d)/4)}
   else uv.push(p[0]/3.51,p[2]/3.51)
  }
 }
 yield
 // The large planes carry their own light and tone per pan (church-copper.js).
 function pans(color,points,plane){
  if(!triangles.has('copper'))triangles.set('copper',{layer:roofLayer,position:[],colors:[],uv:[]})
  const set=triangles.get('copper'),normals=set.normals??=new Map(),frame=roofFrame(points),[P,Q,R]=points.map(q=>new T.Vector3(...q)),hue=new T.Color(color)
  // Same turn as the outline, so that the shadow side stays the same.
  const turn=Q.sub(P).cross(R.sub(P)).dot(frame.n)>0
  copperPans({points,frame,seam:SEAM,plane,add(a,b,c){
   const u=b.p.map((q,j)=>q-a.p[j]),w=c.p.map((q,j)=>q-a.p[j]),up=(u[1]*w[2]-u[2]*w[1])*frame.n.x+(u[2]*w[0]-u[0]*w[2])*frame.n.y+(u[0]*w[1]-u[1]*w[0])*frame.n.z
   if(Math.abs(up)<1e-7)return
   for(const q of up>0===turn?[a,b,c]:[a,c,b]){
    normals.set(set.position.length/3,q.n)
    set.position.push(...q.p);set.colors.push(Math.min(1,hue.r*q.c[0]),Math.min(1,hue.g*q.c[1]),Math.min(1,hue.b*q.c[2]));set.uv.push(...q.uv)
   }
  }})
 }
 function place(name,u,v,a,tilt){
  return [name,...world(u,v),A+a,tilt]
 }
 const places=[place('Crkva sv. Ivana · ulaz',-17.35,46.6,.369,.274),place('Crkva sv. Ivana · lađa',0,6.56,0,.084),place('Župni dvor',27.1,52.3,-.112,.091),
  place('Klupe · sv. Ivan',.49,-3.37,2.425,-.18),place('Vitraž · sv. Ivan',-.48,-.84,.052,.265),
  place('Župni vrt',-2.95,28.62,-.218,.024),place('Iza crkve',-14.48,-17.66,2.116,.043)]
 // Emit a continuous, terraced surface without overlapping turnaround caps.
 const groundAt=(u,v)=>ground(...world(u,v))-Y
 const pathHeight=yield* yardFinishSteps(city,court,groundAt)
 base(stone,0,-.12,0,18.2,F+.049,18.2)
 base(0xdfd7c9,0,F-.08,0,17.97,.08,17.97,'floor')
 // The grout and insets are shaded on the floor, with no overlapping faces.
 // Four equal wings of standing seam copper around one apex, see church-parts.js.
 const under=(p,h=.2)=>[p[0],p[1]-h,p[2]],lerp=(a,b,t)=>a.map((q,j)=>q+(b[j]-q)*t)
 let spot=4711
 const chance=()=>((spot=Math.imul(spot,1664525)+1013904223>>>0)/4294967296)
 for(const {k,i,kind,points,cap,corner,rake,fold,nose} of roofPlanes()){
  yield
  const main=kind==='main',axis=k%2?0:2,sign=k===0||k===3?1:-1
  pans(main?0x527467:0x587c6e,points,k*4+(i>0?2:0)+(main?0:1))
  seams(points,main?0x7d9f8a:0x789a86)
  // Underside in the nave, cut at the lining and just under the floor.
  const low=clip(clip(points.map(p=>under(p)),axis,sign,sign*shell.lining),1,-1,F-.04)
  face(inside,'vault',0xe2dbce,...low)
  if(main){
   // Pale flashing in the valley, black run-off where water stands behind the seams.
   const n=roofFrame(points).n,lift=(p,h)=>p.map((q,j)=>q+n.toArray()[j]*h),along=t=>lerp(fold,rake,t),aside=t=>lerp(cap,corner,t)
   const strip=(t0,t1,a,b,h,col)=>{const e=(t,w)=>lift(lerp(along(t),aside(t),w/Math.hypot(...aside(t).map((q,j)=>q-along(t)[j]))),h),q=[e(t0,a),e(t0,b),e(t1,b),e(t1,a)];face(roofLayer,'copper',col,...(i>0?q:q.reverse()))}
   strip(.0,.997,.0,.13,.014,0xa9c7b3)
   for(let j=0;j<8;j++){const t=.09+j*.11+chance()*.07,l=.01+chance()*.016;strip(t,t+l,.03,.07+chance()*.09,.02,[0x4a6256,0x5a7365,0x42584d][j%3])}
   if(i>0){beam(roofLayer,0xa3c2ae,cap,corner,.13,'copperSeam');beam(roofLayer,0x4a6a5b,under(cap,.02),under(corner,.02),.17,'copperSeam')}
   beam(inside,cream,under(fold,.34),lerp(under(fold,.34),under(rake,.34),.95),.2,'wall')
   if(i>0)beam(inside,cream,under(cap,.52),lerp(under(cap,.52),under(corner,.52),.95),.25,'wall')
  }else{
   beam(roofLayer,0x9dbda8,nose,rake,.09,'copperSeam')
   if(i>0){beam(roofLayer,0xa3c2ae,fold,nose,.13,'copperSeam');beam(roofLayer,0x4a6a5b,under(fold,.02),under(nose,.02),.17,'copperSeam')
    beam(inside,cream,under(fold,.46),lerp(under(fold,.46),under(nose,.46),(shell.lining-shell.fold)/(shell.nose-shell.fold)),.2,'wall')}
  }
 }
 // Small hatch high on the east side, copper sleeve and cross on the apex.
 {const r=roofPlanes().find(r=>r.k===3&&r.kind==='main'),{n,d,e}=roofFrame(r.points),at=(a,b,h)=>new T.Vector3(...r.cap).addScaledVector(d,b).addScaledVector(e,a).addScaledVector(n,h).toArray()
  for(const [w,a,b,h,col] of [[.36,4.75,5.75,.05,0x5d7a6b],[.27,4.85,5.65,.075,0x20282a]])face(roofLayer,col<0x300000?'fascia':'copper',col,at(-w,a,h),at(-w,b,h),at(w,b,h),at(w,a,h))
  for(const s of [-1,1])beam(roofLayer,0x5d7a6b,at(s*.33,4.75,.04),at(s*.33,5.75,.04),.07,'copperSeam')
  for(const b of [4.75,5.75])beam(roofLayer,0x5d7a6b,at(-.33,b,.04),at(.33,b,.04),.07,'copperSeam')}
 base(0x55705f,0,shell.apex-.25,0,.3,.62,.3,'copperSeam',PI/4)
 base(0x3b3a36,0,shell.apex+.2,0,.11,2.4,.11,'brass')
 base(0x3b3a36,0,shell.apex+1.75,0,1.5,.11,.11,'brass')
 // Shared scanned finishes, but for the clear front glass and the lining, which the lamps
 // of the nave have to reach.
 const finish=finishOf(city),own=new Map()
 function shellFinish(key){
  if(key!=='portal'&&key!=='lining')return finish(key)
  if(!own.has(key)){
   const m=key==='portal'?material({color:0x39474c,roughness:.12,side:T.DoubleSide},null):material({color:0xece6da,roughness:.86,envMapIntensity:.3},null)
   if(key==='portal')clearGlass(m,key);else lightSurface(m,'plaster')
   own.set(key,m)
  }
  return own.get(key)
 }
 // This version of the tiles contains all four static shells. Their anchors
 // are exported separately for the garden, snow stops and courtyard lamps.
 const rows=city.facts?.rest?.['church-parts']
 const ready=city.tileFacades&&!globalThis.bakeStart&&rows?.length&&city.facts.source===parishPlan.source&&
  hash(text(rows))===parishPlan.rows&&city.drawnRows?.('church-parts',rows)
 const shellBatch=ready?null:batch(T,shellFinish),towerBatch=ready?null:batch(T,shellFinish)
 const {joints}=ready?parishPlan:shellParts({T,b:shellBatch,terrain:groundAt})
 yield
 // Double doors pivot outward, with glazed lights, stiles and paired pulls.
 for(const i of [-1,1]){
  const d=new T.Group();d.position.set(1.394*i,F,9.075);d.name='Vrata';movingDoor(d);model.add(d);doorways.push([d,i])
  const b=(color,x,y,w,h,t,key='brass',z=0)=>block(d,color,i*x,y,z,w,h,t,key)
  // White leaf in four pieces around one narrow pane.
  const white=0xe4e5e0,leaf=(x,y,w,h,t=.05)=>b(white,x,y,w,h,t,'lacquer')
  leaf(-.315,.012,.63,2.35);leaf(-1.085,.012,.612,2.35);leaf(-.705,.012,.15,.74);leaf(-.705,2.15,.15,.212)
  b(0x384548,-.705,.75,.15,1.4,.02,'transom')
  for(const s of [-1,1]){
   for(const x of [-.33,-1.08])for(const [y,h] of [[.16,.5],[.8,1.3]])b(0xeeeeea,x,y,.42,h,.012,'lacquer',s*.029)
   for(const h of [.95,1.22])b(0xb4b8ba,-1.27,h,.03,.03,.08,'brass',s*.05)
   block(d,0xb4b8ba,i*-1.27,.9,.09*s,.035,.4,.035,'brass',0,0,0,rod)
  }
  // Flood lights beside the glazing.
  trim(metal,i*3.35,4.80,9.17,.3,.17,.12)
  trim(white,i*3.35,4.83,9.25,.25,.11,.03,'sconce')
  trim(0x393d42,i*3.35,4.97,9.23,.32,.025,.13)
 }
 trim(0x8d7956,0,F+.001,9.05,2.76,.006,.05,'brass')
 if(!ready)towerParts({T,b:towerBatch})
 for(const [r,x,y] of [[.52,-.12,19.0],[.34,.52,19.42]]){
  const g=new T.LatheGeometry([[.021,1.251],[.522,1.221],[.713,1.06],[.811,.478],[1,.167],[1.081,.102],[1.082,.032],[.9,.045],[.653,.437]].map(([u,v])=>new T.Vector2(u*r,v*r)),20)
  g.normalizeNormals()
  const m=new T.Mesh(g,materials.brass.clone());m.material.color.setHex(0x3d382e);m.name='Zvono'
  m.position.set(bell.u+x,F+y-.02,bell.v);m.castShadow=m.receiveShadow=true;tower.add(m)
  block(tower,0x35383a,bell.u+x,F+y+1.2*r,bell.v,.07,20.15-y-1.2*r,.07,'brass')
 }

 yield
 // Light oak box ends and broad solid backboards in the dedication footage.
 const kitPew=!!city.kit?.has?.('church_pew')
 for(const i of kitPew?[]:[-1,1])for(const v of pews){
  const x=i*4.172
  inlay(0xb28154,x,F+.435,v,5.856,.082,.469,'oak')
  inlay(0x986238,x,F+.452,v+.187,5.78,.424,.067,'oak',0,.126)
  inlay(0xad7c50,x,F+.872,v+.222,5.81,.066,.123,'oak')
  inlay(0xb78051,x,F+.936,v+.218,5.814,.014,.119,'oak')
  inlay(0x986640,x,F+.135,v-.065,5.736,.088,.079,'oak')
  inlay(0x986640,x,F+.644,v+.276,5.672,.047,.091,'oak')
  inlay(0x986640,x,F+.147,v+.31,5.593,.057,.144,'oak')
  for(const j of [-1,0,1]){
   const u=x+2.842*j
   inlay(0xbb895c,u,F,v,.093,.467,.477,'oak')
   inlay(0xc78c53,u,F+.453,v+.153,.093,.491,.175,'oak',0,.135)
   inlay(0xbf895b,u,F+.449,v-.023,.093,.087,.434,'oak')
  }
 }
 sanctuary({T,inside,inlay,face,beam,ball,rod,F,assets:city.parishAssets})
 function icon(x,y,z,w,h,companion){
  const map=city.parishAssets.icons
  inlay(walnut,x,y-h*.5-.087,z-.027,w+.218,h+.174,.097,'oak')
  if(map){
   const m=material({map,roughness:.672,emissive:0xffe6b4,emissiveMap:map,emissiveIntensity:.29},null)
   const art=new T.Mesh(new T.PlaneGeometry(w,h),m)
   const uv=art.geometry.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setX(i,(companion?.002:.502)+uv.getX(i)*.496)
   art.name=companion?'Bogorodica s Djetetom':'Krštenje · mala slika'
   art.position.set(x,y,z+.03);inside.add(art)
  }
  for(const i of [-1,1]){
   inlay(gold,x+i*(w/2+.033),y-h/2-.068,z+.061,.085,h+.136,.088,'brass')
   inlay(gold,x,y+i*(h/2+.033)-.033,z+.061,w+.137,.066,.088,'brass')
   for(const j of [-1,1]){
    inlay(j>0?0xe2b563:bronze,x+i*(w/2+.032+j*.031),y-h*.5-.07,z+.106,.012,h+.14,.021,'brass')
    inlay(j>0?0xd5ac52:bronze,x,y+i*(h/2+.032+j*.026)-.009,z+.106,w+.127,.018,.021,'brass')
   }
   for(let j=0;j<17;j++)inlay(gold,x+i*(w/2+.035),y-h*.5+j*h/16-.026,z+.104,.055,.056,.027,'brass',0,0,.781)
  }
 }
 // Small devotional panels hang on the flanking partitions.
 icon(-6.35,F+1.684,-6.805,.922,1.316,true)
 icon(6.35,F+1.684,-6.805,.914,1.306,false)
 yield
 // Paired globe chandeliers, with separate hanging pendants.
 for(const [v,h,r,n] of [[2.1,7.96,.928,12],[-3.83,8.39,.71,10]]){
  const top=ceilingAt(0,v)
  inlay(metal,0,h-1.09,v,.059,top-h+1.12,.059,'brass')
  const pt=(j,y)=>[r*Math.cos(2*PI*j/n),y,v+r*Math.sin(2*PI*j/n)]
  for(let j=0;j<n;j++){
   const [u,,z]=pt(j,h)
   beam(inside,bronze,pt(j,h),pt(j+1,h),.051)
   if(j%2===0)beam(inside,bronze,pt(j,h),[0,h+1.19,v],.041)
   inlay(bronze,u,h-.38,z,.043,.964,.043,'brass')
   inlay(white,u,h+(j%2?.202:-.653),z,.416,.418,.416,'lamp',0,0,0,ball)
  }
  inlay(white,0,h-1.471,v,.566,.572,.566,'lamp',0,0,0,ball)
 }
 for(const i of [-1,1])for(const v of [-4,1.6,5.139]){
  inlay(metal,4.822*i,6.701,v,.037,ceilingAt(4.822*i,v)-6.68,.038,'brass')
  inlay(white,4.822*i,6.345,v,.496,.496,.496,'lamp',0,0,0,ball)
 }

 yield
 // House, shelter, lamps and the statue, one mesh for each finish.
 const homeBatch=ready?null:batch(T,shellFinish),{stops,pitch}=ready?parishPlan:houseParts({T,b:homeBatch,terrain:groundAt})
 yield
 for(const [x,y,z] of stops)block(fine,0x7f3a30,x,y-.05,z,.06,.1,.1,'wall',0,z>residence.mid?pitch:-pitch)
 if(!ready)try{garageParts({b:homeBatch,terrain:groundAt})}catch(e){console.error('[church] garage',e)}
 yield
 const yardBatch=ready?null:batch(T,shellFinish),{heads}=ready?parishPlan:yardParts({T,b:yardBatch,terrain:groundAt})
 for(const [x,y,z] of heads){
  block(court,0xf4efe2,x,y-.13,z,.27,.26,.27,'streetLamp',0,0,0,ball)
  block(court,0x35383a,x,y+.09,z,.36,.035,.36,'brass',0,0,0,rod)
 }
 yield
 const saint=patron(T);saint.position.set(statue.u,groundAt(statue.u,statue.v)+1.85,statue.v);saint.rotation.y=.35;court.add(saint)
 const grade=(u,v)=>groundAt(u,v)+mound(u,v)
 const gardenTick=yield* gardenSteps({T,court,beam,block,assets:city.parishAssets,groundAt:grade,tex,joints,pots,level:F-.45,
  bare:(u,v)=>paving.height(u,v)>0||built(u,v)})
 yield
 // The millimetre-packed seated meshes can contain collapsed seams.
 // Drop only triangles below the quantization step. Repair any unused
 // zero normals before the geometry is cloned or passed to the exporter.
 for(const {geometry:g} of city.parishAssets.figures){
  yield
  const {position:p,normal:n}=g.attributes
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const indices=g.index.array
  let copy=null,head=0
  for(let j=0;j<indices.length;j+=3){
   a.fromBufferAttribute(p,indices[j])
   b.fromBufferAttribute(p,indices[j+1])
   c.fromBufferAttribute(p,indices[j+2])
   if(b.sub(a).cross(c.sub(a)).lengthSq()>=1e-20)continue
   if(!copy)copy=[]
   for(;head<j;head++)copy.push(indices[head])
   head=j+3
  }
  if(!copy)continue
  for(;head<indices.length;head++)copy.push(indices[head])
  g.setIndex(copy)
  for(let i=0;i<n.count;i++)if(a.fromBufferAttribute(n,i).lengthSq()<1e-12)n.setXYZ(i,0,1,0)
  n.needsUpdate=true
 }
 const outside=new T.Group();outside.name='Božić · vani';outside.visible=city.christmas===true;fine.add(outside)
 yield
 const atmosphere=yield* massSteps({outside,parishSun:sunLocal,parishSunFlux:incident,T,inside,block,beam,ball,rod,pews,F,assets:city.parishAssets,christmas:city.christmas===true})
 yield
 // Bounded warm spill from the two hanging fixtures. Keep it inside the nave
 // so changing the camera never changes the renderer's global light count.
 // Bake a 25 cm soft penumbra around walls, benches, steps and the altar. This local
 // single-channel atlas is independent of the larger city bake under the old solid building.
 const size=256,shadow=new Uint8Array(size*size).fill(255)
 function contact(x,z,w,d,gap,strength){
  const l=Math.max(0,Math.floor((x-w/2-gap+10)*12.8)),r=Math.min(255,Math.ceil((x+w/2+gap+10)*12.8))
  const b=Math.max(0,Math.floor((z-d/2-gap+10)*12.8)),f=Math.min(255,Math.ceil((z+d/2+gap+10)*12.8))
  for(let j=b;j<=f;j++)for(let i=l;i<=r;i++){
   const dx=Math.max(0,Math.abs((i+.5)/12.8-10-x)-w*.5)
   const dz=Math.max(0,Math.abs((j+.5)/12.8-10-z)-d*.5)
   const t=Math.max(0,1-Math.hypot(dx,dz)/gap)
   shadow[j*size+i]*=1-strength*t*t*(3-2*t)
  }
 }
 for(const i of [-1,1]){
  contact(8.98*i,0,.2,17.9,1.75,.64)
  contact(0,8.98*i,17.9,.2,1.63,.65)
  for(const v of pews){
   contact(4.172*i,v,5.771,.475,.724,.492)
   for(const k of [-1,0,1])contact(4.172*i+2.844*k,v,.178,.452,.247,.783)
  }
  contact(3.72*i,-6,.567,.536,.592,.81)
 }
 contact(0,-5.71,2.312,.913,.879,.747)
 for(const [,x,row] of seats)contact(x,pews[row]-.47,.44,.347,.416,.654)
 contact(0,-3.638,17.9,.039,.319,.474)
 contact(0,-8.151,6.297,1.384,.528,.567)
 const mask=new T.DataTexture(shadow,size,size,T.RedFormat)
 mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true
 yield
 // The wood pattern is built once, mipmapped and reused across seat planks and altar furniture.
 const grain=new Uint8Array(512*128)
 let seed=198670558
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let j=0;j<128;j++)for(let i=0;i<512;i++){
  if(!i&&!(j&15))yield
  const u=i*PI/256,v=j*PI/64,dx=i-304,dy=j-68
  const knot=Math.exp(-dx*dx/3100-dy*dy/138)
  const rings=v*26+2.97*Math.sin(u+Math.cos(v*2))+1.35*Math.sin(3*u+v*4)+.38*Math.sin(7*u-9*v)+knot*dy*.65
  grain[j*512+i]=Math.max(7,Math.min(246,134+31*Math.sin(rings)+22*Math.sin(rings*.5)+18*Math.sin(2*rings)+24*rnd()-77*knot))
 }
 const timber=new T.DataTexture(grain,512,128,T.RedFormat)
 timber.wrapS=timber.wrapT=T.RepeatWrapping;timber.generateMipmaps=true
 timber.minFilter=T.LinearMipmapLinearFilter;timber.magFilter=T.LinearFilter;timber.anisotropy=4;timber.needsUpdate=true
 // Keep the glazing reflective while allowing the real nave, figures and
 // stained glass behind it to be seen. Only the front panes are clear.
 function updateSun(){
  const state=scene.userData.lightState
  if(!state)return
  const s=sunLocal.value.set(C*state[3]+S*state[5],state[4],-S*state[3]+C*state[5])
  const level=state[21]*(1-.83*state[18])*T.MathUtils.smoothstep(s.y,.022,.14)
  incident.value=level
 }
 yield
 // Glass of the entrance: clear from near by, opal once the interior is culled.
 function clearGlass(m,kind){
  const door=kind==='transom'
  Object.assign(m,{transparent:true,depthWrite:false,forceSinglePass:true,
   opacity:door?.38:.54,roughness:.124,envMapIntensity:1.12})
  const prior=m.onBeforeCompile,cache=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>cache+'/porch1/'+kind
  m.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer)
   shader.uniforms.porchOrigin={value:origin}
   shader.uniforms.porchDusk=dusk
   shader.uniforms.porchFade=distanceFade
   shader.vertexShader='uniform vec3 porchOrigin;varying vec3 porchP;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 porchVertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     porchVertex=instanceMatrix*porchVertex;
    #endif
    vec3 pw=(modelMatrix*porchVertex).xyz-porchOrigin;
    porchP=vec3(${C}*pw.x-${-S}*pw.z,pw.y,${-S}*pw.x+${C}*pw.z);
    #include <project_vertex>`)
   shader.fragmentShader='uniform float porchDusk,porchFade;varying vec3 porchP;\n'+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float angle=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
     float fresnel=pow(1.-angle,4.);
     float reveal=smoothstep(4.1,4.43,porchP.y);
     float tint=mix(${door?'.36':'.48'},.2,porchDusk)+.14*reveal;
     float panel=.96+.04*sin(floor(abs(porchP.x)/1.4)*7.8+floor(porchP.y/1.37)*1.8);
     // Once the interior is culled, keep a dim opal reflection.
     float opacityGlass=mix(tint,.91,fresnel);
     diffuseColor.a=mix(opacityGlass,1.,porchFade);
     outgoingLight*=vec3(.83,.958,1.07)*panel;
     outgoingLight+=vec3(.038,.077,.118)*(.31+.96*fresnel)*(1.-porchDusk);
     outgoingLight+=vec3(.326,.188,.087)*porchDusk*(.25+porchFade)*(.97-.31*reveal);
     #include <opaque_fragment>
    `)
  }
 }
 function lightSurface(m,type){
  const pew=type==='pew';m.customProgramCacheKey=()=>'parishInterior6'+type
  if(pew)type='oak'
  m.onBeforeCompile=shader=>{
   shader.uniforms.jordan={value:city.parishAssets.jordan}
   shader.uniforms.parishContact={value:mask};shader.uniforms.parishWood={value:timber}
   shader.vertexShader='varying vec3 navePos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #ifdef USE_INSTANCING
     navePos=(instanceMatrix*vec4(transformed,1.)).xyz;
    #else
     navePos=transformed;
    #endif
    #include <project_vertex>`)
   shader.fragmentShader='uniform sampler2D jordan;uniform sampler2D parishContact;uniform sampler2D parishWood;varying vec3 navePos;\n'+shader.fragmentShader
   // Reflect the four luminous triangular windows in polished tiles. Intersect
   // the view ray in church coordinates and soften the frame at grazing angles.
   if(type==='floor')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 grid=navePos.xz-vec2(0.,.013);
    vec2 border=abs(fract(grid/.602+.5)-.5)*.602;
    vec2 pixel=max(fwidth(grid),vec2(.0001));
    vec2 line=(1.-smoothstep(vec2(0.),pixel+.0017,border))*min(vec2(1.),.0035/pixel);
    diffuseColor.rgb*=1.-.38*max(line.x,line.y);
    vec2 tilePos=vec2(abs(navePos.x),navePos.z);
    vec2 longEdge=abs(tilePos-vec2(1.178,2.726))-vec2(.1785,6.3515);
    vec2 crossEdge=abs(tilePos-vec2(4.46,-3.316))-vec2(3.1095,.158);
    float delta=min(max(longEdge.x,longEdge.y),max(crossEdge.x,crossEdge.y));
    float aa=max(.0001,fwidth(delta));
    diffuseColor.rgb=mix(vec3(.304,.107,.044),diffuseColor.rgb,smoothstep(-aa,aa,delta));
   `).replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    vec3 rWorld=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec3 rLocal=vec3(.947*rWorld.x-.321*rWorld.z,rWorld.y,.321*rWorld.x+.947*rWorld.z);
    int wall;vec3 seen=naveHit(navePos,rLocal,wall);
    float vein=texture2D(parishWood,navePos.xz*.128).r;
    seen.xy+=vec2(.008,.013)*(vein-.5);
    // Clear front glass shows the sky, the others their coloured panes.
    vec3 colour=naveColour(seen.xy,wall,2.1)*(wall==0?vec3(.5,.62,.78):wall==2?vec3(1.):vec3(.8));
    float reflection=naveOpening(seen.xy,wall,.03+.006*seen.z)*(.84+.36*vein)*(.91-.54*abs(rLocal.y));
    reflection*=.64+.36*smoothstep(.02,.45,parishSunFlux);
    reflectedLight.indirectDiffuse*=1.-.57*reflection;
    reflectedLight.indirectSpecular+=colour*reflection*1.83;
    reflectedLight.indirectDiffuse*=.927+.149*vein;
   `)
   if(type==='floor'||type==='oak'){
    shader.uniforms.parishSaints={value:city.parishAssets.saints}
    shader.uniforms.parishSun=sunLocal
    shader.uniforms.parishSunFlux=incident
    shader.fragmentShader='uniform sampler2D parishSaints;uniform vec3 parishSun;uniform float parishSunFlux;\n'+windowGLSL+shader.fragmentShader.replace('void main() {',colourGLSL+'\nvoid main() {').replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     // Look back along the sun to the first glazed wall. The lit pattern uses the same
     // openings as the shafts and the panes themselves.
     if(parishSunFlux>.001&&max(abs(navePos.x),abs(navePos.z))<8.96){
      int k;vec3 pane=naveHit(navePos,parishSun,k);
      if(pane.y<8.4){
       float opening=naveOpening(pane.xy,k,.012+.0045*pane.z);
       vec3 leaded=naveColour(pane.xy,k,clamp(log2(1.+pane.z)*.86,1.,4.15));
       vec3 wNormal=inverseTransformDirection(normal,viewMatrix);
       float receiving=max(0.,dot(wNormal,vec3(${C}*parishSun.x+${-S}*parishSun.z,parishSun.y,${S}*parishSun.x+${C}*parishSun.z)));
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*leaded*opening*parishSunFlux*receiving*(k==0?1.9:1.3);
      }
     }`)
   }
   if(type==='plaster')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float chalk=texture2D(parishWood,navePos.xy*vec2(.45,.39)).r;
    vec2 reveal=abs(vec2(abs(navePos.x)-4.99,navePos.y-3.055))-vec2(.488,1.012);
    float shadowEdge=1.-smoothstep(.0,.137,length(max(reveal,0.)));
    float aoJamb=shadowEdge*step(navePos.z,-6.79)*step(-6.9,navePos.z);
    diffuseColor.rgb*=(.975+.055*chalk)*(1.-aoJamb*.245);
   `)
   if(type==='stone')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 st=navePos.xy+vec2(.71,1.12)*navePos.z;
    float v=texture2D(parishWood,st*.163).r;
    float fleck=fract(sin(dot(floor(st*293.),vec2(12.9898,78.233)))*43758.5453);
    diffuseColor.rgb*=.966+.095*v-.213*step(.965,fleck)*(1.-smoothstep(.001,.004,length(fwidth(st))));
   `)
   if(type==='oak')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uWood=vec2(navePos.x*.452,navePos.y*${pew?'1.07':'2.593'}+navePos.z*${pew?'1.18':'2.861'});
    if(navePos.z < -4.7)uWood=vec2(navePos.y*.623,navePos.x*3.673+navePos.z);
    float grainValue=texture2D(parishWood,uWood).r;
    diffuseColor.rgb*=${pew?'mix(vec3(.74,.67,.58),vec3(1.2,1.12,1.03),smoothstep(.15,.85,grainValue))':'mix(vec3(.28,.244,.19),vec3(1.63,1.51,1.392),grainValue)'};
    diffuseColor.rgb*=.874+.126*smoothstep(1.639,2.14,navePos.y);
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    vec3 toNave=navePos-vec3(0.,7.586,.68);
    vec3 toChoir=navePos-vec3(0.,6.46,-5.92);
    float spill=9./(7.+dot(toNave,toNave))+8./(8.+dot(toChoir,toChoir));
    float insideNave=(1.-smoothstep(9.02,9.1,max(abs(navePos.x),abs(navePos.z))));
    float aboveStone=max(0.,navePos.y-1.61);
    float occlusion=texture2D(parishContact,navePos.xz*.05+.5).r;
    float contactMix=(1.-smoothstep(.04,.679,aboveStone))*smoothstep(1.30,1.575,navePos.y);
    float fadeCorners=smoothstep(6.2,9.,abs(navePos.x))*smoothstep(6.2,9.,abs(navePos.z));
    float ambient=mix(1.,occlusion,contactMix)*(1.-.48*fadeCorners);
    float edge=1.-smoothstep(.0,1.26,9.02-max(abs(navePos.x),abs(navePos.z)));
    ambient*=1.-.25*edge*(1.-smoothstep(.0,2.9,aboveStone));
    ambient=mix(1.,ambient,1.-smoothstep(9.03,9.12,max(abs(navePos.x),abs(navePos.z))));
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.756,.521)*spill*insideNave;
    reflectedLight.indirectDiffuse*=ambient;
    reflectedLight.directDiffuse*=.35+.65*ambient;
    reflectedLight.indirectSpecular*=.53+.47*ambient;`)
  }
 }
 for(const k of ['floor','wall','oak','brass','stone','plaster','frosted'])lightSurface(materials[k],k)
 yield
 // Bevelled kit pews share the nave grain and light shader and are drawn as one instanced set per sub-mesh.
 if(kitPew)try{
  const pewWood=material({roughness:.3,envMapIntensity:.573,color:0xa27a4b});lightSurface(pewWood,'pew')
  const cushion=material({roughness:.92,color:0x6a2230,envMapIntensity:.2},null)
  const m4=new T.Matrix4(),yaw=new T.Matrix4().makeRotationY(PI)
  for(const part of city.kit.meshes('church_pew')){
   const g=part.geometry.clone().applyMatrix4(part.matrix)
   const matName=Array.isArray(part.material)?part.material[0].name:part.material.name
   const set=new T.InstancedMesh(g,matName.startsWith('church_cushion')?cushion:pewWood,pews.length*2)
   let n=0
   for(const i of [-1,1])for(const v of pews){m4.makeTranslation(i*4.172,F,v).multiply(yaw);set.setMatrixAt(n++,m4)}
   set.name='Klupe';set.castShadow=set.receiveShadow=true;set.instanceMatrix.needsUpdate=true;inside.add(set)
  }
 }catch(e){console.error('[church] kit pews',e)}
 clearGlass(materials.transom,'transom')
 for(const {layer,key,g,list} of bins.values()){
  yield
  const m=new T.InstancedMesh(g,materials[key],list.length)
  m.name=key
  list.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,paint.setHex(tint))})
  if(key==='transom')m.renderOrder=3
  m.castShadow=!['lamp','glass','transom','sconce'].includes(key);m.receiveShadow=true
  layer.add(m)
 }
 for(const [key,{layer,position,colors,uv,normals}] of triangles){
  yield
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  if(normals)for(const [i,n] of normals)g.attributes.normal.setXYZ(i,...n)
  const light=key==='diffuser',roof=key==='copper'
  const m=material({side:T.DoubleSide,vertexColors:true,roughness:roof?.5:.864,metalness:roof?.26:.015,
   emissive:light?0xedebdb:0,emissiveIntensity:light?.492:0},light?null:'masonry')
  if(['vault','fascia','cloth','plaster'].includes(key))lightSurface(m,key)
  if(key==='marble'){m.roughness=.35;lightSurface(m,'stone')}
  if(roof){
   // One texture tile is two 0.5 m pans wide and 4 m along the fall line.
   // Each pan has a raised seam bead on both edges, a slightly different
   // tone, faint oil-canning and a cross lock at the tile boundary.
   const W=256,H=512,patina=new Uint8Array(W*H*4)
   // The seam profile only varies across the roll. Keep noise in row order.
   const bright=new Float64Array(W),dark=new Float64Array(W)
   for(let i=0;i<W;i++){
    const u=i/W
    const edge=Math.min(Math.abs(u-.25),Math.abs(u-.75),1-Math.abs(u-.25),1-Math.abs(u-.75))
    bright[i]=12*Math.exp(-edge*edge/(2*.008*.008))
    dark[i]=9*Math.exp(-((edge-.032)**2)/(2*.006*.006))
   }
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    if(!i&&!(j&127))yield
    const q=4*(j*W+i),t=230+9*rnd()+bright[i]-dark[i]
    patina[q]=t-5;patina[q+1]=t;patina[q+2]=t-3;patina[q+3]=255
   }
   const prep=(tex,srgb)=>{
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.anisotropy=8
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;if(srgb)tex.colorSpace=T.SRGBColorSpace
    tex.needsUpdate=true;return tex
   }
   m.map=prep(new T.DataTexture(patina,W,H),true)
   // Normal map dropped: the lit shader stack is close to the 16 texture unit limit; seam relief comes from the beams.
  }
  const o=new T.Mesh(g,m);o.name=key
  o.castShadow=!light;o.receiveShadow=true;layer.add(o)
 }
 // The height lookups hold these lists for the whole visit, the meshes have their own.
 triangles.clear();bins.clear()
 atmosphere.finish()
 const skins=ready?[]:[[model,shellBatch,'Ljuska · '],[tower,towerBatch,'Zvonik · '],[house,homeBatch,'Dvor · '],[court,yardBatch,'Dvorište · ']]
 for(const [layer,b,prefix] of skins){
  yield
  for(const m of b.finish(layer,prefix))if(m.name.endsWith('portal'))m.renderOrder=2
 }
 yield
 // Night light on landing, steps and the front wall.
 const lit=[[.3,[-5.35,F,13.86],[5.55,F,13.86],[5.55,F,9.2],[-5.35,F,9.2]],[.8,[-6.6,F,9.13],[6.6,F,9.13],[0,F+8.2,9.13]]]
 for(let j=0;j<steps.count-1;j++){
  const y=F-(j+1)*steps.rise,z=steps.from+j*steps.tread
  lit.push([.22,[-steps.half,y,z+steps.tread],[steps.half,y,z+steps.tread],[steps.half,y,z],[-steps.half,y,z]],[.18,[-steps.half,y,z],[steps.half,y,z],[steps.half,y+steps.rise,z],[-steps.half,y+steps.rise,z]])
 }
 const lantern=porchLight({T,layer:fine,quads:lit,dusk})
 function height(x,z){
  if(Math.abs(x-X)>80||Math.abs(z-Z)>85)return 0
  const [u,v]=local(x,z)
  if(Math.abs(u)<=8.98&&v>=-8.98&&v<=9.12){
   const chancel=.15*Math.max(0,Math.min(3,Math.ceil((-3.638-v)/.313)))
   return Y+F+chancel-ground(x,z)
  }
  const top=deck(u,v)
  if(top!==null)return Y+top-ground(x,z)
  // The lawn rises toward the paving round the church.
  return pathHeight(u,v)||(inLot(u,v)?mound(u,v):0)
 }
 function paved(x,z){
  if(Math.abs(x-X)>80||Math.abs(z-Z)>85)return false
  const [u,v]=local(x,z)
  return Math.abs(u)<9.1&&Math.abs(v)<9.13||deck(u,v)!==null||paving.height(u,v)>0
 }
 let angle=0,previous=-100
 function tick(x,z,alt=0,night=0,now=performance.now()){
  const distance=Math.hypot(x-X,z-Z)
  dusk.value=night;lantern.visible=night>.02
  distanceFade.value=Math.max(T.MathUtils.smoothstep(distance,34,43.7),T.MathUtils.smoothstep(alt,18,24.8))
  materials.sconce.emissiveIntensity=.18+3.43*night
  materials.lamp.emissiveIntensity=.59+.44*night
  materials.streetLamp.emissiveIntensity=.25+3.2*night
  model.visible=distance<1037+Math.min(alt,2100)
  fine.visible=distance<165&&alt<138
  inside.visible=distance<44&&alt<25
  const [u,v]=local(x,z)
  court.visible=distance<475
  if(court.visible)gardenTick(u,v,alt,now)
  if(!inside.visible){
   if(angle)for(const [d] of doorways)d.rotation.y=0
   angle=0
   return
  }
  const dt=Math.min(.1,(now-previous)*.001)
  updateSun()
  atmosphere.tick(u,v,now,alt,night)
  const target=Math.abs(u)<3.8&&Math.abs(v-9.1)<5.64&&alt<5?1.534:0
  angle+=(target-angle)*(1-Math.exp(-9.15*dt));previous=now
  for(const [d,i] of doorways)d.rotation.y=i*angle
  doorSound(angle/1.534)
 }
 const doorSound=doorBell(scene,...world(0,9.1).flatMap((q,k)=>k?[Y+F+1.2,q]:[q]))
 function interior(x,z){
  const [u,v]=local(x,z)
  return Math.min(1,Math.max(0,(9.1-Math.abs(u))*.5),Math.max(0,(9.2-v)*.47),Math.max(0,(v+9)*.7))
 }
 return {paved,height,tick,places,model,interior}
}

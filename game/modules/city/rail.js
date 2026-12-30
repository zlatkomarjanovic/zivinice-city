import {coveredRail} from './engine/rail-plan.js'
// Detail the individual on-grade Blender track beds. Retain the original
// steel strip through road crossings and let bridges.js own elevated spans.
// Heights over the ballast: sleeper .02 (its sides lie in the stone, as on the photographs of
// the station), base plate .03, rail head .175. That is RAIL_HEAD of train-model.js over the terrain.
const FOOT=.03,TALL=.145,TOP=.02
// Section of a 49 kg rail, half of it, from the foot up: [half width, height, tone of the face above].
const SECTION=[[.0625,0,0],[.0625,.011,0],[.012,.029,0],[.0085,.098,0],[.0335,.109,1],[.0335,.134,1],[.026,TALL,2]]
const RUST=[[.33,.17,.10],[.40,.23,.15],[.60,.58,.55]]
function mesher(T){
 const pos=[],col=[],uv=[]
 const tri=(a,b,c,tone,q=[a,b,c].map(p=>[p[0],p[2]]))=>{pos.push(...a,...b,...c);if(tone)col.push(...tone,...tone,...tone);uv.push(...q.flat())}
 const quad=(a,b,c,d,tone,q=[a,b,c,d].map(p=>[p[0],p[2]]))=>{tri(a,b,c,tone,[q[0],q[1],q[2]]);tri(a,c,d,tone,[q[0],q[2],q[3]])}
 // Box without its underside. inset: chamfer of the upper edges.
 const box=(x,y,z,w,h,d,tone,inset=0)=>{
  const p=(i,j,k)=>[x+(i-.5)*(w-(j?inset*2:0)),y+j*h,z+(k-.5)*(d-(j?inset*2:0))]
  quad(p(0,1,0),p(0,1,1),p(1,1,1),p(1,1,0),tone)
  quad(p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1),tone);quad(p(1,0,0),p(0,0,0),p(0,1,0),p(1,1,0),tone)
  quad(p(1,0,1),p(1,0,0),p(1,1,0),p(1,1,1),tone);quad(p(0,0,0),p(0,0,1),p(0,1,1),p(0,1,0),tone)
 }
 const done=()=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(col.length)g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.computeVertexNormals();return g
 }
 return {tri,quad,box,done}
}
function railShape(T){
 const m=mesher(T),n=SECTION.length
 for(let i=0;i<n-1;i++){
  const [a,y,]=SECTION[i],[b,v,]=SECTION[i+1],tone=RUST[SECTION[i][2]]
  m.quad([a,y,.5],[a,y,-.5],[b,v,-.5],[b,v,.5],tone);m.quad([-a,y,-.5],[-a,y,.5],[-b,v,.5],[-b,v,-.5],tone)
 }
 m.quad([-.026,TALL,.5],[.026,TALL,.5],[.026,TALL,-.5],[-.026,TALL,-.5],RUST[2])
 for(const e of [-.5,.5])for(let i=0;i<n-1;i++){
  const [a,y]=SECTION[i],[b,v]=SECTION[i+1],q=[[-a,y,e],[a,y,e],[b,v,e],[-b,v,e]]
  if(e<0)q.reverse()
  m.quad(...q,RUST[0])
 }
 return m.done()
}
// Base plate, two clamps and two screws under each rail of one sleeper.
function fastenings(T){
 const m=mesher(T)
 for(const s of [-.72,.72]){
  m.box(s,TOP-.004,0,.345,.016,.16,[.28,.15,.10])
  for(const k of [-1,1]){
   m.box(s+k*.082,FOOT,0,.055,.02,.09,[.34,.20,.14],.006)
   m.box(s+k*.128,FOOT,k*.045,.036,.026,.036,[.42,.31,.25],.005)
  }
 }
 return m.done()
}
export function railDetail(city,span){
 const {T,scene,D,chunks,mats,ground,tex,pbr}=city
 const scratch=new T.Object3D(),tint=new T.Color()
 const wood=mesher(T),pebble=new T.OctahedronGeometry(1,0)
 wood.box(0,TOP-.15,0,2.5,.15,.25,null,.014)
 const shapes=[wood.done(),railShape(T),fastenings(T),pebble]
 const sleeper=pbr?.get?.('wood_planks',{color:0x8a7a6b,roughness:.93})||new T.MeshStandardMaterial({roughness:.91,envMapIntensity:.29})
 const steel=new T.MeshStandardMaterial({name:'Rail steel',roughness:.5,metalness:.42,envMapIntensity:.7,vertexColors:true})
 const chips=new T.MeshStandardMaterial({name:'Ballast stones',roughness:.96,envMapIntensity:.3})
 const dip=(x,z)=>D.railDip?.(x,z)||0
 // Screws and loose stones only where people stand beside the track: D.railNear of station.js.
 const close=(x,z)=>(D.railNear||[]).some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)
 const noise=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v)}
 const ballast=key=>{
  const map=tex[key]?.clone()
  if(map){map.repeat.set(3.4,3.4);map.needsUpdate=true}
  return map||null
 }
 const bed=new T.MeshStandardMaterial({map:ballast('asphalt_02'),normalMap:ballast('asphalt_02_nor'),
   normalScale:new T.Vector2(1.48,1.48),roughness:.93,envMapIntensity:.3,side:T.DoubleSide,color:0xc6b299})
 // Drone.mp4 1:12 to 1:24: pale crushed limestone, not brown earth. UVs in metres and the
 // tone per vertex; D.ballast knows the yard of the station.
 const stone=pbr?.get?.('gravel',{color:0xdcdcdc,scale:1,roughness:.97}),shade=new T.Color()
 if(stone)stone.vertexColors=true
 function gravel(mesh){
  const p=mesh.geometry.attributes.position,uv=new Float32Array(p.count*2),c=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),own=D.ballast?.(x,z)
   uv[i*2]=x;uv[i*2+1]=z;shade.setHex(own??0x989286)
   const k=(own==null?.93+.1*Math.sin(x*.21+Math.sin(z*.17)*2):1)/.7157
   c[i*3]=Math.min(1,shade.r*k);c[i*3+1]=Math.min(1,shade.g*k);c[i*3+2]=Math.min(1,shade.b*k)
  }
  mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));mesh.geometry.setAttribute('color',new T.BufferAttribute(c,3))
  mesh.material=stone
 }
 // Keep the strip material for the base map and every live track query.
 const saved=stone&&coveredRail(city)
 if(saved){
  for(const [mesh] of chunks)if(mesh.material===mats.rail)gravel(mesh)
  return {tick(){},count:saved}
 }
 const tiles=new Map(),crossings=new Map()
 const cell=(x,z)=>Math.floor(x/32)*4096+Math.floor(z/32)
 for(const [k,w,p,,bridge] of D.roads){
  if(bridge||k!=='road'&&k!=='path')continue
  for(let j=1;j<p.length;j++){
   const [x,z]=p[j-1],[a,b]=p[j],r=w/2+1.25
   const seg=[x,z,a-x,b-z,1/Math.max(.0001,(a-x)**2+(b-z)**2),r*r]
   for(let u=Math.floor((Math.min(x,a)-r)/32);u<=Math.floor((Math.max(x,a)+r)/32);u++)
    for(let v=Math.floor((Math.min(z,b)-r)/32);v<=Math.floor((Math.max(z,b)+r)/32);v++){
     const key=u*4096+v
     if(!crossings.has(key))crossings.set(key,[])
     crossings.get(key).push(seg)
    }
  }
 }
 function crossing(x,z){
  for(const [a,b,u,v,f,r] of crossings.get(cell(x,z))||[]){
   const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)*f))
   if((x-a-t*u)**2+(z-b-t*v)**2<r)return true
  }
  return false
 }
 let count=0
 // Shoulder of the ballast: from the edge of the bed down to the terrain.
 const shoulders=new Map()
 function shoulder(a,b,across,half,key){
  const l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(l/2))
  if(!shoulders.has(key))shoulders.set(key,[])
  const out=shoulders.get(key)
  for(const s of [-1,1]){
   const row=[]
   for(let i=0;i<=n;i++){
    const t=i/n,x=a.x+(b.x-a.x)*t+across.x*half*s,z=a.z+(b.z-a.z)*t+across.z*half*s,y=a.y+(b.y-a.y)*t
    const w=.42+.2*noise(Math.round(x*2),Math.round(z*2)),X=x+across.x*w*s,Z=z+across.z*w*s
    row.push([[x-across.x*.04*s,y+.002,z-across.z*.04*s],[X,ground(X,Z)-.03,Z],crossing(X,Z)||crossing(x,z)||span.height(x,z)>.1])
   }
   for(let i=0;i<n;i++){
    const [p,q,stop]=row[i],[u,v,end]=row[i+1]
    if(stop||end)continue
    out.push(...(s>0?[p,q,u,u,q,v]:[p,u,q,u,v,q]).flat())
   }
  }
 }
 for(const [mesh] of chunks){
  if(mesh.material!==mats.rail)continue
  if(stone)gravel(mesh);else mesh.material=bed
  const g=mesh.geometry,p=g.attributes.position,indices=g.index&&new Set(g.index.array)
  const mid=(i,j)=>new T.Vector3().fromBufferAttribute(p,i).lerp(new T.Vector3().fromBufferAttribute(p,j),.5)
  for(let i=0;i+5<p.count;i+=6){
   if(indices&&(!indices.has(i)||!indices.has(i+5)))continue
   const a=mid(i,i+1),b=mid(i+2,i+5)
   const len=Math.hypot(b.x-a.x,b.z-a.z)
   if(len<.1||len>11||a.y-ground(a.x,a.z)>.24)continue
   const dir=new T.Vector3().subVectors(b,a).normalize()
   const across=new T.Vector3(-dir.z,0,dir.x).normalize()
   const up=new T.Vector3().crossVectors(across,dir)
   // Local negative Z follows the track. Use a right-handed basis so
   // rotation preserves the rail alignment at every segment join.
   scratch.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,up,dir.clone().negate()))
   const unit=Math.max(1,Math.round(len/.653)),n=(b.y-a.y)/len
   const key=Math.floor(a.x/112)*4096+Math.floor(a.z/112)
   if(!tiles.has(key))tiles.set(key,[[],[],[],[]])
   const tile=tiles.get(key)
   // fall: how much lower the far end of a rail lies, where the track sinks into a road.
   const emit=(set,u,y,t,w,h,d,col,fall=0)=>{
    scratch.position.copy(a).lerp(b,t).addScaledVector(across,u).addScaledVector(up,y)
    scratch.scale.set(w,h,d);scratch.updateMatrix()
    const m=scratch.matrix.clone()
    if(fall)m.elements[9]+=fall
    tile[set].push([m,col])
   }
   const half=Math.hypot(p.getX(i)-p.getX(i+1),p.getZ(i)-p.getZ(i+1))/2
   if(stone)shoulder(a,b,across,half,key)
   const near=close(a.x,a.z)||close(b.x,b.z),low=t=>.14*dip(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)
   let begin=-1
   for(let j=0;j<=unit;j++){
    const t=(j+.5)/unit,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
    if(j<unit&&!crossing(x,z)&&span.height(x,z)<.15){
     if(begin===-1)begin=j
     const v=noise(x*3.1,z*2.7),sunk=low(t)
     count++
     emit(0,(v-.5)*.05,-sunk,t,1+.03*(v-.5),1,.94+.12*noise(z,x),[0x8f867c,0x7f766d,0x756b62,0xa89d90][Math.floor(v*4)])
     if(near){
      if(sunk<.02)emit(2,0,-sunk,t,1,1,1,0xffffff)
      for(let q=0;q<5;q++){
       const e=noise(x+q*7.3,z-q*3.1),f=noise(z+q*5.7,x+q*1.9),size=.018+.022*noise(x*q+1,z)
       emit(3,(e-.5)*3.05,size*.35,t+(f-.5)/unit,size*1.3,size*.8,size,[0xb7b1a5,0xa39d91,0xc7c1b5,0x928b7f][q%4])
      }
     }
    }else if(begin>=0){
     const d=(j-begin)*len*Math.hypot(1,n)/unit+.018,m=(j+begin)*.5/unit
     const from=low(begin/unit),to=low(j/unit)
     for(const side of [-.72,.72])emit(1,side,FOOT-(from+to)/2,m,1,1,d,0xffffff,to-from)
     begin=-1
    }
   }
  }
 }
 const visible=[]
 for(const tile of tiles.values())tile.forEach((list,k)=>{
  if(!list.length)return
  const m=new T.InstancedMesh(shapes[k],[sleeper,steel,steel,chips][k],list.length)
  list.forEach(([matrix,color],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,tint.setHex(color))})
  m.name=['Sleepers','Rail profiles','Rail fastenings','Loose ballast'][k]
  m.castShadow=k===1;m.receiveShadow=true;m.computeBoundingSphere()
  scene.add(m);visible.push([m,(m.boundingSphere.radius+[142,260,38,30][k])**2])
 })
 for(const list of shoulders.values()){
  if(!list.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(list,3));g.computeVertexNormals()
  const m=new T.Mesh(g,stone)
  gravel(m)
  m.name='Rub tucanika';m.receiveShadow=true;g.computeBoundingSphere()
  scene.add(m);visible.push([m,(g.boundingSphere.radius+260)**2])
 }
 function tick(x,z,h){
  for(const [m,r] of visible){
   const c=(m.boundingSphere||m.geometry.boundingSphere).center
   m.visible=(x-c.x)**2+(z-c.z)**2+h*h<r
  }
 }
 return {tick,count}
}

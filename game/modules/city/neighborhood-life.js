// Local details use the same small, occupied yard clearings as folk-yards and the
// raised shop frontage from parking.js. Never search all house parcels in a tick.
import {kerbOf} from './road-surface.js'
import {angle,toWorld} from './bingo-levels.js'
const {sin,cos,floor,abs,min,max,PI}=Math
const key=(x,z)=>floor(x/32)*1024+floor(z/32)
const hash=i=>{let n=Math.imul(i,0x9e3779b1);n=Math.imul(n^(n>>>16),0x85ebca6b);return ((n^(n>>>13))>>>0)/4294967296}
const coats=[0x524541,0xb97c4a,0x787475,0x433e3a]
const leaves=[0x916043,0xb59753,0x72613b,0x927d45,0x79583c]
function bank(spots){
 const map=new Map()
 function put(p,id,mall=false){
  const k=key(p.x,p.z)
  if(!map.has(k))map.set(k,[])
  map.get(k).push({p,id,mall})
 }
 for(let i=0;i<spots.length;i++){
  const p=spots[i]
  if((p.act==='chop'||p.act==='hang'||p.act==='dig')&&hash(i+116)<.35)put(p,i+116)
 }
 // Along the kerb, clear of car bays, the HIFA entrance and the garage ramps.
 for(const u of [-5,12,23,38,48,58]){
  const [x,z]=toWorld(u,3.1)
  put({x,z,yaw:-angle},u+9001,true)
 }
 return map
}
export function neighborhoodLife({T,D,scene,ground,reduced},spots,blocked){
 const yards=bank(spots),roads=kerbOf(D.roads)
 const root=new T.Group()
 root.userData.live=true;root.name='Ptice i avlije';root.visible=false;scene.add(root)
 function batch(geometry,limit,name,double=false){
  const m=new T.MeshStandardMaterial({roughness:.86,side:double?T.DoubleSide:T.FrontSide})
  const b=new T.InstancedMesh(geometry,m,limit)
  b.name=name;b.count=0;b.receiveShadow=true;b.frustumCulled=false
  b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.setColorAt(0,new T.Color());b.instanceColor.setUsage(T.DynamicDrawUsage)
  root.add(b);return b
 }
 const fold=new T.BufferGeometry()
 fold.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,-.5,0,.09,0,.14,.04,.5,0,.11,0,.04,.5],3))
 fold.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);fold.computeVertexNormals()
 const cats=reduced?1:3,birds=reduced?2:6
 const shapes=batch(new T.IcosahedronGeometry(.5,1),cats*24+birds*10,'Dvorišne životinje')
 const bits=batch(fold,reduced?32:80,'Opalo lišće',true)
 const color=new T.Color(),frame=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4()
 function piece(x,y,z,w,h,d,col,pitch=0,bank=0,b=shapes){
  if(b.count>=b.instanceMatrix.count)return
  part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(pitch,0,bank)
  part.updateMatrix();matrix.multiplyMatrices(frame.matrix,part.matrix)
  b.setColorAt(b.count,color.setHex(col));b.setMatrixAt(b.count++,matrix)
 }
 function pose(x,y,z,yaw){
  frame.position.set(x,y,z);frame.rotation.y=yaw;frame.updateMatrix()
 }
 const nearby=[],active=[]
 function refresh(x,z){
  active.length=nearby.length=bits.count=0
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const list=yards.get(key(x+i*32,z+j*32))
   if(!list)continue
   for(const s of list){
    const d=(x-s.p.x)**2+(z-s.p.z)**2
    if(d<31*31){s.d=d;nearby.push(s)}
   }
  }
  nearby.sort((a,b)=>a.d-b.d)
  let c=0,b=0
  for(const s of nearby.slice(0,18)){
   const {p,id,mall}=s,a=p.yaw,dx=cos(a),dz=-sin(a)
   const X=p.x-(mall?0:.38)*sin(a),Z=p.z-(mall?0:.38)*cos(a)
   const Y=ground(X,Z)
   // Check both ends and the middle of the short patrol before reserving it.
   let ok=true
   for(let n=-3;n<=3;n++){
    const u=X+n*.36*dx,v=Z+n*.36*dz
    if(roads.gap(u,v)<.65||blocked(u,v)||abs(ground(u,v)-Y)>.125){ok=false;break}
   }
   if(!ok)continue
   const cat=!mall&&hash(id+7)<.54
   if((cat?c<cats:b<birds)&&!active.some(o=>(o.X-X)**2+(o.Z-Z)**2<8)){
    active.push({id,X,Z,dx,dz,a,cat,mall,flight:s.flight??-1,site:s})
    cat?c++:b++
   }
   for(let i=0;i<6;i++){
    const seed=37*id+5*i,u=hash(seed)*1.95-.975,v=(mall?.36:0)+hash(seed+1)*.26
    const px=X+u*dx-v*dz,pz=Z+u*dz+v*dx
    if(roads.gap(px,pz)<.32||blocked(px,pz))continue
    pose(px,ground(px,pz)+(mall?.287:.012),pz,hash(seed+2)*6.28)
    const w=.055+.065*hash(seed+3)
    piece(0,0,0,w,.067,w*1.36,mall&&i===2?0xd3cbb6:leaves[(seed+1)%5],0,0,bits)
   }
  }
  bits.visible=bits.count>0
  if(bits.visible){bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true}
 }
 function cat(id,t,gait,speed){
  const coat=coats[id%4],cream=0xd6bf9b,foot=sin(gait)*speed,head=.285+.018*sin(t*2.5)
  piece(0,.202,.002,.15,.167,.417,coat)
  piece(0,.206,.141,.139,.16,.13,cream)
  piece(0,head,.202,.151,.154,.143,coat)
  piece(0,head-.019,.254,.089,.057,.062,cream)
  for(let i=-1;i<=1;i+=2){
   piece(i*.044,head+.064,.189,.046,.081,.059,coat,.25,-.31*i)
   piece(i*.034,head+.008,.264,.016,.02,.014,0x9cb15e)
   for(let j=-1;j<=1;j+=2){
    const f=foot*i*j,h=.034*max(0,cos(gait)*i*j)*speed
    piece(i*.046,.104+h*.4,j*.131+.038*f,.051,.195,.061,coat,-.42*f)
    piece(i*.046,.021+h,j*.131+.058*f+.012,.05,.044,.078,cream)
   }
  }
  let x=0,y=.211,z=-.162
  for(let k=0;k<5;k++){
   const tilt=1.17-.29*k,sw=.42*sin(t*2+k*.4),u=-sin(sw)*cos(tilt)*.066,v=cos(sw)*cos(tilt)*.066,w=-sin(tilt)*.066
   piece(x+u*.5,y+v*.5,z+w*.5,.038,.093,.04,k===4?cream:coat,-tilt,sw)
   x+=u;y+=v;z+=w
  }
 }
 function bird(t,flight,moving){
  const wing=.96*sin(t*31),peck=flight?0:max(0,sin(t*3.1))**8
  piece(0,.119,0,.133,.145,.247,0x858a90)
  piece(0,.195-.087*peck,.098+.038*peck,.088,.091,.09,0x435a5d)
  piece(0,.19-.089*peck,.149+.038*peck,.024,.02,.047,0x665243)
  piece(0,.126,-.128,.094,.029,.134,0x434953,.12)
  for(let i=-1;i<=1;i+=2){
   if(!flight)piece(i*.022,.037,.012+i*moving*.019,.013,.077,.014,0x97544c)
   const a=flight?wing:.12,b=flight?.121:.037
   piece(i*(.028+b*cos(a)),.132+b*sin(a),-.022,flight?.287:.049,.05,flight?.126:.21,0x525969,0,i*a)
  }
 }
 let t=0,prevX=Infinity,prevZ=Infinity,draw=0
 function tick(dt,x,z,alt){
  if(alt>38){root.visible=false;prevX=Infinity;return}
  t+=dt
  const moved=(x-prevX)**2+(z-prevZ)**2>9
  if(moved){refresh(x,z);prevX=x;prevZ=z}
  if(t<draw&&!moved)return
  draw=t+1/(reduced?20:40)
  shapes.count=0
  for(const s of active){
   const {id,X,Z,a,dx,dz,mall}=s
   const phase=t*(s.cat?.85:1.08)+id,walk=sin(phase),velocity=cos(phase),offset=.79*walk
   const yaw=a+1.57*Math.tanh(velocity*9),px=X+dx*offset,pz=Z+dz*offset
   const y=ground(px,pz)+(mall?.281:.005)
   if(s.cat){
    pose(px,y,pz,yaw);cat(id,phase,walk*14,abs(velocity))
   }else{
    const close=(px-x)**2+(pz-z)**2<5&&alt<2.8
    if(close&&s.flight<0)s.flight=s.site.flight=t
    // Hold above a nearby player, glide down only once the patch clears.
    if(close&&s.flight>=0&&t-s.flight>2.35)s.flight=s.site.flight=t-2.35
    if(!close&&s.flight>=0&&t-s.flight>4.7)s.flight=s.site.flight=-1
    const f=s.flight<0?0:min(1,(t-s.flight)/4.7),h=sin(PI*f)
    pose(px,y+h*3.1,pz,yaw);bird(t+id,h>.01,sin(walk*13))
   }
  }
  shapes.visible=shapes.count>0
  if(shapes.visible){shapes.instanceMatrix.needsUpdate=true;shapes.instanceColor.needsUpdate=true}
  root.visible=shapes.visible||bits.visible
 }
 return {root,tick}
}

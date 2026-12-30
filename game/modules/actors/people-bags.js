import * as T from 'three'
import {jointMatrix,JOINT} from './people-pose.js'

// Shopping bags, handbags, backpacks, phones, umbrellas, cups and trolleys. One
// instanced mesh per kind, hung on the hand or the chest of whoever carries it,
// in every drawing method. A trolley stands on the ground in front of the person.
// In the recordings the right hand holds the phone, the bag and the cup, the left
// one the umbrella.
const joints={backpack:JOINT.chest,phone:JOINT.right,shopping:JOINT.right,handbag:JOINT.right,cup:JOINT.right,tray:JOINT.right,hood:JOINT.head,umbrella:JOINT.left,cart:0}
const hash=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)}
// A soft box: rounded corners, narrower where asked, darker towards the floor.
function sack(w,h,d,taper,round,lift=0,z=0){
 const g=new T.BoxGeometry(2,2,2,4,5,3),p=g.attributes.position,colour=[]
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i),q=v.clone().clampScalar(-1+round,1-round)
  v.sub(q).normalize().multiplyScalar(round).add(q)
  const k=(v.y+1)/2,t=1-taper*k
  p.setXYZ(i,v.x*w/2*t,v.y*h/2+lift,v.z*d/2*(1-taper*1.6*k)+z)
  const s=.72+.28*k;colour.push(s,s,s)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));g.computeVertexNormals();g.deleteAttribute('uv')
 return g
}
function handle(w,h,y,z,r=.006){
 const g=new T.TorusGeometry(1,r/w*2,5,10,Math.PI).scale(w/2,h,w/2).translate(0,y,z)
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.62),3));g.deleteAttribute('uv')
 return g
}
function join(list){
 const p=[],n=[],c=[],index=[]
 for(const g of list){
  const at=p.length/3
  p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);c.push(...g.attributes.color.array)
  index.push(...Array.from(g.index.array,i=>i+at))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(index)
 return g
}
// Origin of the two bags in the hand, of the backpack between the shoulders.
const SHAPES={
 shopping:()=>join([sack(.31,.35,.15,.1,.16,-.32),handle(.13,.13,-.15,.035),handle(.13,.13,-.15,-.035)]),
 handbag:()=>join([sack(.29,.2,.12,.16,.4,-.27),handle(.17,.17,-.18,.02,.009)]),
 backpack:()=>join([sack(.29,.42,.17,.16,.55,-.2,-.085),sack(.22,.2,.08,.12,.6,-.29,-.19)])
}
// A slab of 7 by 15 cm, screen towards +z.
function slab(){
 const body=new T.BoxGeometry(.073,.152,.009),screen=new T.PlaneGeometry(.066,.143).translate(0,0,.0052)
 for(const [g,c] of [[body,[.012,.013,.016]],[screen,[.24,.33,.44]]]){
  g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},()=>c).flat(),3));g.deleteAttribute('uv')
 }
 return join([body,screen])
}
// Eight panels, slightly hollow, on a steel pole. The hand holds the lower end.
function brolly(){
 const g=new T.ConeGeometry(.52,.2,8,2,true).translate(0,.78,0),p=g.attributes.position,colour=[]
 for(let i=0;i<p.count;i++){
  const q=Math.hypot(p.getX(i),p.getZ(i))/.52
  p.setY(i,.88-.2*q*q)
  const s=.82+.18*(1-q);colour.push(s,s,s)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));g.computeVertexNormals();g.deleteAttribute('uv')
 const pole=new T.CylinderGeometry(.006,.006,.98,6).translate(0,.4,0),grip=new T.CylinderGeometry(.014,.014,.11,8).translate(0,-.04,0)
 for(const [q,c] of [[pole,.16],[grip,.05]]){q.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count*3).fill(c),3));q.deleteAttribute('uv')}
 return join([g,pole,grip])
}
function newspaper(){
 const list=[]
 for(const side of [-1,1]){
  const rect=(x,y,w,h,z,c)=>{
   const g=new T.PlaneGeometry(w,h).translate(side*x,y,z).rotateY(side*.17)
   g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(c),3));list.push(g)
  }
  rect(.106,.035,.212,.304,0,1)
  for(const face of [-1,1]){
   const z=.0015*face
   rect(.106,.154,.188,.017,z,.085);rect(.06,.086,.084,.09,z,.28)
   for(let i=0;i<14;i++)for(let j=0;j<2;j++)if(j||i>5)
    rect(.06+.094*j,.126-i*.016,.083-(i%4===3?.017:0),.004,z,.19)
  }
 }
 return join(list)
}
function cup(){
 const g=new T.CylinderGeometry(.036,.028,.08,12).translate(0,.02,0)
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.92),3));g.deleteAttribute('uv')
 return join([g])
}
// A round tray with a coffee pot, small cups and glasses, held on the flat hand.
function salver(){
 const list=[],put=(g,c)=>{g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},()=>c).flat(),3));g.deleteAttribute('uv');list.push(g)}
 const turned=(pts,x,z,c)=>put(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),28).translate(x,.036,z+.07),c)
 turned([[0,0],[.165,0],[.17,.004],[.182,.02],[.186,.02],[.176,.001],[.17,-.004],[0,-.004]],0,0,[.72,.73,.75])
 turned([[0,.004],[.03,.004],[.034,.012],[.031,.04],[.023,.056],[.025,.068],[.023,.068],[.021,.055],[0,.05]],-.05,.03,[.62,.32,.16])
 for(const [x,z] of [[.05,.06],[.075,-.02]])turned([[0,.003],[.018,.003],[.026,.02],[.031,.045],[.029,.045],[.023,.02],[0,.012]],x,z,[.95,.94,.9])
 for(const [x,z] of [[-.02,-.07],[.03,-.08]])turned([[0,.003],[.026,.003],[.029,.05],[.031,.11],[.029,.11],[.026,.012],[0,.012]],x,z,[.8,.88,.92])
 return join(list)
}
// A hood drawn over the head, open to the front, with a thick seam and folds that run
// down to the shoulders. Origin at the joint of the head, front to +z.
function cowl(){
 const g=new T.SphereGeometry(1,40,26,0,2*Math.PI,0,Math.PI*.6),p=g.attributes.position,colour=[]
 for(let i=0;i<p.count;i++){
  // The pole of the sphere points to the back, the rim looks forward.
  const x=p.getX(i),y=p.getZ(i),z=-p.getY(i),rim=Math.max(0,(z+.31)/.62+.5)
  const low=Math.max(0,-y),fold=.004*Math.sin(x*17+z*6)*(1-rim*.5)+.006*Math.sin(z*13+y*5)*low
  p.setXYZ(i,x*(.108+.034*low*low+fold),.088+y*(y>0?.142:.17)+fold-.012*rim*(y>0?1:0),z*(z<0?.128:.142)+.012-.03*low)
  const s=.78+.22*Math.max(0,y)-.3*rim*low;colour.push(s,s,s)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));g.deleteAttribute('uv')
 g.computeVertexNormals()
 // The seam follows the rim.
 const n=40,row=p.count-41,pts=[];for(let i=0;i<n;i++)pts.push(new T.Vector3(p.getX(row+i),p.getY(row+i),p.getZ(row+i)))
 const seam=new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),80,.0075,8,true);seam.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(seam.attributes.position.count*3).fill(.9),3));seam.deleteAttribute('uv')
 return join([g,seam])
}
// A supermarket trolley: a cage of rods that narrows to the front, a push bar at
// 1.02 m, a frame on four wheels. Origin on the ground below the bar, front to +z.
function trolley(){
 const list=[]
 const rod=(a,b,r=.006,c=.95)=>{
  r=Math.max(r,.0052)
  const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u),g=new T.CylinderGeometry(r,r,d.length(),5)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...u.add(v).multiplyScalar(.5).toArray())
  g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(c),3));g.deleteAttribute('uv');list.push(g)
 }
 // Corners of the basket: back wide and deep, front narrow and shallow.
 const at=(s,u,v)=>[s*((.27-.05*v)*(.86+.14*u)),(.5+.09*v)+(.93-.5-.09*v)*u,.07+.78*v*(.94+.06*u)]
 for(const s of [-1,1]){
  for(let i=0;i<=8;i++)rod(at(s,i/8,0),at(s,i/8,1),i%8?.0035:.007)
  for(let i=0;i<=12;i++)rod(at(s,0,i/12),at(s,1,i/12),i%12?.0032:.006)
  rod([s*.25,.93,.07],[s*.25,1.02,-.02],.009);rod([s*.24,.5,.09],[s*.24,.13,.05],.011);rod([s*.24,.13,.05],[s*.18,.13,.8],.011)
  for(const z of [.07,.78]){const w=new T.CylinderGeometry(.055,.055,.028,14).rotateZ(Math.PI/2).translate(s*(z<.5?.24:.18),.055,z);w.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(w.attributes.position.count*3).fill(.06),3));w.deleteAttribute('uv');list.push(w)}
 }
 for(let i=0;i<=8;i++){rod(at(-1,i/8,1),at(1,i/8,1),i%8?.0035:.007);rod(at(-1,i/8,0),at(1,i/8,0),i%8?.0035:.007)}
 for(let i=0;i<=8;i++){const u=(i/4-1);rod([u*.232,.5,.07],[u*.19,.59,.80],.0035);rod([u*.232,.5,.07],[u*.27,.93,.07],.0035)}
 rod([-.27,1.02,-.02],[.27,1.02,-.02],.016,.2)
 return join(list)
}
const TONES={
 paper:[0xf1ede1],
 umbrella:[0x1b1d22,0x27324a,0x5a2229,0x2e4538,0x3a3a40,0x7a2f45],
 cup:[0xf4f2ec],tray:[0xffffff],hood:[0x202428],cart:[0xd2d5d8],
 phone:[0xffffff],
 shopping:[0xe9e6dc,0xd7d2c4,0xb98f58,0x3d6db0,0xc63b35,0x2f7d4b,0xe8c23a,0xf0f0ee],
 handbag:[0x1c1a1c,0x4a2f22,0x7b4a2c,0x2d3040,0x6d1f28,0xa88a64],
 backpack:[0x1f2226,0x27354d,0x43474c,0x5b2a2c,0x33463a,0x3a2f52]
}
// Reading takes the hand, a bag in the other one is left out.
const HOLD=[[/News$/,'paper'],[/Phone$|Call$|^Photo$/,'phone'],[/Cart$/,'cart'],[/Umbrella$/,'umbrella'],[/Drink$|^Cup$/,'cup']]
export function holds(a){
 if(a.tray)return 'tray'
 const clip=(a.gait??a.pace)>.5?a.stepClip?.now||'':a.restClip?.now||''
 for(const [test,kind] of HOLD)if(test.test(clip))return kind
 // Both hands are busy or in the air: the bag in the hand is left out.
 if(a.known==='seated')return ''
 return a.bag&&(a.bag==='backpack'||/Bag$|^Walk|^Idle|^Stroll|^Slow|^Brisk|^Look|^Wait|^Listen/.test(clip))?a.bag:''
}
// The bar of the trolley from the middle of the person, on the hands of WalkCart.
export const CART=.44
const {sin,cos}=Math
export function baggage(scene,stock,capacity=48){
 const group=new T.Group();group.name='Torbe i ruksaci'
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0,envMapIntensity:.6,side:T.DoubleSide})
 const kinds={}
 const lit=new T.MeshBasicMaterial({vertexColors:true})
 for(const [name,shape] of Object.entries({...SHAPES,paper:newspaper,phone:slab,umbrella:brolly,cup,tray:salver,hood:cowl,cart:trolley})){
  const mesh=new T.InstancedMesh(shape(),name==='phone'?lit:material,capacity)
  mesh.name='Torbe '+name;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  mesh.castShadow=mesh.receiveShadow=true;mesh.userData.movingCaster=true
  group.add(mesh);kinds[name]=mesh
 }
 scene.add(group)
 // Where the palm and the back are, from the joints of each skeleton in the pose
 // it was made in: along the fingers, across them, out of the palm.
 const vec=(bind,j)=>new T.Vector3(...bind[j].slice(4))
 function grip(bind,hand,mirror){
  const wrist=vec(bind,hand),thumb=vec(bind,hand+1),index=vec(bind,hand+3),middle=vec(bind,hand+5)
  const along=middle.clone().add(index).multiplyScalar(.5).sub(wrist).normalize()
  const out=along.clone().cross(index.clone().sub(middle)).normalize()
  // The thumb lies on the side of the palm.
  if(out.dot(thumb.clone().sub(wrist))<0)out.negate()
  const across=along.clone().cross(out)
  return {palm:wrist.clone().addScaledVector(along,.085).addScaledVector(out,.022),screen:new T.Matrix4().makeBasis(across,along,out).setPosition(wrist.clone().addScaledVector(along,.1).addScaledVector(out,.028))}
 }
 const marks=Object.fromEntries(Object.entries(stock.poses.rigs).map(([set,rig])=>{
  const neck=vec(rig.bind,JOINT.neck),chest=vec(rig.bind,JOINT.chest)
  return [set,{right:grip(rig.bind,JOINT.right),left:grip(rig.bind,JOINT.left),head:vec(rig.bind,JOINT.head),back:new T.Vector3(0,neck.y-.05,chest.z-.115),tall:neck.y/1.5}]
 }))
 const joint=new T.Matrix4(),one=new T.Matrix4(),point=new T.Vector3(),tone=new T.Color(),turn=new T.Quaternion(),size=new T.Vector3(),up=new T.Vector3(0,1,0),along=new T.Vector3(),face=new T.Vector3(),side=new T.Vector3()
 const leftPalm=new T.Vector3()
 function hang(a,stand,lib,kind){
  const mark=marks[lib.set],mesh=kinds[kind]
  if(!mark||!mesh||mesh.count>=capacity)return
  const i=mesh.count++
  if(kind==='paper'){
   point.copy(mark.right.palm).applyMatrix4(joint).applyMatrix4(stand)
   side.subVectors(leftPalm,point)
   const width=side.length()
   side.normalize();along.set(Math.sin(a.turn)*.48,1,-Math.cos(a.turn)*.48)
   face.crossVectors(side,along).normalize();along.crossVectors(face,side)
   one.makeBasis(side,along,face).scale(size.set(Math.max(.75,Math.min(1.35,width/.36)),mark.tall,1)).setPosition(point.lerp(leftPalm,.5))
  }
  else if(kind==='hood')one.multiplyMatrices(stand,joint).multiply(joint.makeTranslation(mark.head)).multiply(joint.makeScale(mark.tall,mark.tall,mark.tall))
  else if(kind==='backpack')one.multiplyMatrices(stand,joint).multiply(joint.makeTranslation(mark.back)).multiply(joint.makeScale(mark.tall,mark.tall,mark.tall))
  else if(kind==='phone'&&/Phone$/.test(((a.gait??a.pace)>.5?a.stepClip:a.restClip)?.now||'')){
   // Reading: the screen looks at the face, whatever the wrist does.
   one.multiplyMatrices(stand,joint)
   point.copy(mark.right.palm).applyMatrix4(one);along.setFromMatrixColumn(mark.right.screen,1).transformDirection(one)
   face.set(a.x+sin(a.turn)*.08,a.y+1.58*mark.tall-(a.activity==='sit'?.4:0),a.z-cos(a.turn)*.08).sub(point).normalize()
   along.addScaledVector(face,-along.dot(face)).normalize();side.crossVectors(along,face)
   one.makeBasis(side,along,face).setPosition(point.addScaledVector(face,.012).addScaledVector(along,.03))
  }
  else if(kind==='phone')one.multiplyMatrices(stand,joint).multiply(mark.right.screen)
  else if(kind==='cart')one.makeRotationY(Math.PI-a.turn).setPosition(a.x+sin(a.turn)*CART,a.y+.008,a.z-cos(a.turn)*CART)
  else if(kind==='umbrella'||kind==='cup'||kind==='tray'){
   // Upright over the hand. A little of the sway of the arm stays in it.
   point.copy(kind!=='umbrella'?mark.right.palm:mark.left.palm).applyMatrix4(joint).applyMatrix4(stand)
   one.makeRotationY(Math.PI-a.turn).setPosition(point)
   if(kind==='umbrella')one.multiply(joint.makeRotationX(-.12+.03*Math.sin(a.id+(a.steps||0)*2*Math.PI)))
  }
  else{
   // It hangs straight down from the palm and swings a little with the step.
   point.copy(mark.right.palm).applyMatrix4(joint).applyMatrix4(stand)
   one.compose(point,turn.setFromAxisAngle(up,Math.PI/2-a.turn),size.setScalar(.92+.16*hash(a.id+87)))
   one.multiply(joint.makeRotationX(.07*Math.sin((a.steps||0)*2*Math.PI+a.id)*Math.min(1,a.pace||0)))
  }
  one.toArray(mesh.instanceMatrix.array,i*16)
  const list=TONES[kind]
  tone.setHex(kind==='hood'?a.hood:list[Math.floor(hash(a.id*3.1+5)*list.length)]).toArray(mesh.instanceColor.array,i*3)
 }
 let warm=2
 return {group,kinds,marks,
  begin(){for(const k in kinds)kinds[k].count=0},
  // Follow exactly the skeletal blend sent to the instanced crowd shader.
  posed(a,stand,lib,row,other=0,weight=0){
   if(a.hood){jointMatrix(lib,row,JOINT.head,joint,other,weight);hang(a,stand,lib,'hood')}
   const kind=holds(a);if(!kind)return
   if(kind==='paper')leftPalm.copy(marks[lib.set].left.palm).applyMatrix4(jointMatrix(lib,row,JOINT.left,joint,other,weight)).applyMatrix4(stand)
   jointMatrix(lib,row,kind==='paper'?JOINT.right:joints[kind],joint,other,weight);hang(a,stand,lib,kind)
  },
  boned(a,stand,bones,lib){
   if(a.hood){joint.fromArray(bones,16*JOINT.head);hang(a,stand,lib,'hood')}
   const kind=holds(a);if(!kind)return
   if(kind==='paper')leftPalm.copy(marks[lib.set].left.palm).applyMatrix4(joint.fromArray(bones,16*JOINT.left)).applyMatrix4(stand)
   joint.fromArray(bones,16*(kind==='paper'?JOINT.right:joints[kind]));hang(a,stand,lib,kind)
  },
  end(){for(const k in kinds){const m=kinds[k];m.visible=m.count>0||warm>0;if(m.count)for(const q of [m.instanceMatrix,m.instanceColor]){q.clearUpdateRanges();q.addUpdateRange(0,m.count*q.itemSize);q.needsUpdate=true}}if(warm)warm--}}
}

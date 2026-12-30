import {finishFacade,finishRow} from './facade-finish.js'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fittings} from './square-kit.js'
import {angle,site} from './mosque-shell.js'
import {movingDoor,doorBell,swing} from './doors.js'
// Rear elevation from the player's photograph. All coordinates are in the
// mosque frame. The public street is on the opposite face of the building.
export function portico({T,scene,D,pbr},base,level){
 const g=fittings(T,scene,'Islamski centar · avlija',115.63,base,-305.72,angle)
 const {box,metal,post,bulb}=g
 const stone=0xcab397,trim=0xf5f0e4,ivory=0xe9e0d7,drip=0x534139,
  jamb=0xa7a9a3,glass=0x37424b,oak=0x633b29,gold=0xba915b
 // The gallery rises above a sheltered landing. Extrusions follow the
 // curved plan, including the actual reveals and the projecting eaves.
 const zv=x=>-20.55+.0345*x*x
 const lime=[],pane=[],zinc=[],shafts=[]
 const tread=(...args)=>g.part('limestone',...args)
 // Continuous cylindrical UVs in metres. The small changes of radius
 // form drip edges and a shadow line under each capital.
 function column(x,z){
  const profile=[[.255,3.08],[.255,3.26],[.244,3.286],[.224,3.30],[.221,3.324],
   [.221,6.53],[.226,6.548],[.226,6.592],[.251,6.603],[.26,6.629],[.313,6.66],[.315,6.754]]
  const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48)
  const {uv,position}=geo.attributes,tones=[]
  for(let i=0;i<uv.count;i++){
   const h=position.getY(i)
   uv.setXY(i,uv.getX(i)*1.389+x,h+z)
   const stain=.99-.27*Math.exp(-Math.max(0,h-3.23)*3)-.18*Math.exp(-Math.abs(h-6.58)*9)
   tones.push(stain,stain,stain)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  shafts.push(geo.translate(x,0,z))
 }
 // Keep front and rear faces close to the same arc as the jambs.
 const split=new TessellateModifier(.69,9)
 const bend=(surface,offset)=>{
  const geom=split.modify(surface)
  const p=geom.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+zv(p.getX(i))+offset)
  // Transform the original face normals with the inverse transpose of
  // z += .0345*x*x. Adjacent triangles then reflect one continuous arc.
  const n=geom.attributes.normal
  for(let i=0;i<n.count;i++){
   const x=n.getX(i)-.069*p.getX(i)*n.getZ(i),y=n.getY(i),z=n.getZ(i)
   const inv=1/(Math.hypot(x,y,z)||1)
   n.setXYZ(i,x*inv,y*inv,z*inv)
  }
  return geom
 }
 function opening(x,sill,spring,w,r){
  const shape=new T.Shape()
  shape.moveTo(x-w,sill);shape.lineTo(x-w,spring)
  if(r>0)shape.absellipse(x,spring,w,r,Math.PI,0,true,0)
  else shape.lineTo(x+w,spring)
  shape.lineTo(x+w,sill);shape.closePath()
  return shape
 }
 function extrude(shape,d){
  return new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:16})
 }
 function slab(width,h,t,offset,back,parts){
  const p=new T.Shape()
  p.moveTo(-width,back)
  for(let i=-48;i<=48;i++){
   const x=width*i/48
   p.lineTo(x,zv(x)+offset)
  }
  p.lineTo(width,back);p.closePath()
  parts.push(extrude(p,t).rotateX(Math.PI/2).translate(0,h+t,0))
 }
 // A solid plinth underneath each flight. The narrow front lip casts a shadow.
 const block=(u,v,w,d)=>D.blocks.push([[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>site(u+i*w/2,v+j*d/2)),0])
 // Only the walking player's stair solver overrides this solid.
 block(0,-16.68,11.3,16.02)
 block(0,-23.43,15.72,2.51)
 for(let i=0;i<21;i++){
  const v=-25.14+.32*i,w=i<10?15.8:11.33,h=.11+(i+1)*.18
  tread(0,-.302,v,w,h+.302,.321,i%3?stone:0xc1a689)
  tread(0,h-.049,v-.158,w+.016,.048,.068,0xe0cbad)
  box(0,h-.083,v-.164,w,.015,.013,0x775942)
  // Carry each narrow joint from tread to riser.
  for(let a=-7;a<=7;a++){
   const x=(a+i%2*.5)*1.06
   if(Math.abs(x)<w*.5){
    box(x,h-.17,v-.162,.012,.122,.012,0x91806b)
    box(x,h-.003,v,.009,.006,.315,0x8f7f6d)
   }
  }
 }
 function rail(u,i,j,picket){
  const z=-25.3+.32*i,h=.11+.18*(i+1),n=j-i
  for(let k=0;k<n;k++){
   if(!picket&&k%4&&k<n-1)continue
   const x=u+(picket?.016:0)
   post(x,h+.18*k,z+.32*k+.16,picket?.044:.065,1.021,picket?.044:.065,trim)
   if(!picket||!(k%3))post(x,h+.18*k,z+.32*k+.16,.115,.088,.115,jamb)
  }
  for(const y of (picket?[.245,1.024]:[1.024])){
   metal(u,h+(n-1)*.09+y-.038,z+.16*n,.077,.078,n*.3672,trim,0,-Math.atan2(.18,.32))
  }
 }
 for(const k of [-1,1]){
  rail(k*.41,0,21,false);rail(k*7.71,0,10,true);rail(k*5.49,10,21,true)
  box(k*6.64,-.302,-17.6,2.25,2.212,9,stone)
  box(k*6.64,1.91,-17.55,2.26,.112,9.12,ivory)
  for(const y of [2.071,2.943])box(k*6.68,y,-21.961,2.28,.083,.087,trim)
  for(let i=0;i<14;i++)post(k*(5.58+i*.165),2.105,-21.96,.042,.866,.042,trim)
  box(k*7.7,1.964,-17.5,.145,1.08,8.9,trim)
  box(k*6.65,2.02,-17.62,2.15,1.87,6.15,ivory)
  box(k*6.65,3.85,-17.6,2.267,.155,6.25,trim)
  // Pierced stone guard on the upper landing, returned across the ends.
  function guard(x,z,dx,dz,n){
   const length=Math.hypot(dx,dz),a=Math.atan2(-dz,dx),span=length/n
   for(const y of [4,4.89])box(x+dx/2,y,z+dz/2,length+.128,.116,.172,trim,a)
   for(let j=0;j<=n;j++){
    const u=x+dx*j/n,v=z+dz*j/n
    box(u,4,v,.109,.91,.141,trim,a)
    if(j===n)continue
    for(const sign of [-1,1]){
     const t=(.5+sign*.214)/n
     for(const up of [-1,1]){
      const rise=.38,run=span*.428
      box(u+dx*t,4.466+up*.19,v+dz*t,Math.hypot(run,rise),.071,.088,trim,a,0,-sign*up*Math.atan2(rise,run))
     }
    }
   }
  }
  guard(k*7.69,-20.61,0,6.078,9)
  guard(k*5.59,-20.61,k*2.1,0,3)
  for(const z of [-19.45,-15.08]){
   column(k*4.98,z)
   post(k*4.98,3.09,z,.511,.204,.511,drip)
   post(k*4.98,6.66,z,.64,.097,.64,trim)
  }
 }
 const shaftMat=new T.MeshStandardMaterial({color:0xe4dfd5,vertexColors:true,roughness:.8})
 finishFacade(T,pbr,shaftMat,'concrete_weathered',.48,true)
 const pillars=g.mesh(mergeGeometries(shafts),shaftMat,0,0,0)
 pillars.castShadow=true;pillars.name='Harem / columns'
 tread(0,-.34,-14.208,11.27,level+.34,8.741,stone)
 for(let j=-5;j<=5;j++)box(j*1.012,level-.003,-16.012,.009,.006,5.123,0x9f896e)
 for(let j=1;j<=5;j++)box(0,level-.003,-18.58+j*.944,11.268,.007,.009,0x9f896e)
 // Open central doorway. Darkened side bays, wood-framed arched transoms.
 for(const k of [-1,1]){
  box(k*4.525,level,-11.535,6.956,3.09,3.89,ivory)
  box(k*1.112,level,-13.56,.147,2.49,.332,oak)
  metal(k*1.043,level+.721,-13.484,.031,.46,.062,gold)
  for(let j=0;j<4;j++){
   const x=k*(1.893+1.41*j)
   pane.push(extrude(opening(x,4.14,5.62,.569,.802),.089).translate(0,0,-13.539))
   box(x,4.106,-13.646,1.223,.103,.262,trim)
   metal(x,4.145,-13.612,.052,1.46,.06,jamb)
   metal(x,5.576,-13.596,1.162,.044,.06,jamb)
   for(const d of [-1,1])metal(x+d*.576,4.135,-13.574,.059,1.502,.153,jamb)
   const pts=Array.from({length:25},(_,i)=>new T.Vector3(x+.58*Math.cos(i*Math.PI/24),5.62+.808*Math.sin(i*Math.PI/24),-13.594))
   zinc.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),30,.038,7,false))
  }
 }
 box(0,6.109,-13.516,2.116,.813,.32,oak)
 box(0,6.186,-13.693,2.231,.631,.03,0x392c27)
 for(let i=0;i<19;i++){
  const a=Math.PI*i/18
  box(1.11*Math.cos(a),6.119+.445*Math.sin(a),-13.771,.155,.105,.101,gold,0,0,a)
 }
 for(let i=-3;i<=3;i++)bulb(i*1.936,6.639,-16.82,.238,.071,.238,0xffecbe)
 // The photograph shows five arched lights flanked by dark rectangular
 // windows, with a narrow band of glazing below the white spandrel.
 const front=new T.Shape()
 front.moveTo(-8.31,7.61)
 for(let j=1;j<=48;j++)front.lineTo(8.31*(j/24-1),7.61)
 for(let j=48;j>=0;j--)front.lineTo(8.31*(j/24-1),10.438)
 front.closePath()
 function window(x,sill,spring,w,r){
  front.holes.push(opening(x,sill,spring,w,r))
  pane.push(bend(extrude(opening(x,sill-.04,spring+.048,w+.035,r),.042),.163))
  const a=-Math.atan(.069*x)
  for(const k of [-1,1]){
   const t=x+k*(w-.029)
   metal(t,sill,zv(t)+.09,.062,spring-sill,.115,jamb,-Math.atan(.069*t))
  }
  if(r){
   const pts=Array.from({length:25},(_,i)=>{
    const u=x+(w-.025)*Math.cos(i*Math.PI/24)
    return new T.Vector3(u,spring+(r-.025)*Math.sin(i*Math.PI/24),zv(u)+.083)
   })
   zinc.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),30,.038,7,false))
  }else for(let j=-2;j<=2;j++){
   const u=x+j*w*.333
   metal(u,sill,zv(u)+.101,.044,spring-sill,.075,jamb,-Math.atan(.069*u))
  }
  box(x,sill-.044,zv(x)-.018,2*w/Math.cos(a),.059,.27,trim,a)
 }
 for(let i=-2;i<=2;i++)window(i*1.516,7.761,8.781,.637,.657)
 for(const k of [-1,1])window(k*5.97,7.761,9.348,1.992,0)
 lime.push(bend(extrude(front,.302),-.079))
 slab(8.377,6.746,.263,-.197,-9.738,lime)
 slab(8.361,7.577,.085,-.175,-9.738,lime)
 slab(8.367,10.421,.139,-.188,-9.738,lime)
 slab(8.409,10.557,.077,-.247,-9.738,zinc)
 // Fit a ruled apron between the bowed gallery and the main drum. A
 // rectangular back edge here used to leave daylight under the flashing.
 const folds=[],idx=[]
 for(let i=-48;i<=48;i++){
  const x=i*8.38/48,end=-Math.sqrt(8.772**2-x*x)
  const n=folds.length/3
  folds.push(x,10.637,-9.794,x,10.96,end,x,10.72,end,x,10.424,-9.794)
  if(i>-48)for(const [a,b] of [[0,1],[2,3],[3,0]])idx.push(n+a-4,n+b-4,n+a,n+a,n+b-4,n+b)
  if(Math.abs(i)===48)idx.push(n,n+1,n+2,n,n+2,n+3)
  if(i%4)continue
  const front=zv(x)-.167
  metal(x,10.632,(front-9.794)/2,.031,.049,-9.794-front,0x576762)
  metal(x,10.793,(end-9.794)/2,.031,.049,Math.hypot(end+9.794,.323),0x576762,0,-Math.atan2(.323,end+9.794))
 }
 const flashing=new T.BufferGeometry()
 flashing.setAttribute('position',new T.Float32BufferAttribute(folds,3));flashing.setIndex(idx);flashing.computeVertexNormals()
 const apron=g.mesh(flashing,new T.MeshStandardMaterial({color:0x7b8984,roughness:.48,metalness:.39,side:T.DoubleSide}),0,0,0)
 apron.castShadow=true;apron.name='Spoj galerije i kupole'
 // Folded weather lip follows the full curved parapet.
 const lip=Array.from({length:65},(_,i)=>{
  const x=(i-32)*8.399/32
  return new T.Vector3(x,10.594,zv(x)-.259)
 })
 zinc.push(new T.TubeGeometry(new T.CatmullRomCurve3(lip),66,.065,6,false))
 // Leave enough space behind the dark panes for a recessed frame.
 box(0,6.945,-12.81,16.57,3.492,6.087,ivory)
 for(let j=-9;j<=9;j++){
  const x=j*.853,a=-Math.atan(.069*x)
  box(x,6.984,zv(x)+.086,.859/Math.cos(a),.606,.17,glass,a)
  const u=x+.4265
  metal(u,6.983,zv(u)-.021,.047,.61,.114,jamb,-Math.atan(.069*u))
 }
 for(const k of [-1,1]){
  box(k*8.148,-.272,-13.003,.348,10.823,6.61,ivory)
  box(k*8.152,6.94,-16.971,.33,3.497,2.69,ivory)
 }
 for(const [batch,color,r,m,name] of [[lime,trim,.88,.0,'Galerija'],[pane,0x384c57,.142,.42,'Lučni prozori'],[zinc,0x7f898a,.37,.48,'Opšavi']]){
  const geo=mergeGeometries(batch.map(g=>g.index?g.toNonIndexed():g))
  const mat=new T.MeshStandardMaterial({color,roughness:r,metalness:m,envMapIntensity:m>.4?1.41:.53})
  if(batch===lime)finishFacade(T,pbr,mat,'curb_concrete',.37)
  const obj=g.mesh(geo,mat,0,0,0)
  obj.castShadow=true;obj.name=name
 }
 // The single large dome over the stairs, radius 2.706 at v -16.29, is gone. The
 // aerial photograph and the drone film show seven small ribbed caps in an arc,
 // see caps in mosque-body.js. The middle one stands on this roof.
 // Two independent leaves. Swing out into the portico, hold open through
 // the threshold and close once the approach is clear on both sides.
 const leaves=[]
 for(const k of [-1,1]){
  const leaf=fittings(T,g.root,'Kapija',k*1.026,level,-13.783)
  const u=-k*.504
  for(const x of [0,-k*1.008])leaf.box(x,.012,0,.078,2.156,.091,oak)
  for(const y of [.02,.72,1.991,2.112])leaf.box(u,y,0,1.013,.084,.087,oak)
  leaf.box(u,.095,0,.934,.626,.065,0x503326)
  for(const d of [-1,1]){
   for(const sx of [-1,1])leaf.box(u+sx*.371,.169,d*.044,.038,.477,.034,0x8d6445)
   for(const y of [.153,.644])leaf.box(u,y,d*.044,.767,.033,.033,0x8d6445)
   for(const r of [0,Math.PI/4]){
    leaf.box(u,.264,d*.053,.279,.279,.026,0x805033,0,0,r)
    leaf.metal(u,.311,d*.071,.185,.185,.018,gold,0,0,r)
   }
   leaf.post(-k*.878,.865,d*.105,.033,.25,.033,gold)
   for(const y of [.892,1.096])leaf.metal(-k*.878,y,d*.066,.037,.033,.094,gold)
  }
  for(let i=-3;i<=3;i++){
   const x=u+i*.129
   leaf.metal(x,.763,0,.022,1.237,.024,0x433b2c)
   for(const side of [-1,1])leaf.metal(x,1.263,0,.021,.282,.024,gold,0,0,.497*side)
  }
  for(const y of [.176,.988,1.763])leaf.post(0,y,0,.107,.164,.107,gold)
  leaves.push([movingDoor(leaf.finish()),k])
 }
 // Opens for whoever comes within 5.8 m, on foot or with the camera of the free flight.
 let wide=0
 const bell=doorBell(scene,...new T.Vector3(0,level+1.1,-13.783).applyMatrix4((g.root.updateWorldMatrix(true,false),g.root.matrixWorld)).toArray())
 g.root.userData.gates=(u,v,dt,alt=0)=>{
  const d=Math.hypot(u,v+13.783,Math.max(0,alt-6)),w=Math.min(1,Math.max(0,(5.8-d)/3.4)),was=wide
  wide=swing(wide,w*w*(3-2*w),dt)
  if(wide===was&&wide===0)return
  bell(wide)
  for(const [leaf,k] of leaves)leaf.rotation.y=-k*wide*1.584
 }
 const root=finishRow(T,pbr,g.finish())
 const steps=root.children.find(o=>o.name.endsWith(' / limestone'))
 if(steps)steps.material=finishFacade(T,pbr,new T.MeshStandardMaterial({roughness:.79}),'curb_concrete',.64)
 return root
}
import {addFixture} from './fixture-lights.js'

// Three cut-flower varieties. Metric blades curve
// out from a common calyx. Alternate the whorls to keep the centre closed.
function blossom(T,species){
 const p=[],shade=[],ix=[]
 const rose=species===0,tulip=species===1
 for(let layer=0;layer<(rose?3:2);layer++){
  const count=rose?7-layer:tulip?3:10-layer
  for(let j=0;j<count;j++){
   const a=j*2*Math.PI/count+layer*(tulip?Math.PI/3:1.39)
   const s=Math.sin(a),c=Math.cos(a),start=p.length/3
   const rows=tulip||rose&&layer===0?4:3
   for(let i=0;i<=rows;i++){
    const t=i/rows,bow=Math.sin(t*Math.PI)
    const r=(rose?.044-layer*.016:tulip?.031-layer*.009:.063-layer*.015)*t+bow*(tulip?.02:.006)
    const h=rose?t*(.031+layer*.013):tulip?t*(.068-layer*.007):.016*t+.012*bow
    const w=(rose?.022-layer*.005:tulip?.026:.012)*Math.sin(t*2.17+.17)
    for(let k=-1;k<=1;k++){
     const u=k*w+layer*.003*t
     const lip=k*k*t*t
     p.push(r*c-u*s,h-.009*lip+.004*Math.sin(a*4.2)*t+.004*k*k*bow,r*s+u*c)
     const tone=.45+.63*t-.096*layer+.092*k*bow
     shade.push(tone,tone*.971,tone*.952)
    }
    if(i)for(let k=0;k<2;k++){
     const l=start+(i-1)*3+k
     ix.push(l,l+1,l+3,l+3,l+1,l+4)
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 geo.setIndex(ix);geo.computeVertexNormals()
 return geo
}

export function sekaAtelier(T,scene,g){
 const {box,metal,post,part}=g
 const groups=[[],[],[]],pollen=[],stems=[]
 let blooms=0
 const helper=new T.Object3D()
 const green=0x254b40,ivory=0xf0e4c9,bronze=0xbc9059
 const rose=0xcc3860
 function put(list,x,y,z,w,h,d,yaw,tip,c){
  helper.position.set(x,y,z);helper.scale.set(w,h,d)
  helper.rotation.set(tip,yaw,0,'YXZ');helper.updateMatrix()
  list.push([helper.matrix.clone(),c])
 }
 const start=new T.Vector3(),end=new T.Vector3(),up=new T.Vector3(0,1,0)
 function stem(x,y,z,dx,h,dz,w){
  start.set(x,y,z);end.set(dx,h,dz)
  helper.position.copy(start).addScaledVector(end,.5)
  helper.scale.set(w,end.length(),w)
  helper.quaternion.setFromUnitVectors(up,end.normalize())
  helper.updateMatrix()
  stems.push([helper.matrix.clone(),0x446037])
 }
 function cut(x,y,z,scale,c){
  const id=blooms++,a=2.399964*id,tip=.437+.396*Math.sin(a*.271)
  const style=c===0xfff5d9||c===0xffdfae?2:c===0xbb82d5||c===0xff806a?1:0
  const f=scale*(.97+.17*Math.sin(a*1.21))
  put(groups[style],x,y,z,f,f,f,a,tip,c)
  if(style===2){
   const r=.023*f
   put(pollen,x+r*Math.sin(a)*Math.sin(tip),y+r*Math.cos(tip),z+r*Math.cos(a)*Math.sin(tip),.033*f,.023*f,.033*f,a,tip,0xe8a039)
  }
 }
 // The display rests directly behind the glazing and sits over its plinth.
 // There is no merchandise in the door, customer route or till queue.
 for(const k of [-1,1]){
  const x=k*1.92,v=4.87
  box(x,.297,v,2.063,.081,.215,0xb99265)
  for(const u of [-.698,-.237,.237,.698]){
   const a=x+u
   part('pot',a,.378,v,.179,.302,.179,u<0?green:ivory)
   post(a,.635,v,.189,.018,.189,bronze)
   post(a,.68,v,.168,.007,.168,0x45392b)
   for(let j=0;j<9;j++){
    const t=j*2.4,s=.087*Math.sin(t),z=.043*Math.cos(t),h=.282+.052*Math.cos(t*3)+u*.122
    stem(a,.674,v,s,h,z,.006)
    g.leaf(a+s*.66,.69+h*.37,v+z,.028,.112,.039,0x4f793a,t,.56)
    cut(a+s,.671+h,v+z,.73,[rose,0xffdfae,0xf6b4be,0xbb82d5][(u>0?2:0)+(k>0?1:0)])
   }
  }
 }
 // Powder-coated roll rack under the back-wall sign.
 for(const x of [-2.398,-.385])metal(x,.11,1.478,.039,1.544,.038,green)
 for(const y of [.246,.685,1.182,1.549])metal(-1.392,y,1.493,2.067,.032,.042,green)
 for(let i=0;i<12;i++){
  const x=-2.251+i*.156
  const c=[0xb04957,0xd3b370,0xe4d7bb,0x668778,0x794053,0xdf977b][i%6]
  post(x,1.267,1.485,.197,.103,.197,c,0,0,Math.PI/2)
  for(const k of [-1,1])post(x+k*.054,1.312,1.485,.206,.009,.206,ivory,0,0,Math.PI/2)
  box(x,1.024+.081*(i%3),1.584,.043,.318-.081*(i%3),.006,c)
 }
 // Working surface. A partly wrapped spray, tie, card, paper and scissors.
 for(let i=0;i<4;i++)box(1.335,1.022+i*.004,3.172,.531,.004,.442,i%2?0xd7bc8a:ivory,i*.066)
 for(let i=-2;i<=2;i++){
  const z=3.167+i*.018
  box(1.31,1.042,z,.36,.008,.007,0x4a6c31,-i*.147)
  cut(1.473,1.049,z+i*.023,.584,i%2?rose:0xf6b4be)
 }
 box(1.211,1.046,3.166,.031,.011,.086,rose)
 for(const k of [-1,1]){
  box(1.21+k*.021,1.054,3.199,.019,.009,.086,rose,k*.626)
  metal(1.647+k*.011,1.026,3.228,.008,.009,.143,0xbbbbbb,k*.229)
  part('pot',1.647+k*.026,1.022,3.315,.045,.016,.047,green)
  post(1.647+k*.026,1.036,3.315,.027,.003,.032,ivory)
 }
 metal(1.647,1.03,3.237,.013,.011,.013,bronze)
 for(let i=0;i<5;i++)box(2.267,1.022+i*.009,3.261,.157,.009,.115,i%2?green:ivory,i*.082)
 // Counter trims, payment terminal and chamfered drawer pulls.
 box(1.479,.162,3.56,1.877,.048,.05,bronze)
 box(1.479,.914,3.555,1.877,.033,.049,bronze)
 for(const x of [1.146,1.812]){
  box(x,.43,2.864,.609,.452,.016,0x395c4d)
  metal(x,.772,2.843,.193,.023,.044,bronze)
 }
 box(1.962,1.021,3.388,.156,.04,.174,0x273639)
 box(1.962,1.062,3.35,.116,.005,.069,0x79b1ac)
 for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)
  box(1.962+.041*i,1.062,3.406+j*.023,.029,.006,.016,j===2&&i===1?0x769f81:ivory)
 for(const [u,v] of [[-1.836,3.0],[1.836,3.0],[0,4.266]]){
  const [x,y,z]=g.position(u,v,2.679)
  addFixture(scene,new T.Vector3(x,y,z),0xffe8ca,2.917,1.85,.42)
 }
 return {cut,stem,finish(){
  const petal=new T.MeshStandardMaterial({roughness:.69,vertexColors:true,side:T.DoubleSide,envMapIntensity:.72})
  const simple=new T.MeshStandardMaterial({roughness:.73,envMapIntensity:.51})
  function batch(list,geo,mat,name){
   const o=new T.InstancedMesh(geo,mat,list.length),color=new T.Color()
   for(let i=0;i<list.length;i++){
    o.setMatrixAt(i,list[i][0]);o.setColorAt(i,color.set(list[i][1]))
   }
   o.name='Seka · '+name;o.receiveShadow=true;g.root.add(o)
   return o
  }
  const near=groups.map((rows,i)=>batch(rows,blossom(T,i),petal,['ruže','tulipani','gerberi'][i]))
  near.push(batch(pollen,new T.SphereGeometry(.5,12,8),simple,'prašnici'))
  const shoots=batch(stems,new T.CylinderGeometry(.5,.5,1,8,1,true),simple,'stabljike')
  const detail=g.root.userData.detail
  g.root.userData.detail=d=>{
   detail(d)
   // The whole display is a few ten thousand triangles: the real petals stay as far as it is seen.
   for(const o of near)o.visible=d<43**2
   shoots.visible=d<36**2
  }
  g.root.userData.detail(0)
 }}
}

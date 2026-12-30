// Additional relief on the existing 2026 survey. Both roots follow the history viewer.
import {placeFrame,placeBatch} from './place-layers.js'
import {at as chapel,court,level,size as chapelSize} from './school-chapel.js'
import {frame,size} from './school-block.js'
import {kit} from './school-kit.js'

const {cos,sin,PI,atan2,hypot}=Math
const oldStone=0xbab2a3,limestone=0xe5d6ba,iron=0x484745,tin=0x8c8d88
const installed=new WeakSet()
function frameOf(f){return placeFrame(f.x,f.z,-atan2(f.s,f.c))}

// Foliage is a tuft of bent, folded leaves, lit from both sides. No billboards.
function flowerBorder(T,parent,plants){
 const pos=[],cols=[],ix=[],tone=new T.Color()
 const pt=(p,c,w)=>{
  pos.push(...p);tone.setHex(c);cols.push(tone.r*w,tone.g*w,tone.b*w)
 }
 for(let i=0;i<14;i++){
  const a=i*2.4,l=.11+.135*(.5+sin(17*i)*.5),u=l*cos(a),v=l*sin(a)
  const x=-.033*sin(a),z=.033*cos(a),h=.232+.067*cos(i*13)
  const k=pos.length/3,c=[0x66843e,0x577237,0x486632][i%3]
  pt([0,0,0],c,.39)
  pt([u*.6+x,h*.78,v*.6+z],c,.91)
  pt([u*.63,h*.92,v*.63],c,1.1)
  pt([u*.6-x,h*.78,v*.6-z],c,.87)
  pt([u,h*.71,v],c,.99)
  ix.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
 }
 for(let j=0;j<3;j++){
  const a=j*2.4,x=.088*cos(a),z=.088*sin(a),h=.28+.06*cos(j*4)
  const k=pos.length/3,c=[0xd98263,0xffefd0,0xad3e36][j]
  pt([x-.005,.103,z],0x546832,.7);pt([x+.005,.103,z],0x546832,.7)
  pt([x,h,z],0xceb95b,1);ix.push(k,k+1,k+2)
  for(let i=0;i<10;i++){
   const r=i%2?.047:.032
   pt([x+r*cos(i*PI/5),h+(i%2?.027:.015),z+r*sin(i*PI/5)],c,i%2?1:.75)
   ix.push(k+2,k+3+(i+1)%10,k+3+i)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
 const mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide}),plants.length)
 const o=new T.Object3D()
 plants.forEach(([x,y,z],i)=>{
  o.position.set(x,y,z);o.rotation.y=i*2.398;o.scale.setScalar(.86+.19*sin(13*i));o.updateMatrix()
  mesh.setMatrixAt(i,o.matrix)
 })
 mesh.name='Cvjetna bordura';mesh.receiveShadow=true;mesh.computeBoundingSphere();parent.add(mesh)
}

function chapelCourt(city){
 const b=placeBatch(city,city.scene,'Kapelica sv. Ante Padovanskoga · prilaz i pročelje')
 const F=frameOf(chapel),{w,l}=chapelSize,Y=b.grade(F,0,3)+level
 const W=placeFrame(0,0,0),plants=[]
 const [[x0,z0],,[x1,z1]]=court,mid=(x0+x1)/2
 // The six pairs of large slabs on the existing court leave a central clear walk.
 for(const sign of [-1,1]){
  const z=sign===-1?z0:z1
  for(let i=0;i<15;i++){
   const x=x0+.59+i*(x1-x0-1.18)/14,y=b.grade(W,x,z)+level
   b.box(W,x,y-.031,z-sign*.236,.982,.111,.108,oldStone)
   b.box(W,x,y-.031,z+sign*.16,.982,.118,.104,oldStone)
   b.box(W,x,y-.016,z-sign*.04,.995,.057,.302,0x564636)
   for(const k of [-.32,0,.32])plants.push([x+k,y+.009,z-sign*(.04+.03*sin(i+k))])
  }
  // Raised terracotta planters flank the step at the chapel door.
  for(const [v,r,h,c] of [[.109,.45,.22,0x935038],[.239,.524,.066,0xb56c47],[.283,.42,.032,0x463b30]]){
   b.box(F,sign*1.392,Y+v,l+.436,r,h,r,c,0,true)
  }
  for(let i=0;i<3;i++){
   const [x,z]=F.at(sign*1.392+.109*cos(i*2.094),l+.436+.109*sin(i*2.094))
   plants.push([x,Y+.298,z])
  }
  // Stone returns at the corners and a horizontal drip edge above the dark plinth.
  for(let j=0;j<9;j++){
   if(sign>0&&j===4)continue
   b.box(F,sign*(w-.115),Y+.517+j*.316,l+.023,j%2?.228:.304,.299,.075,j%2?limestone:0xe0cfad)
  }
  b.box(F,sign*(w+.013),Y+.305,0,.119,.086,l*2+.087,limestone)
  b.box(F,sign*(w+.009),Y+3.256,0,.139,.087,l*2+.09,limestone)
  const side=placeFrame(...F.at(sign*w,0),F.a-sign*PI/2)
  for(const u of [-1.45,0,1.45]){
   b.box(side,u,Y+1.176,.013,.598,.093,.161,oldStone)
   for(const a of [-1,1])b.box(side,u+a*.236,Y+1.812,-.009,.064,1.236,.113,limestone)
   for(let j=0;j<12;j++){
    const a=j*PI/12,q=(j+1)*PI/12
    b.rail(side,u+.236*cos(a),Y+2.42+.236*sin(a),-.012,u+.236*cos(q),Y+2.42+.236*sin(q),.073,limestone)
   }
  }
  const e=sign*(w+.166)
  b.box(F,e,Y+1.521,-2.429,.091,3.163,.091,tin,0,true)
  for(const h of [.348,1.8,3.036])b.box(F,e-.091*sign,Y+h,-2.429,.236,.035,.142,iron)
  b.box(F,e,Y+3.118,-2.429,.147,.292,.152,tin)
 }
 // Low granite threshold with closed riser across the final paving joint.
 b.box(F,0,Y-.039,l+.232,1.944,.165,.444,0x926e5c)
 b.box(F,0,Y+.049,l+.44,1.962,.026,.047,0xba9076)
 flowerBorder(city.T,b.group,plants);b.finish()
}

function schoolGround(city){
 const b=placeBatch(city,city.scene,'Prva osnovna škola · zapadni trijem i školsko dvorište')
 const F=frameOf(frame),A=size.annex.s[0],W=placeFrame(...F.at(A,0),F.a+PI/2)
 const lift=city.D?.grid?kit(city,frame).seat(10,0):0
 const h=(u,v)=>b.grade(F,u,v)+.184
 const plants=[]
 // The western porch faces the chapel. Model the voussoirs along the elliptical arch.
 for(const [i,[p,q]] of [[-10.35,-7.45],[-5,-1.8],[-.1,2.3]].entries()){
  const m=(p+q)/2,r=(q-p)/2+.121,y=6.85+lift,Y=h(A,m)
  const arc=t=>[m+r*cos(t),y+1.271*sin(t)]
  for(let j=0;j<21;j++){
   const [a,c]=arc((j+.038)*PI/21),[d,e]=arc((j+.962)*PI/21)
   b.rail(W,a,c,.124,d,e,j===10?.196:.135,j===10?0xdcc8a4:0xdcb99a)
  }
  for(const a of [p-.108,q+.108]){
   const step=(y-Y)/6
   for(let j=0;j<6;j++)b.box(W,a,Y+(j+.5)*step,.115,.187,step-.012,.078,j%2?0xd9b599:0xd6ad92)
   b.box(W,a,y-.07,.133,.344,.112,.172,limestone)
   b.box(W,a,Y+.244,.116,.31,.467,.191,oldStone)
  }
  // Side lights in the recess. Leave the existing leaf and transom visible.
  const wall=i===0?-1.642:-.939
  for(const s of [-1,1]){
   const x=m+s*(i===0?.844:1.002)
   b.box(W,x,Y+1.18,wall,.163,2.316,.108,0x675e57)
   b.box(W,x,Y+1.246,wall+.061,.101,1.841,.047,0x56686d)
   for(let n=1;n<4;n++)b.box(W,x,Y+.339+.46*n,wall+.094,.157,.041,.037,tin)
  }
  b.box(W,m,Y+2.351,wall,i===0?1.851:2.152,.107,.104,0x504a44)
  b.box(W,m,Y+.029,.677,q-p-.348,.049,.48,0x736d5c)
  for(let j=-4;j<5;j++)b.box(W,m+j*.182,Y+.057,.677,.022,.013,.411,0x504a45)
 }
 // Pave the grass gap between the north doorway and the access lane.
 for(let j=0;j<8;j++){
  const t=-10.853+j*.7
  for(let i=0;i<5;i++){
   const u=A-.358-i*.704
   b.box(F,u,h(u,t)-.054,t,.7,.126,.695,(i+j)%3?0xb6b1a5:0xb2aa9d)
  }
 }
 // Recessed joint and step nosings run across the main canopy, always clear of the doors.
 const rise=(size.canopy.floor+lift-h(8,7))/3
 for(let j=0;j<3;j++){
  const y=size.canopy.floor+lift-rise*j
  b.box(F,6.1+j*.165,y+.008,6.9+.33*j,12.19+j*.33,.019,.079,0x897969)
  for(let i=0;i<12;i++)b.box(F,.46+i*(12.18+j*.33)/12,y+.012,6.75+.33*j,.015,.026,.25,0x796f63)
 }
 for(const u of [1.1,5.4,9.6]){
  for(const [y,r] of [[5.458,.378],[7.276,.403]])b.box(F,u,y+lift,6.3,r,.073,r,0x7a7f7d,0,true)
 }
 for(const u of [3,7.5]){
  b.box(F,u,7.41+lift,3.71,1.602,.229,.294,0x676d70)
  b.box(F,u,7.285+lift,3.71,1.525,.043,.212,0xeee6d0)
 }
 // Waste sorting containers along the low edge of the first planting strip.
 for(const [i,c] of [0x427577,0x40618b,0xbb9136].entries()){
  const u=26+i*.904,t=8.971,y=b.grade(F,u,t)+.238
  b.box(F,u,y+.507,t,.719,.91,.654,c)
  b.box(F,u,y+.995,t,.796,.091,.717,iron)
  b.box(F,u,y+.743,t+.335,.447,.141,.044,0x292f32)
  b.box(F,u,y+.48,t+.335,.256,.238,.046,0xd0c8b4)
  for(const x of [-.223,.223])b.box(F,u+x,y+.053,t-.16,.106,.142,.14,iron)
 }
 for(const [a,d,t] of [[24.5,37.9,1.37],[40.5,57.8,1.37],[28.9,37.85,8.65],[40.28,53.7,8.91]]){
  const n=Math.ceil((d-a)/1.28)
  for(let i=0;i<n;i++){
   const u=a+(d-a)*(i+.5)/n
   b.box(F,u,b.grade(F,u,t)+.224,t,(d-a)/n-.018,.171,.103,oldStone)
   for(let j=0;j<3;j++){
    const s=u+(j-1)*.401,v=t+(t>5?-.236:.236)+.051*cos(7*i+3*j)
    const [x,z]=F.at(s,v)
    plants.push([x,b.grade(F,s,v)+.227,z])
   }
  }
 }
 // A thin edging follows the existing park path. Leave both approach branches open.
 const paths=[[[-30.8,14.6],[-30.1,10.8],[-26.7,7.8],[-25.1,3.8],[-24.6,1.45]],
  [[-22.6,1.45],[-23.1,3.8],[-22.6,7.7],[-20.5,10.5],[-18.7,15.3],[-18.6,18.4],[-17.5,22.1],[-13.2,29.7],[-10.4,33.6],[-10.6,35.7]],
  [[-12.4,35.9],[-12.4,33.8],[-13.8,30.7],[-17.5,25.7],[-20.6,23.1],[-23,22.1],[-25.5,20.6],[-28.2,23.7],[-31.9,26.7],[-34.6,29.9]],
  [[-35.5,29],[-32.8,25.2],[-29.3,21.8],[-28,19.8],[-30.2,17.2],[-30.8,14.6]]]
 for(const path of paths)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],l=hypot(u-x,v-z)
  const E=placeFrame(...F.at(x,z),F.a+atan2(v-z,u-x)),n=Math.ceil(l/1.25)
  for(let j=0;j<n;j++){
   const a=l*j/n,d=l*(j+1)/n
   b.rail(E,a,b.grade(E,a,0)+.136,0,d,b.grade(E,d,0)+.136,.124,0xa79f90)
  }
 }
 flowerBorder(city.T,b.group,plants);b.finish()
}

export function chapelQuarter(city){
 if(installed.has(city.scene))return
 chapelCourt(city);schoolGround(city);installed.add(city.scene)
}

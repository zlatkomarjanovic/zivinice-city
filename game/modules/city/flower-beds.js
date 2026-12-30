// Bedding plants with real blossoms: pelargonium, marigold and petunia, the three kinds a town
// gardener sets out in May. Used at the fountain, on Trg veterana policije, in the tiled planters of
// Gradska uprava and in the troughs of the Bulevar. Which kind stands where is an estimate: the film
// of 28 September 2024 shows these beds past their season.
// Still objects: one instanced set per kind and place, vertex colours, no texture, no own program.
const {sin,cos,PI,max,min,round}=Math
const KINDS={
 pelargonija:{leaf:[0x3f6a2c,0x4c7a33,0x35592a],bloom:[0xc3161f,0xd42a2c,0xa80f1c],heads:6,tall:.30},
 ruzicasta:{leaf:[0x3f6a2c,0x4c7a33,0x35592a],bloom:[0xd6447f,0xe26b9b,0xc03370],heads:6,tall:.28},
 kadifica:{leaf:[0x3c6330,0x2f5228,0x4a7038],bloom:[0xe88a12,0xf2a51f,0xd8700c],heads:7,tall:.24},
 zuta:{leaf:[0x3c6330,0x2f5228,0x4a7038],bloom:[0xf0c21c,0xf6d440,0xe3ab12],heads:7,tall:.24},
 petunija:{leaf:[0x507a3a,0x446b32,0x5d8743],bloom:[0x6a3a9c,0x7c4bb0,0x582c88],heads:8,tall:.20},
 bijela:{leaf:[0x507a3a,0x446b32,0x5d8743],bloom:[0xf1eee6,0xe6e2d8,0xfaf8f2],heads:8,tall:.20}
}
export const flowerKinds=Object.keys(KINDS)
// One plant, foot at the origin: a low cushion of leaves and blossoms on short stalks above it.
export function flowerGeometry(T,kind){
 const K=KINDS[kind],p=[],n=[],c=[],idx=[],col=new T.Color(),globe=/pel|ruz/.test(kind),ruffled=/kad|zut/.test(kind)
 const push=(pts,normals,hex,shade)=>{
  const a=p.length/3,u=[0,1,2].map(q=>pts[1][q]-pts[0][q]),v=[0,1,2].map(q=>pts[2][q]-pts[0][q]),m=normals[0]
  // The front of a face is the side its normal points to: the material turns normals on a back.
  const front=(u[1]*v[2]-u[2]*v[1])*m[0]+(u[2]*v[0]-u[0]*v[2])*m[1]+(u[0]*v[1]-u[1]*v[0])*m[2]>=0
  pts.forEach((q,i)=>{p.push(...q);n.push(...normals[i]);col.setHex(hex).multiplyScalar(shade[i]??1);c.push(min(1,col.r),min(1,col.g),min(1,col.b))})
  for(let i=1;i+1<pts.length;i++)front?idx.push(a,a+i,a+i+1):idx.push(a,a+i+1,a+i)
 }
 const unit=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)}
 // Leaves: rounded blades in two rows, hollow along the rib and bent down at the tip, dark at the foot.
 for(let i=0;i<15;i++){
  const a=i*2.39996,row=i<7?0:1,r=row?.10:.055,l=row?.105:.085,w=.047+.012*((i*.618)%1),h=row?.05+.03*((i*.382)%1):.10+.035*((i*.71)%1),s=sin(a),k=cos(a),up=row?.055:.05
  const at=(d,q,y)=>[k*d-s*q,y,s*d+k*q],N=unit([k*.45,.85,s*.45])
  const side=q=>unit([N[0]+s*q,N[1],N[2]-k*q]),rib=[at(r*.2,0,.004),at(r+l*.3,0,h+up*.38),at(r+l*.72,0,h+up*.74),at(r+l,0,h+up*.66)]
  for(const e of [-1,1]){
   const edge=[at(r+l*.02,e*w*.62,h+up*.3),at(r+l*.42,e*w,h+up*.66),at(r+l*.8,e*w*.68,h+up*.76)],M=side(e*.45),O=side(-e*.12)
   push([rib[1],rib[0],edge[0],edge[1],rib[2]],[O,O,M,M,O],K.leaf[i%3],[.8,.38,.74,.98,.94])
   push([rib[2],edge[1],edge[2],rib[3]],[O,M,M,N],K.leaf[i%3],[.94,.98,1.05,1.1])
  }
 }
 for(let i=0;i<K.heads;i++){
  const a=i*2.39996+.6,r=.035+.125*Math.sqrt((i+.35)/K.heads),x=r*cos(a),z=r*sin(a),y=K.tall*(.80+.24*((i*.618)%1))-r*.28,hex=K.bloom[i%3],lean=unit([x*2.2,.55,z*2.2])
  const side=unit([lean[1],-lean[0],0]),other=[side[1]*lean[2]-side[2]*lean[1],side[2]*lean[0]-side[0]*lean[2],side[0]*lean[1]-side[1]*lean[0]]
  const at=(u,v,w)=>[0,1,2].map(q=>[x,y,z][q]+side[q]*u+other[q]*v+lean[q]*w)
  push([[x*.4,.05,z*.4],[x*.4+.006,.05,z*.4],at(.004,0,-.01),at(-.004,0,-.01)],Array(4).fill(lean),K.leaf[0],[.6,.6,1,1])
  if(globe){ // a ball of small florets
   for(let j=0;j<11;j++){
    const f=(j+.5)/11,t=1-1.35*f,q=Math.sqrt(max(0,1-t*t)),b=j*2.39996,R=.036,e=[cos(b)*q,sin(b)*q,t],o=at(e[0]*R,e[1]*R,e[2]*R*.8+.012),N=unit([0,1,2].map(d=>side[d]*e[0]+other[d]*e[1]+lean[d]*(e[2]+.25))),m=.021
    const U=unit([N[1],-N[0],.001]),V=[U[1]*N[2]-U[2]*N[1],U[2]*N[0]-U[0]*N[2],U[0]*N[1]-U[1]*N[0]]
    // Five petals around a hollow heart, their tips bent back.
    const ringOf=Array.from({length:6},(_,d)=>{const g=d*PI*.4+j,b=d%2?-.16:-.3;return [[0,1,2].map(q=>o[q]+(U[q]*cos(g)+V[q]*sin(g))*m*(d%2?1.12:1)+N[q]*m*b),unit([0,1,2].map(q=>N[q]+.55*(U[q]*cos(g)+V[q]*sin(g))))]})
    push([o,...ringOf.map(q=>q[0])],[N,...ringOf.map(q=>q[1])],K.bloom[(i+j)%3],[.74,1,.92,1.04,.95,.9,1])
   }
  }else if(ruffled){ // three rings, each smaller and higher
   for(const [R,h,shade] of [[.036,0,.8],[.026,.010,.95],[.014,.017,1.08]]){
    // A crimped edge around a raised middle.
    const N=12,ring=Array.from({length:N+1},(_,j)=>{const g=j*2*PI/N+h*60,q=R*(j%2?1:.84);return [at(cos(g)*q,sin(g)*q,h-(j%2?.009:.002)*R/.036),unit([0,1,2].map(d=>lean[d]+.7*(side[d]*cos(g+(j%2?.3:-.3))+other[d]*sin(g+(j%2?.3:-.3)))))]})
    push([at(0,0,h+.006),...ring.map(q=>q[0])],[lean,...ring.map(q=>q[1])],hex,[shade*.8,...ring.map((_,j)=>shade*(j%2?1.04:.84))])
   }
  }else{ // an open funnel with a dark throat
   const N=14,row=(q0,wave,y0,drop,tilt)=>Array.from({length:N+1},(_,j)=>{const g=j*2*PI/N,k=cos(5*g),q=q0+wave*k;return [at(cos(g)*q,sin(g)*q,y0-drop*(1-k)),unit([0,1,2].map(d=>lean[d]+tilt*(side[d]*cos(g)+other[d]*sin(g))))]})
   const inner=row(.017,0,.008,0,-.55),outer=row(.037,.004,.009,.003,.5),mid=at(0,0,-.006)
   push([mid,...inner.map(q=>q[0])],[lean,...inner.map(q=>q[1])],hex,[.34,...inner.map(()=>.78)])
   for(let j=0;j<N;j++)push([inner[j],outer[j],outer[j+1],inner[j+1]].map(q=>q[0]),[inner[j],outer[j],outer[j+1],inner[j+1]].map(q=>q[1]),hex,[.78,1.02,1.02,.78])
  }
 }
 const g=new T.BufferGeometry()
 for(const [k,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
 g.setIndex(idx);g.computeBoundingSphere();return g
}
const shared=new WeakMap()
// rows: [x, y of the soil, z, kind, size, turn]
export function flowerBeds({T,scene},rows,name,parent=scene){
 if(!shared.has(T))shared.set(T,{geometry:new Map(),material:new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide,envMapIntensity:.5})})
 const {geometry,material}=shared.get(T),out=[],o=new T.Object3D(),tint=new T.Color()
 for(const kind of new Set(rows.map(r=>r[3]))){
  if(!geometry.has(kind))geometry.set(kind,flowerGeometry(T,kind))
  const list=rows.filter(r=>r[3]===kind),m=new T.InstancedMesh(geometry.get(kind),material,list.length)
  list.forEach(([x,y,z,,k=1,a=0],i)=>{o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.set(k,k*(.9+.2*((i*.618)%1)),k);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,tint.setScalar(.88+.12*((i*.382)%1)))})
  m.name=name+' · '+kind;m.receiveShadow=m.castShadow=true;m.computeBoundingSphere();parent.add(m);out.push(m)
 }
 return out
}

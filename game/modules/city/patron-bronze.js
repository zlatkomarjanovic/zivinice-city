// St John the Baptist on the parish lawn. The position, staff and raised
// right arm follow the film. Face, drapery and patina are interpretations.
// One indexed bronze draw, including all the fingers and the cross.
export function patron(T){
 const pos=[],nrm=[],ink=[],ix=[],tone=new T.Color(),axis=new T.Vector3(0,1,0)
 const {sin,cos,PI}=Math
 const bronze=0x91745a,edge=0xb0946e,shade=0x584d3e,deep=0x302e26,patina=0x50726a
 function merge(g,color){
  const offset=pos.length/3,{position:p,normal:n}=g.attributes
  const paint=typeof color==='function'?color:null
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   pos.push(x,y,z);nrm.push(n.getX(i),n.getY(i),n.getZ(i))
   const k=.88+.045*sin(137*x+46*y)+.04*cos(66*z+277*y)
   tone.setHex(paint?paint(x,y,z):color)
   ink.push(tone.r*k,tone.g*k,tone.b*k)
  }
  const indices=g.index?.array
  for(let i=0;i<(indices?.length||p.count);i++)ix.push(offset+(indices?indices[i]:i))
  g.dispose()
 }
 function oval(color,x,y,z,w,h,d,rz=0,rx=0,n=10){
  merge(new T.SphereGeometry(1,n,Math.max(5,n/2)).scale(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z),color)
 }
 function member(color,a,b,r,R=r,n=10){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B)
  const g=new T.CylinderGeometry(R,r,L,n).translate(0,L/2,0)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis,B.sub(A).normalize()))
  merge(g.translate(...a),color)
 }
 function line(color,r,points,steps=6,sides=5){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  merge(new T.TubeGeometry(path,steps,r,sides,false),color)
 }
 const hem=[[.018,.02],[.272,.028],[.284,.055],[.273,.1],[.251,.24],[.217,.43],[.205,.62],[.186,.84],
  [.159,.94],[.168,.981],[.17,1],[.152,1.045],[.207,1.14],[.217,1.28],[.228,1.36],[.231,1.405],[.182,1.45],[.091,1.492],[.068,1.526]]
 const cloth=new T.LatheGeometry(hem.map(([r,y])=>new T.Vector2(r,y)),84)
 const p=cloth.attributes.position
 function flute(a,y){return .062*sin(11*a+y*3.3)+.038*cos(19*a-2*y)+.026*cos(6*a+2.8*y)}
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z)
  const k=1+flute(a,y)*(.86+.34*cos(y*5))
  p.setXYZ(i,x*k+.027*sin(y*4.84),y+.012*sin(4*a+y*2.1),z*k*.77+.021*sin(y*6))
 }
 cloth.computeVertexNormals()
 merge(cloth,(x,y,z)=>flute(Math.atan2(x,z),y)<-.05?shade:y<.1?patina:bronze)
 // Carved mantle, with a thick rolled edge under the raised elbow.
 for(let j=0;j<8;j++){
  const v=j/7
  line(j%2?0x7a6350:0x9b8060,.032,[[.122+.069*v,1.426,-.082],[.133+.053*v,1.437,.074],
   [.055+.074*v,1.339,.17],[.018+.016*v,1.307-.151*v,.201],[-.119,1.282-.18*v,.168],[-.228,1.256-.19*v,.054]],10,7)
 }
 for(let j=0;j<4;j++){
  const a=j*.043
  line(j%2?shade:bronze,.024,[[.146+a*.33,1.437,-.056],[.18+a*.31,1.161,-.109],[.155+a*.45,.948,-.117],
   [.191+a*.43,.58,-.141],[.19+a*.54,.132,-.152]],9)
 }
 for(const y of [1.022,1.047])merge(new T.TorusGeometry(.165,.013,6,40).rotateX(PI/2).scale(1,1,.80).translate(-.027,y,-.002),edge)
 oval(shade,-.106,1.023,.121,.037,.031,.024)
 for(const k of [-1,1])line(edge,.009,[[-.106,1.024,.14],[-.106+.032*k,.994,.165],[-.101+.041*k,.889,.153],[-.094+.054*k,.805+.033*k,.174]])
 // Neck, tilted head, cheek planes, brow ridges and mouth.
 oval(bronze,0,1.526,0,.068,.112,.065)
 oval(bronze,-.008,1.667,.034,.103,.136,.094,-.088,-.12,24)
 oval(shade,-.004,1.703,-.017,.124,.126,.10,.01,0,16)
 for(const k of [-1,1]){
  const x=-.011+k*.043
  oval(bronze,-.008+k*.101,1.657,.039,.018,.039,.021,-k*.21)
  oval(bronze,x,1.644,.102,.044,.041,.025,k*.16)
  oval(deep,x,1.677,.118,.031,.011,.006,k*.12)
  oval(edge,x,1.676,.123,.018,.006,.003,k*.12)
  oval(deep,x-.002,1.676,.126,.005,.006,.003)
  oval(shade,x,1.697,.118,.041,.011,.014,-k*.16)
  oval(bronze,-.011+k*.012,1.628,.135,.014,.011,.012)
 }
 oval(edge,-.01,1.653,.135,.014,.039,.014,0,-.29)
 oval(bronze,-.011,1.628,.147,.015,.011,.012)
 oval(shade,-.011,1.575,.101,.079,.082,.042,0,-.21,14)
 oval(deep,-.01,1.59,.144,.034,.005,.006)
 oval(edge,-.01,1.584,.145,.029,.004,.004)
 for(const k of [-1,1]){
  line(shade,.008,[[-.01,1.61,.142],[.015*k-.01,1.606,.149],[.031*k-.01,1.601,.148],[.05*k-.01,1.58,.132]])
  for(let i=0;i<6;i++){
   const r=i/6
   line(i%2?0x705540:shade,.009,[[.081*r*k-.011,1.574+.058*r,.141-.056*r],
    [.08*r*k-.01,1.56,.144-.023*r],[.065*r*k-.002,1.524,.129-.021*r],[.05*r*k,.493+1+.035*r,.12-.02*r]],6)
  }
 }
 // Locks sweep behind the ears rather than forming a smooth cap.
 for(let i=0;i<20;i++){
  const a=.78+i*(PI*2-1.56)/19,X=sin(a),Z=cos(a),r=.104+.006*cos(i)
  line(i%3?shade:0x705a43,.023,[[-.005,1.812,.012],[X*r*.64,1.794,.016+Z*.073],
   [X*r,1.738,.006+Z*.096],[X*.117,1.652,Z*.085-.009],[X*.112,1.556+.027*cos(3*i),Z*.08-.047]],9,6)
 }
 // The hand of blessing, with the thumb crossing two folded fingers.
 const shoulder=[-.213,1.373,.012],elbow=[-.405,1.606,.047],wrist=[-.443,1.89,.12]
 member(bronze,shoulder,elbow,.087,.051)
 oval(bronze,-.21,1.363,.023,.102,.095,.099)
 oval(bronze,...elbow,.057,.062,.055)
 member(bronze,elbow,wrist,.053,.032)
 oval(bronze,-.425,1.713,.077,.061,.124,.058,.134,.24)
 oval(bronze,-.443,1.934,.131,.044,.083,.027,.073,.16,14)
 for(let i=0;i<4;i++){
  const x=-.477+i*.022
  const open=i>1
  line(bronze,.011,[[x,1.97,.132],[x+(i-2)*.008,2.012,.132],[x+(i-2)*.017,open?2.06:2.016,open?.134:.156],
   [x+(i-2)*.024,open?2.093-.013*(i-2):1.97,open?.143:.172]])
  if(open)oval(edge,x+(i-2)*.024,2.093-.013*(i-2),.143,.01,.011,.011)
 }
 line(bronze,.015,[[-.412,1.915,.13],[-.395,1.954,.15],[-.423,1.968,.171],[-.45,1.975,.171]])
 // The opposite hand wraps around a bronze staff with a plain Latin cross.
 member(bronze,[.207,1.37,.012],[.306,1.122,.098],.087,.056)
 oval(bronze,.31,1.131,.101,.061,.07,.055)
 member(bronze,[.307,1.123,.1],[.32,1.202,.295],.057,.031)
 oval(bronze,.327,1.214,.292,.042,.053,.048)
 member(shade,[.34,0,.30],[.331,2.156,.30],.015,.012,14)
 member(shade,[.195,1.936,.30],[.467,1.936,.30],.013,.013,14)
 for(const h of [.052,1.177,1.281,1.94,2.131])member(edge,[.334,h,.3],[.334,h+.017,.3],.019,.02)
 for(let j=0;j<4;j++){
  const h=1.174+j*.022
  line(bronze,.012,[[.316,h,.269],[.357,h,.279],[.358,h,.316],[.324,h,.332],[.308,h,.318]],7)
 }
 line(edge,.014,[[.29,1.212,.306],[.303,1.239,.332],[.339,1.238,.335]])
 const g=new T.BufferGeometry()
 for(const [name,rows] of [['position',pos],['normal',nrm],['color',ink]])g.setAttribute(name,new T.Float32BufferAttribute(rows,3))
 g.setIndex(ix);g.computeBoundingSphere()
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.61,roughness:.47})
 const figure=new T.Mesh(g,material)
 figure.name='Kip zaštitnika';figure.castShadow=figure.receiveShadow=true
 figure.userData.live='Kip · bronzani odliv'
 return figure
}

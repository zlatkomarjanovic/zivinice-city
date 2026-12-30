// Seasonal summer planting for the guided flight. Coordinates use the survey
// frames of school-yard, mosque-front, lily-park, church and school-chapel.
// Species and planting pattern are approximations, not measured specimens.
export function polish(T,scene,ground){
 if(scene.userData.landingGardens)return
 const root=new T.Group()
 root.name='Živinice · cvjetne gredice'
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide})
 let seed=171
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const {cos,sin,PI}=Math, tau=PI*2, color=new T.Color()
 function site(title,X,Z,angle,build){
  const c=cos(angle),s=sin(angle),pos=[],rgb=[],indices=[]
  const base=ground(X,Z)
  const height=(u,v)=>ground(X+c*u+s*v,Z-s*u+c*v)-base
  function vertex(x,y,z,tint,light){
   pos.push(x,y,z)
   color.setHex(tint)
   rgb.push(color.r*light,color.g*light,color.b*light)
   return pos.length/3-1
  }
  // An arched ridged blade with a dark root, a folded middle and a soft tip.
  function blade(x,y,z,a,length,width,rise,tip,tint){
   const dx=cos(a),dz=sin(a),b=.77+rnd()*.39
   const p=(d,w,h,q)=>vertex(x+d*dx-w*dz,y+h,z+d*dz+w*dx,tint,b*q)
   const n=p(0,0,0,.34)
   p(length*.5,-width,rise,.81);p(length*.49,0,rise+width*.36,1)
   p(length*.5,width,rise,.86);p(length,0,tip,1.12)
   indices.push(n,n+2,n+1,n,n+3,n+2,n+1,n+2,n+4,n+2,n+3,n+4)
  }
  function plant(u,v,y,r,flower){
   const tone=[0x546d31,0x71843f,0x425c33,0x657946][rnd()*4|0]
   for(let k=0;k<18;k++){
    const a=k*2.4+rnd()*.28,h=r*(.43+k*.029)
    blade(u,y-.05,v,a,r*(1.05-.035*k)*(.78+rnd()*.4),r*.14,h,h*(.43+k*.05),tone)
   }
   for(let i=0;i<3;i++){
    const a=rnd()*tau,dx=cos(a),dz=sin(a),h=r*(.76+rnd()*.48),d=r*.35
    blade(u,y,v,a,d,.006,h*.5,h,tone)
    const x=u+d*dx,z=v+d*dz
    for(let j=0;j<6;j++)blade(x,y+h,z,j*tau/6+a,.052,.021,.013,.012+rnd()*.022,flower)
    blade(x-.014,y+h+.009,z,0,.028,.017,.008,.005,0xd49c3a)
   }
  }
  function edge(u,v,U,V,count,level,palette){
   for(let i=0;i<count;i++){
    const t=(i+rnd()*.45)/count,x=u+t*(U-u)+(rnd()-.5)*.19,z=v+t*(V-v)+(rnd()-.5)*.19
    plant(x,z,level(x,z),.155+.105*rnd(),palette[Math.floor(i/5)%palette.length])
   }
  }
  build(edge,height,plant)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,mat)
  mesh.position.set(X,base,Z);mesh.rotation.y=angle;mesh.receiveShadow=true
  mesh.name=title
  root.add(mesh)
 }
 const cream=0xeee0bd,red=0xb52638,lilac=0x9771b8,amber=0xe3a032
 site('Prva osnovna',-458.8,-744.1,5.4*PI/180,(edge,g)=>{
  for(const [a,b] of [[24.75,37.9],[40.6,57.8]])
   edge(a,1.52,b,1.52,Math.round((b-a)*3.1),(u,v)=>g(u,v)+.225,[amber,red,cream])
 })
 site('Kapelica sv. Ante',-487.3,-752.6,0,(edge,g,plant)=>{
  // Seat each row on the raised stone court, inside its own edging.
  for(const sign of [-1,1]){
   edge(-17.44,.03+sign*2.56,-3.52,.03+sign*2.56,42,(u,v)=>g(u,v)+.225,[cream,lilac])
   const x=-3.169+sign*.039,z=.089+sign*1.38,y=g(-2.999,.084)+.524
   for(const dx of [-.082,.082])plant(x+dx,z,y,.18,sign<0?cream:red)
  }
 })
 site('Župni prilaz',-722.44,-1272.56,.327,(edge,g)=>{
  for(const sign of [-1,1])edge(sign*2.51,27,sign*2.23-.2,32,16,g,[red,cream])
 })
 site('Spomen-park',1,-415.91,-Math.atan2(14.83,32.61),(edge,g)=>{
  edge(-13.75,-1.88,-6.1,-2,24,g,[cream,red])
  edge(-13.75,1.86,-6.1,2.83,24,g,[cream,red])
 })
 site('Islamski centar',115.63,-305.72,.354,(edge,g,plant)=>{
  const y=Math.max(g(-9.1,15.6),g(-2.6,15.8),g(-2.6,18.2),g(-9.1,17.6))+.46
  edge(-8.6,17.16,-2.96,17.7,22,()=>y,[red,cream])
  const h=g(7.5,17.75)+.49
  for(let i=0;i<18;i++)plant(7.5+.81*cos(i*tau/18),17.75+.81*sin(i*tau/18),h,.21,i%3?amber:cream)
 })
 scene.userData.landingGardens=true
 scene.add(root)
}

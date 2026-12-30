// Local metres. Keep the drone-fitted shaft, cable stays, cap and collar.
// The shell is shared by the first canvas and the complete street scene.
export function kugla(T,scene,base,world=false){
 const root=new T.Group()
 root.name='Konjuh · Živinička kugla'
 root.position.copy(base);scene.add(root)
 const R=4.45,cy=31.79,tau=2*Math.PI
 const {cos,sin}=Math
 const steel=new T.MeshStandardMaterial({color:0x432e27,metalness:.55,roughness:.56})
 function add(geo,mat){
  const mesh=new T.Mesh(geo,mat)
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  return mesh
 }
 // Oxidation follows vertical runoff lines. Repeat longitude exactly.
 const w=1536,h=768,color=new Uint8Array(w*h*4),surface=new Uint8Array(w*h*4)
 let seed=4991
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const field=Float32Array.from({length:65536},rand)
 function noise(x,y){
  const a=x|0,b=y|0,f=x-a,g=y-b
  const at=(i,j)=>field[(i&255)+((j&255)<<8)]
  return (1-g)*((1-f)*at(a,b)+f*at(a+1,b))+g*((1-f)*at(a,b+1)+f*at(a+1,b+1))
 }
 const bands=[-1.13,-.59,-.13,.34,.81,1.19]
 for(let j=0;j<h;j++){
  const lat=(j/h-1)*(Math.PI-.444)+Math.PI/2-.224
  let ring=0,gap=10
  for(const b of bands){if(b<lat)ring++;gap=Math.min(gap,Math.abs(b-lat)*R)}
  for(let i=0;i<w;i++){
  const u=i/w,v=j/h,k=(j*w+i)*4
  const stain=noise(u*256,v*6),grain=rand(),spot=noise(u*256,122*v)
  const plate=(Math.floor(u*32)*17+ring*7)%9
  const seamDist=Math.abs(u*32-Math.round(u*32))*tau*R*cos(lat)/32
  const weld=Math.max(0,1-Math.min(seamDist,gap)/.092)
  const runoff=noise(512*u,8*v)
  const drip=Math.max(0,runoff-.56)*(.34+weld+.52*spot)
  const streak=Math.max(0,stain-.48)*(1.2-v)+.57*drip
  const rust=Math.min(1,Math.max(0,spot+streak+.22*grain-.97)*2.7)
  const val=Math.max(29,61+plate*2.3+grain*14+spot*13+noise(u*256,14*v)*24-39*streak-23*weld+10*noise(u*64,41*v))
  color[k]=val+rust*28;color[k+1]=val*.78+rust*5;color[k+2]=val*.716-rust*9;color[k+3]=255
  surface[k]=76+spot*59+grain*43+62*weld+13*runoff
  surface[k+1]=117+stain*35+rust*78+grain*17
  surface[k+2]=152-112*rust;surface[k+3]=255
  }
 }
 function texture(bytes,srgb){
  const t=new T.DataTexture(bytes,w,h)
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.wrapS=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true
  return t
 }
 const relief=texture(surface,false)
 const shell=add(new T.SphereGeometry(R,192,96,0,tau,.224,Math.PI-.444),
  new T.MeshStandardMaterial({map:texture(color,true),bumpMap:relief,bumpScale:.014,
    metalness:1,roughness:1,roughnessMap:relief,metalnessMap:relief,envMapIntensity:.61}))
 shell.scale.y=1.01;shell.position.y=cy
 const xyz=(a,t,r)=>new T.Vector3(r*cos(a)*cos(t),cy+1.01*r*sin(t),r*sin(a)*cos(t))
 // Continuous folded ribs with actual edge highlights at grazing angles.
 const vertices=[],indices=[]
 function seam(segments,width,at){
  const offset=vertices.length/3
  for(let i=0;i<=segments;i++){
   const t=i/segments
   const p=at(t),n=p.clone().sub(new T.Vector3(0,cy,0)).normalize()
   const b=at(t+.0001).sub(p).cross(n).normalize()
   for(let j=0;j<6;j++){
    const v=p.clone().addScaledVector(n,width*cos(j*tau/6)).addScaledVector(b,width*sin(j*tau/6))
    vertices.push(...v.toArray())
    if(i===segments)continue
    const k=offset+i*6+j,l=offset+i*6+(j+1)%6
    indices.push(k,l,l+6,k,l+6,k+6)
   }
  }
 }
 const bolts=new T.InstancedMesh(new T.SphereGeometry(.024,6,4),steel,32*14*2)
 let count=0
 const m=new T.Matrix4()
 for(let i=0;i<32;i++){
  const a=i*tau/32
  seam(64,.027,t=>xyz(a,-1.355+2.704*t,R+.012))
  for(let j=0;j<14;j++)for(const s of [-1,1]){
   const t=-1.301+2.57*j/13
   bolts.setMatrixAt(count++,m.makeTranslation(...xyz(a+s*.067/(R*cos(t)),t,R+.008).toArray()))
  }
 }
 for(const t of bands)seam(192,.032,u=>xyz(tau*u,t,R+.016))
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices)
 geo.computeVertexNormals();const folds=add(geo,steel)
 root.add(bolts)
 if(world){
  const concrete=new T.MeshStandardMaterial({color:0x988d7b,roughness:.94})
  const anchor=new T.CylinderGeometry(.34,.52,.7,8)
  for(const angle of [0,2.094,4.189]){
   const x=9.6*cos(angle),z=-9.6*sin(angle)
   add(anchor,concrete).position.set(x,-.06,z)
   add(new T.CylinderGeometry(.105,.122,.2,10),steel).position.set(x,.35,z)
  }
  const nuts=new T.InstancedMesh(new T.CylinderGeometry(.054,.054,.09,6),steel,16)
  for(let i=0;i<16;i++)nuts.setMatrixAt(i,m.makeTranslation(1.04*cos(i*tau/16),.435,1.04*sin(i*tau/16)))
  root.add(nuts)
 }
 // Keep at least a pixel of coverage on stays and attenuate subpixel width.
 const cableMat=new T.MeshStandardMaterial({color:0x443938,transparent:true,depthWrite:false,roughness:.68})
 const line=new T.CylinderGeometry(1,1,1,8),stays=[]
 for(const a of [0,2.094,4.189]){
  const low=new T.Vector3(9.6*cos(a),.41,-9.6*sin(a))
  const high=new T.Vector3(.71*cos(a),26.8,-.71*sin(a))
  const axis=high.clone().sub(low),span=axis.length()
  const cable=add(line,cableMat)
  cable.position.lerpVectors(low,high,.5)
  cable.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  cable.scale.y=span;cable.castShadow=false;stays.push(cable)
  for(const offset of [.29,span-.23]){
   const fitting=add(line,steel)
   fitting.position.copy(low).addScaledVector(axis,offset)
   fitting.scale.set(.055,.43,.055);fitting.quaternion.copy(cable.quaternion)
  }
 }
 const flock=towerFlock(T,root)
 root.userData.motion=(time,camera,a)=>{
  const d=camera.position.distanceTo(root.position)
  bolts.visible=d<72;folds.visible=d<175
  const px=2*d*Math.tan(camera.fov*Math.PI/360)/Math.max(innerHeight,360)
  const r=Math.max(.017,px*.72)
  cableMat.opacity=.017/r*(1-T.MathUtils.smoothstep(d,65,160))
  for(const stay of stays){stay.visible=d<160;stay.scale.x=stay.scale.z=r}
  flock(time,camera,a)
 }
 return root
}

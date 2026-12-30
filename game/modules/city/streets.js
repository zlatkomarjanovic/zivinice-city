// Named branches use one street plate at their actual mouth. Never infer
// a STOP or traffic light from the mere presence of an intersecting road.
export function streetPlates({T,D,scene,ground},lanes,walks,crossing,blocked){
 const mouth=new Map(),cells=new Map(),positions=[],used=[]
 const {floor,min,max,hypot}=Math
 const cell=(i,j)=>i*4096+j
 for(const [type,w,pts,name,bridge] of lanes){
  if(type!=='road')continue
  for(let i=0;i<pts.length;i++){
   const [x,z]=pts[i]
   if(w>=4.8&&!bridge&&Math.abs(x)<2400&&Math.abs(z)<2300){
    const key=x+','+z
    if(!mouth.has(key))mouth.set(key,[])
    for(const q of [pts[i-1],pts[i+1]])if(q)mouth.get(key).push([x,z,q,w,name?.trim()])
   }
   if(!i)continue
   const [a,b]=pts[i-1],r=w/2+.31
   for(let u=floor((min(x,a)-r)/32);u<=floor((max(x,a)+r)/32);u++)
    for(let v=floor((min(z,b)-r)/32);v<=floor((max(z,b)+r)/32);v++){
     const k=cell(u,v)
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push([a,b,x-a,z-b,r])
    }
  }
 }
 const legal=(x,z)=>{
  if(blocked(x,z)||crossing.paved(x,z))return false
  for(const [a,b,u,v,r] of cells.get(cell(floor(x/32),floor(z/32)))||[]){
   const t=min(1,max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
   if(hypot(x-a-u*t,z-b-v*t)<r)return false
  }
  return true
 }
 for(const list of mouth.values()){
  if(list.length<3||new Set(list.map(row=>row[4])).size<2)continue
  let chosen=false
  for(const [x,z,[a,b],w,name] of list){
   if(chosen||!name||used.some(([u,v,n])=>n===name&&hypot(u-x,v-z)<100||hypot(u-x,v-z)<23))continue
   const length=hypot(x-a,z-b)
   if(length<7.7)continue
   const tx=(a-x)/length,tz=(b-z)/length
   search:for(const side of [1,-1])for(const t of [7.1,10.4,13.7]){
    if(t>length-1)continue
    const X=x+t*tx-tz*(w*.5+.94)*side,Z=z+t*tz+tx*(w*.5+.94)*side
    if(walks.height(X,Z)<.185||!legal(X,Z)||!legal(X-.92*tx,Z-.92*tz)||!legal(X+.92*tx,Z+.92*tz))continue
    if(D.props.some(([u,v])=>hypot(X-u,Z-v)<1.15))continue
    positions.push({x:X,z:Z,tx,tz,name});used.push([X,Z,name]);chosen=true;break search
   }
  }
 }
 const labels=[...new Set(positions.map(p=>p.name))],atlas=document.createElement('canvas')
 atlas.width=1024;atlas.height=128*max(1,Math.ceil(labels.length/2))
 const c=atlas.getContext('2d')
 for(const [i,name] of labels.entries()){
  const x=i%2*512,y=floor(i/2)*128
  c.fillStyle='#13395d';c.fillRect(x,y,512,128)
  c.strokeStyle='#ecf1f1';c.lineWidth=4;c.strokeRect(x+7,y+7,498,114)
  c.fillStyle='#ffe5a6';c.font='bold 22px Arial';c.textAlign='center'
  c.fillText('G R A D   Ž I V I N I C E',x+256,y+37)
  c.fillStyle='#ffffff';c.font='bold 60px Arial';c.fillText(name.toLocaleUpperCase('bs'),x+256,y+99,469)
 }
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const material=new T.MeshStandardMaterial({map,roughness:.53,emissiveMap:map,emissive:0x292825})
 const steel=new T.MeshStandardMaterial({color:0x97a3a8,roughness:.48,metalness:.55})
 const masts=new T.InstancedMesh(new T.CylinderGeometry(.04,.055,2.73,16),steel,positions.length)
 const pivot=new T.Object3D(),p=[],uv=[]
 for(const [n,{x,z,tx,tz,name}] of positions.entries()){
  const y=ground(x,z)+walks.height(x,z),i=labels.indexOf(name)
  pivot.position.set(x,y+1.365,z);pivot.updateMatrix();masts.setMatrixAt(n,pivot.matrix)
  for(const side of [-1,1])for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const s=side*(a-.5)*1.83
   p.push(x+tx*s-tz*side*.061,y+2.3+b*.46,z+tz*s+tx*side*.061)
   uv.push((i%2*512+2+508*a)/1024,1-(floor(i/2)*128+2+124*(1-b))/atlas.height)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 const plates=new T.Mesh(g,material)
 plates.receiveShadow=true;plates.name='Ulične table';masts.name='Stubovi uličnih tabli'
 scene.add(plates,masts)
 return {positions,labels}
}

// Walk01, 09:48 through 10:07. The ribs bend in two perpendicular planes.
// Coordinates are local to the existing slab. +x is along the promenade.
function tulip(T,root,x,y,z){
 const base=new T.Group()
 base.position.set(x,y,z);root.add(base)
 const metal=(color,m=.57,r=.29)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,side:T.DoubleSide,envMapIntensity:1.32})
 const bronze=metal(0xc58b39),azure=metal(0x008acd,.38),white=metal(0xf0f3ed),steel=metal(0x344958)
 const {sin,cos,PI}=Math
 function add(g,material){
  const m=new T.Mesh(g,material)
  m.castShadow=m.receiveShadow=true;base.add(m);return m
 }
 function tube(points,r,m){
  const path=new T.CatmullRomCurve3(points)
  return add(new T.TubeGeometry(path,Math.max(24,points.length*2),r,8,false),m)
 }
 // Rolled, polished arch sections with a visible gap between each stripe.
 for(let side=0;side<2;side++)for(const [j,m] of [bronze,white,azure,white,bronze].entries()){
  const p=[]
  for(let n=-24;n<=24;n++){
   const t=n/24,a=t*(side?2.51:3.07),h=1.15+(.73+j*.126)*(1-t*t)
   p.push(new T.Vector3(side?a:0,h,side?0:a))
  }
  tube(p,.061,m)
  for(let s of [-1,1])tube(p.map(v=>v.clone().add(new T.Vector3(side?0:.049*s,.032,side?.049*s:0))),.009,m)
 }
 // A single cutout atlas for the repeated, four-lobed forged ornaments.
 const c=document.createElement('canvas')
 c.width=c.height=256
 const g=c.getContext('2d')
 g.translate(128,128);g.strokeStyle=g.fillStyle='white';g.lineJoin='round'
 g.strokeStyle='#fff';g.lineWidth=20;g.strokeRect(-128,-128,256,256)
 for(let i=0;i<4;i++){
  g.rotate(PI/2)
  g.beginPath();g.moveTo(0,0);g.lineTo(0,128);g.stroke()
  for(let s of [-1,1]){
   g.save();g.scale(s,1);g.lineWidth=16
   g.beginPath();g.moveTo(0,9);g.bezierCurveTo(74,16,99,73,60,77)
   g.bezierCurveTo(39,79,35,47,54,53);g.stroke()
   g.beginPath();g.moveTo(128,126);g.lineTo(85,114);g.lineTo(77,88);g.lineTo(112,91);g.closePath();g.fill()
   g.restore()
  }
 }
 g.beginPath();g.arc(0,0,26,0,2*PI);g.fill()
 const mask=new T.CanvasTexture(c)
 mask.wrapS=mask.wrapT=T.RepeatWrapping;mask.anisotropy=8
 const fills=[azure,white,steel].map(m=>{
  const face=m.clone();face.map=mask;face.alphaTest=.3;face.alphaToCoverage=true
  face.roughness=.34;face.metalness=.31;return face
 })
 for(const [side,back,H,id] of [[-1,-1,3.38,0],[1,-1,3.24,0],[-1,1,3.1,2],[1,1,3.31,1],[0,0,3.21,1]]){
  const rim=[azure,white,bronze][id],p=[],uv=[],idx=[]
  const at=(u,t)=>{
   const a=2*u-1
   const w=side?.711:.536
   const span=w*(.15+.85*Math.sqrt(Math.max(0,1-Math.pow(1-Math.min(1,t*3.5),2))))
   const l=side?side*(.743+.622*t*t-.106*sin(t*PI)):0
   const cut=side?.136*(1-side*a)*t**6:.34*Math.abs(a)*t**5
   return new T.Vector3(back*(.183+.47*sin(PI*t*.85)+.19*(1-a*a))+.126*a*side,
    2.42+H*t-cut+.221*a*a*(1-t)**6,l+a*span*(1-.18*t))
  }
  for(let j=0;j<=48;j++)for(let i=0;i<=16;i++){
   const t=j/48,u=i/16,k=p.length/3
   p.push(...at(u,t).toArray());uv.push(u*(side?5:4),t*12)
   if(i&&j)idx.push(k-18,k-1,k,k-18,k,k-17)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  add(geo,fills[id])
  for(const a of [0,1]){
   tube(Array.from({length:33},(_,i)=>at(a,i/32)),.028,rim)
   tube(Array.from({length:17},(_,i)=>at(i/16,a)),.027,rim)
  }
  const foot=at(.5,0)
  tube([new T.Vector3(foot.x,1.13,foot.z),foot],.036,rim)
  add(new T.CylinderGeometry(.077,.132,.1,24),steel).position.set(foot.x,1.19,foot.z)
 }
 // Mineral trails below the two spill edges. Layer on the existing stone.
 const wall=document.createElement('canvas');wall.width=1024;wall.height=192
 const ctx=wall.getContext('2d')
 let seed=113
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 ctx.fillStyle='#d6ccba';ctx.fillRect(0,0,1024,192)
 for(let j=0;j<44000;j++){
  ctx.fillStyle=j%2?'#291f1821':'#fffbe829'
  ctx.fillRect(rnd()*1024,rnd()*192,1+rnd()*2,1+rnd()*2)
 }
 for(let row of [39,109]){
  for(let i=0;i<1024;i++){
   const length=5+Math.pow(rnd(),4)*65
   const grad=ctx.createLinearGradient(i,row,i,row+length)
   grad.addColorStop(0,'#604b3380');grad.addColorStop(1,'#af917800')
   ctx.fillStyle=grad;ctx.fillRect(i,row+rnd()*4,1.4,length)
  }
 }
 const face=new T.CanvasTexture(wall);face.colorSpace=T.SRGBColorSpace;face.anisotropy=8
 const travertine=new T.MeshStandardMaterial({map:face,bumpMap:face,bumpScale:.007,roughness:.77})
 for(const side of [-1,1]){
  const slab=add(new T.PlaneGeometry(9.27,.67),travertine)
  slab.position.set(side*3.267,.669,0);slab.rotation.y=side*PI/2
  for(let j=-3;j<=3;j++)add(new T.BoxGeometry(.012,.68,.009),steel).position.set(side*3.269,.667,j*1.44)
 }
 // Batch local geometry by shared finish without changing its silhouette.
 const groups=new Map()
 for(const m of [...base.children]){
  m.updateMatrix()
  if(!groups.has(m.material))groups.set(m.material,[])
  groups.get(m.material).push(m.geometry.applyMatrix4(m.matrix))
  base.remove(m)
 }
 for(const [material,parts] of groups){
  const merged=combineTulip(parts)
  merged.computeBoundingSphere()
  add(merged,material)
  for(const g of parts)g.dispose()
 }
 return base
}

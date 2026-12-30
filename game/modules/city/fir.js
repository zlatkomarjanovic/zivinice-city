// Revolve the measured profile into irregular tiers. Back and side branches
// are inferred, while the front ornaments retain the source elevation.
import {inTurns} from './engine/in-turns.js'
export function fir(options){return inTurns(null,firSteps(options))}
export function* firSteps({T,season,block,beam,ball,rod,tree,F}){
 let seed=9285
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const root=new T.Group()
 root.name='Božićna jelka';season.add(root)
 root.position.set(-6.12,F+.45,-5.59)
 const H=3.27,tau=Math.PI*2,gold=0xc89436
 const xyz=[],rgb=[],indices=[]
 const vertex=(a,h,r,t,col)=>{
  xyz.push(r*Math.sin(a)+t*Math.cos(a),h,r*Math.cos(a)-t*Math.sin(a))
  rgb.push(col*.58,col,col*.32)
 }
 const wood=(color,x,y,z,w,h,d,key='brass',g=rod)=>block(root,color,x,y,z,w,h,d,key,0,0,0,g)
 const pt=(a,h,r)=>[r*Math.sin(a),h,r*Math.cos(a)]
 wood(0x60432e,0,.02,0,.117,H*.93,.117,'oak')
 wood(0x2a372e,0,.01,0,.31,.153,.31)
 for(let k=0;k<4;k++)beam(root,0x3f4a3e,[0,.16,0],pt(k*1.571,.024,.23),.041)
 for(const [j,radius] of tree.profile.entries()){
  yield
  const y=H*(.096+j*.047),n=7+Math.floor(8*radius/.29)
  for(let k=0;k<n;k++){
   const angle=(k+rand()*.45)*tau/n+j*1.42,r=radius*H*(.84+rand()*.24)
   const at=t=>[angle+.092*Math.sin(3*t+j),y+.14*t*t-.098*Math.sin(2.83*t)+.03*Math.sin(k),r*t]
   beam(root,0x423622,pt(...at(.01)),pt(...at(.82)),.018,'oak')
   for(let b=0;b<14;b++){
    const t=.03+b*.069,[a,h,d]=at(t),width=(.15-t*.103)*(.63+r*.5)
    for(let side=-1;side<2;side++){
     const light=.023+rand()*.046+.036*t
     const ix=xyz.length/3
     vertex(a,h,d,-.021,light*.42);vertex(a,h+.02,d,.021,light*.58)
     vertex(a,h+.029+rand()*.057,d+.081,side*width,light)
     vertex(a,h+.053+rand()*.039,d+.104,side*width*.73,light*1.18)
     indices.push(ix,ix+1,ix+2,ix+2,ix+1,ix+3)
    }
   }
  }
 }
 yield
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(indices);g.computeVertexNormals()
 const pine=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89}))
 pine.name='Grančice';pine.castShadow=true;pine.receiveShadow=true;root.add(pine)
 const radial=y=>H*tree.profile[Math.min(17,Math.max(0,Math.round((y/H-.096)/.047)))]
 for(const [j,[px,py]] of tree.ornaments.entries()){
  const y=H*(1-py/1536),x=H*(px-512)/1536
  const r=Math.max(Math.abs(x)+.01,radial(y)*.92),z=Math.sqrt(r*r-x*x)
  for(const s of [-1,1]){
   const v=s*z,u=x*s
   wood(j%2?gold:0xb20e19,u,y-.042,v,.083,.083,.083,'brass',ball)
   wood(gold,u,y+.036,v,.019,.013,.019)
   beam(root,gold,[u,y+.045,v],[u*.86,y+.115,v*.86],.003)
  }
 }
 let last
 for(let k=0;k<158;k++){
  const y=H*(.16+k*.00452),a=.269*k,r=radial(y)*.963
  const p=pt(a,y,r)
  if(last)beam(root,0x273822,last,p,.004)
  wood(0xffd87c,p[0],y,p[2],.024,.029,.024,'lamp',ball);last=p
 }
 const star=new T.Shape()
 for(let k=0;k<=10;k++){
  const a=k*Math.PI/5,r=k%2?.047:.108
  star[k?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
 }
 const tip=new T.Mesh(new T.ExtrudeGeometry(star,{depth:.023,bevelSize:.008,bevelThickness:.016,bevelSegments:2}),new T.MeshStandardMaterial({color:gold,metalness:.67,roughness:.31,emissive:0x80470f}))
 tip.position.y=H*.958;root.add(tip)
 // Clone after bins have been assembled to reuse all vertex buffers.
 return ()=>{
  const other=root.clone();other.position.x*=-1;other.rotation.y=2.86
  other.name='Jelka desno';season.add(other)
 }
}

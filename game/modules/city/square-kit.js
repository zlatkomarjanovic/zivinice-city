import {gustGLSL,treeBlow} from './tree-cards.js'
// A tuft of nine folded, tapering leaves that bend outwards, one unit high around the middle.
// It fills the box that a caller of leaf() asks for and spreads a little over it.
let tufts=null
function tuft(T){
 if(tufts)return tufts
 const p=[],c=[],ix=[]
 for(let i=0;i<9;i++){
  const a=i*2.39996,l=.72+.28*((i*.618)%1),out=.35+1.15*((i*.382)%1),w=.34+.12*(i%3),n=p.length/3,dx=Math.cos(a),dz=Math.sin(a)
  for(let j=0;j<4;j++){
   const t=j/3,r=.12+out*t*t,y=-.5+l*(t-.16*t*t*out),q=w*[.35,1,.8,.04][j],shade=.42+.58*t
   for(const e of [-1,0,1]){p.push(dx*r-dz*q*e,y+(e?.05:0),dz*r+dx*q*e);c.push(shade*(e?1:.86),shade*(e?1:.9),shade*(e?1:.8))}
   if(j)for(const e of [0,1]){const k=n+3*(j-1)+e;ix.push(k,k+1,k+3,k+1,k+4,k+3)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(ix);g.computeVertexNormals();return tufts=g
}
// The tips give way to the gusts that move the trees, about a centimetre. The foot stays.
function sway(m,time){
 if(!time)return
 m.customProgramCacheKey=()=>'square leaves'
 m.onBeforeCompile=s=>{
  s.uniforms.leafTime=time;s.uniforms.zvWindy=treeBlow
  s.vertexShader='uniform float leafTime;\n'+gustGLSL+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
   {mat3 t=mat3(modelMatrix)*mat3(instanceMatrix);vec3 w=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
    float tip=clamp(position.y+.5,0.,1.),g=zvGust(w,leafTime);
    vec3 move=tip*g*(vec3(-.0094,0.,.0033)*(1.+sin(leafTime*1.4+w.x*.9+w.z*1.3))+.004*sin(leafTime*vec3(4.3,5.1,3.7)+w.zxy*5.+position.xyz*3.));
    transformed+=vec3(dot(t[0],move)/dot(t[0],t[0]),dot(t[1],move)/dot(t[1],t[1]),dot(t[2],move)/dot(t[2],t[2]));}
   #endif`)
 }
}
// Metres, Y up. Reuse primitives by shape and finish instead of one draw per fitting.
export function fittings(T,parent,name,x,y,z,angle=0){
 const root=new T.Group()
 root.name=name;root.position.set(x,y,z);root.rotation.y=angle;parent.add(root)
 const lists=new Map(),tmp=new T.Object3D(),color=new T.Color()
 function part(key,x,y,z,w,h,d,c,yaw=0,rx=0,rz=0){
  tmp.position.set(x,y+h*.5,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,yaw,rz,'YXZ')
  tmp.updateMatrix()
  if(!lists.has(key))lists.set(key,[])
  lists.get(key).push([tmp.matrix.clone(),c])
 }
 const box=(...a)=>part('box',...a)
 const post=(...a)=>part('post',...a)
 const glow=(...a)=>part('glow',...a)
 const bulb=(...a)=>part('bulb',...a)
 const metal=(...a)=>part('metal',...a)
 const leaf=(...a)=>part('leaf',...a)
 function hoop(x,y,z,r,t,c,lit=false,vertical=false,yaw=0){
  const key=(lit?'halo':'hoop')+t/r
  part(key,x,y-(vertical?r:r/2),z,r,vertical?2*r:r,vertical?r:2*r,c,yaw,vertical?0:Math.PI/2)
 }
 function mesh(g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;root.add(o);return o
 }
 function label(text,x,y,z,w,h,bg,ink,yaw=0){
  const c=document.createElement('canvas')
  c.width=512;c.height=Math.max(48,Math.round(512*h/w))
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)
  ctx.font='bold '+Math.floor(c.height*.65)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=ink;ctx.fillText(text,256,.52*c.height,485)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.MeshStandardMaterial({map,roughness:.56,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.24})
  mesh(new T.PlaneGeometry(w,h),m,x,y,z).rotation.y=yaw
 }
 function finish(){
  const stone=new T.MeshStandardMaterial({roughness:.76,envMapIntensity:.5})
  const alloy=new T.MeshStandardMaterial({roughness:.34,metalness:.57})
  const lamp=new T.MeshBasicMaterial({color:new T.Color(1.65,1.55,1.34),toneMapped:false})
  const leaves=new T.MeshStandardMaterial({roughness:.89,envMapIntensity:.27,side:T.DoubleSide,vertexColors:true});sway(leaves,parent.userData.surfaceTime)
  const cube=new T.BoxGeometry(),detail=[]
  root.userData.detail=d=>{for(const [m,r] of detail)m.visible=d<r*r}
  for(const [key,rows] of lists){
   const ring=/^(halo|hoop)/.test(key)
   const g=ring?new T.TorusGeometry(1,Number(key.slice(4)),7,64).scale(1,.5,1):
    (key==='post'||key==='brassPost')?new T.CylinderGeometry(.5,.5,1,16):key==='pot'?new T.CylinderGeometry(.5,.34,1,14):
    key==='bulb'?new T.SphereGeometry(.5,10,7):key==='leaf'?tuft(T):cube
   const mat=/^(halo|glow|bulb)/.test(key)?lamp:key==='metal'||key==='pot'||ring?alloy:key==='leaf'?leaves:stone
   const o=new T.InstancedMesh(g,mat,rows.length)
   o.name=name+' / '+key
   rows.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,color.set(c))})
   o.receiveShadow=mat!==lamp
   o.castShadow=mat!==lamp&&key!=='leaf'&&!ring
   if(key==='leaf'||key==='pot')detail.push([o,43])
   if(key==='glow'||key==='bulb')detail.push([o,62])
   root.add(o)
  }
  lists.clear()
  return root
 }
 return {root,part,box,post,glow,metal,leaf,bulb,hoop,mesh,label,finish}
}

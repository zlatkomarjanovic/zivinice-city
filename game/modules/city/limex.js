// Commercial corner north of the Bosanska underpass. World frame matches
// the mapped southeast elevation of building 944848384. Design estimates.
const site=944848384,x=-158.4175,z=-888.3125,a=Math.atan2(5.31,15.38)
const c=Math.cos(a),s=Math.sin(a)
function xy(u,v){return [x+c*u-s*v,z+s*u+c*v]}
function uv(X,Z){return [c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x)]}
function eastEdge(v){
 // Intersect each row of pavers with the edge of Bosanska.
 const lean=9.57/57.17
 return (-142.3-x-lean*(z+858.68)+v*(s-lean*c))/(c+s*lean)
}
export function forecourt(X,Z){
 if(Math.abs(X-x)>35||Math.abs(Z-z)>37)return false
 const [u,v]=uv(X,Z)
 return u>=-15&&u<=eastEdge(v)&&v>=7.1&&v<=23.1
}
import {refitMap} from './refit-lots.js'
export function prepareLimex(D,homes,corridor){
 refitMap(D,homes)
 const index=D.blocks.findIndex(([,id])=>id===site)
 if(index<0)return
 for(const k of ['links','doors'])homes[k]=homes[k].filter(([i])=>i!==index)
 corridor.facades=corridor.facades.filter(([i])=>i!==index)
 D.trees=D.trees.filter(([X,Z])=>!forecourt(X,Z))
}
export function limex(city,frame,base,body){
 const {T,chunks,ground,mats}=city
 if(!city.D.blocks.some(([,id])=>id===site))return
 for(const [m,b] of chunks){
  if(![mats.ivory,mats.tile,mats.flat].includes(m.material)||Math.hypot(x-b.center.x,z-b.center.z)>b.radius+14)continue
  const p=m.geometry.attributes.position
  for(let i=0;i<p.count;i+=3){
   const [u,v]=uv((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3)
   if(Math.abs(u)>8.61||Math.abs(v)>7.66)continue
   for(let j=1;j<3;j++)p.setXYZ(i+j,p.getX(i),p.getY(i),p.getZ(i))
   p.needsUpdate=true
  }
 }
 const Y=ground(x,z)-base
 const front=frame(x,z,a,Y),{box:b}=front
 const steel=0x606974,metal=0xabb4b8,trim=0xdbdedb,blue=0x468cb1,coal=0x26313b,saffron=0xe7833b
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=512
 const ctx=canvas.getContext('2d'),xyz=[],uvs=[]
 for(const [i,t,fg,bg] of [[0,'L I M E X','#d04f30','#ece8df'],[1,'beko','#fcffff','#4896be'],[2,'GREE','#f8fcff','#2b5487'],[3,'LIMEX','#e6e9e6','#213344']]){
  ctx.fillStyle=bg;ctx.fillRect(0,i*128,1024,128)
  ctx.fillStyle=fg;ctx.font='bold 113px Arial';ctx.textAlign='center'
  ctx.save();ctx.translate(512,i*128+103);ctx.scale(907/Math.max(1,ctx.measureText(t)?.width||907),1)
  ctx.fillText(t,0,0);ctx.restore()
 }
 function sign(f,row,u,y,v,w,h,rot=false){
  for(const [p,q] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   xyz.push(...f.pt(u+(p-.5)*w,y+(q-.5)*h,v))
   uvs.push(.003+(rot?q:p)*.994,1-(row+.01+.98*(rot?p:1-q))/4)
  }
 }
 b(0x93969a,0,6.15,0,16,14.8,13.96)
 b(coal,0,13.57,0,16.29,.28,14.28,1)
 // Vertical end towers flank the coloured spandrels.
 for(const d of [-1,1]){
  b(0xb7b9b7,d*6.85,6.73,6.28,2.57,14.58,1.92)
  b(steel,d*6.85,13.99,6.28,2.66,.095,2,1)
  for(let j=0;j<10;j++)b(0x929896,d*6.85,1.02+j*1.26,7.247,2.54,.022,.035,1,true)
  b(saffron,d*5.39,2,7.34,.37,4,.71,1)
 }
 b(coal,0,7.29,7,11.04,11.18,.38,1)
 for(let j=0;j<7;j++){
  const u=(j-3)*1.54
  b(j===3?0x485960:0x2b4355,u,1.65,7.27,1.52,3.12,.094,2)
  b(0x465664,u,11.19,7.22,1.48,1.66,.12,2)
  for(let r=0;r<3;r++)b(r===2?trim:blue,u,4.99+r*2.12,7.41,1.54,2.108,.25,2)
  b(metal,u-.764,8.08,7.553,.042,8.13,.052,1)
  b(trim,u-.76,1.7,7.34,.056,3.07,.078,1)
 }
 for(let i=0;i<4;i++)b(metal,0,3.94+2.12*i,7.557,10.84,.052,.051,1)
 b(saffron,0,12.65,7.43,11.45,1.22,1.4,1)
 b(steel,0,13.31,7.43,11.56,.101,1.47,1)
 b(coal,0,3.63,7.42,5.98,.89,.49,1)
 b(trim,0,14.013,8.061,6.73,1.23,.105,1)
 sign(front,0,0,14.013,8.123,6.69,1.21)
 sign(front,1,0,7.09,7.601,5.01,1.6)
 sign(front,2,-6.82,8.32,7.32,1.69,6.21,true)
 sign(front,3,0,3.63,7.681,5.54,.86)
 const g=frame(x,z,a-Math.PI/2,Y)
 for(let i=0;i<8;i++){
  const v=(i-3.5)*1.55
  for(let j=0;j<5;j++)g.box(j===3?trim:0x416573,v,1.27+j*2.41,8.14,1.52,2.39,.19,2)
  g.box(steel,v-.768,6.07,8.29,.068,12.11,.18,1)
 }
 g.box(saffron,0,12.65,8.16,12.88,1.23,1.12,1)
 sign(g,2,0,13.75,8.29,5.68,1.07)
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:atlas,roughness:.62}))
 mesh.receiveShadow=true;body.add(mesh)
 // A sloping paved loading apron is tied to the depressed local street.
 const at=(u,v)=>{const [X,Z]=xy(u,v);return [u,ground(X,Z)-base-Y+.155,v]}
 for(let j=0;j<23;j++)for(let k=0;k<10;k++){
  const corner=(i,r)=>{const v=7.1+r*1.6;return at(-15+(eastEdge(v)+15)*i/23,v)}
  front.face(0xaaa9a1,[corner(j,k),corner(j,k+1),corner(j+1,k+1),corner(j+1,k)],3)
 }
 for(let j=0;j<7;j++){
  const u=-12+2.57*j
  for(let i=0;i<4;i++)front.pipe(0xede8cf,at(u,12+i*1.275),at(u,13.275+i*1.275),.069,3,false)
 }
 for(let j=0;j<4;j++){
  const u=8+1.15*(j%2),v=11+1.61*(j>>1),y=at(u,v)[1]
  b(0x98754e,u,y+.086,v,1.14,.17,1.43,4)
  for(let r=0;r<6;r++)b(r%2?0xd3d6cd:0xbfcbc5,u,y+.277+.196*r,v,1.1,.191,1.39)
 }
}

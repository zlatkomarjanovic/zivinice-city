// ADEN storefront, II ulica parking and the return wall of the hall.
// Local axes from culture.js. One continuous surface to the parking cut,
// outside the two surveyed rows (ending u=-1.9 and starting at 10.75).
import {brickPaving,DARK} from './brick-paving.js'
import {adenDoor} from './civic-bkc.js'
const A=.585,c=Math.cos(A),s=Math.sin(A)
export const court=(u,v)=>[-167.55+c*u-s*v,-683.49+s*u+c*v]
export const paving=[[-20.97,.04],[20.98,.04],[20.98,8.19],[10,8.19],[10,20.99],[5.04,20.99],[5.04,8.19],[-20.97,8.19]]
export function frontageHeight(x,z){
 const a=x+167.55,b=z+683.49,u=c*a+s*b,v=c*b-s*a
 return (v>=.04&&v<=8.19&&Math.abs(u)<20.97||v>=8.19&&v<20.99&&u>=5.04&&u<=10)?.207:0
}
export function frontages(city,root){
 const {ground,T}=city,group=new T.Group()
 group.name='ADEN · pločnik i prilaz iz II ulice'
 root.add(group)
 brickPaving(city,{name:'BKC · predvorje i bočni prilaz',parent:group,area:paving.map(p=>court(...p)),
  height:(x,z)=>ground(x,z)+.207,dir:[c,s],from:court(0,0),field:0xaea9a0,
  bands:[[1.32,1.65,DARK],[6.93,7.095,0x877e70],[7.59,8.25,DARK],[19.8,20.13,DARK]],
  shade:(x,z)=>.81+.19*Math.min(1,Math.max(0,((z+683.49)*c-(x+167.55)*s-.54)/1.4)),
  grates:[[-16,7.91],[-3,7.91],[14,7.91]].map(p=>[...court(...p),A]),
  edge:{width:.094,drop:.09}})
 const rows=[],m=new T.Object3D()
 function box([x,z],y,w,h,d,color,yaw=-A){
  m.position.set(x,y,z);m.rotation.y=yaw;m.scale.set(w,h,d);m.updateMatrix()
  rows.push([m.matrix.clone(),color])
 }
 // Subdivided thresholds and a ribbed scraper, not a raised obstacle.
 for(let i=-4;i<=4;i++){
  const q=court(adenDoor+i*.365,.64),y=ground(...q)
  box(q,y+.214,.361,.017,1.12,0x6b6961)
  for(let j=-2;j<=2;j++)box(court(adenDoor+i*.365+j*.065,.64),y+.227,.031,.011,1,0x393b38)
 }
 // Slender downward lights in the shop soffit and rails below each display.
 const glow=[]
 for(const [left,right] of [[-6.95,-3.6],[-3.45,-.2],[-.05,3.3],[3.45,6.95],[13.95,16.9],[17.05,20.45]]){
  const mid=(left+right)/2,q=court(mid,.74),y=ground(...court(0,0)),width=right-left-.11
  box(q,y+3.76,width,.185,.17,0x363731)
  glow.push([q,y+3.661,width-.045,.015,.122])
  const lip=y+(left>10?.67:.57)
  box(court(mid,.662),lip,width,.055,.095,0x52585a)
  for(const dx of [-1,1])box(court(mid+dx*(width/2-.05),.657),lip-.11,.05,.215,.073,0x626568)
 }
 // Stairless return where the side wing used to cross the painted wall.
 const hall=(a,b)=>[-144+a*Math.cos(.543)-b*Math.sin(.543),-755+a*Math.sin(.543)+b*Math.cos(.543)]
 const floor=ground(-144,-755)
 box(hall(25.23,13.37),floor+1.17,.16,4.01,2.24,0xa8524a,-.543)
 box(hall(25.21,13.37),floor+.13,.18,.53,2.24,0x706e66,-.543)
 // Low level runoff and downpipes terminate against the newly exposed wall.
 for(let j=0;j<53;j++)box(hall(j-27.45,12.32),floor+.18,.99,.4,.086,0x716c65,-.543)
 for(const j of [-3,-1,1,3])box(hall(-1.25+(j+.5)*5.859,12.34),floor+1.58,.106,3.1,.107,0x35302e,-.543)
 const body=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.74}),rows.length)
 rows.forEach(([matrix,tint],i)=>{body.setMatrixAt(i,matrix);body.setColorAt(i,new T.Color(tint))})
 body.receiveShadow=true;body.castShadow=true;group.add(body)
 const led=new T.MeshStandardMaterial({color:0xe7dfcd,emissive:0xffddad,emissiveIntensity:0})
 const strip=new T.InstancedMesh(body.geometry,led,glow.length)
 glow.forEach(([[x,z],y,w,h,d],i)=>{
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=-A;m.updateMatrix();strip.setMatrixAt(i,m.matrix)
 })
 group.add(strip)
 return (x,z,n)=>{group.visible=Math.abs(x+164)<177&&Math.abs(z+715)<192;led.emissiveIntensity=2.6*n}
}

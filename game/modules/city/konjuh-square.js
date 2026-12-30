// Trg veterana policije west of Hotel Konjuh: the paved square with its chevrons and the
// row of white booths under red roofs. Drone 438 to 441 s, solved camera, see konjuh-site.md.
// Local metres: u from the street to the north along the mapped service way, v to the east.
import {plants} from './monument-plants.js'
import {flowerBeds} from './flower-beds.js'
const {PI,sin,cos,atan2,hypot,abs,min}=Math
export const SQUARE=[-5.64,-498.02,atan2(-.9318,-.363)]
// The street crosses at 14 degrees, so the front edge follows its kerb.
const front=v=>2.75+.255*v
export const EDGE={u0:3.8,u1:57,v0:-4,v1:9.6},HIGH=.205
export const booths=[14.4,19.2,24,28.8,33.6,38.4,43.2,48].map(u=>[u,10.95])
export const posts=[[17,2.6],[29,2.6],[41,2.6]]
const beds=[[10.6,6.9,1.5],[10.6,3,1.5]]
const trees=[[17.5,-7.6,5.4,'redplum'],[24.5,-8.6,6,'redplum'],[34,-7.4,7.8,'pine'],[43,-8.4,8.6,'linden'],[8.8,13.8,9,'linden']]
const c=cos(SQUARE[2]),s=sin(SQUARE[2])
export const at=(u,v)=>[SQUARE[0]+c*u-s*v,SQUARE[1]+s*u+c*v]
const local=(x,z)=>[c*(x-SQUARE[0])+s*(z-SQUARE[1]),c*(z-SQUARE[1])-s*(x-SQUARE[0])]
export function prepareSquare(D){
 if(D.trees){
  D.trees=D.trees.filter(([x,z])=>{const [u,v]=local(x,z);return !(u>EDGE.u0-1&&u<EDGE.u1+1&&v>EDGE.v0-1&&v<12.6)})
  for(const [u,v,h,kind] of trees){const [x,z]=at(u,v);if(!D.trees.some(([a,b])=>hypot(a-x,b-z)<2.5))D.trees.push([x,z,h,kind])}
 }
 if(!D.circles)return
 for(const p of booths)for(const k of [-.55,.55])D.circles.push([...at(p[0]+k,p[1]),1.05])
 for(const p of posts)D.circles.push([...at(...p),.1])
 for(const [u,v,r] of beds)D.circles.push([...at(u,v),r])
}
export function konjuhSquare(city,section,F){
 const {T,ground,pbr}=city,q=section(F,'Trg veterana policije · popločanje i štandovi',230),{block,metal,fine,pipe}=q
 const base=ground(F.x,F.z),level=(u,v)=>ground(...at(u,v))-base
 // One sheet of pavers. The colour of each row is laid, not painted: light field, dark
 // chevrons that point to the street, a dark border.
 const pos=[],uv=[],col=[],idx=[]
 const quad=(ring,h,tone)=>{
  const k=pos.length/3
  for(const [u,v] of ring){const [x,z]=at(u+(front(v)-EDGE.u0)*Math.max(0,1-(u-EDGE.u0)/12),v);pos.push(x,ground(x,z)+h,z);uv.push(u,v);const t=tone*(.95+.1*abs(sin(u*.7+v*1.3)));col.push(t,t*.985,t*.955)}
  idx.push(k,k+2,k+1,k,k+3,k+2)
 }
 const {u0,u1,v0,v1}=EDGE,mid=(v0+v1)/2,half=(v1-v0)/2
 for(let i=0;i<Math.ceil((u1-u0)/2);i++)for(let j=0;j<7;j++){
  const a=u0+i*2,b=min(u1,a+2),x=v0+(v1-v0)*j/7,y=v0+(v1-v0)*(j+1)/7
  quad([[a,x],[b,x],[b,y],[a,y]],HIGH,1.12)
 }
 const PITCH=2.1,WIDE=.72
 for(let u=u0-half;u<u1;u+=PITCH)for(const side of [-1,1])for(let k=0;k<4;k++){
  // Each arm runs at 45 degrees and is cut at the ends of the square.
  const line=t=>u+half-t,t0=half*k/4,t1=half*(k+1)/4
  const cut=v=>Math.max(u0,min(u1,v)),ring=[[line(t0),t0],[line(t0)+WIDE,t0],[line(t1)+WIDE,t1],[line(t1),t1]].map(([x,t])=>[cut(x),mid+side*t])
  if(ring.every(p=>p[0]===ring[0][0]))continue
  quad(side>0?ring:ring.reverse(),HIGH+.005,.42)
 }
 for(const [a,b,x,y] of [[u0,u1,v0,v0+.4],[u0,u1,v1-.4,v1],[u0,u0+.4,v0,v1],[u1-.4,u1,v0,v1]])
  for(let i=0,n=Math.ceil((b-a)/3);i<n;i++)quad([[a+(b-a)*i/n,x],[a+(b-a)*(i+1)/n,x],[a+(b-a)*(i+1)/n,y],[a+(b-a)*i/n,y]],HIGH+.008,.5)
 const g=new T.BufferGeometry()
 for(const [k,v,n] of [['position',pos,3],['uv',uv,2],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
 const m=pbr?.has?.('paver_grey')?pbr.get('paver_grey',{detail:1.02}):new T.MeshStandardMaterial({color:0xa9a59c,roughness:.92})
 m.vertexColors=true;m.side=T.DoubleSide
 const sheet=new T.Mesh(g,m);sheet.name='Trg veterana policije · opločnik';sheet.receiveShadow=true;q.group.add(sheet)
 // Kerbs down to the lawn, open towards the street.
 for(const v of [v0-.07,v1+.07])for(let u=front(v);u<u1;u+=2)block(0xaaa79f,u+1,level(u+1,v)-.12,v,1.98,.31,.14)
 for(let v=v0;v<v1;v+=1.7)block(0xaaa79f,u1+.07,level(u1,v+.85)-.12,v+.85,.14,.31,1.68)
 for(const [i,[u,v]] of booths.entries()){
  // Open to the square, that is to smaller v. White boards, green shutters, ribbed red roof.
  const y=level(u,v)+.1
  block(0xa8a49b,u,y-.3,v,3.1,.36,2.4)
  block(0xeeebe1,u,y+.06,v,2.7,2.25,2)
  for(let k=-6;k<=6;k++)fine(0xd8d4c8,u+k*.21,y+.1,v-1.01,.014,2.2,.02)
  const open=i%3===1
  metal(open?0x23302a:0x2c6e4d,u,y+1.02,v-1.02,1.7,1.05,.05)
  if(open)metal(0x2c6e4d,u,y+2.05,v-1.42,1.7,.05,.85,0,-.25)
  block(0xe4e0d4,u,y+.94,v-1.14,1.86,.07,.3)
  metal(0x2c6e4d,u-1.37,y+1.1,v,.04,.9,.9)
  for(const side of [-1,1]){
   metal(0x9c3331,u,y+2.52,v+side*.62,3.15,.05,1.42,0,side*.44)
   for(let k=-7;k<=7;k++)fine(0x7f2726,u+k*.215,y+2.55,v+side*.62,.03,.05,1.42,0,side*.44)
  }
  for(const e of [-1.33,1.33])for(const [w,h] of [[1.7,0],[1.1,.22],[.5,.44]])block(0xeeebe1,u+e,y+2.3+h,v,.06,.23,w)
  metal(0x7a2423,u,y+2.86,v,3.17,.06,.2)
 }
 for(const [u,v] of posts){
  const y=level(u,v)+HIGH
  pipe(0x1f2a26,u,y-.05,v,.12,.55);pipe(0x1f2a26,u,y+.45,v,.05,4.1)
  for(const k of [-1,1]){fine(0x1f2a26,u,y+4.3,v+k*.26,.04,.04,.52);for(const r of [0,PI/4])fine(0xf1ebdc,u,y+4.33,v+k*.52,.28,.34,.28,r)}
 }
 for(const [u,v,r] of beds){
  const y=level(u,v)+HIGH
  for(let i=0;i<14;i++){const a=i*PI/7;block(0xa5a197,u+cos(a)*r,y-.05,v+sin(a)*r,r*.46,.24,.14,-a-PI/2)}
  block(0x4f3d2c,u,y-.05,v,r*1.35,.17,r*1.35);block(0x4f3d2c,u,y-.05,v,r*1.35,.168,r*1.35,PI/4)
 }
 q.finish()
 if(city.kit?.field){
  const rows=beds.flatMap(([u,v,r])=>Array.from({length:6},(_,i)=>{const a=i*2.4,d=r*.34*Math.sqrt(i/6);return [...at(u+cos(a)*d,v+sin(a)*d),a,.62+.14*sin(i*3),.8]}))
  plants(city,q.group).set('tree_juniper_a',rows,{near:[30,70],far:210,lift:HIGH})
  // A border of bedding plants inside the kerb, the junipers of the drone film keep the middle (kinds estimated).
  const border=beds.flatMap(([u,v,r],b)=>[0,1].flatMap(row=>Array.from({length:row?22:28},(_,i,n=row?22:28)=>{
   const a=(i+row*.5)*2*PI/n,d=r*(row?.68:.83),y=base+level(u+cos(a)*d,v+sin(a)*d)+HIGH+.12
   return [...at(u+cos(a)*d,v+sin(a)*d),y,row?(b?'zuta':'bijela'):i%7<4?'pelargonija':'petunija',a*3]
  })))
  flowerBeds(city,border.map(([x,z,y,kind,a],i)=>[x,y,z,kind,1.05+.25*((i*.618)%1),a]),'Trg veterana policije · cvijeće',q.group)
 }
 return {height(x,z){const [u,v]=local(x,z);return u>front(v)&&u<u1&&v>v0&&v<v1?HIGH:0}}
}

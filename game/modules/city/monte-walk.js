// The pavements of the centre around Monte, Gradska uprava, the pharmacy corner and the
// street front of Islamski centar are one kind of ground in Walk01 (seconds 300 to 345,
// 372 to 395 and 518): red and grey interlocking pavers up to a plain concrete kerb. Until
// 24 December 2026 the imported sheet drew pale square slabs and a dark granite strip there.
import {behaton,behatonTint,tileU,tileV} from './brick-paving.js'
import {locate} from './alije-data.js'
import {kerbStone,softBox} from './soft-box.js'
export const WALK=0x766359
// Slabs stay in front of the boulevard, east of the round corner of the mosque (second 530).
export const slabs=(x,z)=>x>66&&x<215&&z< -272&&z> -404||x>131&&x<215&&z<=-404
// The part of the general sheet that is drawn here: the footways of Oslobođenja and the four
// corners at Monte. Further along Alije Izetbegovića the street has its own pavement.
const JUNCTION=247,ARM=[11,17],MONTE_SIDE=62
export function zone(x,z){
 if(x<-190||x>300||slabs(x,z))return false
 const L=locate(x,z),m=L.metres-JUNCTION
 if(L.distance<14)return m>-(L.offset<0?MONTE_SIDE:ARM[0])&&m<ARM[1]
 return osloWalk(x,z,17)
}
export function splitWalk(points){
 const brick=[],rest=[],len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,((a[2]??.28)+(b[2]??.28))/2]
 function put(a,b,c,depth){
  // Only whether all six points agree matters: stop at the first that does not.
  let n=0;const first=zone(a[0],a[1]),other=p=>zone(p[0],p[1])!==first
  n=other(b)||other(c)||other(mid(a,b))||other(mid(b,c))||other(mid(c,a))?3:first?6:0
  const ab=len(a,b),bc=len(b,c),ca=len(c,a),most=Math.max(ab,bc,ca)
  if(depth<14&&(n&&n<6&&most>.16||most>9)){
   if(bc>=ab&&bc>=ca)[a,b,c]=[b,c,a]
   else if(ca>=ab&&ca>=bc)[a,b,c]=[c,a,b]
   const m=mid(a,b);put(a,m,c,depth+1);put(m,b,c,depth+1);return
  }
  ;(zone((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3)?brick:rest).push(a,b,c)
 }
 for(let i=0;i<points.length;i+=3)put(points[i],points[i+1],points[i+2],0)
 return {brick,rest}
}
// Takes the pavers and the kerb of the zone out of the plan and draws them here. plan.brick
// stays as the walking surface for sidewalks.js.
export function centreWalk({T,scene,ground,chunks,drawn},plan){
 const tile=splitWalk(plan.tile),edge=splitWalk(plan.edge)
 plan.tile=tile.rest;plan.edge=edge.rest;plan.brick=[...tile.brick,...edge.brick]
 const kerbs=plan.curb.filter(([x,z])=>zone(x,z));plan.curb=plan.curb.filter(([x,z])=>!zone(x,z))
 if(drawn?.('monte-walk'))return
 const walk=brickSheet(T,ground,plan.brick);scene.add(walk);chunks?.push([walk,walk.geometry.boundingSphere,false])
 // Low kerb of light concrete with a narrow gutter, seconds 306 to 345 of Walk01.
 const stone=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,envMapIntensity:.32});stone.userData.cityFinish='masonry'
 const m=new T.Matrix4(),q=new T.Quaternion(),at=new T.Vector3(),size=new T.Vector3(),turn=new T.Euler(0,0,0,'YXZ'),tone=new T.Color()
 // The gutter is one set, the kerb three kinds of stone with worn upper edges.
 const kind=i=>(i*5+(i>>2))%3,left=[0,0,0];kerbs.forEach((_,i)=>left[kind(i)]++)
 const rows=new T.InstancedMesh(softBox(T,1,.06,.141,.008),stone,kerbs.length),stones=left.map((n,variant)=>new T.InstancedMesh(kerbStone(T,{w:.163,h:.23,r:.024,variant}),stone,n)),next=[0,0,0]
 kerbs.forEach(([x,z,r,l],i)=>{
  const c=Math.cos(r),s=Math.sin(r),slope=Math.atan2(ground(x+.4*c,z+.4*s)-ground(x-.4*c,z-.4*s),.8)
  q.setFromEuler(turn.set(0,-r,slope))
  for(const [k,v,top,w,h,hex] of [[0,.071,.287,.163,.23,[0xb1aea6,0xa9a69f,0xb8b5ad][i*7%3]],[1,-.078,.15,.141,.06,0x7d7a74]]){
   const a=x-v*s,b=z+v*c
   const set=k?rows:stones[kind(i)],j=k?i:next[kind(i)]++
   set.setMatrixAt(j,m.compose(at.set(a,ground(a,b)+top-h/2,b),q,k?size.set(l+.012,h,w):size.set(l-.008,1,1)));set.setColorAt(j,tone.set(hex))
  }
 })
 for(const set of [rows,...stones]){set.name='Centar · ivičnjaci';set.receiveShadow=true;set.computeBoundingSphere();scene.add(set)}
 return {walk,rows,stones}
}
// Rows follow Oslobođenja, or Alije Izetbegovića away from the junction.
const oslo=[.948,-.318],alije=[-.338,-.941]
export const rowsAt=(x,z)=>{
 const off=Math.abs((z+238.5)*oslo[0]-(x-20)*oslo[1]),side=Math.abs((x-20)*alije[1]-(z+238.5)*alije[0])
 return side<off?alije:oslo
}
export const brickUV=(x,z,d)=>[(x*d[0]+z*d[1])/tileU,(z*d[0]-x*d[1])/tileV]
const worn=(x,z)=>.96+.07*Math.sin(.41*x+1.3*Math.sin(.23*z))*Math.cos(.37*z)+.035*Math.sin(1.7*x-1.1*z)
let tint=null
export function brickTone(T,x,z){
 tint??=behatonTint(T,WALK)
 const k=worn(x,z);return [tint[0]*k,tint[1]*k,tint[2]*k]
}
// points: [x,z,height above the terrain] in threes.
export function brickSheet(T,ground,points){
 const pos=[],uv=[],col=[]
 for(let i=0;i<points.length;i+=3){
  const t=points.slice(i,i+3)
  // The plan holds triangles of both directions. All face up here.
  if((t[1][1]-t[0][1])*(t[2][0]-t[0][0])-(t[1][0]-t[0][0])*(t[2][1]-t[0][1])<0)t.reverse()
  const d=rowsAt((t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3)
  for(const [x,z,h=.28] of t){pos.push(x,ground(x,z)+h,z);uv.push(...brickUV(x,z,d));col.push(...brickTone(T,x,z))}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.computeBoundingSphere()
 g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3))
 const mesh=new T.Mesh(g,behaton(T));mesh.name='Centar · behaton';mesh.receiveShadow=true
 return mesh
}
// Lowers the sheet under a finished pavement. region(x,z) gives the height of the finished
// surface above the terrain, or null outside. Triangles on the border are cut fine, so the
// sheet meets the stones at the border and lies 5 cm lower one hand further in.
export function sinkSheet(points,region,box){
 const out=[],len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const put=p=>{const y=region(p[0],p[1]);return y===null?p:[p[0],p[1],Math.min(p[2]??.28,y-.05)]}
 function split(a,b,c,depth){
  const ab=len(a,b),bc=len(b,c),ca=len(c,a),most=Math.max(ab,bc,ca)
  if(depth<16&&most>.14){
   const m=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3],first=region(a[0],a[1])!==null,other=(x,z)=>region(x,z)!==null!==first
   const inside=other(b[0],b[1])||other(c[0],c[1])||other(m[0],m[1])||other((a[0]+b[0])/2,(a[1]+b[1])/2)||other((c[0]+b[0])/2,(c[1]+b[1])/2)||other((a[0]+c[0])/2,(a[1]+c[1])/2)?3:first?7:0
   if(inside&&inside<7||inside===7&&most>.9||!inside&&most>2.4){
    if(bc>=ab&&bc>=ca)[a,b,c]=[b,c,a]
    else if(ca>=ab&&ca>=bc)[a,b,c]=[c,a,b]
    const h=a[2]===undefined&&b[2]===undefined?undefined:((a[2]??.28)+(b[2]??.28))/2,q=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(h!==undefined)q.push(h)
    split(a,q,c,depth+1);split(q,b,c,depth+1);return
   }
  }
  out.push(put(a),put(b),put(c))
 }
 for(let i=0;i<points.length;i+=3){
  const t=points.slice(i,i+3),xs=t.map(p=>p[0]),zs=t.map(p=>p[1])
  if(Math.max(...xs)<box[0]||Math.min(...xs)>box[1]||Math.max(...zs)<box[2]||Math.min(...zs)>box[3])out.push(...t)
  else split(...t,0)
 }
 return out
}
// The footways of Oslobođenja outside the plan of the centre, for sidewalks.js.
// Follow the surveyed bends of Oslobođenja. A direct chord cut the south
// footway diagonally from the pharmacy junction to the next crossing.
const line=[[-198.55,-235.39],[-94.8,-205.74],[-83.75,-204.38],[-70.76,-206.13],[-25.97,-222.08],[20.27,-238.54],[75.88,-257.02],[160.52,-289.71],[199.07,-304.8],[293.64,-339.24]]
export function osloWalk(x,z,reach=13){
 if(x<-190||x>300||slabs(x,z))return false
 for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  if((a+t*dx-x)**2+(b+t*dz-z)**2<reach*reach)return true
 }
 return false
}

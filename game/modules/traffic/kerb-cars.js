import {bayRuns} from './alije-roads.js'
import {point as onStreet} from './alije-data.js'
const {sin,cos,hypot,floor,abs,min,max,atan2,PI}=Math
const chance=(a,b)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-floor(v)}
// Cars that stand where people leave them in this town: in the marked bays of
// the main street, half on the verge of side streets without a pavement, and
// on the strip between the pavement and a house or a shop.
// The owner's walk shows about two of three marked bays taken and a car every
// 12 to 20 metres on side streets near the centre, fewer towards the edge.
//
// Every place is tested against walls, trees, fences, lamps, other parked cars,
// all driving lanes, junction mouths and everything people walk on.
export function kerbCars({roads,path,blocked,pole,walkable,taken,ground,level,clearBay,limit=330}){
 const out=[],drives=[],cells=new Map(),key=(x,z)=>floor(x/40)*8192+floor(z/40)
 const ways=roads.filter(([k,w,p,,bridge])=>k==='road'&&w>=3&&!bridge&&p.length>1).map(([,w,p,name])=>({w,p,name}))
 // Carriageways near a place.
 for(const way of ways)for(let i=1;i<way.p.length;i++){
  const [x,z]=way.p[i-1],[a,b]=way.p[i],len=hypot(a-x,b-z),e={way,x,z,dx:(a-x)/(len||1),dz:(b-z)/(len||1),len},seen=new Set()
  for(let d=0;d<=len+20;d+=20){
   const u=min(d,len),I=floor((x+e.dx*u)/40),J=floor((z+e.dz*u)/40)
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    const c=(I+j)*8192+J+k
    if(seen.has(c))continue
    seen.add(c)
    if(!cells.has(c))cells.set(c,[])
    cells.get(c).push(e)
   }
  }
 }
 // Metres between a point and the edge of the nearest other carriageway.
 function clearance(x,z,own){
  let best=99
  for(const e of cells.get(key(x,z))||[]){
   if(e.way===own)continue
   const u=max(0,min(e.len,(x-e.x)*e.dx+(z-e.z)*e.dz))
   best=min(best,hypot(e.x+u*e.dx-x,e.z+u*e.dz-z)-e.way.w/2)
  }
  return best
 }
 const filed=new Map()
 function crowded(x,z,r){
  if(taken(x,z))return true
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const c of filed.get(key(x+i*40,z+j*40))||[])if(hypot(c[0]-x,c[1]-z)<r)return true
  return false
 }
 function put(x,z,yaw){
  const k=key(x,z)
  if(!filed.has(k))filed.set(k,[])
  filed.get(k).push([x,z]);out.push([x,z,yaw])
 }
 const why={tried:0,junction:0,crowded:0,solid:0,foot:0,slope:0,garden:0,shut:0,ms:performance.now()}
 // The whole footprint with a hand's breadth around it.
 function free(x,z,yaw,foot){
  const s=sin(yaw),c=cos(yaw)
  let low=1e9,high=-1e9
  for(let u=-2.45;u<=2.46;u+=.7)for(const v of [-1.08,-.4,.4,1.08]){
   const X=x+s*u+c*v,Z=z-c*u+s*v
   if(blocked(X,Z)||pole(X,Z)){why.solid++;return false}
   if(!foot&&walkable(X,Z)){why.foot++;return false}
   const h=ground(X,Z);low=min(low,h);high=max(high,h)
   if(high-low>=.62){why.slope++;return false}
  }
  return high-low<.62
 }
 for(const r of bayRuns()){
  const n=floor((r.to-r.from)/2.5),step=(r.to-r.from)/n
  for(let k=0;k<n;k++){
   const m=r.from+(k+.5)*step
   if(chance(m,r.side)>.7)continue
   const p=onStreet(m,r.side*(6.65+.3*chance(m,9))),q=onStreet(m,0),yaw=atan2(p.x-q.x,q.z-p.z)+(chance(m,3)<.24?PI:0)+(chance(m,5)-.5)*.07
   // Bay lines are painted on pavement as well. Nobody walks inside of them.
   if(crowded(p.x,p.z,2.1)||!free(p.x,p.z,yaw,true))continue
   put(p.x,p.z,yaw)
  }
 }
 const marked=out.length,places=[]
 for(const way of ways){
  if(way.w<4.4||way.w>8.2)continue
  const r=path(way.p,way.w,way.name)
  if(r.total<34)continue
  for(let u=11;u<r.total-11;u+=6.1){
   const [cx,cz]=r.sample(u,0),middle=hypot(cx-20,cz+290)
   if(middle>1150)continue
   // Rows of two or three rather than a car every so many metres.
   const row=chance(floor(u/24)+way.p[0][0],way.p[0][1]),wish=middle<420?.62:middle<750?.42:.24
   if(row>wish||chance(u*1.7+cx,cz)>.74)continue
   const side=chance(way.p[0][0]*.37+floor(u/60),way.p[0][1])<.5?-1:1
   places.push([middle,way,r,u,side])
  }
 }
 places.sort((a,b)=>a[0]-b[0])
 // A wall within a few metres behind the car: a yard or a shop front. Without
 // one the strip next to the pavement is a lawn or a park and stays empty.
 const fronts=(x,z,nx,nz,from)=>{for(let d=from;d<from+5.5;d+=.45)if(blocked(x+nx*d,z+nz*d))return true;return false}
 for(const [,way,r,u,side] of places){
  if(out.length>=limit)break
  const [,,t0]=r.sample(u-3,0),[,,t1]=r.sample(u+3,0)
  if(abs(sin(t1-t0))>.16)continue
  // Only in narrow residential streets does a car stand behind the pavement,
  // nose to the house or to the road as in a drive. Along the wide streets
  // that strip is a public lawn.
  const home=way.w<=5.5
  // A car behind the pavement came in from the road: no fence, wall or tree may stand between.
  const shut=(x,z,nx,nz,reach)=>{
   for(let d=2.4;d<reach+.08;d+=.28){
    const X=x-nx*d,Z=z-nz*d
    if(crowded(X,Z,2.35))return true
    for(const v of [-1.1,-.55,0,.55,1.1])if(blocked(X-nz*v,Z+nx*v)||pole(X-nz*v,Z+nx*v))return true
   }
   return false
  }
  let done=false
  for(const s of [side,-side]){
   // Keep the entire car outside the road, even on wide one-way streets
   // where traffic now uses both halves. Only perpendicular parking
   // continues the search behind a footway.
   for(let e=1.36;e<(home?6.4:1.37)&&!done;e+=e===1.36?.8:.45){
    const verge=e===1.36,turned=!verge,reach=turned?e+1.5:e
    const [x,z,along]=r.sample(u,s*(way.w*.5+reach)),nx=-cos(along)*-s,nz=-sin(along)*-s
    why.tried++
    if(clearance(x,z,way)<(verge?6.5:3.4)){why.junction++;continue}
    if(crowded(x,z,turned?2.65:5.35)||level(x,z)){why.crowded++;continue}
    // Most stand in the direction of the traffic on their side.
    const yaw=along+(turned?(chance(x,z)<.7?1:-1)*PI/2:s>0===chance(x,z)<.86?0:PI)+(chance(z,x)-.5)*.06
    if(clearBay&&!clearBay(x,z,yaw,nx,nz,reach,turned))continue
    if(!free(x,z,yaw,false))continue
    if(!verge&&!fronts(x,z,nx,nz,turned?2.3:1)){why.garden++;break}
    if(turned&&shut(x,z,nx,nz,reach)){why.shut++;continue}
    // A driveway reaching the kerb must not be closed by a later car.
    if(verge&&drives.some(([X,Z,a,b,d,parallel])=>{
     if(parallel||abs(x-X)>12||abs(z-Z)>12)return false
     const t=(X-x)*a+(Z-z)*b
     return t>0&&t<d+1.18&&abs((X-x)*b-(Z-z)*a)<3.85
    })){why.shut++;continue}
    const bay=[x,z,nx,nz,reach,verge,2.78,2.78]
    if(verge)for(const old of drives){
     if(!old[5]||abs(old[0]-x)>6.12||abs(old[1]-z)>6.12||old[2]*nx+old[3]*nz<.9999999)continue
     const dx=old[0]-x,dz=old[1]-z,len=dz*nx-dx*nz
     if(abs(abs(len)-6.1)>.002||abs(dx*nx+dz*nz)>.002)continue
     // A 54 cm sliver between consecutive bays is paved only when clear.
     let safe=true
     for(const f of [.45,.5,.55])for(let h=-reach+.06;h<1.2;h+=.21){
      const X=x+dx*f+nx*h,Z=z+dz*f+nz*h
      if(blocked(X,Z)||pole(X,Z)||walkable(X,Z)){safe=false;break}
     }
     if(safe)bay[len<0?6:7]=old[len<0?7:6]=abs(len)/2
    }
    drives.push(bay)
    put(x,z,yaw);done=true
   }
   if(done)break
  }
 }
 why.ms=Math.round(performance.now()-why.ms);why.places=places.length;out.why=why
 out.marked=marked
 // [x,z,nx,nz,metres from road edge,parallel,left extent,right extent].
 out.drives=drives
 return out
}
// A paved way from the edge of the road to the end of the car. Without it the car stood in a
// lawn. It lies just above the ground, so pavement and carriageway cover both of its ends.
export function driveSheet(drives,ground,{wide=1.45,lift=.078}={}){
 const position=[],uv=[]
 for(const [x,z,nx,nz,reach,parallel,left=2.78,right=2.78] of drives){
  const from=-reach-.16,to=parallel?1.19:2.7,n=max(2,Math.ceil((to-from)/.8))
  // Straight kerbs and a flared mouth, never the old alternating zigzag.
  const at=(i,j)=>{const d=from+(to-from)*i/n,v=(j-1)*(parallel?(j?right:left):wide+max(0,1-i/2)*.18),X=x+nx*d-nz*v,Z=z+nz*d+nx*v;return [X,ground(X,Z)+lift,Z]}
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
   const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),e=at(i,j+1)
   for(const p of [a,c,b,a,e,c]){position.push(...p);uv.push(p[0]/4,p[2]/4)}
  }
 }
 return {position,uv}
}

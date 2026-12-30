// Empty lawns between the houses of the centre: rows of plum and apple trees behind the houses and
// loose groups of trees on what is left. The land register and the map show gardens there but no single
// trees, so the places are an estimate. Nothing is put on paving, roads, water, pitches or near a wall.
import {onPaving} from './paved-mask.js'
import {onHard} from './hard-mask.js'
const {hypot,floor,cos,sin,atan2,PI,max,min}=Math
const FAR=[-950,-1100,950,700]
export function openLawns(D,{blocked=()=>false}={}){
 const cell=20,key=(x,z)=>floor(x/cell)*4096+floor(z/cell),walls=new Map(),ways=new Map(),trunks=new Map()
 const put=(m,x,z,v)=>{const k=key(x,z);if(m.has(k))m.get(k).push(v);else m.set(k,[v])}
 const around=function*(m,x,z){for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)yield* m.get(key(x+a*cell,z+b*cell))||[]}
 const seg=(x,z,[a,b,c,d])=>{const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return hypot(a+u*t-x,b+v*t-z)}
 const lay=(m,a,b,w)=>{const n=max(1,Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/14));for(let k=0;k<n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n,w];put(m,(p[0]+p[2])/2,(p[1]+p[3])/2,p)}}
 for(const [p] of D.blocks)for(let i=0;i<p.length;i++)lay(walls,p[i],p[(i+1)%p.length],0)
 for(const r of D.roads)for(let i=1;i<r[2].length;i++)lay(ways,r[2][i-1],r[2][i],(r[0]==='river'?r[1]/2+5:r[0]==='rail'?6:r[1]/2+(r[0]==='path'?1.2:3.6)))
 for(const t of D.trees)put(trunks,t[0],t[1],t)
 const free=(x,z,wall,apart)=>{
  if(x<FAR[0]||z<FAR[1]||x>FAR[2]||z>FAR[3]||onPaving(x,z)||onHard(x,z)||blocked(x,z))return false
  for(const s of around(walls,x,z))if(seg(x,z,s)<wall)return false
  for(const s of around(ways,x,z))if(seg(x,z,s)<s[4])return false
  for(const t of around(trunks,x,z))if(hypot(t[0]-x,t[1]-z)<apart)return false
  for(const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]])if(onPaving(x+a,z+b))return false
  return true
 }
 let s=20261227;const R=()=>(s=s*16807%2147483647)/2147483647
 const add=(x,z,h,kind)=>{const t=[x,z,h,kind];D.trees.push(t);put(trunks,x,z,t)}
 let rows=0,groups=0
 for(const [p,id] of D.blocks){
  if(typeof id!=='number'||p.length>9)continue
  let A=0,cx=0,cz=0,L=0,dir=0
  p.forEach(([a,b],i)=>{const [c,d]=p[(i+1)%p.length];A+=a*d-c*b;cx+=a/p.length;cz+=b/p.length;const l=hypot(c-a,d-b);if(l>L){L=l;dir=atan2(d-b,c-a)}})
  A=Math.abs(A)/2;if(A<55||A>210||cx<FAR[0]||cx>FAR[2]||cz<FAR[1]||cz>FAR[3]||R()<.35)continue
  // The side that lies farthest from a street is the garden.
  let best=null
  for(let q=0;q<4;q++){const a=dir+q*PI/2,x=cx+cos(a)*17,z=cz+sin(a)*17;let d=60;for(const w of around(ways,x,z))d=min(d,seg(x,z,w));if(!best||d>best.d)best={d,a}}
  const a=best.a,c=cos(a),n=sin(a),kind=R()<.6?'plum':'apple',gap=4.6+R()*.8
  for(let i=0;i<3;i++)for(let j=-1;j<2;j++){
   const u=14+i*gap+R()*.5,v=j*gap+R()*.5,x=cx+c*u-n*v,z=cz+n*u+c*v
   if(R()<.86&&free(x,z,4.2,3.9)){add(x,z,4.1+R()*1.6,R()<.85?kind:'walnut');rows++}
  }
 }
 // What still lies empty for 14 m around gets a loose group.
 for(let X=FAR[0];X<FAR[2];X+=17)for(let Z=FAR[1];Z<FAR[3];Z+=17){
  const x=X+R()*9,z=Z+R()*9
  if(R()<.45||!free(x,z,7,11))continue
  let wall=false;for(const w of around(walls,x,z))wall||=seg(x,z,w)<34
  if(!wall)continue
  const kind=['linden','maple','birch','walnut','plum','spruce','linden'][floor(R()*7)]
  for(let k=0,n=1+floor(R()*3);k<n;k++){const a=R()*PI*2,r=k?3.4+R()*2.4:0,q=x+cos(a)*r,w=z+sin(a)*r;if(free(q,w,5,3.1)){add(q,w,5+R()*4.5,kind);groups++}}
 }
 return {rows,groups}
}

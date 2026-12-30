// Ground, furniture and planting of the park between Hotel Konjuh and Plasticno.
// Sources, dates and confidence in konjuh-site.md. World metres, x east, z south.
import {boundsOf} from './engine/patch-grid.js'
import {parkFields} from './culture.js'
const {sin,cos,PI,hypot,atan2,min,max,ceil,floor,abs}=Math
const {football,tennis,gym}=parkFields
// The workout ground stood at -22,-587, right on the straight park path of the film.
// Drone 438 to 441 s shows the frames east of the pitch, across the path. The owner's
// pin of 18 December 2026 lies at the other end of the same ground. This is between both.
export const GYM={x:-22.4,z:-631,a:-.243},GYM_BEFORE=[-22,-587]
{
 const {x,z,a}=GYM,{w,d}=gym,c=cos(a),s=sin(a)
 Object.assign(gym,{x,z,a,at:(u,v)=>[x+c*u-s*v,z+s*u+c*v],
  inside:(X,Z,p=0)=>abs(c*(X-x)+s*(Z-z))<=w+p&&abs(c*(Z-z)-s*(X-x))<=d+p})
}
// kind, width, points. Paved: the straight walk and the crossing of Drone 438 s.
export const ways=[
 ['paver',2.5,[-19,-566.4],[-21,-573],[-24.3,-586.4],[-27.3,-601.7],[-30.4,-614],[-33.4,-626.4]],
 ['paver',2.2,[-27.3,-601.7],[-18,-603.2],[-8.9,-605.1]],
 ['paver',2.1,[-1.5,-592.4],[-9,-597.9],[-8.9,-605.1],[-2.6,-610.5],[2.3,-612.5],[13.2,-613.8],[18.6,-603.7],[16.2,-600.8],[9.4,-595.7],[-1.5,-592.4]],
 ['paver',1.9,[-27.3,-601.7],[-33.4,-602.2],[-37.6,-603.6]],
 ['gravel',2.1,[-1.5,-592.4],[-2.9,-591.2],[-9.4,-580.8],[-15.9,-571],[-19.6,-567.8]],
 ['gravel',2,[-15.9,-571],[-25,-565.2],[-26.6,-561.6]],
 ['gravel',2,[13.2,-613.8],[30.2,-621.8],[54.2,-633.9]],
 ['gravel',2,[31.8,-662.8],[20.9,-643.1],[8.3,-625],[13.2,-613.8]],
 ['gravel',2,[18.6,-603.7],[62.2,-582],[73.4,-567.8]],
 ['gravel',2,[20.9,-643.1],[30.2,-621.8],[35.6,-611.9],[18.6,-603.7]],
 ['gravel',2,[31.8,-662.8],[54.2,-633.9],[76.3,-606.7],[92.2,-585]],
 ['gravel',2,[35.6,-611.9],[76.3,-606.7]],
 ['gravel',1.8,[-33.4,-626.4],[-31.6,-634],[-29.6,-641]],
 ['earth',1.8,[-59,-655.4],[-51,-650.4],[-44.5,-644],[-41.5,-637.5],[-38.6,-627],[-34.6,-619.5],[-30.4,-614]],
 ['earth',1.1,[-29.6,-641],[-20,-644.5],[-7,-637],[8.3,-625]],
 ['earth',1.4,[-34.6,-619.5],[-39.9,-619.6]]
]
// Strips laid by park-layout.js. They end in hard triangles, so the ground here
// closes over each of them, as wide as they are.
const strips=[[3.1,[-51,-652],[-44,-644],[-42,-638],[-37,-619],[-33.43,-626.38]],
 [2.1,[-37,-619],[-35,-611],[-27.3,-601.74],[-25,-595]],[2.1,[-35,-611],[-38.5,-604],[-29,-579],[-25.03,-565.21]],
 [1.7,[-38.5,-604],tennis.at(9.66,-9)],[1.6,[-37,-619],football.at(8,8.8)],[2,[-27.3,-601.74],[-33,-606],[-33.43,-626.38]],
 [1.8,[-27.3,-601.74],[-8.9,-605.15]],[1.75,[-29,-579],[-15.86,-570.96]],[1.7,[-25.03,-565.21],[-27,-560.78]]]
const fan=[[-68,-673],[-56,-681],[-51,-674],[-50,-664],[-48,-656],[-50,-649],[-57,-645],[-65,-644],[-72,-648],[-69,-666]]
// Car ground beside the curved block: film outline, the grass begins at its east edge.
export const lot=[[-73,-649],[-68.2,-655.5],[-62.6,-659.6],[-60,-666],[-59.2,-674],[-62,-680.5],[-67,-683.5],[-70.5,-676],[-69.6,-668],[-71.6,-658]]
const pond=[[-5.5,-605.1],[10.6,-609.3],[11.3,-609.4],[11.9,-609],[12.7,-608.1],[14.1,-605],[14.1,-604.3],[13.8,-603.6],[12.7,-602.8],[-.5,-596.4],[-2,-595.9],[-3.1,-596],[-4.7,-597],[-5.3,-598.1]]
const benchesAt=[[-22.6,-579.5,-1.33],[-28.4,-595.2,1.81],[-14.4,-600.9,PI],[-32.8,-611.4,1.81],[-7,-588.6,-2.2],[4.6,-614.9,PI+.2],[19.3,-598.6,-.45],[-28.9,-608.6,-1.33],[24.6,-633.2,1.98],[11.9,-634.5,-1.03]]
const lampsAt=[[-22.2,-570.5],[-25.9,-588],[-24.8,-604.4],[-32.8,-617.6],[-10.8,-607.2],[-11.6,-581.2],[15.4,-616.6],[28.6,-618.4],[14.6,-635.6],[41,-590.6],[-30,-645]]
const tablesAt=[[-15.4,-583.6,.4],[-17.6,-590.8,-.25],[-15.2,-610.6,.1]]
const binsAt=[[-22.4,-582.2],[-28.9,-597.9],[-16.4,-600.7],[-33.6,-613.5],[21.5,-598],[-31.4,-640.8],[-18.6,-586.9]]
// Tall broadleaves along the walk, Drone 432 to 441 s. Heights estimated from the crowns.
// Broadleaf bands resolved west of the through path and north of the hotel.
// The open centres of the lawns and gaps facing the crossings stay clear.
const trees=[[-27.1,-584.8,10.5,'linden'],[-28.2,-591.1,13,'oak'],[-34.6,-600.2,11.6,'linden'],
 [-14.6,-597.2,13.4,'oak'],[-17.3,-608.4,12.1,'linden'],[-4.6,-589.8,13.2,'oak'],
 [16.1,-593.8,12.9,'linden'],[27.2,-604,13.7,'oak'],[43.4,-607.2,12.9,'oak'],
 [51.3,-610.5,11.5,'linden'],[64.2,-619.3,12.4,'oak'],[70.8,-604.5,10.5,'linden'],
 [38.3,-617.6,12.2,'linden'],[52.4,-624.5,11.3,'linden'],[12.4,-626.9,12.3,'oak'],
 [-18.4,-577.6,15.5,'linden'],[-20.6,-594.6,17,'linden'],[-31.4,-592.5,16,'oak'],[-22.4,-608.9,17.5,'oak'],[-15.4,-615.2,16.5,'linden'],[-24.4,-617.6,15,'linden'],
 [-10.4,-618.4,15.8,'oak'],[-10.2,-590.6,14.2,'linden'],[-9.2,-629.4,14.6,'oak'],[-4.6,-578.6,13.4,'linden'],[-36.8,-633.6,7.2],[-27.4,-645.8,8.4],[-37.2,-641.2,6.4],
 [2.2,-585.4,12.8,'linden'],[22.6,-590.4,13.6,'oak'],[2.6,-620.6,14,'linden'],[-3.4,-642.6,13,'oak'],[-12.6,-648.4,9.5,'spruce'],[-45.4,-652.8,4.2]]
const segments=(list,from)=>list.flatMap(row=>{const [w,...p]=row.slice(from),kind=from?row[0]:'';return p.slice(1).map((q,i)=>[kind,w/2,...p[i],...q])})
const waySegments=segments(ways,1),stripSegments=segments(strips,0)
function toward(segment,a,b){
 const x=segment[2],z=segment[3],dx=segment[4]-x,dz=segment[5]-z
 const t=max(0,min(1,((a-x)*dx+(b-z)*dz)/(dx*dx+dz*dz)))
 return hypot(a-x-dx*t,b-z-dz*t)
}
// Furniture stands beside the ways, never on them. Benches face the nearest one.
const nearest=(x,z)=>waySegments.reduce((q,s)=>{const d=toward(s,x,z)-s[1];return d<q[0]?[d,s]:q},[1e9])
const off=(rows,gap)=>rows.map(([x,z,a])=>{
 let turn=a??0
 for(let i=0;i<30;i++){
  const [d,[,,p,q,u,v]]=nearest(x,z),dx=u-p,dz=v-q,t=max(0,min(1,((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz))),X=x-p-dx*t,Z=z-q-dz*t,l=hypot(X,Z)||1
  if(a===undefined)turn=atan2(X/l,-Z/l)
  if(d>=gap)break
  x+=X/l*min(.2,gap-d+.01);z+=Z/l*min(.2,gap-d+.01)
 }
 return [x,z,turn]
})
export const benches=off(benchesAt.map(([x,z])=>[x,z]),.75),lamps=off(lampsAt,.5),bins=off(binsAt,.62),tables=off(tablesAt,1.6)
const seats=[...benches,...tables]
const inside=(p,x,z)=>{let y=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))y=!y}return y}
// Keep the same edge direction and projection for all samples.
const edges=new Map()
function edge(p,x,z){
 let segments=edges.get(p)
 if(!segments){
  segments=p.map((q,i)=>[0,0,...p[(i+p.length-1)%p.length],...q])
  edges.set(p,segments)
 }
 let d=1e9
 for(let i=0;i<segments.length;i++)d=min(d,toward(segments[i],x,z))
 return inside(p,x,z)?-d:d
}
const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
const smooth=(a,b,v)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
function noise(x,z){
 const i=floor(x),j=floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j)
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}
const rough=(x,z)=>noise(x*1.3,z*1.3)*.6+noise(x*3.1+7,z*3.1)*.4-.5
const local=(f,x,z)=>[cos(f.a)*(x-f.x)+sin(f.a)*(z-f.z),cos(f.a)*(z-f.z)-sin(f.a)*(x-f.x)]
const beside=(f,x,z)=>{const [u,v]=local(f,x,z);return hypot(max(0,abs(u)-f.w),max(0,abs(v)-f.d))}
// The mapped park sheet lies at .045 and the old strips reach .175 above the terrain.
// The footways of sidewalks.js on the same mapped lines reach .28.
const TOP=.225,PATH=.3,LOW=.062
// Weight of every surface and the lift above the terrain at one place.
export function groundAt(x,z,trunks=[],ground=null,segs=waySegments,olds=stripSegments,sat=seats){
 const n=rough(x,z),m=noise(x*.21+3,z*.21)-.5
 const w={worn:0,earth:0,gravel:0,paver:0};let lift=0
 for(const s of segs){
  const [kind,h]=s;if(x<min(s[2],s[4])-h-4||x>max(s[2],s[4])+h+4||z<min(s[3],s[5])-h-4||z>max(s[3],s[5])+h+4)continue
  const d=toward(s,x,z)
  if(kind==='paver'){w.paver=max(w.paver,1-smooth(h-.1,h+.16,d+n*.12));w.earth=max(w.earth,(.75+m*.5)*(1-smooth(h+.1,h+.75,d+n*1.1)))}
  else if(kind==='gravel'){w.gravel=max(w.gravel,1-smooth(h-.35,h+.4,d+n*.75));w.earth=max(w.earth,(.7+m)*(1-smooth(h,h+1.15,d+n*1.4)))}
  else w.earth=max(w.earth,(.92+m*.3)*(1-smooth(h-.5,h+.5,d+n*.9)))
  w.worn=max(w.worn,.8*(1-smooth(h+.3,h+2.9,d+n*2.2+m*2.6)))
  lift=max(lift,kind==='earth'?TOP*(1-smooth(h+.35,h+1.9,d)):PATH*(1-smooth(h+.4,h+2.8,d)))
 }
 let old=1e9
 for(const s of olds)old=min(old,toward(s,x,z)-s[1])
 old=min(old,edge(fan,x,z))
 const L=edge(lot,x,z)
 w.gravel=max(w.gravel,1-smooth(-.9,.9,L+n*2.4+m*2));w.earth=max(w.earth,.8*(1-smooth(0,2.2,L+n*2.6)))
 w.worn=max(w.worn,1-smooth(1,4,min(L,old)+n*1.6))
 lift=max(lift,TOP*(1-smooth(.4,2,min(old,L))))
 // Trodden ground around the frames, the goals and the gates of the courts.
 const G=beside(gym,x,z),F=beside(football,x,z)
 w.gravel=max(w.gravel,1-smooth(.5,1.7,G+n*1.3));w.earth=max(w.earth,.85*(1-smooth(1.2,3,G+n*2)),(.42+m)*(1-smooth(.2,1.9,F+n*1.6)))
 w.worn=max(w.worn,1-smooth(2,5.5,G+n*2+m*2),1-smooth(1,3.6,F+n*1.7+m*2))
 // The slab is level, the terrain is not: bring the gravel up to its rim.
 const rim=ground?max(.12,min(.5,ground(gym.x,gym.z)+.205-ground(x,z))):.2
 lift=G<.5?rim:max(lift,rim*(1-smooth(.5,4.6,G)))
 for(const [a,b,r] of trunks){
  const d=hypot(x-a,z-b);if(d>r+3)continue
  w.earth=max(w.earth,(.62+m)*(1-smooth(r*.35,r,d+n*1.4)));w.worn=max(w.worn,.9*(1-smooth(r*.7,r+2.2,d+n*1.8)))
 }
 for(const [a,b] of sat){const d=hypot(x-a,z-b);if(d<3){w.earth=max(w.earth,.8*(1-smooth(.7,1.7,d+n*.9)));w.worn=max(w.worn,1-smooth(1.4,2.8,d+n))}}
 if(old<.45)w.worn=1
 const solid=max(w.earth,w.gravel,w.paver);w.worn=max(w.worn,smooth(0,.25,solid))
 for(const k in w)w[k]=max(0,min(1,w[k]))
 if(edge(pond,x,z)<.35||F<=0||beside(tennis,x,z)<=.25)return null
 return max(w.worn,solid)<.02?null:{w,lift:max(LOW,lift)}
}
export function preparePark(D){
 if(!D.trees)return
 const clear=(x,z,r)=>waySegments.every(s=>toward(s,x,z)>s[1]+r)&&beside(gym,x,z)>r&&beside(football,x,z)>r+.6&&beside(tennis,x,z)>r+.6
 const byParking=boundsOf(bayCars,2.41),byPlanting=boundsOf(trees,2.61)
 D.trees=D.trees.filter(([x,z])=>!byParking(x,z)||bayCars.every(([a,b])=>hypot(a-x,b-z)>2.4))
 D.trees=D.trees.filter(([x,z])=>x< -80||x>96||z< -700||z> -560||clear(x,z,.35))
 const local=D.trees.filter(t=>byPlanting(t[0],t[1]))
 for(const t of trees)if(clear(t[0],t[1],.3)&&!local.some(([a,b])=>hypot(a-t[0],b-t[1])<2.6)){
  D.trees.push(t);local.push(t)
 }
 if(!D.circles)return
 for(const [x,z] of lamps)D.circles.push([x,z,.1])
 for(const [x,z] of bins)D.circles.push([x,z,.3])
 for(const [x,z,a] of benches)for(const k of [-.6,0,.6])D.circles.push([x+cos(a)*k,z+sin(a)*k,.3])
 for(const [x,z] of tables)D.circles.push([x,z,.85])
}
// Cars nose in along the drives west of the square (Drone 441 s): the row beside the
// pavement of the square and the one at the end of the tennis court. Local u runs along
// the drive to the north, v to the east. [origin x, z, heading, first, last, taken bays]
export const rows=[[-22.7,-487,atan2(-.946,-.324),13,36.4,[0,2,3,4,5,7,8]],[-48.2,-556.9,atan2(-.932,-.361),1.4,11.8,[0,1,2,3]]]
export const bayCars=rows.flatMap(([x,z,r,from,,taken],k)=>taken.map(i=>{const u=from+1.3+2.6*i,v=4.75+.25*sin(i*2.7+k);return [x+cos(r)*u-sin(r)*v,z+sin(r)*u+cos(r)*v,r+(i%3===1?PI:0)]}))
const X0=-79,Z0=-687,STEP=.66,NX=264,NZ=194
export function konjuhPark(...a){const run=konjuhParkSteps(...a);for(;;){const r=run.next();if(r.done)return r.value}}
export function* konjuhParkSteps(city,section,basis){
 const {T,D,scene,ground,pbr}=city
 const root=new T.Group();root.name='Park iza hotela Konjuh · staze i tlo';scene.add(root)
 let triangles=0
 // Lowest first. Each scan fades into the one below it.
 const layers=[['worn','grass_lawn',[.36,.55,.33]],['earth','earth',[.62,.55,.47]],['gravel','gravel',[.47,.43,.37]],['paver','paver_grey',[.98,1.01,1.06]]]
 const scans=layers.map(([key,scan],order)=>{
  const m=pbr?.has?.(scan)?pbr.get(scan,{transparent:true,normalScale:key==='paver'?.7:1,detail:key==='worn'?.8:1.01}):new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.95})
  m.vertexColors=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-1-order*.5;m.polygonOffsetUnits=-2-order
  return m
 })
 function* lay(X0,Z0,NX,NZ,near){
  // Hash the trunks so that each cell only sees its neighbours.
  const cells=new Map(),bucket=(x,z)=>floor(x/8)*4096+floor(z/8)
  for(const t of near)for(const i of [-1,0,1])for(const j of [-1,0,1]){const k=bucket(t[0]+i*8,t[1]+j*8);cells.has(k)?cells.get(k).push(t):cells.set(k,[t])}
  const field=new Array((NX+1)*(NZ+1))
  // Blocks of 8 by 8 cells first, so that open lawn costs nothing and a cell only sees its own ways.
  const B=8,reach=B*STEP*.71
  for(let J=0;J<=NZ;J+=B)for(let I=0;I<=NX;I+=B){
   yield
   const x=X0+(I+B/2)*STEP,z=Z0+(J+B/2)*STEP,trunks=cells.get(bucket(x,z))||[]
   const ways=waySegments.filter(s=>toward(s,x,z)<s[1]+reach+5),olds=stripSegments.filter(s=>toward(s,x,z)<s[1]+reach+6),sat=seats.filter(([a,b])=>hypot(a-x,b-z)<reach+4)
   if(!ways.length&&!olds.length&&!sat.length&&!trunks.some(([a,b,r])=>hypot(a-x,b-z)<r+reach+4)&&min(edge(fan,x,z),edge(lot,x,z))>reach+6&&min(beside(gym,x,z),beside(football,x,z))>reach+8)continue
   for(let j=J;j<min(J+B,NZ+1);j++)for(let i=I;i<min(I+B,NX+1);i++){const a=X0+i*STEP,b=Z0+j*STEP;field[j*(NX+1)+i]=groundAt(a,b,cells.get(bucket(a,b)),ground,ways,olds,sat)}
  }
  for(const [order,[key,,tone]] of layers.entries()){
   yield
   const pos=[],uv=[],col=[],index=[],ids=new Map()
   const vertex=(i,j)=>{
    const k=j*(NX+1)+i;if(ids.has(k))return ids.get(k)
    const x=X0+i*STEP,z=Z0+j*STEP,f=field[k],t=.86+.28*noise(x*.33+order*9,z*.33)+.12*rough(x*2,z*2)
    pos.push(x,ground(x,z)+(f?.lift??LOW),z);uv.push(x,z);col.push(tone[0]*t,tone[1]*t,tone[2]*t,f?.w[key]??0)
    ids.set(k,ids.size);return ids.size-1
   }
   const hit=k=>field[k]?.w[key]>.015
   for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
    if(!i&&!(j&15))yield
    const k=j*(NX+1)+i
    if(!hit(k)&&!hit(k+NX+1)&&!hit(k+NX+2)&&!hit(k+1))continue
    const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j+1),d=vertex(i+1,j)
    index.push(a,b,c,a,c,d)
   }
   if(!index.length)continue
   const g=new T.BufferGeometry()
   for(const [k,v,n] of [['position',pos,3],['uv',uv,2],['color',col,4]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
   g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();triangles+=index.length/3
   const mesh=new T.Mesh(g,scans[order]);mesh.name='Park Konjuh · '+key;mesh.receiveShadow=true;mesh.renderOrder=order-6;root.add(mesh)
  }
  return field
 }
 const trunks=(a,b,c,d)=>D.trees.filter(([x,z])=>x>a&&x<b&&z>c&&z<d).map(([x,z,h=6])=>[x,z,min(3.2,1+h*.12)])
 const field=yield* lay(X0,Z0,NX,NZ,trunks(X0,95,Z0,-559))
 // Spomen-park (walk film 456 to 514 s): the lawn is worn to brown earth under the crowns.
 // The laid paving there stands higher and covers this sheet by itself.
 yield* lay(-26,-442,118,108,trunks(-24,50,-440,-373))
 const F=basis(-20,-608,0),{block,metal,fine,pipe,finish}=section(F,'Park iza hotela Konjuh · oprema',150)
 const level=(x,z)=>ground(x,z)-ground(F.x,F.z)+(groundAt(x,z,[],ground)?.lift??0)
 // Parts of one object in its own frame, a turns the long side.
 const at=(x,z,a)=>{const y=level(x,z),c=cos(a),s=sin(a);return (f,col,u,h,v,w,t,d,rx=0)=>f(col,x+c*u-s*v-F.x,y+h,z+s*u+c*v-F.z,w,t,d,-a,rx)}
 // Cut the low concrete edge at every crossing and seat approach.
 // Fit each block to the grade, leaving a narrow expansion joint.
 for(const seg of waySegments){
  const [kind,r,x,z,X,Z]=seg
  if(kind!=='paver')continue
  const len=hypot(X-x,Z-z),n=ceil(len/.92),dx=(X-x)/len,dz=(Z-z)/len
  for(const sign of [-1,1])for(let i=0;i<n;i++){
   const t=(i+.5)/n,u=x+t*(X-x)-sign*dz*r,v=z+t*(Z-z)+sign*dx*r
   if(waySegments.some(q=>q!==seg&&toward(q,u,v)<q[1]+.57)||seats.some(([a,b])=>hypot(a-u,b-v)<1.5))continue
   const slope=ground(u+dx*.5,v+dz*.5)-ground(u-dx*.5,v-dz*.5)
   block(i%4?0x999488:0xa6a195,u-F.x,ground(u,v)-ground(F.x,F.z)+PATH-.19,v-F.z,len/n-.009,.204,.105,-atan2(dz,dx),0,Math.atan(slope))
  }
 }
 for(const [x,z,a] of benches){
  const b=at(x,z,a)
  for(const k of [-.68,.68]){b(block,0xa29d92,k,-.05,0,.13,.44,.44);b(metal,0x34423a,k,.38,-.2,.05,.46,.05,-.16)}
  for(let j=0;j<4;j++)b(metal,j%2?0x9a7448:0xa57f50,0,.4,-.16+j*.115,1.8,.045,.095)
  for(let j=0;j<2;j++)b(metal,0x9d774a,0,.58+j*.16,-.235-j*.026,1.8,.11,.035,-.16)
 }
 for(const [x,z,a] of tables){
  const b=at(x,z,a)
  for(const k of [-.62,.62]){b(metal,0x6b4f35,k,0,0,.09,.7,.62);b(metal,0x6b4f35,k,.3,0,.09,.07,1.62)}
  for(let j=0;j<5;j++)b(metal,j%2?0x9b7a52:0x8c6c47,0,.7,-.28+j*.14,1.8,.045,.13)
  for(const s of [-1,1])for(const k of [0,1])b(metal,0xc9a83a,0,.4,s*(.63+k*.15),1.8,.045,.13)
 }
 for(const [x,z] of bins){const y=level(x,z),u=x-F.x,v=z-F.z;pipe(0xaaa69b,u,y-.2,v,.25,.87);pipe(0x8b877d,u,y+.64,v,.275,.07);pipe(0x23241f,u,y+.7,v,.2,.02)}
 for(const [x,z] of lamps){
  const y=level(x,z),u=x-F.x,v=z-F.z
  pipe(0x232b28,u,y-.1,v,.09,.75);pipe(0x232b28,u,y+.6,v,.045,3.3);pipe(0x232b28,u,y+3.85,v,.1,.08)
  pipe(0x313930,u,y+3.91,v,.163,.055)
  pipe(0xf1ebdc,u,y+3.965,v,.129,.292)
  for(let i=0;i<4;i++){
   const a=i*PI/2
   pipe(0x303630,u+.13*cos(a),y+3.95,v+.13*sin(a),.012,.319)
  }
  pipe(0x232b28,u,y+4.257,v,.17,.046)
  pipe(0x323830,u,y+4.303,v,.107,.044)
  pipe(0x232b28,u,y+4.347,v,.049,.052)
 }
 finish()
 for(const [x,z,r,a,b] of rows){
  const q=section(basis(x,z,r),'Trg veterana policije · parking',170)
  q.pad(a,2.2,b,7.3,.135,0x77767a)
  for(let u=a;u<=b+.01;u+=2.6)q.pad(u-.05,2.7,u+.05,7.2,.142,0xd8d7d0)
  q.block(0xa8a59b,(a+b)/2,-.1,7.38,b-a,.32,.14);q.finish()
 }
 const cellAt=(x,z)=>{const i=floor((x-X0)/STEP),j=floor((z-Z0)/STEP);return i<0||j<0||i>=NX||j>=NZ?null:[i,j,(x-X0)/STEP-i,(z-Z0)/STEP-j]}
 function height(x,z){
  const c=cellAt(x,z);if(!c)return 0
  const [i,j,u,v]=c,f=(a,b)=>field[b*(NX+1)+a]?.lift??0
  return (f(i,j)*(1-u)+f(i+1,j)*u)*(1-v)+(f(i,j+1)*(1-u)+f(i+1,j+1)*u)*v
 }
 // Where no grass grows: the middle of a path and trodden ground.
 function paved(x,z){
  const c=cellAt(x,z);if(!c)return false
  const w=field[(c[1]+(c[3]>.5))*(NX+1)+c[0]+(c[2]>.5)]?.w
  return !!w&&max(w.paver,w.gravel,w.earth)>.45
 }
 const cars=[[-64.4,-664.6,2.3],[-65.6,-677.4,.5],[-67.8,-659.2,-.75],...bayCars]
 return {height,paved,cars,triangles,tick(x,z,alt=0){root.visible=min(hypot(x+10,z+610),hypot(x-10,z+408))<420+alt*1.2}}
}

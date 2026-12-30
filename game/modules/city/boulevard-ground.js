// Ground around the promenade: the old asphalt lane at its north end with the
// grass island, and the car parks and passages between the blocks on the east side.
// Walk01 685 to 710 s and Drone01 176 to 182 s show asphalt, grass with birches and
// parked cars there. Widths come from the map outlines and road centre lines, the
// number and order of the bays is an estimate. Before: plain lawn up to the walls.
import {builder} from './centre-build.js'
import {at} from './boulevard-terraces.js'
const {cos,sin,atan2,hypot,max,min,round,ceil,abs,PI}=Math
const A=atan2(6.78,2.61),C=cos(A),S=sin(A)
const local=(x,z)=>[(x-94.635)*C+(z+437.2)*S,(x-94.635)*S-(z+437.2)*C]
export const LOW=.115,LAWN=.15,WALK=.284
const soft=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
// Rectangles in promenade metres: s0,s1,v0,v1, kind. Omega's own ground begins at
// s -18.5 on the east side and at v 2.95 in the island (omega-mall-data.js).
export const areas=[
 [-22.2,-15.5,-9.4,2.6,'tar'],[-18.5,-15.5,2.6,13.2,'tar'],
 [-14.6,0,13.2,66,'tar'],[-18.4,-14.6,14.4,66,'lawn'],
 [22.9,36.2,14.8,75,'tar'],[36.2,39.2,14.8,43.2,'tar'],[37.4,39.2,60.7,75,'tar'],[18.9,22.9,16.4,75,'lawn'],
 [12.9,18.9,15.9,21.6,'walk'],[17.9,18.9,21.6,75,'walk'],
 [52.8,60.2,14.4,38,'walk'],
 [-21,36,-27.9,-23.5,'yard'],
 // Asphalt from the bays to the lane, Drone.mp4 184 s: no grass between them. Just below the lane's own surface.
 [-19,34,-33.6,-27.6,'gap']
]
export const island=[[-21.9,-8.1],[-21.9,3],[-30,4.6],[-42.7,5.4],[-54,9.4],[-60,9.2],[-66,6],[-66,-1],[-60,-4.2],[-50,-6.7],[-41,-8.2]]
const within=(p,s,v)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i];if((b>v)!==(d>v)&&s<(c-a)*(v-b)/(d-b)+a)hit=!hit}return hit}
// Height above the terrain: flush with the flags of the walk, lower further in.
export function level(s,v,kind){
 if(kind==='walk')return LOW+(WALK-LOW)*soft((19-v)/3.6)
 if(kind==='lawn')return LAWN
 if(kind==='yard')return .175
 if(kind==='gap')return .112
 const edge=v<13.2?(-15.5-s)/2.2:s<0?(v-13.2)/2.6:(v-14.8)/2.6
 return WALK-(WALK-LOW)*soft(edge)
}
export function groundAt(x,z){
 if(x<25||x>195||z< -560||z> -350)return 0
 const lot=lotAt(x,z);if(lot)return lot
 if(x<55||x>185||z< -510)return 0
 const [s,v]=local(x,z)
 for(const [a,b,c,d,k] of areas)if(s>=a&&s<=b&&v>=c&&v<=d)return level(s,v,k)
 return within(island,s,v)?LAWN:0
}
export const isLawn=(x,z)=>{const [s,v]=local(x,z);return within(island,s,v)||areas.some(([a,b,c,d,k])=>k==='lawn'&&s>=a&&s<=b&&v>=c&&v<=d)}
// Bays: [s, v, heading offset, taken]. Offset 0 looks along +v, 1 along +s.
export const bays=[]
for(let i=0;i<4;i++)bays.push([-2.4,15.6+i*2.55,1,i!==2])
for(let i=0;i<18;i++)bays.push([-12.1,16+i*2.6,1,(i*7+3)%5>1])
for(let i=0;i<21;i++)bays.push([25.4,17.6+i*2.6,1,(i*5+2)%7>1])
for(let i=0;i<9;i++)bays.push([36.4,18.4+i*2.6,1,(i*3+1)%4>0])
// Behind the west row the drone (182 s) shows cars nose to the wall on asphalt.
for(let i=0;i<21;i++)if(i%7!==4)bays.push([-19.4+i*2.62,-25.75,0,(i*5+1)%7>1])
// Two car parks of the map that were bare pale ground: the one of TC Omega with its
// ring lane (north east of the mall) and the one at the end of the lane from Alije
// Izetbegovica, west of the walk. Outline and lanes are the map's, bays are estimated.
// Own frame: o origin, d along the lanes, n to the east of them.
const frame=(o,d)=>{const l=hypot(...d),c=d[0]/l,e=d[1]/l;return {to:(t,w)=>[o[0]+c*t+e*w,o[1]+e*t-c*w],from:(x,z)=>[(x-o[0])*c+(z-o[1])*e,(x-o[0])*e-(z-o[1])*c]}}
export const lots=[
 {name:'TC Omega',f:frame([134.7,-532.5],[.637,.77]),shape:[[-4.6,-5],[-1.9,12.6],[-8,19],[50.2,22.3],[51.2,-4.6]],
  green:[[2.4,43.4,2.3,4.1],[-1,49.5,19.2,20.9],[-3,49.4,-4.4,-2.4]],
  rows:[{w:6.75,n:15,t:3.4,turn:1,line:[4.3,9.2]},{w:16.4,n:17,t:1.6,turn:0,line:[13.8,18.9]}],
  trees:[[6,3.2],[14,3.2],[22,3.2],[30,3.2],[38,3.2],[4,20],[17,20.2],[30,20.3],[43,20.4],[8,-4.2],[24,-4.2],[40,-4.2]]},
 {name:'Bulevar zapad',f:frame([38.3,-494.7],[.378,.926]),shape:[[0,0],[-.4,12.8],[-1.2,22.4],[23.8,21],[24.1,0]],
  green:[[.6,23.4,.4,3.4],[1,23,21.1,22]],
  rows:[{w:6.1,n:8,t:1.8,turn:1,line:[3.6,8.6]},{w:17.9,n:8,t:1.8,turn:0,line:[15.4,20.4]}],
  trees:[[3,1.8],[10,1.8],[17,1.8],[22,1.8]]}
]
export const LOT=.15
const lotAt=(x,z)=>{for(const l of lots){const q=l.f.from(x,z);if(within(l.shape,...q))return l.green.some(([a,b,c,d])=>q[0]>=a&&q[0]<=b&&q[1]>=c&&q[1]<=d)?.2:LOT}return 0}
let made=null
export function oldAsphalt({T,tex={},pbr}){
 if(made)return made
 const m=pbr?.has?.('asphalt_worn')?pbr.get('asphalt_worn',{color:0xdcdcdc,scale:1,roughness:.94}):new T.MeshStandardMaterial({map:tex.asphalt_02||null,roughness:.93})
 m.vertexColors=true
 return made=m
}
export function boulevardGround(city){
 made=null
 const {T,D,scene,ground,kit,pbr}=city
 const b=builder(city,'Bulevar · parkirališta i travnjak'),{beam,pipe,front,poly}=b
 const fields={tar:{p:[],u:[],c:[]},lawn:{p:[],u:[],c:[]},walk:{p:[],u:[],c:[]}}
 const tint={tar:[.19,.188,.182],lawn:[.085,.12,.035],walk:[.46,.45,.42]}
 function tri(kind,pts){
  const g=fields[kind==='yard'||kind==='gap'?'tar':kind]
  for(const [s,v] of pts){
   const [x,z]=at(s,v),k=.9+.07*sin(s*.7+v*.31)+.05*sin(v*1.7-s*.4)
   g.p.push(x,ground(x,z)+level(s,v,kind),z);g.u.push(s,v);g.c.push(...tint[kind==='yard'||kind==='gap'?'tar':kind].map(q=>q*k))
  }
 }
 for(const [s0,s1,v0,v1,kind] of areas){
  const n=max(1,ceil((s1-s0)/1.6)),m=max(1,ceil((v1-v0)/1.6))
  const q=(i,j)=>[s0+(s1-s0)*i/n,v0+(v1-v0)*j/m]
  // (s, v) is left handed on the ground, so this order looks up.
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)tri(kind,[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j),q(i+1,j+1),q(i,j+1)])
 }
 for(const [i,j,k] of T.ShapeUtils.triangulateShape(island.map(q=>new T.Vector2(...q)),[])){
  // The terrain is a 20 m grid, so three cuts are enough to follow it.
  const cut=(a,b,c,d)=>{if(!d){tri('lawn',((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>0?[a,b,c]:[a,c,b]);return}const m=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],x=m(a,b),y=m(b,c),z=m(c,a);cut(a,x,z,d-1);cut(x,b,y,d-1);cut(z,y,c,d-1);cut(x,y,z,d-1)}
  cut(island[i],island[j],island[k],3)
 }
 // The two car parks: the outline cut on a 2 m grid so that it follows the terrain.
 const cars=[]
 function lay(l){
  const add=(kind,t,w,lift)=>{const [x,z]=l.f.to(t,w),g=fields[kind],k=.9+.07*sin(t*.6+w*.4)+.05*sin(w*1.9-t*.3);g.p.push(x,ground(x,z)+lift,z);g.u.push(t,w);g.c.push(...tint[kind].map(q=>q*k))}
  const fan=(kind,poly,lift)=>{for(let i=1;i<poly.length-1;i++)for(const q of [poly[0],poly[i],poly[i+1]])add(kind,...q,lift)}
  const clip=(poly,a,b,c)=>{const r=[];poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],e=a*p[0]+b*p[1]-c,f=a*q[0]+b*q[1]-c;if(e>=0)r.push(p);if(e>=0!==f>=0){const k=e/(e-f);r.push([p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k])}});return r}
  // Triangles first, the outline may have a corner that turns in.
  const v2=l.shape.map(q=>new T.Vector2(...q))
  for(const tri of T.ShapeUtils.triangulateShape(v2,[])){
   let c=tri.map(i=>l.shape[i]);if((c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[1][1]-c[0][1])*(c[2][0]-c[0][0])<0)c=c.reverse()
   for(let t=-10;t<54;t+=4){const a=clip(clip(c,1,0,t),-1,0,-t-4);if(a.length>2)for(let w=-6;w<26;w+=4){const e=clip(clip(a,0,1,w),0,-1,-w-4);if(e.length>2)fan('tar',e,LOT)}}
  }
  const edge=(a,q,c,r,top)=>{const n=max(1,round(hypot(c-a,r-q)));for(let i=0;i<n;i++){const g=k=>{const [x,z]=l.f.to(a+(c-a)*k,q+(r-q)*k),[s,v]=local(x,z);return [s,ground(x,z)+top-.11,-v]};beam('stone',g((i+.012)/n),g((i+.988)/n),.15,.22,[0xb8b4aa,0xaaa69c,0xc2beb4][i%3])}}
  for(const [a,c,q,r] of l.green){
   for(let t=a;t<c-.01;t+=4)fan('lawn',[[t,q],[min(c,t+4),q],[min(c,t+4),r],[t,r]],.2)
   edge(a,q,c,q,.25);edge(a,r,c,r,.25);edge(a,q,a,r,.25);edge(c,q,c,r,.25)
  }
  for(const {w,n,t,turn,line} of l.rows)for(let i=0;i<=n;i++){
   const u=t+i*2.6
   for(let k=0;k<4;k++){const q=(e,j)=>{const [x,z]=l.f.to(u+e,line[0]+(line[1]-line[0])*j/4),[s,v]=local(x,z);return [s,ground(x,z)+LOT+.012,-v]},p=[q(-.05,k),q(.05,k),q(.05,k+1),q(-.05,k+1)];poly('stone',p,0xc9c7bd);poly('stone',p.reverse(),0xc9c7bd)}
   if(i<n&&(i*5+2+(turn?1:0))%7>1){const [x,z]=l.f.to(u+1.3,w),[a,c]=l.f.to(u+1.3,w+1);cars.push([x,z,atan2(a-x,z-c)+((i*3+turn)%4?0:PI)])}
  }
  return l.trees.map(([t,w])=>local(...l.f.to(t,w)))
 }
 const lotTrees=lots.map(lay)
 for(const [kind,g] of Object.entries(fields)){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(g.u,2));geo.setAttribute('color',new T.Float32BufferAttribute(g.c,3))
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const scan={lawn:'grass_lawn',walk:'paver_grey'}[kind]
  let m=kind==='tar'?oldAsphalt(city):pbr?.has?.(scan)?pbr.get(scan,{color:0xdcdcdc,scale:1,roughness:.95}):new T.MeshStandardMaterial({roughness:.95})
  m.vertexColors=true;m.side=T.DoubleSide
  const mesh=new T.Mesh(geo,m);mesh.name='Bulevar · '+({tar:'asfalt',lawn:'travnjak',walk:'prolaz'})[kind];mesh.receiveShadow=true;scene.add(mesh)
 }
 const h=(s,v,k)=>ground(...at(s,v))+k
 // Kerb stones along an edge, one piece a metre.
 function kerb(s0,v0,s1,v1,top=.24){
  const n=max(1,round(hypot(s1-s0,v1-v0)))
  for(let i=0;i<n;i++){
   const q=t=>[s0+(s1-s0)*t,v0+(v1-v0)*t],a=q((i+.012)/n),c=q((i+.988)/n)
   beam('stone',[a[0],h(...a,top-.11),-a[1]],[c[0],h(...c,top-.11),-c[1]],.15,.22,[0xb8b4aa,0xaaa69c,0xc2beb4][i%3])
  }
 }
 island.forEach((p,i)=>kerb(...p,...island[(i+1)%island.length]))
 kerb(-14.6,14.4,-14.6,66);kerb(-18.4,14.4,-14.6,14.4);kerb(22.9,16.4,22.9,75);kerb(18.9,16.4,22.9,16.4);kerb(18.9,16.4,18.9,75,.21)
 // Worn white lines between the bays, wheel stops at their heads.
 const paint=(s0,s1,v)=>{const w=.05,y=k=>h(k,v,level(k,v,'tar')+.012);const n=4;for(let i=0;i<n;i++){const a=s0+(s1-s0)*i/n,c=s0+(s1-s0)*(i+1)/n;poly('stone',[[a,y(a),-v+w],[c,y(c),-v+w],[c,y(c),-v-w],[a,y(a),-v-w]],0xc9c7bd)}}
 for(let i=0;i<=21;i++){const s=-20.7+i*2.62,y=k=>h(s,k,.187);for(let j=0;j<2;j++){const a=-27.7+j*2,c=a+2;poly('stone',[[s-.05,y(a),-a],[s+.05,y(a),-a],[s+.05,y(c),-c],[s-.05,y(c),-c]],0xc9c7bd)}}
 const rows=[[-14.4,-9.7,14.7,19],[-4.8,-.2,14.3,5],[23.1,27.9,16.3,22],[34,38.8,17.1,10]]
 for(const [a,c,v,n] of rows)for(let i=0;i<n;i++)paint(a,c,v+i*(a>-5&&a<0?2.55:2.6))
 for(const [s,v,turn,taken] of bays)if(taken){const [x,z]=at(s,v);cars.push([x,z,(turn?A+PI/2:A)+(abs(round(s+v))%3?0:PI)])}
 // Trees: the broad plane behind the canopies, spruces beside it, birches in the strips.
 const trees={}
 const tree=(name,s,v,k,turn=0)=>{const [x,z]=at(s,v);(trees[name]??=[]).push([x,ground(x,z)+LAWN-.04,z,turn,k]);D.circles.push([x,z,.34])}
 tree('tree_plane_a',-39.5,-3.2,1.18,1.1)
 for(const [s,v,k] of [[-37.5,2.6,1],[-41.4,3.3,.92],[-44.6,1.4,1.05],[-48.6,4.4,.85]])tree('tree_spruce_a',s,v,k,s)
 tree('tree_linden_a',-55,2.2,.72,2);tree('tree_maple_b',-61.5,3.4,.66,.4)
 for(const [s,v,k] of [[-16.4,16.4,.95],[-16.7,21.7,.78],[-16.2,33,.88],[-16.6,46,.9],[20.8,18.6,.72],[20.9,30,.86],[20.7,43,.8],[21,58,.9]])tree(v%2>1?'tree_birch_b':'tree_birch_a',s,v,k,v)
 for(const [s,v] of [[20.8,24.4],[20.9,36.5],[20.8,50.6],[-16.5,27.4],[-16.4,39.5]])tree('tree_linden_a',s,v,.46,v)
 lotTrees.forEach((l,i)=>l.forEach(([s,v],j)=>tree(i?'tree_linden_a':['tree_linden_a','tree_maple_b','tree_birch_a'][j%3],s,v,.5+.12*(j%3),j)))
 for(const [name,list] of Object.entries(trees))if(kit?.has?.(name))scene.add(kit.field(name,list,{cell:64,near:[60,150],far:420,shadowFar:110,placed:true}).group)
 // Waste containers at the head of each car park, a litter bin at each corner.
 const place=(name,s,v,k,yaw)=>{const [x,z]=at(s,v);if(kit?.has?.(name)){const o=kit.get(name);o.position.set(x,ground(x,z)+level(s,v,k),z);o.rotation.y=yaw;scene.add(o)}D.circles.push([x,z,.7])}
 for(const v of [44.6,46.4])place('prop_container_1100',35,v,'tar',-A)
 for(const v of [64,62.2])place('prop_container_1100',-2.2,v,'tar',-A)
 // Round sign at the kerb of the island (film 700 to 706 s).
 const [s,v]=[-22.6,2.2],y=h(s,v,.1)
 pipe('metal',[[s,y,-v],[s,y+2.35,-v]],.032,0xb9bdbf)
 {const F=front(s,v,1,0,y),n=20;for(const [r,d,c] of [[.3,.04,0xb7352c],[.23,.046,0xf0efe9]])for(let i=0;i<n;i++){const q=k=>F.at(cos(k*2*PI/n)*r,2.15+sin(k*2*PI/n)*r,d);poly('metal',[F.at(0,2.15,d),q(i),q(i+1)],c)}for(let i=0;i<n;i++){const q=k=>F.at(cos(-k*2*PI/n)*.3,2.15+sin(-k*2*PI/n)*.3,.034);poly('metal',[F.at(0,2.15,.034),q(i),q(i+1)],0x9a9ea0)}}
 D.circles.push([...at(s,v),.12])
 b.finish()
 D.boulevardCars=cars
 return {cars}
}

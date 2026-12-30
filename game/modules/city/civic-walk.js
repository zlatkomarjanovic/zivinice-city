import {courtFrame} from './sebilj-site.js'
import {courtStone,tones,flagTile} from './court-paving.js'
import {stoneUV} from './paving.js'
import {behaton} from './brick-paving.js'
import {brickUV,brickTone} from './monte-walk.js'
import {garden,basinAt,square,councilLawn} from './civic-garden.js'
import {fittings} from './square-kit.js'
import {councilPaving} from './council-paving.js'
import {lanePaving} from './lane-paving.js'
import {islandHeight,monteIsland} from './monte-island.js'
import {squareHeight} from './fountain-paths.js'
import {monteYard,yardHeight} from './monte-yard.js'

// The service road runs between two separate walks, with a third apron
// against Oslobođenja. Coordinates follow the kerbs, never the road centre.
const west=[[5.08,-296.54],[.56,-311.12],[-17.68,-363.26],[-12.94,-364.73],[.24,-368.7],[10.86,-337.84],[17.55,-339.87],[19.92,-335.01],[35.99,-340.06],[51.72,-345.01],[51.21,-339.35],[48.14,-315.38],[46.18,-311.63],[41.95,-308.37]]
const park=[[6,-293.68],[43.27,-305.74],[48.87,-309.33],[51.41,-314.37],[54.58,-338.95],[55.22,-344.8],[54.28,-349.38],[60.14,-351.36],[65.33,-347.75],[68.28,-333.08],[60.04,-314.32],[57.8,-312.89],[58.73,-309.81],[67.536,-312.562],[75.54,-290.904],[66.66,-287.32],[71.29,-274.21],[82.08,-277.8],[83.8,-263.86],[67.8,-258.54],[63.32,-273.79],[39.25,-266.98],[29.29,-271.44],[21.87,-293.34],[11.43,-289.8],[12.4,-286.44],[8.47,-285.86]]
const corner=[[6.64,-291.08],[24,-297.15],[33.21,-276.42],[40.4,-270.04],[65.01,-277.99],[68.87,-259.77],[35.45,-248.88],[26.21,-246.44],[23.96,-247.19],[22.62,-248.11],[21.67,-249.78]]
// Narrow return between the west-side residential block and the footway.
// Its street side follows the kerb of the present carriageway, measured in the game.
const opposite=[[-39.35,-392.92],[-36.6,-393.9],[-30.1,-376],[-23,-355.1],[-17.2,-338.2],[-19.89,-337.27]]
const pockets=[west,park,corner,opposite]
const inRing=(x,z,p)=>{
 let inside=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j]
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside
 }
 return inside
}
const edge=(x,z)=>Math.hypot(x-44,z+289)
const grade=(x,z,i)=>i===0?.182:i===2?.167:i===3?.161:.159
const pocket=councilLawn
export function pavingHeight(x,z){
 if(x< -40||x>85||z< -395||z> -243)return 0
 const front=councilPaving(x,z)||islandHeight(x,z)||yardHeight(x,z)
 if(front)return front
 const kind=square(x,z)
 if(kind)return squareHeight[kind]
 if(pocket(x,z))return .291
 for(let i=0;i<pockets.length;i++)if(inRing(x,z,pockets[i]))return grade(x,z,i)
 return 0
}
const trees=[[31.78,-298.34],[37.43,-296.34],[38.63,-292.95],[30.61,-291.44],[32.2,-281.2],[38.03,-281.5],[55,-281],[63,-286],[57,-295],[33,-287]]
export function prepareCivicWalk(D){
 // Protect the opening through Monte, clear the tree inside the extended
 // council wing and thin doubled trunks in the five-metre fountain apron.
 D.parkTrees=[]
 D.memorialTrees=[]
 D.trees=D.trees.filter(([x,z,h])=>{
  if(x> -17&&x<39&&z> -433&&z< -385){
   if(!D.memorialTrees.some(([a,b])=>Math.hypot(a-x,b-z)<4.38))
    D.memorialTrees.push([x,z,h])
   return false
  }
  if(Math.hypot(x-16.64,z+266.3)<1)return false
  if(x<19||x>84||z< -337||z> -244)return true
  if(Math.hypot(x-27,z+317)<1||Math.hypot(x-80,z+320)<1||Math.hypot(x-31.27,z+247.88)<1)return false
  if(x>28&&x<69&&z< -270&&z> -303){
   // Paired trees are planted by garden() in the new beds.
   return false
  }
  return true
 })
}
export function civicWalk(city){
 const {T,scene,D,ground,mats,kit:assets}=city
 const p=[],uv=[],rgb=[],idx=[],col=new T.Color()
 const gate={p:[],uv:[],rgb:[],idx:[]},flag=new T.Color(tones.flag)
 // Local ambient occlusion from the actual façades, raised beds and fountain.
 // Evaluate per paving vertex once, keeping the sun and dynamic shadows separate.
 const edges=[]
 for(const [ring,id] of D.blocks){
  if(![944704830,198669873,198669886,198669896,944704831].includes(id))continue
  for(let j=0;j<ring.length;j++){
   const [x,z]=ring[j],[a,b]=ring[(j+1)%ring.length]
   edges.push([x,z,a-x,b-z,1/((a-x)**2+(b-z)**2||1)])
  }
 }
 const contact=(x,z)=>{
  let d=100
  for(const [a,b,u,v,inv] of edges){
   const h=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)*inv))
   d=Math.min(d,(x-a-h*u)**2+(z-b-h*v)**2)
  }
  const close=Math.sqrt(d)
  return .96-.26*Math.exp(-close*.45)-.31*Math.exp(-close*2.78)
 }
 // Split each triangle at the same metric grid lines. This also splits
 // across DEM cells at exact multiples of 20 m, even on sloped returns.
 function clip(poly,axis,cut,sign){
  const out=[]
  let a=poly.at(-1)
  for(const b of poly){
   const d=sign*(a[axis]-cut),e=sign*(b[axis]-cut)
   if((d<0)!==(e<0)){
    const t=d/(d-e)
    const q=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
    q[axis]=cut;out.push(q)
   }
   if(e>=0)out.push(b)
   a=b
  }
  return out
 }
 function patch(poly,i){
  if(poly.length<3)return
  for(let axis=0;axis<2;axis++){
   const coords=poly.map(q=>q[axis]),lo=Math.min(...coords),hi=Math.max(...coords)
   const cut=Math.round((lo+hi)/2)
   if(cut>lo+.00001&&cut<hi-.00001){
    patch(clip(poly,axis,cut,-1),i);patch(clip(poly,axis,cut,1),i);return
   }
  }
  // Use the same slab bond and datum as the harem, including the gate return.
  const [P,U,C,I]=i===1?[gate.p,gate.uv,gate.rgb,gate.idx]:[p,uv,rgb,idx]
  const n=P.length/3
  for(const [x,z] of poly){
   const h=grade(x,z,i)
   P.push(x,ground(x,z)+h,z)
   const r=edge(x,z)
   const shade=contact(x,z)*(.877+.036*Math.sin(.84*x+.21*z)+.031*Math.sin(1.53*z)+.034*Math.cos(.983*x-1.214*z)-.31*Math.max(0,1-Math.abs(r-4.92)/1.6))
   if(i===1){
    const [u,v]=courtFrame(x,z)
    U.push(u/flagTile,v/flagTile)
    C.push(flag.r*shade,flag.g*shade,flag.b*shade)
   }else{
    U.push(...brickUV(x,z,[.948,-.318]))
    C.push(...brickTone(T,x,z).map(v=>v*shade))
   }
  }
  for(let j=2;j<poly.length;j++){
   const [x,z]=poly[0],[a,b]=poly[j-1],[c,d]=poly[j],cross=(a-x)*(d-z)-(c-x)*(b-z)
   if(Math.abs(cross)>.00000001)I.push(n,n+j-(cross<0?1:0),n+j-(cross<0?0:1))
  }
 }
 for(const [i,poly] of pockets.entries()){
  const faces=T.ShapeUtils.triangulateShape(poly.map(q=>new T.Vector2(...q)),[])
  for(const face of faces)patch(face.map(j=>poly[j]),i)
 }
 // A shallow concrete riser closes exposed slot edges at street level.
 for(const [i,poly] of pockets.entries())for(let k=0;k<poly.length;k++){
  const [a,b]=poly[k],[x,z]=poly[(k+1)%poly.length],count=Math.ceil(Math.hypot(x-a,z-b)/1.25)
  for(let j=0;j<=count;j++){
   const X=a+(x-a)*j/count,Z=b+(z-b)*j/count,Y=ground(X,Z)+grade(X,Z,i),n=p.length/3
   p.push(X,Y-.004,Z,X,Y-.231,Z)
   uv.push(j*.32,.006,j*.32,.076)
   rgb.push(.39,.38,.35,.19,.18,.16)
   if(j)idx.push(n-2,n,n+1,n-2,n+1,n-1)
  }
 }
 // Thin inlaid granite edging along the one-car service lane, set below
 // the finished surface at the ends so pedestrians cross without a step.
 const a=[5.08,-296.54],b=[41.95,-308.37]
 for(const sign of [-1,1])for(let j=0;j<61;j++){
  const n=p.length/3
  for(const [tx,ty] of [[0,0],[1,0],[1,1],[0,1]]){
   const t=(j+.009+.982*tx)/61,r=sign*(.212+.112*ty)+(sign===1?3.124:0)
   const x=a[0]+t*(b[0]-a[0])+.306*r,z=a[1]+t*(b[1]-a[1])+.952*r
   p.push(x,ground(x,z)+(sign===1?.173:.196),z)
   uv.push(...stoneUV(x,z));const tone=j%3===1?.165:.218
   rgb.push(tone,tone,tone)
  }
  if(sign===1)idx.push(n,n+2,n+1,n,n+3,n+2)
  else idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 const g=new T.BufferGeometry()
 for(const [key,vals,size] of [['position',p,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(vals,size))
 g.setIndex(idx);g.computeVertexNormals()
 const apron=new T.Mesh(g,behaton(T))
 apron.name='Pješačke veze · Monte, Gradska uprava i kapija'
 apron.receiveShadow=true;scene.add(apron)
 const joint=new T.BufferGeometry()
 for(const [key,vals,size] of [['position',gate.p,3],['uv',gate.uv,2],['color',gate.rgb,3]])joint.setAttribute(key,new T.Float32BufferAttribute(vals,size))
 joint.setIndex(gate.idx);joint.computeVertexNormals()
 const link=new T.Mesh(joint,courtStone(T,'flag'))
 link.name='Od fontane do kapije';link.receiveShadow=true;apron.add(link)
 const h=ground(44,-289),kit=fittings(T,scene,'Gradski park · fontana i drvoredi',44,h,-289)
 const {metal,box,post}=kit
 const lane=new T.Group();lane.name='Prolaz uz Gradsku upravu';scene.add(lane);lanePaving(city,lane)
 const island=monteIsland(city)
 let yard=null;try{yard=monteYard(city)}catch(e){console.error('[monte]',e)}
 const gardens=garden(city)
 // Keep full crowns over this small square when flying overhead.
 const rows=[[],[],[]]
 for(const [j,[x,z,h]] of (D.parkTrees||[]).entries()){
  const i=j%3
  rows[i].push([x,ground(x,z)+.164,z,2.39*j,Math.min(.84,(h+1.68)/[13,12,12][i])])
 }
 for(const [j,[x,z,h]] of (D.memorialTrees||[]).entries()){
  const i=(j+1)%3
  rows[i].push([x,ground(x,z)+.018,z,j*2.399,Math.min(.84,(h+1.92)/[13,12,12][i])])
 }
 for(const [i,id] of ['tree_plane_b','tree_linden_a','tree_maple_b'].entries())if(assets?.has?.(id)&&rows[i].length)
  scene.add(assets.field(id,rows[i],{cell:128,near:[89,195],far:412,shadowFar:96,placed:true}).group)
 const tau=Math.PI*2
 const ring=(radius,y,width,height,N,colors)=>{
  // Keystone joints widen towards the outside. Chamfer the upper arris
  // and keep each stone's joints radial.
  const coords=[],colorsV=[],indices=[]
  const sections=[[radius-width/2,y],[radius-width/2,y+height-.013],[radius-width/2+.012,y+height],[radius+width/2-.012,y+height],[radius+width/2,y+height-.013],[radius+width/2,y]]
  for(let j=0;j<N;j++){
   const n=coords.length/3
   col.set(colors[j%colors.length])
   for(const [r,y1] of sections)for(const k of [.009,.991]){
    const a=(j+k)*tau/N
    coords.push(r*Math.sin(a),y1,r*Math.cos(a))
    colorsV.push(col.r,col.g,col.b)
   }
   for(let m=0;m<10;m+=2)indices.push(n+m,n+m+2,n+m+1,n+m+2,n+m+3,n+m+1)
   for(let k=0;k<2;k++)for(let m=2;m<10;m+=2)indices.push(n+k,n+m+k,n+m+k+2)
  }
  const buf=new T.BufferGeometry()
  buf.setAttribute('position',new T.Float32BufferAttribute(coords,3));buf.setAttribute('color',new T.Float32BufferAttribute(colorsV,3))
  buf.setIndex(indices);buf.computeVertexNormals()
  const uv=[]
  for(let i=0;i<coords.length;i+=3)uv.push(coords[i]*.62,coords[i+2]*.62+coords[i+1]*.44)
  buf.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const scan=city.pbr?.maps?.('curb_concrete')
  const finish=scan?{map:scan.col,normalMap:scan.nor,normalScale:new T.Vector2(.42,.42),roughnessMap:scan.arm,aoMap:scan.arm,aoMapIntensity:.48}:{}
  kit.mesh(buf,new T.MeshStandardMaterial({...finish,vertexColors:true,roughness:.88,side:T.DoubleSide}),0,0,0).castShadow=true
 }
 ring(4.275,.628,.463,.097,56,[0xc9c6bd,0xc2beb4,0xbdb9ae,0xc6c3b9,0xb6b2a8])
 ring(4.67,.19,.40,.09,64,[0xbab7ae,0xaca99e,0xb3b2ae,0xbdb9ac])
 for(let j=0;j<12;j++){
  const a=j*tau/12
  post(3.875*Math.sin(a),.526,3.875*Math.cos(a),.129,.015,.129,0x65706b)
  metal(1.545*Math.sin(a),1.832,1.545*Math.cos(a),.08,.041,.19,0x937244,a)
 }
 for(const [x,z] of D.parkTrees||[]){
  D.circles.push([x,z,.23])
  const y=ground(x,z)-h+.165,u=x-44,v=z+289
  post(u,y,v,1.42,.024,1.42,0x47382b)
  for(const r of [.327,.459,.655])kit.hoop(u,y+.044,v,r,.016,0x414741)
  for(let i=0;i<28;i++){
   const t=tau*i/28
   metal(u+.472*Math.sin(t),y+.021,v+.472*Math.cos(t),.032,.031,.366,0x434843,t)
  }
  for(let i=0;i<16;i++){
   const t=tau*i/16
   box(u+.728*Math.sin(t),y-.069,v+.728*Math.cos(t),.277,.132,.128,i%3?0xb1aca0:0xc2bdb4,t)
  }
 }
 for(const [x,z] of [[36.55,-284.45],[...basinAt(7.05,-5.25)],[61.3,-285.2]]){
  const y=ground(x,z)-h+.152,u=x-44,v=z+289
  post(u,y,v,.373,.779,.373,0x303a39)
  for(let j=0;j<14;j++){
   const a=j*tau/14
   box(u+.19*Math.sin(a),y+.08,v+.19*Math.cos(a),.069,.642,.029,j%2?0x8f6039:0xa7764c,a)
  }
  post(u,y+.778,v,.436,.042,.436,0x59605e)
  post(u,y+.819,v,.309,.008,.309,0x1e1c17)
  D.circles.push([x,z,.221])
 }
 kit.finish()
 return {apron,tick(x,z,alt){
  const d=(x-44)**2+(z+289)**2+alt*alt
  gardens(d,x,z,alt);yard?.(x,z)
  apron.visible=d<490*490;lane.visible=d<330*330;island.visible=d<260*260
  kit.root.visible=d<206*206;kit.root.userData.detail(d)
 }}
}

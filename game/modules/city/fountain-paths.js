// Ground of the fountain square behind Monte, read from the overhead frame of
// the film and the satellite picture: stone ring, a low ring bed open at four
// diagonal paths, a grey ring path with white benches on its outer side, four
// red paths with grey courses to the corners, lawn between them.
// u and v are metres in the frame of the square (civic-garden.js basinAt).
import {courtFrame} from './sebilj-site.js'
import {courtStone,tones,flagTile} from './court-paving.js'
import {flowerBeds} from './flower-beds.js'
// The stones of the centre in their own light: in the sunlit frames (seconds 318
// and 340) they are a little darker than the asphalt beside them, while the
// lighter tones of brick-paving.js come out almost white at noon.
export const GREY=0x7b7974,RED=0x7e5c51
export const SQUARE={half:12.1,stone:4.87,bed:[4.9,5.95],ring:9.62,path:1.05}
const {hypot,abs,sin,cos,asin,PI,min,max}=Math
const slot=(u,v)=>abs(abs(u)-abs(v))<SQUARE.path*Math.SQRT2&&hypot(u,v)>1
// Lawn, stone and beds of the square for walking and drawing. null outside.
export function squareKind(u,v){
 const r=hypot(u,v)
 if(abs(u)>SQUARE.half||abs(v)>SQUARE.half)return null
 if(r<SQUARE.stone)return 'stone'
 if(r<SQUARE.ring)return r>SQUARE.bed[0]&&r<SQUARE.bed[1]&&!slot(u,v)?'bed':'path'
 return slot(u,v)?'path':'lawn'
}
export const squareHeight={stone:.28,bed:.27,path:.2,lawn:.249}
// The four lawns as outlines, all with the same turn.
export function lawnRings(){
 const {ring:R,half,path}=SQUARE,phi=asin(path/R),out=[]
 for(let q=0;q<4;q++){
  const a=q*PI/2,turn=(u,v)=>[u*cos(a)-v*sin(a),u*sin(a)+v*cos(a)],p=[]
  for(let i=0;i<=16;i++){const t=PI/4+phi+(PI/2-2*phi)*i/16;p.push(turn(R*cos(t),R*sin(t)))}
  const k=half-path*Math.SQRT2
  p.push(turn(-k,half),turn(k,half));out.push(p)
 }
 return out
}
export function fountainPaths({T,scene,ground,pbr},root,at){
 const height=(x,z)=>ground(x,z)+squareHeight.path,{ring:R,half,path,stone,bed}=SQUARE
 const circle=(r,n)=>Array.from({length:n},(_,i)=>at(r*cos(i*2*PI/n),r*sin(i*2*PI/n)))
 const o=at(0,0),floor=new T.BufferGeometry(),xyz=[],uv=[],rgb=[],faces=[],toneFlag=new T.Color(tones.flag)
 const wear=(x,z)=>{const r=hypot(x-o[0],z-o[1]);return r<R?1-.2*Math.exp(-max(0,r-5.95)*3)-.13*Math.exp(-max(0,R-r)*4):1}
 // Carry the same paving grid across all four diagonals, without a second surface.
 function lay(area,holes=[]){
  const shape=ring=>ring.map(q=>new T.Vector2(...q))
  const start=xyz.length/3
  for(const [x,z] of [area,...holes].flat()){
   const [u,v]=courtFrame(x,z),s=wear(x,z)*.85
   xyz.push(x,height(x,z),z);uv.push(u/flagTile,v/flagTile)
   rgb.push(toneFlag.r*s,toneFlag.g*s,toneFlag.b*s)
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(shape(area),holes.map(shape)))faces.push(start+a,start+c,start+b)
 }
 const ring=[]
 for(let q=0;q<4;q++){
  const phi=asin(path/R),angle=PI/4+q*PI/2
  for(let j=0;j<4;j++){const t=angle-phi+2*phi*j/4;ring.push(at(R*cos(t),R*sin(t)))}
  for(let j=0;j<16;j++){const t=angle+phi+(PI/2-2*phi)*j/16;ring.push(at(R*cos(t),R*sin(t)))}
 }
 lay(ring,[circle(stone-.03,48)])
 const phi=asin(path/R),k=half-path*Math.SQRT2
 for(let q=0;q<4;q++){
  const a=q*PI/2,w=(u,v)=>at(u*cos(a)-v*sin(a),u*sin(a)+v*cos(a)),area=[]
  for(let i=0;i<=4;i++){const t=PI/4+phi-2*phi*i/4;area.push(w(R*cos(t),R*sin(t)))}
  area.push(w(half,k),w(half,half),w(k,half))
  lay(area)
 }
 for(const [key,vals,size] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])floor.setAttribute(key,new T.Float32BufferAttribute(vals,size))
 floor.setIndex(faces);floor.computeVertexNormals()
 const walk=new T.Mesh(floor,courtStone(T,'flag'))
 walk.name='Fontana / kružna staza';walk.receiveShadow=true;root.add(walk)
 // Ring bed: four sectors of brown soil behind a thin stone edge, low sparse plants.
 const p=[],c=[],idx=[],col=new T.Color(),tone=(hex,s=1)=>{col.set(hex).multiplyScalar(s);c.push(col.r,col.g,col.b)}
 const gap=asin(path/5.4),tufts=[],beds=[]
 let seed=771;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let q=0;q<4;q++){
  const from=q*PI/2-PI/4+gap,to=q*PI/2+PI/4-gap,N=22
  const strip=(rows,hex)=>{
   for(let j=0;j+1<rows.length;j++){
    const n=p.length/3
    for(let i=0;i<=N;i++)for(const [r,h] of [rows[j],rows[j+1]]){
     const t=from+(to-from)*i/N,[x,z]=at(r*cos(t),r*sin(t))
     p.push(x,ground(x,z)+h,z);tone(hex,.86+.28*(((i*7+j*3)%5)/5)*(h<.25?.7:1))
    }
    for(let i=0;i<N;i++)idx.push(n+2*i,n+2*i+2,n+2*i+1,n+2*i+1,n+2*i+2,n+2*i+3)
   }
  }
  const [a,b]=bed
  strip([[a-.05,.262],[a+.2,.292],[a+.5,.305],[b-.2,.285],[b-.07,.262]],0x5a4433)
  strip([[b-.07,.255],[b-.07,.274],[b,.274],[b,.19]],0xa39d90)
  // Both ends of the sector.
  for(const [t,s] of [[from,1],[to,-1]]){
   const n=p.length/3
   for(const [r,h] of [[a,.19],[b,.19],[b,.272],[a+.5,.305],[a,.27]]){const [x,z]=at(r*cos(t),r*sin(t));p.push(x,ground(x,z)+h,z);tone(0x8d877b)}
   for(let i=2;i<5;i++)s>0?idx.push(n,n+i-1,n+i):idx.push(n,n+i,n+i-1)
  }
  for(let i=0;i<40;i++){
   const t=from+.05+(to-from-.1)*(i+.5*rand())/40,r=a+.2+(b-a-.4)*rand(),[x,z]=at(r*cos(t),r*sin(t))
   tufts.push([x,ground(x,z)+.285,z,rand()*6.28,.75+.5*rand()])
  }
  // Summer planting between the tufts: a red heart of each sector, white and violet towards the paths,
  // marigolds along the inner stone. The film of 28 September shows the bed when it is over (estimate).
  for(let row=0;row<3;row++){
   const r=a+.24+(b-a-.46)*row/2,n=max(6,Math.round((to-from)*r/(row?.34:.29)))
   for(let i=0;i<n;i++){
    const t=from+.06+(to-from-.12)*(i+.5+(row%2?.25:-.25)+.3*(rand()-.5))/n,s=abs((t-from)/(to-from)-.5)*2,d=r+.08*(rand()-.5),[x,z]=at(d*cos(t),d*sin(t))
    beds.push([x,ground(x,z)+.275,z,row===0?'kadifica':s<.42?'pelargonija':s<.72?'bijela':'petunija',.92+.3*rand(),rand()*6.28])
   }
  }
  // The film shows a strip of yellowing perennials at the inner side of the lawns.
  for(let i=0;i<34;i++){
   const t=q*PI/2-.52+1.04*(i+rand()*.6)/34,r=R+.42+.25*rand(),[x,z]=at(r*cos(t),r*sin(t))
   tufts.push([x,ground(x,z)+.245,z,rand()*6.28,.95+.6*rand()])
  }
 }
 const mesh=(pos,color,index,material,name)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals()
  const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;return m
 }
 root.add(mesh(p,c,idx,new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide}),'Fontana / gredica'))
 const tp=[],tc=[],ti=[]
 for(let i=0;i<26;i++){
  const a=i*2.39996,flower=i>21,l=flower?.028:.07+.07*((i*.618)%1),h=flower?.12+.018*(i-21):.05+.1*((i*.382)%1),q=flower?.022:.014,n=tp.length/3,x=flower?.05*cos(a):0,z=flower?.05*sin(a):0
  const pts=[[x,flower?h-.03:0,z],[x+cos(a)*l*.5-sin(a)*q,h*.8,z+sin(a)*l*.5+cos(a)*q],[x+cos(a)*l,h,z+sin(a)*l],[x+cos(a)*l*.5+sin(a)*q,h*.8,z+sin(a)*l*.5-cos(a)*q]]
  for(const [j,q3] of pts.entries()){tp.push(...q3);col.set(flower?0xc79a4a:[0x5f6b33,0x4a5a2b,0x77703f][i%3]).multiplyScalar(j===0&&!flower?.45:1);tc.push(col.r,col.g,col.b)}
  ti.push(n,n+1,n+2,n,n+2,n+3)
 }
 const proto=mesh(tp,tc,ti,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide}),'x')
 const field=new T.InstancedMesh(proto.geometry,proto.material,tufts.length),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0)
 for(const [i,[x,y,z,a,k]] of tufts.entries())field.setMatrixAt(i,m.compose(new T.Vector3(x,y,z),q.setFromAxisAngle(up,a),new T.Vector3(k,k,k)))
 flowerBeds({T,scene},beds,'Fontana / cvijeće',root)
 field.name='Fontana / nisko bilje';field.receiveShadow=true;root.add(field)
 return field
}

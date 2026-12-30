import {passage,secondary} from './campus-frontages.js'
// Connect the mapped entrance axis to the Alije walk. Metres in the same
// coordinates as edge 15 in schools.js. See schools.md for the reference survey.
import {parkJoins} from './park-joins.js'
import {turned,place,plan} from './school-kit.js'
import {lotFrame} from './landmark-yard.js'
import {point} from './alije-data.js'
import {arcade} from './alije-3-data.js'
export const schoolAxis=turned(160.055,-55.05,-Math.atan2(19.26,7.41))
const school=(u,v)=>place(schoolAxis,u-1.612,v)
const approach=v=>.204+.105*Math.min(1,Math.max(0,(v-48)/8))
export function campusFinish({T,scene,ground,pbr,D}){
 const parks=parkJoins({T,ground,scene,pbr})
 const root=new T.Group(),batches=new Map(),tmp=new T.Object3D()
 root.name='Alije · prilazi školi i ambulanti';root.userData.live=true;scene.add(root)
 const glow=new T.MeshStandardMaterial({color:0xfff1d5,emissive:0xffc47b,emissiveIntensity:0})
 const glass=new T.MeshStandardMaterial({color:0xa8b9c1,roughness:.22,metalness:.42,transparent:true,opacity:.54,depthWrite:false})
 const mat=(k)=>k==='light'?glow:k==='pane'?glass:k==='stone'&&pbr?.has('concrete_weathered')?pbr.get('concrete_weathered',{color:0xe2ded8}):new T.MeshStandardMaterial({color:0xffffff,roughness:k==='metal'?.37:.81,metalness:k==='metal'?.58:0})
 function box(f,u,v,y,w,h,d,col,k='matte',roll=0,base){
  const [x,z]=place(f,u,v)
  tmp.position.set(x,(base??ground(x,z))+y,z);tmp.rotation.set(0,Math.atan2(f.s,f.c),roll,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix()
  if(!batches.has(k))batches.set(k,[])
  batches.get(k).push([tmp.matrix.clone(),col])
 }
 // A single continuous, UV-mapped walkway. Widen at the school end.
 const pts=[],uv=[],ix=[],width=v=>2.25+1.77*Math.max(0,1-(v-31.5)/8)
 for(let j=0;j<=52;j++){
  const v=31.5+j*.5,w=width(v)
  for(const side of [-1,1]){
   const [x,z]=school(w*side,v)
   pts.push(x,ground(x,z)+approach(v),z);uv.push(side*w*.64,v*.64)
  }
  const i=j*2;if(j)ix.push(i-2,i,i-1,i-1,i,i+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 const paving=new T.Mesh(g,pbr?.has('paver_grey')?pbr.get('paver_grey',{color:0xafaead}):mat('stone'))
 paving.receiveShadow=true;root.add(paving)
 const f=schoolAxis
 for(const side of [-1,1]){
  for(let i=0;i<18;i++){
   const v=40+i
   box(f,-1.612+side*2.25,v,approach(v)-.057,.145,.135,.993,0xbebbb3,'stone')
  }
  // Slatted resting places beside the clear strip.
  for(const v of [36,44]){
   const u=-1.612+side*3.25
   for(const t of [-.69,.69])box(f,u,v+t,.32,.44,.54,.115,0x474841,'metal')
   for(let k=-2;k<=2;k++)box(f,u+.106*k,v,.61,.094,.067,1.87,0x936246+0x030200*k)
   box(f,u+side*.29,v,.844,.082,.4,1.87,0x88583c)
   D.blocks.push([[[-.34,-.97],[.34,-.97],[.34,.97],[-.34,.97]].map(([a,b])=>place(f,u+a,v+b)),'school-rest-'+side+'-'+v])
  }
  for(const v of [38.5,46.5]){
   box(f,-1.612+side*2.66,v,.60,.14,.99,.14,0x343f39,'metal')
   box(f,-1.612+side*2.66,v,1.06,.152,.104,.152,0xfff6e3,'light')
  }
 }
 // Stops, crossing of the aisle at the islands, and directional arrows.
 for(const t of [12.45,27.62]){
  for(let i=0;i<8;i++)box(lotFrame,37.27,t-2.18+i*.62,.193,1.65,.008,.31,0xc9c7bc)
  for(const s of [12,22,31]){
   const dir=t<20?1:-1
   box(lotFrame,s,t,.193,1.32,.009,.109,0xbebeb6)
   for(let k=0;k<6;k++)box(lotFrame,s+dir*(.6+.10*k),t,.193,.106,.009,.78-k*.13,0xbebeb6)
  }
 }
 for(const [s,t] of [[8.2,15.45],[37.23,24.48]]){
  box(lotFrame,s,t,.92,.072,1.73,.072,0x727a77,'metal')
  box(lotFrame,s,t,1.94,.54,.62,.042,0x15558f)
  for(const side of [-1,1])for(const [u,y,w,h] of [[-.09,0,.056,.40],[.018,.18,.2,.052],[.018,0,.2,.05],[.124,.09,.047,.188]])box(lotFrame,s+side*u,t+side*.025,1.94+y,w,h,.012,0xeceee5)
 }
 // The arcade itself is centre-arches.js. A second set of posts, awnings and a beam stood here through its roof.
 const signs=passage(T,scene,ground,box,arcade,point,turned,place)
 secondary(D,ground,box,turned,schoolAxis)
 const cube=new T.BoxGeometry()
 for(const [key,list] of batches){
  const mesh=new T.InstancedMesh(cube,mat(key),list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
  mesh.castShadow=key==='metal'||key==='stone';mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh)
 }
 function height(x,z){
  if(x<100||x>136||z< -53||z> -30)return parks.height(x,z)
  const [u,v]=plan(f,x,z)
  return v>=31.5&&v<=57.5&&Math.abs(u+1.612)<=width(v)?approach(v):0
 }
 return {root,height,paved:(x,z)=>height(x,z)>0,tick(x,z,n){parks.tick(x,z,n);signs(x,z,n);root.visible=Math.abs(x-97)<215&&Math.abs(z+46)<205;glow.emissiveIntensity=.14+1.4*n}}
}

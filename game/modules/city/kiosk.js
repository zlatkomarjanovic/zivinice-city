// The tobacco kiosk DUHAN on the boulevard, open: the middle window has no papers any more
// but a seller behind it. The papers left, right and below stay as they were modelled.
//
// The model (kit asset 'duhan') is a closed box with things in front of it. Here its shell
// is built again with a window, a lit room, shelves with packs and a counter. Metres, model
// frame: x along the front, z out to the street, the front wall at z=1.21.
// Everything is marked live, see doors.js: the cook leaves it to this file.
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {identity} from './residents.js'
export const WINDOW={x:.7,low:1.03,high:2.2}
const DEPTH=1.21,HALF=1.625,TOP=2.46,WALL=.05
// Parts of the model that go: [material, test on the box of the part]
const out=[
 [/press/,b=>Math.abs(b.min.x+b.max.x)<.1&&b.min.y>1&&b.max.y<2.2],            // papers in the middle
 [/seal/,b=>b.max.x-b.min.x>1.3&&b.max.x-b.min.x<1.5&&b.max.y-b.min.y>1.2],    // the panel they hung on
 [/cold/,b=>b.max.y-b.min.y>1&&b.max.x-b.min.x>1.3&&b.min.z<1.215],            // the pane behind it
 [/seal/,b=>b.max.x-b.min.x>3&&b.max.y>2.4],                                  // the closed box
 [/alloy/,b=>b.max.x-b.min.x>1.3&&b.min.y>2.05&&b.min.y<2.2]                   // lowest slats: the shutter is rolled further up
]
// Leaves out the connected parts of a geometry that a test names. Returns [geometry, number of parts].
export function without(T,geometry,test){
 const p=geometry.attributes.position,ix=geometry.index?.array||Array.from({length:p.count},(_,i)=>i),ids=new Map(),of=new Int32Array(p.count)
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2000)).join();if(!ids.has(k))ids.set(k,ids.size);of[i]=ids.get(k)}
 const up=Int32Array.from({length:ids.size},(_,i)=>i),find=a=>{while(up[a]!==a){up[a]=up[up[a]];a=up[a]}return a}
 for(let i=0;i<ix.length;i+=3){const a=find(of[ix[i]]);up[find(of[ix[i+1]])]=a;up[find(of[ix[i+2]])]=a}
 const boxes=new Map(),v=new T.Vector3()
 for(const i of ix){const r=find(of[i]);if(!boxes.has(r))boxes.set(r,new T.Box3());boxes.get(r).expandByPoint(v.fromBufferAttribute(p,i))}
 const gone=new Set();for(const [r,b] of boxes)if(test(b))gone.add(r)
 if(!gone.size)return [geometry,0]
 const list=[];for(let i=0;i<ix.length;i+=3)if(!gone.has(find(of[ix[i]])))list.push(ix[i],ix[i+1],ix[i+2])
 const g=geometry.clone();g.setIndex(list);g.boundingBox=g.boundingSphere=null;return [g,gone.size]
}
const hash=i=>{const v=Math.sin(i*91.17+7.3)*43758.5453;return v-Math.floor(v)}
export function openKiosk(T,booth){
 const taken=[0,0,0,0,0]
 booth.updateMatrixWorld(true)
 const home=new T.Matrix4().copy(booth.matrixWorld).invert(),m=new T.Matrix4(),box=new T.Box3()
 let seal=null
 booth.traverse(o=>{
  if(!o.isMesh)return
  if(/seal/.test(o.material.name))seal=o.material
  m.multiplyMatrices(home,o.matrixWorld)
  out.forEach(([name,test],k)=>{
   if(!name.test(o.material.name))return
   const [g,n]=without(T,o.geometry,b=>test(box.copy(b).applyMatrix4(m)));o.geometry=g;taken[k]+=n
  })
 })
 const parts={shell:[],room:[],goods:[],lamp:[]},c=new T.Color()
 const block=(to,x0,x1,y0,y1,z0,z1,hex=0xffffff)=>{
  const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),n=g.attributes.position.count,a=new Float32Array(n*3);c.setHex(hex)
  for(let i=0;i<n;i++)c.toArray(a,i*3)
  g.setAttribute('color',new T.BufferAttribute(a,3));parts[to].push(g)
 }
 const {x:W,low,high}=WINDOW,D=DEPTH,H=HALF,I=D-WALL
 // Shell with the window, the same outside as before.
 block('shell',-H,-W,0,TOP,I,D);block('shell',W,H,0,TOP,I,D);block('shell',-W,W,0,low,I,D);block('shell',-W,W,high,TOP,I,D)
 block('shell',-H,H,0,TOP,-D,-I);block('shell',-H,-H+WALL,0,TOP,-I,I);block('shell',H-WALL,H,0,TOP,-I,I);block('shell',-H,H,TOP-.04,TOP,-I,I)
 // Lining, floor, ceiling.
 const e=.006,wall=0xd8d2c4
 block('room',-H+WALL,H-WALL,.02,.05,-I,I,0x6d655b);block('room',-H+WALL,H-WALL,TOP-.07,TOP-.045,-I,I,0xe6e2d8)
 block('room',-H+WALL,H-WALL,.05,TOP-.07,-I,-I+e,wall);block('room',-H+WALL,-H+WALL+e,.05,TOP-.07,-I,I,wall);block('room',H-WALL-e,H-WALL,.05,TOP-.07,-I,I,wall)
 block('room',-H+WALL,-W,.05,TOP-.07,I-e,I,wall);block('room',W,H-WALL,.05,TOP-.07,I-e,I,wall)
 // Counter under the window, dish for the coins, till, a stand with lighters.
 block('room',-1.5,1.5,.94,.975,.72,I,0x8a6b4a);block('room',-1.5,1.5,.05,.94,.76,.8,0xb9b2a4)
 block('goods',-.12,.12,.975,.985,.98,1.13,0x2c3136);block('goods',-.1,.1,.985,.99,1,1.11,0x59636b)
 block('goods',.38,.66,.975,1.06,.82,1.08,0x34383c);block('goods',.4,.64,1.06,1.2,.84,.88,0x1b1e22)
 block('goods',-.66,-.42,.975,.99,.88,1.1,0xd9d9d6)
 for(let i=0;i<5;i++)for(let j=0;j<4;j++)block('goods',-.645+i*.045,-.622+i*.045,.99,1.062,.9+j*.045,.914+j*.045,[0xc8252c,0x2356a8,0xe8b923,0x2f8f4e,0xe06a1c][(i*3+j)%5])
 // Shelves on the back wall and at the sides, with packs: a coloured body, a pale band.
 const tones=[0xb3202a,0xe9e4d8,0x1f3f7a,0xd8b25a,0x2d6b4a,0x24262b,0x6fa3cf,0x8b1e3f,0xcfd3d6]
 const row=(along,y,from,to,at,seed)=>{
  for(let u=from,i=0;u<to-.06;u+=.0635,i++){
   const kind=tones[Math.floor(hash(seed*7+Math.floor(i/3))*tones.length)],b=kind===0xe9e4d8?0x9b2430:0xe8e4da,d=.004*hash(seed+i*3)
   if(hash(seed*31+i)<.05)continue
   if(along)for(const [y0,y1,col,q] of [[0,.034,b,.001],[.034,.088,kind,0]])block('goods',u,u+.056,y+y0,y+y1,at,at+.024+d+q,col)
   else for(const [y0,y1,col,q] of [[0,.034,b,.001],[.034,.088,kind,0]]){const s=-Math.sign(at),a=at+s*(.024+d+q);block('goods',Math.min(at,a),Math.max(at,a),y+y0,y+y1,u,u+.056,col)}
  }
 }
 for(let k=0;k<9;k++){
  const y=.98+k*.145
  block('room',-1.45,1.45,y-.012,y,-I,-I+.15,0xefece4);row(true,y,-1.44,1.44,-I+.105,k+1)
  if(y>1.2)for(const s of [-1,1]){const at=s*(H-WALL);block('room',Math.min(at,at-s*.12),Math.max(at,at-s*.12),y-.012,y,-.95,.55,0xefece4);row(false,y,-.94,.54,at-s*.08,k*5+s+20)}
 }
 block('room',-1.45,1.45,.05,.9,-I,-I+.36,0xa79f90)
 block('lamp',-.6,.6,TOP-.1,TOP-.07,.1,.22)
 const material={
  shell:seal||new T.MeshStandardMaterial({color:0x101418,roughness:.46}),
  // The little lamp lights the room by day as well: the colour of a thing glows faintly.
  room:new T.MeshStandardMaterial({vertexColors:true,roughness:.78}),goods:new T.MeshStandardMaterial({vertexColors:true,roughness:.42}),
  lamp:new T.MeshStandardMaterial({color:0xfff4e0,emissive:0xffe2b8,emissiveIntensity:1.6})}
 for(const k of ['room','goods']){
  const q=material[k];q.emissive.set(0xffe6c4);q.emissiveIntensity=.2
  q.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=vColor;')}
  q.customProgramCacheKey=()=>'kiosk-room'
 }
 for(const k in parts){const mesh=new T.Mesh(mergeGeometries(parts[k]),material[k]);mesh.name='duhan_'+k;mesh.castShadow=k==='shell';mesh.receiveShadow=true;booth.add(mesh)}
 booth.userData.live=true;booth.userData.kiosk={taken}
 return booth
}
// The seller: one more person of the town, at a fixed place (crowd.js, known 'vendor'), so
// looks, voices, talking with E and turning to the player come from there. Home at night.
export function kioskSeller(scene,{x,y,z,yaw}){
 let seller=null
 return ()=>{
  if(seller)return seller
  const crowd=scene.userData.crowd;if(!crowd?.place)return null
  seller=crowd.place({known:'vendor',post:'kiosk',fixedY:y,headAngle:0,phase:0,speed:0,pace:0,r:{total:1,sample:()=>[x,z,yaw]}})||null
  if(seller)identity(seller).job=seller.female?'prodavačica u trafici':'prodavač u trafici'
  return seller
 }
}

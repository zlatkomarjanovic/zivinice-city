// Shrubs, clipped conifers and tufts of grass for beds and planters, out of the leaf
// pictures of the trees (tree-cards.js): the same light, wind and season as the crowns.
//
//   const beds=shrubField(city,'Bulevar')
//   beds.add('buxus',x,y,z,size,turn)      y is the soil, size the height in metres
//   const tick=beds.finish()               null without the leaf pictures
//   tick(x,z,alt)
//
// Cells of 40 m, two levels per species with shared placements. A cell shows one of them,
// nothing is refilled and nothing is allocated while the player walks.
import {hedgeDress} from './nature-hedge.js'
const {sin,cos,sqrt,abs,max,min,floor,PI,hypot}=Math,TAU=PI*2

// leaf: rows of the leaf atlas (tree-raster.mjs LEAF). form(f): share of the radius at height f.
// All shapes stand on the ground and are 1 m high.
const LEAF={linden:0,beech:5,plum:9,redplum:10,apple:11,thuja:14,juniper:15}
export const SPECIES={
 buxus:{leaf:'beech',r:.52,card:.29,near:230,far:64,form:f=>sqrt(max(0,1-((f-.47)/.55)**2)),tones:[0x8fa476,0x9db080,0x7f966b,0xa9b884]},
 laurel:{leaf:'apple',r:.46,card:.36,near:190,far:56,form:f=>.62+.42*sin(PI*min(1,f*1.02)),tones:[0x8aa06c,0x74905f,0x9cae78]},
 spirea:{leaf:'plum',r:.62,card:.36,near:200,far:60,arch:.7,form:f=>.42+.62*sin(PI*(.12+f*.80)),tones:[0xc3cf8e,0xb0c17c,0xd2d597]},
 barberry:{leaf:'redplum',r:.55,card:.30,near:190,far:56,arch:.35,form:f=>.55+.45*sin(PI*(.1+f*.85)),tones:[0xc79a90,0xb88a86,0xd6aa94]},
 thuja:{leaf:'thuja',r:.235,card:.27,near:250,far:62,up:1,form:f=>f<.12?.72+f*2.2:(1-f)**.62*1.06+.04,tones:[0xb9c8a4,0xa6b996,0xc6d0a8]},
 juniper:{leaf:'juniper',r:.95,card:.52,near:190,far:56,arch:1,form:f=>.98-.55*f,tones:[0xb4c6b4,0xa3b9aa]},
 sedge:{blades:96,few:34,tones:[0x9fae62,0xb7b06a,0x8b9d58]}
}
const NEAR=26,CELL=40,SEE=230,SEDGE=75

const unit=v=>{const l=hypot(...v)||1;return v.map(k=>k/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function builder(T,seed){
 let s=seed*7919+13;const pos=[],nor=[],uv=[],crown=[],wind=[],idx=[]
 return {R:()=>(s=s*16807%2147483647)/2147483647,idx,
  put(p,n,u,v,c,open,w){pos.push(...p);nor.push(...n);uv.push(u,v);crown.push(...c,open);wind.push(...w);return pos.length/3-1},
  done(){const g=new T.BufferGeometry()
   for(const [k,a,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['_crown',crown,4],['_wind',wind,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
   g.setIndex(idx);g.computeBoundingSphere();return g}}
}
// Wind of a leaf at height h: phase, swing of the shoot, flutter. The foot stays where it is.
const sway=(phase,h,tip)=>[phase,.20*h*h,(.12+.75*h)*tip,1]

export function shrubGeometry(T,kind,close=true,seed=3){
 const k=SPECIES[kind],b=builder(T,seed+kind.length*7),{R,put,idx}=b
 if(k.blades){
  // Long folded blades that rise, bend over and end in a point. Layer 8 of the bark is plain growth.
  const n=close?k.blades:k.few,steps=close?4:2
  for(let i=0;i<n;i++){
   const a=i*2.39996+R()*.6,foot=.10*sqrt(R()),l=.55+.55*R(),lean=.22+.55*R(),w=(close?.011:.021)*(.7+.6*R()),dx=cos(a),dz=sin(a),phase=R(),row=[]
   for(let j=0;j<=steps;j++){
    const t=j/steps,out=foot+lean*t*t*l,y=l*(t-.34*t*t*lean*1.6),q=w*(1-t*t)+.0008,h=min(1,y)
    const face=unit([-dx*(.4+t),.9,-dz*(.4+t)]),c=[dx*.5,.8,dz*.5]
    row.push([-1,1].map(e=>put([dx*out-dz*q*e,y,dz*out+dx*q*e],face,e*.02+.5,t*.4,c,.25+.75*t,[phase,.22*h*h,.5*t,8/255])))
   }
   for(let j=0;j<steps;j++){const [p,q]=row[j],[r,s]=row[j+1];idx.push(p,q,r,q,s,r)}
  }
  return b.done()
 }
 // Woody shoots from the root into the crown: seen between the leaves, never a solid ball.
 const stems=close?11:4,sides=close?5:3
 for(let i=0;i<stems;i++){
  const a=i*2.39996+R(),f=.45+.4*R(),r=k.r*k.form(f)*.62,top=[cos(a)*r,f,sin(a)*r],foot=[cos(a)*.03,-.03,sin(a)*.03],q=k.r*.022+.004,rows=[]
  for(const [p,w] of [[foot,1],[[top[0]*.35,f*.5,top[2]*.35],.75],[top,.3]])rows.push(Array.from({length:sides+1},(_,j)=>{const t=j/sides*TAU,n=[cos(t),0,sin(t)];return put([p[0]+n[0]*q*w,p[1],p[2]+n[2]*q*w],n,j/sides,p[1],n,.22,[.5,.20*max(0,p[1])**2,0,3/255])}))
  for(let j=0;j<2;j++)for(let i=0;i<sides;i++){const p=rows[j][i],q=rows[j+1][i];idx.push(p,q,p+1,p+1,q,q+1)}
 }
 // Two shells of shoots. The inner one is dark and closes the view through the plant.
 const tile=LEAF[k.leaf]*2,n=close?k.near:k.far,size=k.card*(close?1:1.72)
 for(let i=0;i<n;i++){
  const inner=i%4===3,f=((i+.5)/n*.96+.03+(R()-.5)*.03),a=i*2.39996+R()*.7,rad=k.r*k.form(f)*(inner?.52:.80+.24*R()),o=[cos(a),0,sin(a)]
  // Stable lobes shared by the close and distant crowns. Avoid a perfect
  // sphere, with one or two denser outward branches per side.
  const reach=rad*(1+(k.up?.035:.092)*sin(3*a+seed+f*1.45)+.042*cos(5*a-f*2.6))
  const l=size*(.72+.5*R())*(k.up?1.05-.45*f:1),lift=k.up?1.5:k.arch?.75:.55+.6*f,droop=k.arch||0
  const d=unit([o[0]*(k.up?.34:.8)+(R()-.5)*.6,lift+(R()-.5)*.4,o[2]*(k.up?.34:.8)+(R()-.5)*.6])
  const face=unit([o[0]+(R()-.5)*.9,.45+(R()-.5)*.5,o[2]+(R()-.5)*.9]),side=unit(cross(d,face)),out=unit(cross(side,d))
  const foot=[o[0]*reach-d[0]*l*.45,max(.015,f-d[1]*l*.5),o[2]*reach-d[2]*l*.45]
  const pick=R()<.5?0:.25,u0=tile%4/4+pick,v0=floor(tile/4)/8,phase=R(),open=(inner?.30:.62+.38*f)*(.85+.15*R()),c=unit([o[0],.25+f*.9,o[2]])
  const cols=close?[-1,0,1]:[-1,1],rows=close&&droop?[0,.5,1]:[0,1],grid=[]
  for(const v of rows)grid.push(cols.map(x=>{
   // The blade folds along its rib and hangs over towards its tip.
   const p=[0,1,2].map(j=>foot[j]+d[j]*l*v+side[j]*x*l*.5+out[j]*l*(.10*abs(x)-.05*v)+(j===1?-droop*.32*l*v*v:o[j]*droop*.16*l*v*v));p[1]=max(.008,p[1])
   return put(p,unit(out.map((q,j)=>q-side[j]*x*.3)),u0+.0015+(x*.5+.5)*.247,v0+(1-.0015-v*.997)*.125,c,open*(v?1:.6),sway(phase,min(1,p[1]),v))
  }))
  for(let j=0;j+1<grid.length;j++)for(let i=0;i+1<cols.length;i++){const p=grid[j][i],q=grid[j][i+1],r=grid[j+1][i],s=grid[j+1][i+1];idx.push(p,q,r,q,s,r)}
 }
 return b.done()
}

const shapes=new Map()
const shape=(T,kind,close)=>{const k=kind+close;if(!shapes.has(k))shapes.set(k,shrubGeometry(T,kind,close));return shapes.get(k)}
export function shrubField(city,name){
 const {T,scene}=city,rows=[]
 return {
  rows,
  add(kind,x,y,z,size=1,turn=0,wide=1){if(!SPECIES[kind])throw Error('shrubs: '+kind);rows.push([kind,x,y,z,size,turn,wide])},
  finish(dress=hedgeDress(city)){
   if(!dress||!rows.length)return null
   const root=new T.Group(),bins=new Map(),cells=[],o=new T.Object3D(),tint=new T.Color();root.name=name;root.userData.live=true
   for(const r of rows){const k=r[0]+floor(r[1]/CELL)+','+floor(r[3]/CELL);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(r)}
   for(const list of bins.values()){
    const kind=list[0][0],k=SPECIES[kind],pair=[true,false].map(close=>{
     const m=new T.InstancedMesh(shape(T,kind,close),dress.material,list.length)
     m.name=name+' · '+kind+(close?' · blizu':'');m.customDepthMaterial=dress.depth;m.receiveShadow=true;m.castShadow=!k.blades;m.visible=false;root.add(m);return m
    })
    list.forEach(([,x,y,z,s,t,wide],i)=>{
     const v=abs(sin(x*12.9898+z*78.233)*43758.547)%1
     o.position.set(x,y,z);o.rotation.set(0,t+v*6,0);o.scale.set(s*wide,s*(.94+.12*v),s*wide);o.updateMatrix();tint.setHex(k.tones[floor(v*997)%k.tones.length]).multiplyScalar(k.blades?2.6:1.22+.14*v)
     pair[0].setMatrixAt(i,o.matrix);pair[0].setColorAt(i,tint)
    })
    pair[1].instanceMatrix=pair[0].instanceMatrix;pair[1].instanceColor=pair[0].instanceColor
    for(const m of pair)m.computeBoundingSphere()
    const b=pair[0].boundingSphere;cells.push({pair,x:b.center.x,z:b.center.z,r:b.radius,level:-1,see:k.blades?SEDGE:SEE})
   }
   scene.add(root)
   return (x,z,alt=0)=>{for(const c of cells){
    const d=sqrt((x-c.x)**2+(z-c.z)**2+alt*alt)-c.r,level=d<NEAR+(c.level===0?3:0)?0:d<c.see?1:-1
    if(level!==c.level){c.level=level;c.pair[0].visible=level===0;c.pair[1].visible=level===1}
   }}
  }
 }
}

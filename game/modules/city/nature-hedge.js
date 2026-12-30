// Garden hedges and round shrubs out of the leaves of tree-cards.js: the same atlas,
// light, wind and winter as the trees, no texture and no program of their own.
import {treeAtlas,treeMaterial,treeDepth} from './tree-cards.js'

// Rows of the leaf atlas, two sprays each (tree-raster.mjs LEAF).
export const LEAVES={linden:0,beech:5,plum:9,thuja:14,juniper:15}

// One clump inside -1 to 1: a dark closed heart and sprays that look out of it.
export function hedgeGeometry(T,{leaf='thuja',sprays=46,size=.86,seed=7,square=4}={}){
 let s=seed*7919+13
 const R=()=>(s=s*16807%2147483647)/2147483647
 const pos=[],nor=[],uv=[],crown=[],wind=[],idx=[]
 const put=(p,n,u,v,c,open,w)=>{pos.push(...p);nor.push(...n);uv.push(u,v);crown.push(...c,open);wind.push(...w);return pos.length/3-1}
 const unit=v=>{const l=Math.hypot(...v)||1;return v.map(k=>k/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 // Between a ball and a box, as a hedge that is cut now and then.
 const skin=(d,r)=>{const k=r/(Math.abs(d[0])**square+Math.abs(d[1])**square+Math.abs(d[2])**square)**(1/square);return d.map(q=>q*k)}
 // The heart: eight sides, layer 8 of the bark array is plain dark growth.
 const rows=[[-1,.47],[-.35,.59],[.35,.54],[.62,.07]],first=pos.length/3
 for(const [y,r] of rows)for(let i=0;i<9;i++){
  const a=i/8*2*Math.PI+.24*y,o=unit([Math.cos(a),.18+.56*y,Math.sin(a)]),w=r*(1+.08*Math.sin(3*a+seed+y))
  put([Math.cos(a)*w,y*.92,Math.sin(a)*w],o,i/8*2,y,o,.23+.09*y,[.5,0,0,8/255])
 }
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<8;i++){const a=first+j*9+i,b=a+9;idx.push(a,b,a+1,a+1,b,b+1)}
 const tile=LEAVES[leaf]*2
 for(let i=0;i<sprays;i++){
  const f=(i+.5)/sprays,y=1-1.72*f,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+R()*.5,o=unit([Math.cos(a)*r,y,Math.sin(a)*r])
  const at=skin(o,.52+.16*R()),k=size*(.78+.42*R())
  // Shoots grow up and out, their faces turn to the light.
  const d=unit([o[0]*.62+(R()-.5)*.5,.55+Math.max(0,o[1])*.5+(R()-.5)*.3,o[2]*.62+(R()-.5)*.5]),face=unit([o[0]+(R()-.5)*.8,.35+(R()-.5)*.5,o[2]+(R()-.5)*.8])
  const side=unit(cross(d,face)),out=unit(cross(side,d)),foot=at.map((q,j)=>q-d[j]*k*.42),pick=R()<.5?0:.25,u0=tile%4/4+pick,v0=Math.floor(tile/4)/8,phase=R(),open=Math.min(1,.42+.38*(o[1]*.5+.5)+.2*R())
  const c=unit([o[0],o[1]*.8+.25,o[2]]),n=[]
  // Fold the most exposed sprays along their ribs. A single sheet seen
  // edge-on used to reveal the polygonal dark heart, especially from above.
  const cols=i%3===1&&i<42?[-1,0,1]:[-1,1]
  for(const v of [0,1])for(const x of cols){
   const p=foot.map((q,j)=>q+d[j]*k*v+side[j]*x*k*.5+out[j]*k*(.12*(1-Math.abs(x))-.10*v))
   const normal=unit(out.map((q,j)=>q+.24*x*side[j]))
   n.push(put(p,normal,u0+.0015+(x*.5+.5)*.247,v0+(1-.0015-v*.997)*.125,c,open*(v?1:.62),[phase,.05,v*.55,1]))
  }
  for(let j=0;j<cols.length-1;j++){const q=j+cols.length;idx.push(n[j],n[j+1],n[q],n[j+1],n[q+1],n[q])}
 }
 const g=new T.BufferGeometry()
 for(const [k,a,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['_crown',crown,4],['_wind',wind,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
 g.setIndex(idx);g.computeBoundingSphere();return g
}
// Hedges and small clipped conifers of a planter or a bed as one draw.
// hedges: [x,y,z,yaw,length,height,depth], conifers: [x,y,z,height,radius]; y is the soil.
export function hedgeBed({T,scene,kit,reduced},{hedges=[],conifers=[],name='Hedge bed',tones=[0xf2f4e4,0xe2e6cf,0xfff8dc,0xd3dbc4]}){
 const dress=hedgeDress({T,scene,kit,reduced});if(!dress)return null
 const rows=[]
 for(const [x,y,z,yaw,w,h,d] of hedges){
  // Clumps about as long as the hedge is deep, so that no leaf is stretched.
  const nx=Math.max(1,Math.round(w/.62)),nz=Math.max(1,Math.round(d/.62)),ny=Math.max(1,Math.round(h/.75)),c=Math.cos(yaw),s=Math.sin(yaw)
  for(let k=0;k<ny;k++)for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   // Layers of a tall hedge are laid like bricks and sink into each other, or they look like pots on a shelf.
   const u=((i+.5+(ny>1?(k%2?.23:-.23):0))/nx-.5)*w,v=((j+.5)/nz-.5)*d,n=i*3+j*5+k*7
   rows.push([x+c*u+s*v,y+(k+.5)*h/ny-(ny>1?h/ny*.12:0),z-s*u+c*v,yaw+(n%4)*Math.PI/2+(ny>1?k*.6:0),w/nx*(ny>1?.76:.62),h/ny*(ny>1?.80:.60),d/nz*(ny>1?.70:.62),tones[n%4]])
  }
 }
 for(const [x,y,z,h,r,tint=0xdfe6da] of conifers){
  const n=Math.max(4,Math.round(h/.62))
  for(let k=0;k<n;k++){const t=(k+.5)/n,q=r*(1-t)**.7*(t<.12?.86:1)+.09;rows.push([x,y+t*h,z,k*2.4,q,h/n*.86,q,tint])}
 }
 const m=new T.InstancedMesh(hedgeGeometry(T),dress.material,rows.length),o=new T.Object3D(),tone=new T.Color()
 rows.forEach(([x,y,z,yaw,w,h,d,c],i)=>{
  const variation=Math.sin(x*15.1+z*9.31+y*2.2)
  o.position.set(x,y,z);o.rotation.set(0,yaw+.13*variation,0)
  o.scale.set(w*(1-.038*variation),h*(1+.065*variation),d);o.updateMatrix()
  m.setMatrixAt(i,o.matrix);m.setColorAt(i,tone.setHex(c).multiplyScalar(1+.075*variation))
 })
 m.customDepthMaterial=dress.depth;m.name=name;m.castShadow=m.receiveShadow=true;m.computeBoundingSphere()
 return m
}
// Hedges along lines on open ground, instead of the kit module plant_hedge_1m: pulled to 2 m that one
// showed long bright leaves and holes. rows: [x, z, X, Z, depth, height], ends in world metres.
export function hedgeLine(city,rows,name,{lift=()=>0}={}){
 const hedges=[]
 for(const [x,z,X,Z,deep,tall] of rows){
  // Pieces of about 2 m follow the ground.
  const l=Math.hypot(X-x,Z-z),n=Math.max(1,Math.round(l/2)),yaw=Math.atan2(-(Z-z),X-x)
  for(let i=0;i<n;i++){const u=x+(X-x)*(i+.5)/n,v=z+(Z-z)*(i+.5)/n;hedges.push([u,city.ground(u,v)+lift(u,v)-.03,v,yaw,l/n,tall,deep])}
 }
 return hedges.length?hedgeBed(city,{hedges,name,tones:[0xb9c4a8,0xa9b697,0xc4c9a6,0x9dab8e]}):null
}
// Material and shadow for such a clump, null when the kit has no trees.
export function hedgeDress(city){
 if(!treeAtlas(city.kit,{reduced:city.reduced,time:city.scene.userData.surfaceTime}))return null
 const material=treeMaterial()
 return material&&{material,depth:treeDepth()}
}

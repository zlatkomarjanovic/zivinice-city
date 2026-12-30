// Broken edges for everything that is built of boxes. A cube with razor edges reads as low poly as
// soon as somebody stands beside it: no edge of a real wall, bench or steel frame is sharp.
//
//   soften(T,root,{ground})      after a module has filled its instanced boxes: every bar, post, slab
//                                edge and low wall within reach of a visitor gets a chamfer, the rest
//                                stays as it was. Place, size and colour stay. Still instanced.
//   softBox(T,w,h,d,b)           the unit box whose chamfer is b metres wide at the size w, h, d
//   kerbStone(T,{...})           a kerb stone one metre long with worn upper edges, several variants
//   softFaces(w,h,d,b,open)      the same chamfer as a list of polygons for kits that merge geometry
//
// 24 corners like the plain box and 44 triangles instead of 12. The corners carry the normals of the
// flat faces, so the light runs round the edge and the flat sides stay flat.
const {abs,min,max,round,hypot,log,cos,sin,PI}=Math
// The width of a chamfer may be off by a factor of 1.8: neighbours in size share one geometry, so a
// module gets a handful of sets more and not a hundred.
const LEVELS=[.3,.1,.03,.008],STEP=3.3
const grade=f=>max(0,min(3,round(log(LEVELS[0]/f)/log(STEP))))
const shares=new WeakMap()
const store=T=>{let s=shares.get(T);if(!s)shares.set(T,s=new Map());return s}
const once=(T,key,make)=>{const s=store(T);if(!s.has(key))s.set(key,make());return s.get(key)}
export const bevelOf=thin=>max(.0035,min(.016,thin*.24))

function chamfered(T,f){
 const p=[],n=[],uv=[],ix=[],at={}
 for(let a=0;a<3;a++)for(const s of [-1,1]){
  const u=(a+1)%3,v=(a+2)%3
  for(const e of [-1,1])for(const g of [-1,1]){
   const q=[0,0,0],m=[0,0,0];q[a]=s*.5;m[a]=s;q[u]=e*(.5-f[u]);q[v]=g*(.5-f[v])
   const c=[0,0,0];c[a]=s;c[u]=e;c[v]=g
   at[a+'|'+c]=p.length/3;p.push(...q);n.push(...m)
   // The same way round as BoxGeometry, so that a texture stays where it was.
   uv.push(...(a===0?[.5-s*q[2],.5+q[1]]:a===1?[.5+q[0],.5-s*q[2]]:[.5+s*q[0],.5+q[1]]))
  }
 }
 const P=i=>[p[i*3],p[i*3+1],p[i*3+2]]
 const tri=(a,b,c)=>{
  const A=P(a),B=P(b),C=P(c),e=[0,1,2].map(k=>B[k]-A[k]),g=[0,1,2].map(k=>C[k]-A[k])
  const w=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]]
  w[0]*(A[0]+B[0]+C[0])+w[1]*(A[1]+B[1]+C[1])+w[2]*(A[2]+B[2]+C[2])<0?ix.push(a,c,b):ix.push(a,b,c)
 }
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)}
 const id=(a,c)=>at[a+'|'+c]
 for(let a=0;a<3;a++){
  const u=(a+1)%3,v=(a+2)%3,c=(x,y,z)=>{const q=[0,0,0];q[a]=x;q[u]=y;q[v]=z;return q}
  for(const s of [-1,1])quad(id(a,c(s,-1,-1)),id(a,c(s,1,-1)),id(a,c(s,1,1)),id(a,c(s,-1,1)))
  // The four edges along a lie between the faces u and v.
  for(const e of [-1,1])for(const g of [-1,1])quad(id(u,c(-1,e,g)),id(u,c(1,e,g)),id(v,c(1,e,g)),id(v,c(-1,e,g)))
 }
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const c=[x,y,z];tri(id(0,c),id(1,c),id(2,c))}
 return finish(T,p,n,uv,ix)
}
function finish(T,p,n,uv,ix){
 for(let i=0;i<n.length;i+=3){const l=hypot(n[i],n[i+1],n[i+2])||1;for(let k=0;k<3;k++)n[i+k]/=l}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeBoundingSphere();return g
}
const keyOf=(w,h,d,b)=>[w,h,d].map(q=>grade(b/q)).join(',')
const byKey=(T,key)=>once(T,'box '+key,()=>chamfered(T,key.split(',').map(k=>LEVELS[k])))
export const softBox=(T,w,h,d,b=bevelOf(min(w,h,d)))=>byKey(T,keyOf(w,h,d,b))
// A round bar in the unit box along one axis, with smooth sides.
export const roundBar=(T,axis=1,sides=12)=>once(T,'bar '+axis+' '+sides,()=>{
 const g=new T.CylinderGeometry(.5,.5,1,sides)
 if(axis===0)g.rotateZ(PI/2);else if(axis===2)g.rotateX(PI/2)
 return g
})

// Which boxes a visitor sees from close by: neither paper nor a whole wall, and not up on a roof.
export function worthIt(w,h,d){
 const [a,b,c]=[w,h,d].sort((x,y)=>x-y)
 return a>=.014&&c>=.09&&b<=1&&!(a<.05&&b>.35)
}
const plainPane=m=>!m||m.transparent||m.isMeshBasicMaterial||/shopGlass|paved|light/.test(m.userData?.cityFinish||'')
export function soften(T,root,{ground=null,reach=3.3,round:rods=null,skip=null}={}){
 const found=[],M=new T.Matrix4(),tally={boxes:0,soft:0,sets:0,before:0,after:0}
 root.updateWorldMatrix(true,true)
 root.traverse(o=>{
  const q=o.geometry?.parameters
  if(o.isInstancedMesh&&o.geometry.type==='BoxGeometry'&&q.width===1&&q.height===1&&q.depth===1&&!Array.isArray(o.material)&&!plainPane(o.material)&&!skip?.(o))found.push(o)
 })
 for(const o of found){
  const from=o.instanceMatrix.array,tint=o.instanceColor?.array,groups=new Map(),stay=[],bars=rods?.(o)
  for(let i=0;i<o.count;i++){
   const e=from.subarray(i*16,i*16+16),w=hypot(e[0],e[1],e[2]),h=hypot(e[4],e[5],e[6]),d=hypot(e[8],e[9],e[10])
   let key=null
   if(worthIt(w,h,d)){
    M.fromArray(e).premultiply(o.matrixWorld);const m=M.elements,low=m[13]-(abs(m[1])+abs(m[5])+abs(m[9]))/2
    if(!ground||low-ground(m[12],m[14])<reach){
     const s=[w,h,d],axis=s.indexOf(max(w,h,d)),[a,b]=s.filter((_,k)=>k!==axis)
     key=bars&&max(a,b)<.1&&max(a,b)<1.35*min(a,b)&&s[axis]>4*max(a,b)?'r'+axis:keyOf(w,h,d,bevelOf(min(w,h,d)))
    }
   }
   if(key===null)stay.push(i);else{if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)}
  }
  tally.boxes+=o.count;tally.before+=o.count*12;tally.after+=stay.length*12
  if(!groups.size)continue
  // The modules cull by the sphere of the whole set: it is taken before the set shrinks.
  if(!o.boundingSphere)o.computeBoundingSphere()
  const extra=Object.entries(o.geometry.attributes).filter(([,a])=>a.isInstancedBufferAttribute)
  for(const [key,rows] of groups){
   let geo=key[0]==='r'?roundBar(T,+key[1]):byKey(T,key)
   if(extra.length){
    const own=new T.BufferGeometry();for(const [k,a] of Object.entries(geo.attributes))own.setAttribute(k,a)
    own.setIndex(geo.index);own.boundingSphere=geo.boundingSphere
    for(const [k,a] of extra){const v=new a.array.constructor(rows.length*a.itemSize);rows.forEach((i,j)=>v.set(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize),j*a.itemSize));own.setAttribute(k,new T.InstancedBufferAttribute(v,a.itemSize,a.normalized))}
    geo=own
   }
   const m=new T.InstancedMesh(geo,o.material,rows.length)
   rows.forEach((i,j)=>m.instanceMatrix.array.set(from.subarray(i*16,i*16+16),j*16))
   if(tint){const c=new Float32Array(rows.length*3);rows.forEach((i,j)=>c.set(tint.subarray(i*3,i*3+3),j*3));m.instanceColor=new T.InstancedBufferAttribute(c,3)}
   m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.renderOrder=o.renderOrder;m.userData={...o.userData,soft:true}
   m.computeBoundingSphere()
   // Without add(): the cook asks which module called add(), and that has to stay the module of the parent.
   m.parent=o;o.children.push(m)
   tally.sets++;tally.soft+=rows.length;tally.after+=rows.length*geo.index.count/3
  }
  stay.forEach((i,j)=>{
   if(i===j)return
   from.copyWithin(j*16,i*16,i*16+16);tint?.copyWithin(j*3,i*3,i*3+3)
   for(const [,a] of extra)a.array.copyWithin(j*a.itemSize,i*a.itemSize,(i+1)*a.itemSize)
  })
  o.count=stay.length;o.instanceMatrix.needsUpdate=true;if(tint)o.instanceColor.needsUpdate=true
 }
 return tally
}

// A kerb stone along x (or z), one metre long, top at +h/2, width w. The upper edges are worn round, the
// ends are broken, and each variant has its own dents. 38 triangles, the underside is left out.
export const kerbStone=(T,{w=.13,h=.115,r=.02,variant=0,along='x',length=1}={})=>once(T,['kerb',w,h,r,variant,along,length]+'',()=>{
 let seed=variant*7919+17;const R=()=>((seed=Math.imul(seed,48271)%2147483647)&2147483647)/2147483647-.5
 const line=[[-w/2,-h/2,-1,0],[-w/2,h/2-r,-1,0],[-w/2+r,h/2,0,1],[w/2-r,h/2,0,1],[w/2,h/2-r,1,0],[w/2,-h/2,1,0]]
 const lay=[-.5,-.5+.013,[-.17,.11,.24,-.05][variant%4],.5-.013,.5],p=[],n=[],uv=[],ix=[],N=line.length
 // Four rings are enough: the dent moves one of the two inner ones on the odd variants.
 const rings=variant%2?[lay[0],lay[1],lay[2],lay[4]]:[lay[0],lay[2],lay[3],lay[4]]
 rings.forEach((x,k)=>{
  const end=k===0||k===rings.length-1,dent=!end?R()*.005:0
  line.forEach(([z,y,nz,ny],j)=>{
   const top=y>-h/2,in_=end?.006:0
   const Z=z-Math.sign(z)*(in_+(top&&!end?abs(R())*.005:0)),Y=top?y-in_+(j>1&&j<4?dent-.002:0):y
   p.push(x*length,Y,Z);const e=end?Math.sign(x)*.55:0,l=hypot(e,ny,nz);n.push(e/l,ny/l,nz/l);uv.push(x*length+.5,(j<2?j*h:h+(j-1)*w/3)/w*.5)
  })
 })
 for(let k=0;k<rings.length-1;k++)for(let j=0;j<N-1;j++){const a=k*N+j,b=a+1,c=a+N,d=c+1;ix.push(a,c,b,b,c,d)}
 for(const s of [0,rings.length-1]){
  const o=p.length/3,x=s?1:-1
  for(let j=0;j<N;j++){p.push(p[(s*N+j)*3],p[(s*N+j)*3+1],p[(s*N+j)*3+2]);n.push(x,0,0);uv.push(p[(s*N+j)*3+2],p[(s*N+j)*3+1])}
  for(let j=1;j<N-1;j++)s?ix.push(o,o+j+1,o+j):ix.push(o,o+j,o+j+1)
 }
 // Every triangle looks away from the middle.
 for(let i=0;i<ix.length;i+=3){
  const [a,b,c]=[ix[i],ix[i+1],ix[i+2]].map(q=>[p[q*3],p[q*3+1],p[q*3+2]]),e=b.map((v,k)=>v-a[k]),g=c.map((v,k)=>v-a[k])
  if((e[1]*g[2]-e[2]*g[1])*(a[0]+b[0]+c[0])+(e[2]*g[0]-e[0]*g[2])*(a[1]+b[1]+c[1])+(e[0]*g[1]-e[1]*g[0])*(a[2]+b[2]+c[2])<0)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]]
 }
 const g=finish(T,p,n,uv,ix);if(along==='z')g.rotateY(PI/2)
 g.computeBoundingSphere();return g
})

// Polygons of a box around the origin with broken edges: [{p:[[x,y,z]...],n:[[x,y,z]...],face}]. open
// names faces that nobody sees, x- x+ y- y+ z- z+; their edges stay sharp.
export function softFaces(w,h,d,b=bevelOf(min(w,h,d)),open=[]){
 const half=[w/2,h/2,d/2],out=[],name=(a,s)=>'xyz'[a]+(s<0?'-':'+'),off=(a,s)=>open.includes(name(a,s))
 b=min(b,.42*min(w,h,d))
 // Corner c on face a: drawn back from every other face that is there.
 const at=(a,c)=>[0,1,2].map(k=>c[k]*(half[k]-(k===a||off(k,c[k])||off(a,c[a])?0:b)))
 const N=(a,s)=>{const q=[0,0,0];q[a]=s;return q}
 for(let a=0;a<3;a++){
  const u=(a+1)%3,v=(a+2)%3,c=(x,y,z)=>{const q=[0,0,0];q[a]=x;q[u]=y;q[v]=z;return q}
  for(const s of [-1,1])if(!off(a,s)){const l=[c(s,-1,-1),c(s,1,-1),c(s,1,1),c(s,-1,1)];if(s<0)l.reverse();out.push({p:l.map(q=>at(a,q)),n:l.map(()=>N(a,s)),face:name(a,s)})}
  for(const e of [-1,1])for(const g of [-1,1])if(!off(u,e)&&!off(v,g)){
   const l=[[u,c(-1,e,g),e],[u,c(1,e,g),e],[v,c(1,e,g),g],[v,c(-1,e,g),g]];if(e*g>0)l.reverse()
   out.push({p:l.map(([k,q])=>at(k,q)),n:l.map(([k,,s])=>N(k,s)),face:'edge'})
  }
 }
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])if(!off(0,x)&&!off(1,y)&&!off(2,z)){
  const c=[x,y,z],l=[[0,x],[1,y],[2,z]];if(x*y*z<0)l.reverse()
  out.push({p:l.map(([a])=>at(a,c)),n:l.map(([a,s])=>N(a,s)),face:'edge'})
 }
 return out
}

// Parts of garden fences in the unit box, underside left out. A flat board with a sawn point and
// broken long edges, an iron rod with a forged tip, and a coping block that sheds the rain.
function lofted(T,rings,sides,{smooth=true,lid=null}={}){
 const p=[],n=[],uv=[],ix=[],N=sides.length
 rings.forEach(([y,kx,kz,ny])=>sides.forEach(([x,z,nx,nz],j)=>{const l=hypot(nx,ny,nz);p.push(x*kx,y,z*kz);n.push(nx/l,ny/l,nz/l);uv.push(j/N,y+.5)}))
 for(let k=0;k<rings.length-1;k++)for(let j=0;j<N;j++){const a=k*N+j,b=k*N+(j+1)%N,c=a+N,d=b+N;ix.push(a,b,c,b,d,c)}
 if(lid!==null){const o=p.length/3,[y,kx,kz]=rings.at(-1);p.push(0,lid,0);n.push(0,1,0);uv.push(.5,1);sides.forEach(([x,z,nx,nz])=>{p.push(x*kx,y,z*kz);n.push(nx*.5,.85,nz*.5);uv.push(.5,1)});for(let j=0;j<N;j++)ix.push(o,o+1+j,o+1+(j+1)%N)}
 return finish(T,p,n,uv,ix)
}
const around=k=>Array.from({length:k},(_,j)=>{const a=-j/k*2*PI;return [cos(a)*.5,sin(a)*.5,cos(a),sin(a)]})
export const spear=T=>once(T,'spear',()=>lofted(T,[[-.5,.62,.62,0],[.34,.62,.62,0],[.42,1,1,.2]],around(8),{lid:.5}))
export const picket=T=>once(T,'picket',()=>{
 const p=[],n=[],uv=[],ix=[],e=.40,s=.36,top=.42
 // Outline from the left foot over the point to the right foot, once small in front, once full behind it.
 const line=[[-.5,-.5],[-.5,top],[0,.5],[.5,top],[.5,-.5]],small=[[-e,-.5],[-e,top-.006],[0,.488],[e,top-.006],[e,-.5]]
 for(const z of [1,-1]){
  const o=p.length/3
  small.forEach(([x,y])=>{p.push(x,y,z*.5);n.push(0,0,z);uv.push(x+.5,y+.5)})
  line.forEach(([x,y],j)=>{const nx=j===2?0:j<2?-1:1,ny=j===2?1:j===1||j===3?.4:0,l=hypot(nx,ny);p.push(x,y,z*s);n.push(nx/l,ny/l,0);uv.push(x+.5,y+.5)})
  const t=z>0?(a,b,c)=>ix.push(a,b,c):(a,b,c)=>ix.push(a,c,b)
  t(o,o+3,o+1);t(o,o+4,o+3);t(o+1,o+3,o+2)
  for(let j=0;j<4;j++){t(o+j,o+j+1,o+5+j);t(o+j+1,o+6+j,o+5+j)}
 }
 for(let j=0;j<4;j++)ix.push(5+j,6+j,15+j,6+j,16+j,15+j)
 return finish(T,p,n,uv,ix)
})
export const postCap=T=>once(T,'cap',()=>{
 const q=.06,sides=[[-.5+q,-.5,0,-1],[-.5,-.5+q,-1,0],[-.5,.5-q,-1,0],[-.5+q,.5,0,1],[.5-q,.5,0,1],[.5,.5-q,1,0],[.5,-.5+q,1,0],[.5-q,-.5,0,-1]]
 return lofted(T,[[-.5,.9,.9,-.6],[-.36,1,1,0],[.02,1,1,.1],[.12,.95,.95,1]],sides,{lid:.5})
})

// Crushed stone: a rounded lump with a few broken planes, about one unit across.
export const pebble=T=>once(T,'pebble',()=>{
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,cuts=[[.8,.5,.33],[-.6,.7,-.4],[.2,-.6,.78],[-.75,-.35,.56],[.35,.25,-.9]].map(v=>{const l=hypot(...v);return v.map(q=>q/l)})
 for(let i=0;i<p.count;i++){
  const v=[p.getX(i),p.getY(i),p.getZ(i)];let k=.6*(1+.07*sin(3*v[0]+1)+.06*cos(4*v[1]-v[2]*2))
  for(const c of cuts){const d=v[0]*c[0]+v[1]*c[1]+v[2]*c[2];if(d*k>.5)k=.5/d}
  p.setXYZ(i,v[0]*k,v[1]*k,v[2]*k)
  // Smooth over the round parts, a clear edge around the broken planes.
  g.attributes.normal.setXYZ(i,...v)
 }
 g.computeVertexNormals()
 const n=g.attributes.normal;for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],l=hypot(...v),q=[n.getX(i)+v[0]/l,n.getY(i)+v[1]/l,n.getZ(i)+v[2]/l],m=hypot(...q);n.setXYZ(i,q[0]/m,q[1]/m,q[2]/m)}
 g.name='pebble';return g
})
// A dry leaf on the ground, one unit long, seen from above only.
export const fallenLeaf=T=>once(T,'leaf',()=>{
 const p=[],n=[],uv=[],ix=[]
 ;[[-.5,.015],[-.3,.03],[-.24,.2],[-.02,.3],[.2,.22],[.38,.09],[.5,.01]].forEach(([x,w],r)=>{
  for(const e of [-1,0,1]){p.push(x,(e?.09*w/.3+.04*sin(r*1.3+e):0)+.05,e*w);n.push(0,1,-.35*e);uv.push(x+.5,e*w+.5)}
  if(r)for(const e of [0,1]){const a=3*(r-1)+e;ix.push(a,a+1,a+3,a+1,a+4,a+3)}
 })
 return finish(T,p,n,uv,ix)
})

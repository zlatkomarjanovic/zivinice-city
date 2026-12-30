// The same measured chapel, roof courses and gate approach used on foot.
import {at,court,level,thujas,chapelBuild} from '../school-chapel.js'
import {kit,turned,finishOf} from '../school-kit.js'

// Keep light and material response in the flight renderer. Merge the small
// solid-colour surfaces by finish so the railings cost no extra draw calls.
function pack(city,group){
 const {T,tex={}}=city
 const batches=new Map()
 for(const mesh of [...group.children]){
  const key=mesh.material.name
  if(!key||mesh.material.transparent)continue
  const family=key==='tileChapel'?'clay':/slab|rust|maroon/.test(key)?'stone':/iron|steel|verge|Sheet/.test(key)?'metal':'plaster'
  if(!batches.has(family))batches.set(family,[])
  batches.get(family).push(mesh)
 }
 for(const [family,parts] of batches){
  const n=parts.reduce((count,m)=>count+m.geometry.attributes.position.count,0)
  const g=new T.BufferGeometry(),rgb=new Float32Array(n*3)
  for(const [key,size] of [['position',3],['normal',3],['uv',2]]){
   const data=new Float32Array(n*size)
   let off=0
   for(const mesh of parts){
    const src=mesh.geometry.attributes[key].array
    data.set(src,off);off+=src.length
   }
   g.setAttribute(key,new T.BufferAttribute(data,size))
  }
  let off=0
  for(const mesh of parts){
   const {r,g,b}=mesh.material.color
   for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    rgb[off++]=r;rgb[off++]=g;rgb[off++]=b
   }
   group.remove(mesh)
   mesh.geometry.dispose()
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3));g.computeBoundingSphere()
  const key=family==='clay'?'clay_roof_tiles_02':family==='stone'?'centre_concrete':'plaster_painted'
  const m=new T.Mesh(g,new T.MeshStandardMaterial({
   vertexColors:true,roughness:family==='metal'?.46:.81,metalness:family==='metal'?.41:0,
   normalMap:family==='metal'?null:tex[key+'_nor']||null,normalScale:new T.Vector2(.4,.4)
  }))
  m.name='Kapelica · '+family;m.castShadow=parts.some(p=>p.castShadow);m.receiveShadow=true
  group.add(m)
 }
}

// Each spray has a dark underside and a folded sunlit tip. One instanced
// batch covers both rows, with individual growth, colour and orientation.
function avenue({T,ground},body){
 const p=[],c=[],indices=[],tint=new T.Color()
 let seed=731
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function point(x,y,z,s){
  p.push(x,y,z)
  c.push(tint.r*s,tint.g*s,tint.b*s)
 }
 const {sin,cos,pow,PI}=Math
 for(let j=0;j<345;j++){
  const a=j*2.4+.28*rand(),C=cos(a),S=sin(a),h=.05+.90*rand()
  const r=pow(sin((h+.18)*PI/1.18),.7)*(.69+.31*rand()),w=.11+.16*rand(),H=.05+.046*rand()
  tint.setHex([0x385732,0x587047,0x436338,0x4d6738][j%4])
  const k=p.length/3
  point(C*r*.24,h-.036,S*r*.24,.34)
  point(C*r*.88-S*w,h,S*r*.88+C*w,.79)
  point(C*r,h+.014,S*r,.96)
  point(C*r*.88+S*w,h,S*r*.88-C*w,.73)
  point(C*r*.93,h+H,S*r*.93,1.25)
  indices.push(k,k+2,k+1,k,k+3,k+2,k+1,k+2,k+4,k+2,k+3,k+4)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(indices);g.computeVertexNormals()
 const row=new T.InstancedMesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.93}),thujas.length)
 const obj=new T.Object3D()
 thujas.forEach(([x,z,h],i)=>{
  obj.position.set(x,ground(x,z)+.09,z);obj.rotation.y=i*2.44
  obj.scale.set(.57+.08*rand(),h,.55+.08*rand());obj.updateMatrix()
  row.setMatrixAt(i,obj.matrix)
  row.setColorAt(i,tint.setScalar(.82+rand()*.32))
 })
 row.name='Kapelica · tuje';row.castShadow=row.receiveShadow=true
 row.computeBoundingSphere();body.add(row)
}

export function flightChapel(city,body,detail){
 const work={T:city.T,ground:city.ground}
 chapelBuild(work,body,detail)
 const K=kit(work,at),{box,bar,g}=K
 const y=g(0,3)+level
 for(const sign of [-1,1]){
  const post=sign*1.38
  box('maroon',post-.20,y-.06,2.97,post+.20,y+.26,3.37)
  box('tileChapel',post-.234,y+.239,2.936,post+.234,y+.303,3.404)
  box('room',post-.19,y+.302,2.98,post+.19,y+.315,3.36)
  box('chapelCream',sign*1.68-.062,y+.265,-2.742,sign*1.68+.062,y+.337,2.727)
  box('chapelCream',sign*1.68-.062,y+3.174,-2.742,sign*1.68+.062,y+3.263,2.727)
  const u=sign*1.855
  bar('verge',[u,y-.005,-2.423],[u,y+3.302,-2.423],.084)
  for(const dy of [.42,1.85,3.08])bar('iron',[u,y+dy,-2.423],[u-.202*sign,y+dy,-2.423],.048)
  for(const v of [-1.45,0,1.45]){
   box('slabOld',sign*1.68-.084,y+1.14,v-.29,sign*1.68+.084,y+1.19,v+.29)
   for(let j=0;j<12;j++){
    const pt=k=>[sign*1.663,y+2.42+.238*Math.sin(k*Math.PI/12),v+.238*Math.cos(k*Math.PI/12)]
    bar('chapelCream',pt(j),pt(j+1),.068)
   }
   for(const a of [-.238,.238])bar('chapelCream',[sign*1.663,y+1.19,v+a],[sign*1.663,y+2.42,v+a],.068)
  }
 }
 const W=kit(work,turned(0,0,0))
 const [[x0,z0],,[x1,z1]]=court
 for(const sign of [-1,1]){
  const z=sign<0?z0:z1
  for(const a of [-.238,.154])W.kerb('slabOld',[[x0,z+a*sign],[x1,z+a*sign]],.094,level+.043,level-.18)
  W.pave('door',[[x0,z-.17],[x1,z-.17],[x1,z+.17],[x0,z+.17]],level+.018,{skirt:'slabOld'})
 }
 for(const [x,z] of thujas){
  const h=W.g(x,z)
  W.box('door',x-.052,h-.07,z-.052,x+.052,h+.57,z+.052)
 }
 for(const k of [K,W])k.finish(body,detail,finishOf(work),'Kapelica')
 pack(city,body);pack(city,detail);avenue(city,body)
}

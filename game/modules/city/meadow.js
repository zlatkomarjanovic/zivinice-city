import {gustGLSL,treeBlow} from './tree-cards.js'

// One tapered ribbon tuft shared by the municipal planting beds. Random
// barycentric roots keep the blades on the same triangles as the turf.
export function meadow(T,root,clock,reduced,plantings){
 let seed=1443
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const p=[],n=[],colors=[],indices=[]
 for(let i=0;i<9;i++){
  const a=2.4*i,u=Math.cos(a),v=Math.sin(a),h=.055+.062*rnd(),lean=.019+.055*rnd()
  const r=.082*Math.sqrt(rnd()),w=.003+.003*rnd(),shade=.73+.38*rnd(),base=p.length/3
  for(let j=0;j<4;j++){
   const t=j/3,b=r+lean*t*t,f=shade*(.40+t*.79)
   for(const k of [-1,1]){
    const d=k*w*(1-t*t)
    p.push(u*b-v*d,t*h,v*b+u*d)
    n.push(u*.51,.86,v*.51)
    // Tended turf, a shade fresher than the lawns of the park and as olive.
    colors.push(.098*f,.126*f,.036*f)
   }
   const q=base+j*2
   if(j<3)indices.push(q,q+1,q+2)
   if(j<2)indices.push(q+1,q+3,q+2)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,data] of [['position',p],['normal',n],['color',colors]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
 geo.setIndex(indices)
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 mat.customProgramCacheKey=()=>'civic-tuft-3'
 mat.onBeforeCompile=s=>{
  s.uniforms.grassClock=clock||{value:0};s.uniforms.zvWindy=treeBlow
  s.vertexShader='uniform float grassClock;\n'+gustGLSL+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 stem=instanceMatrix[3].xyz;
   float rangeToEye=distance(cameraPosition,stem);
   float phase=grassClock*.73-dot(stem.xz,vec2(-.943,.333))*.185;
   float gust=zvGust(stem,grassClock);
   vec3 lean=vec3(-.943,0.,.333)*position.y*position.y*gust*(1.7+.85*sin(phase*2.+stem.z));
   transformed+=transpose(mat3(instanceMatrix))*lean;
   transformed.y*=1.-smoothstep(18.,35.,rangeToEye);
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal*=faceDirection;')
 }
 const patches=[]
 function bed(tris){
  const rows=[]
  for(const [a,b,c] of tris){
   const area=.5*Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))
   for(let i=Math.floor(area*(reduced?30:82)+rnd());i>0;i--){
    const t=Math.sqrt(rnd()),v=rnd()*t,u=t-v
    const [x,y,z]=a.map((s,j)=>s*(1-t)+u*b[j]+v*c[j])
    let shade=1
    for(const [cx,cz] of plantings)shade=Math.min(shade,.36+.29*((x-cx)**2+(z-cz)**2))
    if(shade<.38)continue
    const variation=.87+.12*Math.sin(x*3.4+z)+.13*Math.cos(z*2.1-x)
    rows.push([x,y,z,shade*variation])
   }
  }
  if(!rows.length)return
  const mesh=new T.InstancedMesh(geo,mat,rows.length),m=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color()
  rows.forEach(([x,y,z,q],i)=>{
   const w=.77+.48*rnd()
   mesh.setMatrixAt(i,m.makeRotationY(rnd()*6.28).scale(scale.set(w,(.65+rnd()*.72)*Math.sqrt(q),w)).setPosition(x,y-.006,z))
   mesh.setColorAt(i,color.setRGB(q*(.81+.42*rnd()),q,q*(.73+.61*rnd())))
  })
  mesh.name='Vlati';mesh.receiveShadow=true;mesh.computeBoundingSphere()
  patches.push(mesh);root.add(mesh)
 }
 return {bed,update(x,z,h){
  for(const m of patches){
   const {center,radius}=m.boundingSphere
   m.visible=Math.hypot(x-center.x,z-center.z,h)<35+radius
  }
 }}
}

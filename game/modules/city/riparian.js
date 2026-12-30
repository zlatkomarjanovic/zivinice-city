import {thinLeaves} from './foliage.js'
import {gustGLSL,treeBlow} from './tree-cards.js'

// Close detail follows the same bank samples and road exclusions as the
// distant shrub volumes. Reuse the garden atlas and one bounded draw.
export function bankLeaves(T,scene,map,clock){
 const origins=[]
 if(!map)return {origins,update(){}}
 const p=[],n=[],uv=[],tri=[]
 for(let i=0;i<39;i++){
  const row=Math.floor(i/13),angle=i*2.39996+.17*Math.sin(i)
  const x=Math.cos(angle),z=Math.sin(angle)
  const radius=.38-.095*row+.039*Math.sin(7*i)
  const y=.157*row-.052+.081*Math.sin(i*12.7)
  const spread=.167+.052*Math.cos(11*i),k=p.length/3
  for(const t of [0,.49,1])for(const s of [-1,1]){
   const a=radius*(.51+t*.98),b=spread*s*(.75+t*.35)
   p.push(a*x-b*z,y+t*(.72-.07*row+.146*Math.cos(i*3.49))+.094*Math.sin(t*3.14159)+b*.46*Math.sin(i*1.56),a*z+b*x)
   const normal=new T.Vector3(.81*x-b*z,.54+t*.295,.81*z+b*x).normalize()
   n.push(normal.x,normal.y,normal.z)
   uv.push(.25+.241*s*(i%2?1:-1),.508+t*.484)
  }
  tri.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4)
 }
 const g=new T.BufferGeometry()
 for(const [name,data,s] of [['position',p,3],['normal',n,3],['uv',uv,2]])
  g.setAttribute(name,new T.Float32BufferAttribute(data,s))
 g.setIndex(tri)
 const m=new T.MeshLambertMaterial({map,color:0x778760,side:T.DoubleSide,alphaTest:.32})
 m.onBeforeCompile=shader=>{
  shader.uniforms.riverClock=clock;shader.uniforms.zvWindy=treeBlow
  shader.vertexShader='uniform float riverClock;\n'+gustGLSL+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float shelter=1.-smoothstep(145.,207.,distance(base,cameraPosition));
   float wind=zvGust(base,riverClock)*(1.1+.7*sin(1.3*riverClock+dot(base.xz,vec2(.287,.19)))+.3*sin(3.1*riverClock+position.y*3.));
   transformed.xz+=vec2(-.057,.020)*wind*max(position.y,0.);
   transformed*=shelter;
  `)
  thinLeaves(T,shader)
 }
 const mesh=new T.InstancedMesh(g,m,256)
 mesh.visible=false;mesh.count=0;mesh.receiveShadow=true
 mesh.name='Lišće uz obale';scene.add(mesh)
 const dummy=new T.Object3D(),rgb=new T.Color()
 let bx=Infinity,bz=Infinity,off=true
 function update(x,z,h){
  if(h>=199){off=true;mesh.visible=false;return}
  if(!off&&(x-bx)**2+(z-bz)**2<36)return
  bx=x;bz=z;off=false
  const near=[]
  for(const q of origins){
   const d=(x-q.x)**2+(z-q.z)**2
   if(d<218**2){q.d=d;near.push(q)}
  }
  near.sort((a,b)=>a.d-b.d)
  mesh.count=Math.min(near.length,256)
  mesh.visible=!!mesh.count
  if(!mesh.visible)return
  for(let i=0;i<mesh.count;i++){
   const q=near[i]
   dummy.position.set(q.x,q.y-.047,q.z)
   dummy.rotation.y=q.x*3.61
   dummy.scale.set(q.h*1.57,q.h*1.09,q.h*1.39);dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix)
   mesh.setColorAt(i,rgb.setRGB(.94+.105*Math.sin(q.z),.952+.094*Math.sin(q.x),.88))
  }
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  mesh.computeBoundingSphere()
 }
 return {origins,update,mesh}
}

// Separate metre-scale moisture patches from the grain of the turf.
// Both coordinates are fixed in the landscape, also in drone mode.
export function meadowColour(material){
 if(!material?.map||material.userData.meadow)return
 material.userData.meadow=true
 const old=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'/meadow'
 material.onBeforeCompile=function(s,r){
  old.call(this,s,r)
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 meadow=riverPosition;
    vec2 diagonal=mat2(.8,-.6,.6,.8)*meadow;
    vec3 dry=texture2D(map,diagonal*.029).rgb;
    vec3 low=texture2D(map,meadow*.0089).rgb;
    float cover=clamp(1.86*dry.g+1.24*low.g,.0,1.);
    float field=.5+.21*sin(diagonal.x*.21+low.g*13.)+.16*cos(diagonal.y*.147+dry.g*4.);
    float moss=clamp(.51*cover+.61*field,.0,1.);
    vec3 season=mix(vec3(1.37,.93,.89),vec3(.77,.86,.86),moss);
    float fleck=.86+.22*clamp(cover+dry.r*.66,0.,1.);
    diffuseColor.rgb*=season*fleck;
  `)
 }
}

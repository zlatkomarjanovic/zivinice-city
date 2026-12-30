// Topographic interpretation for pre-industrial dates. Only terrain and
// watercourses are mapped. Clearings and farmsteads are illustrative.
import {gradePrint} from './history-grade.js'
const SIDE=2048, SCALE=3
export function riverMask(roads){
 const bank=new Uint8Array(SIDE*SIDE)
 for(const [kind,width,path] of roads){
  if(kind!=='river')continue
  const r=Math.max(.65,width/(2*SCALE))
  for(let n=1;n<path.length;n++){
   const [a,b]=path[n-1],dx=path[n][0]-a,dz=path[n][1]-b
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)*2/SCALE))
   for(let i=0;i<=steps;i++){
    const x=SIDE*.5+(a+dx*i/steps)/SCALE-.5,y=SIDE*.5+(b+dz*i/steps)/SCALE-.5
    for(let j=Math.max(0,Math.floor(y-r-3));j<SIDE&&j<=y+r+3;j++)
     for(let k=Math.max(0,Math.floor(x-r-3));k<SIDE&&k<=x+r+3;k++){
      const d=Math.sqrt((x-k)**2+(y-j)**2)-r,idx=k+j*SIDE
      if(d<3)bank[idx]=Math.max(bank[idx],Math.min(255,191-d*64))
     }
   }
  }
 }
 return bank
}

export function basinView(T,D){
 const scene=new T.Scene(),geo=new T.PlaneGeometry(8400,8400,210,210)
 geo.rotateX(-Math.PI/2)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,D.grid[2*Math.floor(i/211)][2*(i%211)])
 geo.computeVertexNormals()
 const water=new T.DataTexture(riverMask(D.roads),SIDE,SIDE,T.RedFormat)
 water.magFilter=water.minFilter=T.LinearFilter;water.needsUpdate=true
 const uniforms={water:{value:water},year:{value:1533},blend:{value:1},sun:{value:new T.Vector3()},light:{value:new T.Vector3()}}
 const shared=`
   uniform float year,blend;
   uniform vec3 light;
   float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float noise(vec2 p){
    vec2 g=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(g),hash(g+vec2(1,0)),f.x),
               mix(hash(g+vec2(0,1)),hash(g+vec2(1,1)),f.x),f.y);
   }
   float cover(vec2 p){
    float sector=clamp(.52*noise(p*.0032)+.28*noise(p*.012)+.2*min(length(p+vec2(120.,365.))/1300.,1.),0.,1.);
    float reveal=smoothstep(1930.,1988.,year);
    return smoothstep(-.17,.17,sector+.18-1.36*reveal);
   }
`
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthTest:true,depthWrite:true,toneMapped:false,
  vertexShader:`
   varying vec3 vLand,vSlope;
   void main(){
    vLand=position;vSlope=normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 vLand,vSlope;
   uniform sampler2D water;
   ${shared}
   void main(){
    vec2 p=vLand.xz;
    float wet=texture2D(water,p/6144.+.5).r;
    float fine=noise(p*.26), shade=noise(p*.092),belt=noise(p*.012);
    float tree=.56*noise(p*.004)+.27*belt+.17*shade;
    float years=smoothstep(1520.,1955.,year);
    vec2 q=mat2(.8,-.6,.6,.8)*(p+28.*vec2(belt,noise(p*.007)));
    float farm=noise(p*.0027+31.)*.7+.3*hash(floor(q/vec2(55.,118.)));
    float field=smoothstep(.72,.82,farm+.17*years)*(1.-smoothstep(.1,.57,wet));
    float groves=smoothstep(.42,.51,tree-.38*field+.19*wet);
    vec3 grass=mix(vec3(.49,.56,.31),vec3(.77,.70,.43),.51*field+.38*belt);
    vec3 trees=mix(vec3(.11,.19,.13),vec3(.39,.47,.22),.61*shade+.39*fine);
    vec3 col=mix(grass,trees,groves)*(.78+.18*fine+.13*shade);
    col*=clamp(.99+dot(vSlope.xz,vec2(.75,-.55)),.62,1.18);
    col=mix(col,vec3(.63,.65,.44),.37*smoothstep(.32,.68,wet));
    col=mix(col,vec3(.17,.37,.39)+.095*fine,smoothstep(.63,.84,wet));
    gl_FragColor=vec4(col*light,blend*cover(p));
   }`})
 mat.fragmentShader=gradePrint(mat.fragmentShader,'year')
 scene.add(new T.Mesh(geo,mat))
 const villages=settlements(T,D,water.image.data,scene,uniforms,shared)
 return {draw(renderer,cam,year,opacity,minutes=840){
  villages.set(year)
  const arc=Math.PI*(minutes-360)/720,h=Math.max(0,Math.sin(arc))
  uniforms.sun.value.set(Math.cos(arc),h,.33).normalize()
  uniforms.light.value.set(.33+.67*h,.32+.68*h,.42+.58*h)
  uniforms.year.value=year;uniforms.blend.value=opacity
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.clearDepth?.();renderer.render(scene,cam)}finally{renderer.autoClear=clear}
 },dispose(){villages.dispose();mat.dispose();geo.dispose();water.dispose()}}
}


// Instanced rural dwellings, workshops, woodland and track. Re-use the same
// district mask in both passes so an old roof cannot hover over a new street.
function settlements(T,D,bank,scene,uniforms,shared){
 let seed=37341
 const random=()=>((seed=seed*48271%2147483647)/2147483647)
 const ground=(x,z)=>{
  const u=x/40+105,v=z/40+105,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const g=D.grid[j*2],h=D.grid[j*2+2],X=i*2
  return a+b<=1?g[X]*(1-a-b)+g[X+2]*a+h[X]*b:
    h[X+2]*(a+b-1)+g[X+2]*(1-b)+h[X]*(1-a)
 }
 const occupied=new Set()
 const key=(x,z)=>Math.round(x/17)+1024*Math.round(z/17)
 const water=(x,z)=>bank[Math.floor(SIDE/2+z/SCALE)*SIDE+Math.floor(SIDE/2+x/SCALE)]>0
 const cubes=[],leaves=[]
 function part(year,x,y,z,w,h,d,color,angle=0,roll=0,leaf=false){
  ;(leaf?leaves:cubes).push({year,x,y,z,w,h,d,color,angle,roll})
 }
 function cottage(year,x,z,w,d,h,a,roof){
  const y=ground(x,z),rise=w*.31
  part(year,x,y+h/2-.65,z,w,h+1.3,d,0xc6af87,a)
  part(year,x,y+h-.15,z,w+.35,.41,d+.34,0x614b3d,a)
  for(const k of [-1,1]){
   part(year,x+k*w*.25*Math.cos(a),y+h+rise*.5,z-k*w*.25*Math.sin(a),
     Math.hypot(w*.5,rise)+.83,.48,d+1.16,roof,a,-k*Math.atan2(rise,w*.5))
  }
 }
 for(let i=0;i<163;i++){
  const cx=random()*2990-1574,cz=random()*1990-1304
  const year=i<9?1533:1533+random()*426
  const yaw=(random()-.5)*1.38
  for(let j=0;j<5;j++){
   const x=cx+(random()-.5)*96,z=cz+(random()-.5)*87
   if(occupied.has(key(x,z))||water(x,z)||water(x-8,z)||water(x+8,z)||water(x,z+8)||water(x,z-8))continue
   if(Math.hypot(x+373,z+333)<110)continue
   occupied.add(key(x,z))
   cottage(year+j*5,x,z,6.5+random()*3,9+random()*4,3.4+random()*1.4,yaw,random()<.7?0x7c5039:0x93573d)
  }
 }
 // Simplified antecedents of the sawmill. No claim to a period cadastral plan.
 for(let i=0;i<5;i++){
  cottage(1885+i*12,-373-i*15,-333+i*11,13,53,6.3,-.59,0x7b4a38)
 }
 for(let n=0;n<244;n++){
  const cx=random()*3100-1610,cz=random()*2060-1360
  for(let j=0;j<18;j++){
   const x=cx+(random()-.5)*138,z=cz+(random()-.5)*109
   if(occupied.has(key(x,z))||water(x,z)||Math.hypot(x+373,z+333)<100)continue
   const w=6.3+random()*8.6
   part(1533,x,ground(x,z)+w*.29,z,w,w*1.42,w,random()<.5?0x48633a:0x334f32,random()*3,0,true)
  }
 }
 // Trace the mapped rail corridors in short, terrain-fitted lengths.
 for(const [kind,,points] of D.roads)if(kind==='rail'){
  for(let j=1;j<points.length;j++){
   const [u,v]=points[j-1],[a,b]=points[j],dx=a-u,dz=b-v
   if(Math.max(Math.abs(u),Math.abs(v),Math.abs(a),Math.abs(b))>1970)continue
   const len=Math.hypot(dx,dz),n=Math.ceil(len/10)
   for(let i=0;i<n;i++){
    const x=u+(i+.5)*dx/n,z=v+(i+.5)*dz/n
    part(1949,x,ground(x,z)-.21,z,len/n+.26,1.04,3.8,0x625244,-Math.atan2(dz,dx))
   }
  }
 }
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:true,toneMapped:false,
  vertexShader:`
   varying vec3 vLand,vTint;
   uniform vec3 sun;
   void main(){
    mat3 m=mat3(instanceMatrix);
    vec3 n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    vTint=pow(instanceColor,vec3(.4545))*(.51+.52*max(0.,dot(n,sun)));
    vLand=(instanceMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(vLand,1.);
   }`,
  fragmentShader:`
   varying vec3 vLand,vTint;
   ${shared}
   void main(){
    float a=cover(vLand.xz)*blend;
    if(a<.01)discard;
    gl_FragColor=vec4(vTint*light,a);
   }`})
 material.fragmentShader=gradePrint(material.fragmentShader,'year')
 const meshes=[],dummy=new T.Object3D(),ink=new T.Color()
 for(const list of [cubes,leaves]){
  const mesh=new T.InstancedMesh(list===cubes?new T.BoxGeometry():new T.IcosahedronGeometry(.5,0),material,list.length)
  list.sort((a,b)=>a.year-b.year)
  list.forEach(({x,y,z,w,h,d,color,angle,roll},i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,angle,roll,'YXZ')
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,ink.setHex(color))
  })
  mesh.computeBoundingSphere()
  mesh.renderOrder=1
  scene.add(mesh)
  meshes.push([mesh,list.map(r=>r.year)])
 }
 return {
  set(year){
   for(const [mesh,dates] of meshes){
    let l=0,r=dates.length
    while(l<r){
     const k=(l+r)>>1
     if(dates[k]<=year)l=k+1
     else r=k
    }
    mesh.count=l
   }
  },
  dispose(){
   material.dispose()
   for(const [mesh] of meshes){mesh.geometry.dispose();mesh.dispose()}
  }
 }
}

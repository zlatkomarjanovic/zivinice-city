// Fitted surface Gaussians in the same local metric frame as culture.js.
// Opaque architecture owns the depth, physics and silhouette. The measured
// pigments follow the tangent plane of each receiver, under current lighting.
export function decodeCivic(T,buffer){
 const data=new DataView(buffer)
 const count=data.getUint32(4,true),edge=8+19*count
 if(data.getUint32(0)!==0x5a475332||!count||edge+8>data.byteLength)throw Error('Invalid district scan')
 const nv=data.getUint32(edge,true),nt=data.getUint32(edge+4,true)
 if(nv>65535||edge+8+nv*15+nt*6+36+25*count!==data.byteLength)throw Error('Invalid district trim')
 const metal=new T.BufferGeometry(),pos=new Float32Array(nv*3),col=new Float32Array(nv*3),indices=new Uint16Array(nt*3)
 const color=new T.Color()
 function rgb(i){
  return color.setRGB(data.getUint8(i)/255,data.getUint8(i+1)/255,data.getUint8(i+2)/255,T.SRGBColorSpace)
 }
 let pointer=edge+8
 for(let i=0;i<nv;i++,pointer+=15){
  for(let k=0;k<3;k++)pos[3*i+k]=data.getInt32(pointer+k*4,true)/10000
  rgb(pointer+12).toArray(col,3*i)
 }
 for(let i=0;i<indices.length;i++,pointer+=2){
  const j=data.getUint16(pointer,true)
  if(j>=nv)throw Error('Invalid cap vertex')
  indices[i]=j
 }
 metal.setAttribute('position',new T.BufferAttribute(pos,3))
 metal.setAttribute('color',new T.BufferAttribute(col,3))
 metal.setIndex(new T.BufferAttribute(indices,1))
 metal.computeVertexNormals()
 const trim=new T.Mesh(metal,new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.48,flatShading:true}))
 trim.name='BKC | Blender metalwork'
 trim.castShadow=trim.receiveShadow=true
 const plane=new T.PlaneGeometry(2,2)
 const strength=new Uint8Array(count)
 plane.setAttribute('civicStrength',new T.InstancedBufferAttribute(strength,1,true))
 const material=new T.MeshStandardMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-1,
  roughness:.79,metalness:.025
 })
 // Eight RGB coefficients per Gaussian. Read once per corner, not per pixel.
 const frame=new T.Matrix3().set(...Array.from({length:9},(_,k)=>data.getFloat32(pointer+k*4,true)))
 pointer+=36
 const rows=Math.ceil(count/128),packed=new Uint8Array(rows*1024*4)
 for(let j=0;j<count;j++,pointer+=25){
  for(let k=0;k<8;k++){
   const pixel=j*32+k*4
   for(let ch=0;ch<3;ch++)packed[pixel+ch]=128+data.getInt8(pointer+1+8*ch+k)
   packed[pixel+3]=data.getUint8(pointer)
  }
 }
 const harmonics=new T.DataTexture(packed,1024,rows)
 harmonics.needsUpdate=true
 material.addEventListener('dispose',()=>harmonics.dispose())
 material.customProgramCacheKey=()=> 'civic-gaussian-v2'
 material.onBeforeCompile=s=>{
  s.uniforms.civicHarmonics={value:harmonics}
  s.uniforms.toSurvey={value:frame}
  s.vertexShader=`attribute float civicStrength;
   varying vec3 vCivic,vCivicTint;
   uniform highp sampler2D civicHarmonics;
   uniform mat3 toSurvey;
   vec3 civicSH(ivec2 baseUV,int k){
    return (texelFetch(civicHarmonics,baseUV+ivec2(k,0),0).rgb*255.-128.)/512.;
   }
  `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vCivic=vec3(position.xy,civicStrength);
   ivec2 shUV=ivec2((gl_InstanceID%128)*8,gl_InstanceID/128);
   vec3 eyeRay=normalize((modelViewMatrix*instanceMatrix[3]).xyz);
   vec3 localRay=normalize(eyeRay*mat3(modelViewMatrix));
   vec3 d=normalize(toSurvey*localRay);
   vec4 firstBand=texelFetch(civicHarmonics,shUV,0);
   vCivicTint=.488603*(d.z*civicSH(shUV,1)-d.x*civicSH(shUV,2)-d.y*(firstBand.rgb*255.-128.)/512.)
    +1.092548*(d.x*d.y*civicSH(shUV,3)-d.y*d.z*civicSH(shUV,4)-d.x*d.z*civicSH(shUV,6))
    +.315392*(3.*d.z*d.z-1.)*civicSH(shUV,5)+.546274*(d.x*d.x-d.y*d.y)*civicSH(shUV,7);
   // Project the normal variance into the local ellipse. Cap the expansion
   // at grazing angles to keep the footprint attached at silhouettes.
   vec3 a=instanceMatrix[0].xyz,b=instanceMatrix[1].xyz;
   float cosine=max(.27,abs(dot(localRay,instanceMatrix[2].xyz)));
   vec2 extra=vec2(dot(localRay,a)/dot(a,a),dot(localRay,b)/dot(b,b))*(firstBand.a*255.*2.25/4000.)/cosine;
   extra*=min(1.,1.3/max(.01,length(extra)));
   transformed.xy+=extra*dot(extra,position.xy)/(1.+sqrt(1.+dot(extra,extra)));
  `)
  s.fragmentShader='varying vec3 vCivic,vCivicTint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float radius2=dot(vCivic.xy,vCivic.xy);
    if(radius2>1.) discard;
    vec3 measured=clamp(sqrt(max(diffuseColor.rgb,vec3(0.)))+clamp(vCivicTint,vec3(-.18),vec3(.18)),0.,1.);
    diffuseColor.rgb=measured*measured;
    diffuseColor.a*=vCivic.z*exp(-2.53125*radius2)*(1.-smoothstep(.72,1.,radius2));
  `)
 }
 const layer=new T.InstancedMesh(plane,material,count)
 layer.name='BKC | surface Gaussians'
 layer.receiveShadow=true
 layer.raycast=()=>{}
 trim.raycast=()=>{}
 // Arrives long after the start: the baked town already shows it and has to hide this copy at once.
 layer.addEventListener('added',()=>globalThis.dispatchEvent?.(new Event('zv-late')))
 const v=new T.Vector3(),u=new T.Vector3(),n=new T.Vector3(),m=new T.Matrix4()
 const axis=(out,i)=>out.set(data.getInt8(i),data.getInt8(i+1),data.getInt8(i+2)).normalize()
 for(let j=0,i=8;j<count;j++,i+=19){
  axis(n,i+6);axis(u,i+9)
  v.crossVectors(n,u).normalize()
  u.crossVectors(v,n).multiplyScalar(.00225*data.getUint8(i+13))
  v.multiplyScalar(.00225*data.getUint8(i+12))
  m.makeBasis(u,v,n)
  m.setPosition(data.getInt16(i,true)/250+.004*n.x,data.getInt16(i+2,true)/250+.004*n.y,data.getInt16(i+4,true)/250+.004*n.z)
  layer.setMatrixAt(j,m)
  layer.setColorAt(j,rgb(i+14))
  strength[j]=data.getUint8(i+17)
 }
 layer.computeBoundingSphere()
 return {layer,trim}
}
export function civicSurface(city,body){
 // The two BKC details are already in these tiles. The public release does
 // not ship the separate local surface scan.
 if(city.tileFacades&&city.facts?.rest&&Object.values(city.facts.rest).some(ids=>ids.includes('1seqm50.1cssyow')&&ids.includes('m8sbvp.mkcd5t')))return ()=>{}
 if(typeof __PRIVATE_HOME__!=='undefined'&&!__PRIVATE_HOME__&&!city.captureCivic)return ()=>{}
 let state,loading=false,retry=0,dist=Infinity
 function update(){
  const {trim,layer}=state
  trim.visible=dist<285
  layer.visible=dist<185
  layer.material.opacity=.94*Math.min(1,Math.max(0,(185-dist)/57))
 }
 return (x,z,alt)=>{
  if(city.captureCivic||typeof window==='undefined')return
  dist=Math.hypot(x+148,z+733,alt)
  if(state){update();return}
  if(loading||dist>340||performance.now()<retry)return
  loading=true
  fetch('/civic-surface.dat?v=4').then(res=>{
   if(!res.ok)throw Error('Missing civic-surface.dat')
   return res.arrayBuffer()
  }).then(data=>{
   state=decodeCivic(city.T,data)
   body.add(state.trim,state.layer)
   update()
  }).catch(err=>{
   console.warn('Civic surface unavailable',err)
   retry=performance.now()+60000
   loading=false
  })
 }
}
